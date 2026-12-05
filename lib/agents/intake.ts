// Intake agent: parse free text / photo into structured fields, score description quality,
// and decide which (if any) follow-up questions really matter.
import { z } from "zod";
import { structured } from "../llm";
import { MODELS } from "../models";
import { lookupHs } from "../data";
import type { Flag, Question, ShipmentInput } from "../schemas";
import { fullText, type AgentCtx, type IntakeResult } from "./types";

const VAGUE_TERMS = ["gift", "gifts", "present", "spare parts", "parts", "samples", "sample", "goods", "items", "stuff", "merchandise", "accessories", "personal effects", "personal items", "misc", "miscellaneous", "electronics", "clothes", "package", "parcel", "box"];
const DOC_TERMS = /\b(documents?|docs|papers?|letters?|paperwork)\b/i;
const MATERIALS = /\b(cotton|polyester|leather|plastic|ceramic|glass|steel|stainless|metal|wood(en)?|rubber|textile|silicone|alumin(i)?um|porcelain|stoneware|nylon|wool|silk|paper|gold|silver)\b/i;

const IntakeLLM = z.object({
  itemName: z.string().describe("Specific noun for the goods, e.g. 'Bluetooth wireless earbuds'. Use 'unknown' if not stated."),
  material: z.string().nullable(),
  use: z.string().nullable(),
  brand: z.string().nullable(),
  model: z.string().nullable(),
  condition: z.string().nullable().describe("new / used / refurbished if known"),
  quantity: z.number().nullable().describe("Number of units of the goods, from text or clarifications"),
  language: z.string().describe("ISO-639-1 code of the sender's original text"),
  normalizedText: z.string().describe("One English sentence combining everything known about the goods"),
  descriptionScore: z.number().int().min(0).max(100),
  missingFields: z.array(z.string()),
  questions: z.array(z.object({ id: z.string(), text: z.string(), why: z.string() })).max(3),
  imageObservations: z.string().nullable(),
});

const INSTRUCTIONS = `You are the Intake agent of a customs pre-clearance system.
Extract structured facts about the goods from the sender's text, clarification answers and optional photo/invoice.
Score descriptionScore 0-100 for how customs-ready the description is: customs needs WHAT it is (specific noun), WHAT it is made of, WHAT it is used for, plus quantity and brand/model.
- Single vague words like "gift", "spare parts", "samples", "documents" with nothing else score below 25.
- A specific noun + material + quantity scores 80+. Brand/model is nice-to-have, not required for 80.
Ask questions ONLY when the answer would change the HS classification or a compliance outcome (max 3, short, plain language). If the goods are already classifiable, return no questions.
Never invent facts the sender did not give. Translate non-English input into English in normalizedText.
documentEvidence contains facts read from the shipper's own documents/photos (e.g. what a product photo shows): treat them as given facts.`;

export async function runIntake(input: ShipmentInput, ctx: AgentCtx): Promise<IntakeResult> {
  const text = fullText(input);
  ctx.step("Intake", `Reading declaration: "${truncate(text, 80)}"`);
  if (input.imageDataUrl) ctx.step("Intake", "Scanning attached photo / invoice");

  let base: Omit<IntakeResult, "flags">;
  if (!ctx.offline) {
    try {
      const out = await structured({
        schema: IntakeLLM,
        name: "intake",
        purpose: "Extract structured goods facts + description score + follow-up questions",
        meter: ctx.meter("Intake"),
        model: MODELS.fast,
        instructions: INSTRUCTIONS,
        input: JSON.stringify({
          senderText: input.description,
          documentEvidence: input.evidence ?? null,
          clarifications: input.clarifications ?? {},
          declaredQuantity: input.quantity ?? null,
          declaredValue: input.declaredValue ?? null,
          currency: input.currency,
          weightKg: input.weightKg ?? null,
          origin: input.originCountry,
          destination: input.destCountry,
          clarificationRound: input.round,
        }),
        imageDataUrl: input.imageDataUrl,
      });
      base = { ...out, via: "llm" };
    } catch (e) {
      ctx.step("Intake", `Model unavailable, using rule-based extraction (${shortErr(e)})`, { status: "fallback" });
      base = heuristicIntake(input);
    }
  } else {
    base = heuristicIntake(input);
  }

  // Deterministic checks the model cannot override.
  const flags: Flag[] = [];
  const questions: Question[] = [...base.questions];
  const desc = input.description.trim().toLowerCase().replace(/[.!]+$/, "");
  const hasClar = Boolean(input.clarifications && Object.keys(input.clarifications).length);
  const onlyVague = VAGUE_TERMS.includes(desc);

  if (onlyVague && !hasClar) {
    ctx.step("Intake", `Rule: "${input.description}" is a known vague term → score capped at 20`, { kind: "rule", detail: { rule: "VAGUE_TERM", term: desc } });
    base.descriptionScore = Math.min(base.descriptionScore, 20);
    if (!questions.length)
      questions.push({ id: "contents", text: "What exactly is inside? Please give the item type, quantity and brand/model.", why: `"${input.description}" does not tell customs what the goods are` });
  }
  if (base.descriptionScore < 50) {
    flags.push({
      code: "VAGUE_DESCRIPTION",
      severity: "medium",
      message: `Goods description is not specific enough for customs (score ${base.descriptionScore}/100)`,
      senderFixable: true,
    });
  }

  const isDocs = DOC_TERMS.test(input.description) && !hasClar;
  if (isDocs && (input.weightKg ?? 0) > 2) {
    ctx.step("Intake", `Rule: "documents" at ${input.weightKg} kg exceeds 2 kg → weight mismatch (hard stop)`, { kind: "rule", detail: { rule: "WEIGHT_MISMATCH", weightKg: input.weightKg, maxKg: 2 } });
    flags.push({
      code: "WEIGHT_MISMATCH",
      severity: "high",
      message: `Declared as documents but weighs ${input.weightKg} kg (documents rarely exceed 2 kg)`,
      senderFixable: false,
      hardStop: true,
    });
    if (!questions.some((q) => q.id === "contents"))
      questions.push({ id: "contents", text: "The parcel is too heavy for documents only. What else is inside?", why: "Weight is inconsistent with the declared contents" });
  }

  ctx.step("Intake", `Description quality ${base.descriptionScore}/100${base.missingFields.length ? ` · missing: ${base.missingFields.join(", ")}` : ""}`, {
    detail: { via: base.via, itemName: base.itemName, material: base.material, use: base.use, brand: base.brand, model: base.model, quantity: base.quantity, language: base.language, normalizedText: base.normalizedText, missingFields: base.missingFields, imageObservations: base.imageObservations },
  });
  if (questions.length) ctx.step("Intake", `Needs ${questions.length} answer(s) from sender`, { detail: { questions } });

  return { ...base, questions, flags };
}

function heuristicIntake(input: ShipmentInput): Omit<IntakeResult, "flags"> {
  const text = fullText(input);
  const top = lookupHs(text, 2);
  const topScore = top[0]?.score ?? 0;
  const material = text.match(MATERIALS)?.[0]?.toLowerCase() ?? null;
  const qtyMatch = text.match(/(\d+)\s*(pcs|pieces|pairs?|units?|x\b|sets?|bottles?)/i) ?? text.match(/\bx\s*(\d+)\b/i);
  const clarQty = input.clarifications ? Object.values(input.clarifications).join(" ").match(/(\d+)\s*(pcs|pieces|pairs?|units?|sets?)/i) : null;
  const quantity = clarQty ? Number(clarQty[1]) : qtyMatch ? Number(qtyMatch[1]) : input.quantity ?? null;

  let score = 20;
  if (topScore >= 2) score += 35;
  if (topScore >= 4) score += 15;
  if (material) score += 15;
  if (quantity) score += 10;
  score = Math.min(100, score);

  const missing: string[] = [];
  if (!material) missing.push("material");
  if (!quantity) missing.push("quantity");
  if (topScore < 2) missing.push("specific item type");

  return {
    itemName: topScore >= 2 ? top[0].row.plainEnglishDescription : "unknown",
    material,
    use: null,
    brand: null,
    model: null,
    condition: null,
    quantity,
    language: "en",
    normalizedText: text,
    descriptionScore: topScore < 2 ? Math.min(score, 30) : score,
    missingFields: missing,
    questions:
      topScore < 2
        ? [{ id: "contents", text: "What exactly is inside? Item type, material, quantity and brand/model.", why: "The description does not match any goods category" }]
        : [],
    imageObservations: null,
    via: "heuristic",
  };
}

const truncate = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
export const shortErr = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 80);
