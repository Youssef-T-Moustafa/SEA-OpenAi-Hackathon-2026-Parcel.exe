// Documents agent: reads the shipper's paperwork (commercial invoice, packing list, shipping label, product
// photo) in ONE vision call, extracts the shipment, then cross-checks the documents against each other with
// deterministic rules. Output feeds the normal pipeline as a ShipmentInput.
import { DocumentExtractionSchema, type DocKind, type DocumentExtraction, type Flag, type ShipmentInputRaw } from "../schemas";
import { structured } from "../llm";
import { MODELS } from "../models";
import type { AgentCtx } from "./types";
import { shortErr } from "./intake";

export type IncomingDoc = { name: string; kind?: DocKind; dataUrl: string };

const INSTRUCTIONS = `You are the Documents agent of a customs pre-clearance system sitting between shippers and customs.
You receive a shipper's document bundle (commercial invoice, packing list, shipping label / air waybill, and supporting documents such as a dangerous goods declaration or an import permit / certificate / notification).
Classify each document's kind: commercial_invoice, packing_list, shipping_label, dangerous_goods_declaration (shipper's declaration for dangerous goods, e.g. lithium batteries UN3480/UN3481), permit_or_certificate (import permit, product notification or registration certificate), or other.
Extract exactly what the documents say. Do NOT correct or improve the shipper's wording: vague text like "Gift" stays "Gift".
- awbNumber: the air waybill / tracking number from the label or invoice, digits only.
- Countries as ISO-3166 alpha-2 codes. Money as numbers without symbols. HS codes exactly as written (or null).
- For product photos: describe what is visibly there (item type, material, count, markings) in photoObservations. photoMatchesDeclaration = does the photo show the same KIND of goods as the paperwork (null if no photo). photoVisibleCount = number of units visible if countable, else null.
- List only MATERIAL inconsistencies BETWEEN documents in discrepancies: different goods, values, weights, quantities, origins, or a photo showing something else / a different count. Wording that means the same thing ("Ceramic mug set" vs "Ceramic mugs") is NOT a discrepancy. Be factual; do not speculate about intent.
- If any field is not present in any document, use null.`;

export type DocumentsResult = {
  input: ShipmentInputRaw;
  extraction: DocumentExtraction;
  flags: Flag[];
  via: "llm" | "pre_extracted";
};

/**
 * @param fallback pre-extracted fields (seeded samples) used when the model is offline/unavailable.
 */
export async function runDocuments(
  docs: IncomingDoc[],
  ctx: AgentCtx,
  fallback?: { input: ShipmentInputRaw; sampleId?: string },
): Promise<DocumentsResult> {
  ctx.step("Documents", `read_documents → ${docs.length} file(s): ${docs.map((d) => d.kind ?? d.name).join(", ")}`, {
    kind: "tool",
    detail: { tool: "read_documents", files: docs.map((d) => ({ name: d.name, kind: d.kind ?? null, bytes: Math.round((d.dataUrl.length * 3) / 4) })) },
  });

  let extraction: DocumentExtraction | null = null;
  if (!ctx.offline) {
    try {
      extraction = await structured({
        schema: DocumentExtractionSchema,
        name: "document_extraction",
        purpose: `Vision: read ${docs.length} shipper document(s), extract shipment + cross-document discrepancies`,
        meter: ctx.meter("Documents"),
        model: MODELS.fast,
        instructions: INSTRUCTIONS,
        input: "Shipper document bundle follows. Each image is preceded by its index, file name and (if known) type.",
        images: docs.map((d, i) => ({ label: `Document ${i}: ${d.name}${d.kind ? ` (${d.kind})` : ""}`, dataUrl: d.dataUrl })),
      });
    } catch (e) {
      ctx.step("Documents", `Vision model unavailable (${shortErr(e)})`, { status: "fallback" });
    }
  }

  if (!extraction) {
    if (!fallback) throw new Error("Cannot read documents offline (no model available and no pre-extracted data)");
    ctx.step("Documents", `Offline: using pre-extracted fields for ${fallback.sampleId ?? "sample"}`, { status: "fallback" });
    return { input: fallback.input, extraction: preExtracted(fallback.input, docs), flags: crossCheck(preExtracted(fallback.input, docs), docs, ctx), via: "pre_extracted" };
  }

  const flags = crossCheck(extraction, docs, ctx);
  const input = toShipmentInput(extraction);
  ctx.step("Documents", `Extracted: "${input.description}" · ${input.quantity ?? "?"} unit(s) · ${input.currency ?? ""} ${input.declaredValue ?? "?"} · ${input.weightKg ?? "?"} kg · ${input.originCountry}→${input.destCountry}`, {
    detail: { extraction, derivedInput: { ...input, imageDataUrl: undefined } },
  });
  return { input, extraction, flags, via: "llm" };
}

function toShipmentInput(x: DocumentExtraction): ShipmentInputRaw {
  const items = x.lineItems;
  const description =
    items.length === 1
      ? items[0].description
      : items.length > 1
        ? items.map((l) => `${l.quantity ?? ""} ${l.unit ?? ""} ${l.description}`.trim()).join("; ")
        : x.labelContents ?? "unspecified";
  const quantity = items.length === 1 ? items[0].quantity ?? undefined : undefined;
  const value = x.invoiceTotal ?? items.reduce((s, l) => s + (l.totalValue ?? 0), 0) ?? x.labelDeclaredValue;
  const evidence = [
    x.photoObservations ? `Product photo shows: ${x.photoObservations.replace(/[.\s]+$/, "")}` : null,
    x.labelContents && x.labelContents !== description ? `Shipping label contents: ${x.labelContents}` : null,
    x.reasonForExport ? `Reason for export: ${x.reasonForExport}` : null,
  ]
    .filter(Boolean)
    .join(". ");
  return {
    description,
    awb: x.awbNumber?.replace(/\D/g, "") || undefined,
    originCountry: iso2(x.originCountry ?? x.shipper.country) ?? "XX",
    destCountry: iso2(x.destCountry ?? x.consignee.country) ?? "MY",
    quantity: quantity && quantity > 0 ? quantity : undefined,
    declaredValue: items.length || x.invoiceTotal != null ? value ?? undefined : x.labelDeclaredValue ?? undefined,
    currency: (x.currency ?? "USD").toUpperCase().slice(0, 3),
    weightKg: x.grossWeightKg ?? x.labelWeightKg ?? undefined,
    declaredHsCode: items.length === 1 ? items[0].declaredHsCode ?? undefined : undefined,
    evidence: evidence || undefined,
  };
}

/** Deterministic cross-document checks. The model lists discrepancies; rules decide what they mean. */
function crossCheck(x: DocumentExtraction, docs: IncomingDoc[], ctx: AgentCtx): Flag[] {
  const flags: Flag[] = [];
  const kinds = new Set([...docs.map((d) => d.kind), ...x.documents.map((d) => d.kind)].filter(Boolean));
  const checks: { name: string; pass: boolean; detail: string }[] = [];

  const isDocsOnly = /\b(documents?|papers?|letters?)\b/i.test(x.labelContents ?? "") && x.lineItems.length === 0;
  const hasInvoice = kinds.has("commercial_invoice");
  checks.push({ name: "Commercial invoice present", pass: hasInvoice || isDocsOnly, detail: hasInvoice ? "yes" : isDocsOnly ? "not required for documents" : "missing" });
  if (!hasInvoice && !isDocsOnly)
    flags.push({ code: "MISSING_INVOICE", severity: "medium", message: "No commercial invoice in the document bundle", requiredDocs: ["Commercial invoice"], senderFixable: true });

  if (x.invoiceTotal != null && x.labelDeclaredValue != null) {
    const diff = Math.abs(x.invoiceTotal - x.labelDeclaredValue) / Math.max(1, x.invoiceTotal);
    checks.push({ name: "Invoice total = label value", pass: diff <= 0.05, detail: `${x.invoiceTotal} vs ${x.labelDeclaredValue}` });
    if (diff > 0.05)
      flags.push({ code: "DOC_DISCREPANCY", severity: "medium", message: `Invoice total ${x.invoiceTotal} ≠ label declared value ${x.labelDeclaredValue}`, senderFixable: true });
  }
  if (x.grossWeightKg != null && x.labelWeightKg != null) {
    const diff = Math.abs(x.grossWeightKg - x.labelWeightKg) / Math.max(0.1, x.grossWeightKg);
    checks.push({ name: "Packing-list weight = label weight", pass: diff <= 0.1, detail: `${x.grossWeightKg} kg vs ${x.labelWeightKg} kg` });
    if (diff > 0.1)
      flags.push({ code: "DOC_DISCREPANCY", severity: "medium", message: `Packing list ${x.grossWeightKg} kg ≠ label ${x.labelWeightKg} kg`, senderFixable: true });
  }
  if (x.photoMatchesDeclaration === false) {
    // Different goods in the photo than on paper: an officer must look.
    checks.push({ name: "Photo shows the declared goods", pass: false, detail: x.photoObservations ?? "" });
    flags.push({ code: "PHOTO_MISMATCH", severity: "high", message: `Product photo shows different goods than the paperwork: ${x.photoObservations ?? "see photo"}`, senderFixable: false });
  } else if (x.photoMatchesDeclaration === true) {
    checks.push({ name: "Photo shows the declared goods", pass: true, detail: x.photoObservations ?? "" });
    // Same goods, different count: the shipper can correct it.
    const declaredQty = x.lineItems.length === 1 ? x.lineItems[0].quantity : null;
    const unit = (x.lineItems[0]?.unit ?? "").toLowerCase();
    const countable = !/^(kg|g|l|ml|lot|set|box)$/.test(unit);
    if (x.photoVisibleCount != null && declaredQty != null && countable) {
      const ok = x.photoVisibleCount === declaredQty;
      checks.push({ name: "Photo count = declared quantity", pass: ok, detail: `${x.photoVisibleCount} visible vs ${declaredQty} declared` });
      if (!ok)
        flags.push({ code: "QUANTITY_MISMATCH", severity: "medium", message: `Photo shows ${x.photoVisibleCount} unit(s) but the invoice declares ${declaredQty}`, requiredDocs: ["Confirmed unit count (corrected invoice or full photo)"], senderFixable: true });
    }
  }
  for (const d of x.discrepancies) {
    // Model-reported discrepancies are surfaced as low-severity signals unless a rule above already covers them.
    flags.push({ code: "DOC_NOTE", severity: "low", message: `${d.field}: ${d.detail}`, senderFixable: true });
  }

  const failed = checks.filter((c) => !c.pass).length;
  ctx.step("Documents", `Cross-document checks: ${checks.length - failed}/${checks.length} passed${x.discrepancies.length ? ` · ${x.discrepancies.length} discrepancy note(s)` : ""}`, {
    kind: "rule",
    detail: { checks, discrepancies: x.discrepancies },
  });
  return flags;
}

function preExtracted(input: ShipmentInputRaw, docs: IncomingDoc[]): DocumentExtraction {
  return {
    documents: docs.map((d, i) => ({ index: i, name: d.name, kind: d.kind ?? "other", summary: "pre-extracted (offline)" })),
    awbNumber: input.awb ?? null,
    shipper: { name: null, country: input.originCountry },
    consignee: { name: null, country: input.destCountry ?? "MY" },
    originCountry: input.originCountry,
    destCountry: input.destCountry ?? "MY",
    lineItems: [{ description: input.description, declaredHsCode: input.declaredHsCode ?? null, quantity: input.quantity ?? null, unit: null, unitValue: null, totalValue: input.declaredValue ?? null }],
    currency: input.currency ?? "USD",
    invoiceTotal: input.declaredValue ?? null,
    grossWeightKg: input.weightKg ?? null,
    labelContents: input.description,
    labelDeclaredValue: input.declaredValue ?? null,
    labelWeightKg: input.weightKg ?? null,
    reasonForExport: null,
    photoObservations: null,
    photoMatchesDeclaration: null,
    photoVisibleCount: null,
    discrepancies: [],
  };
}

function iso2(c: string | null | undefined): string | undefined {
  if (!c) return undefined;
  const t = c.trim().toUpperCase();
  if (/^[A-Z]{2}$/.test(t)) return t;
  const map: Record<string, string> = { CHINA: "CN", "VIET NAM": "VN", VIETNAM: "VN", "UNITED STATES": "US", USA: "US", KOREA: "KR", "REPUBLIC OF KOREA": "KR", "SOUTH KOREA": "KR", ETHIOPIA: "ET", JAPAN: "JP", SINGAPORE: "SG", INDIA: "IN", MALAYSIA: "MY" };
  return map[t];
}
