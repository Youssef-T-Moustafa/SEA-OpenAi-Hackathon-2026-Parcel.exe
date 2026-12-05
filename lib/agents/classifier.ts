// Classifier agent: grounded HS classification. Retrieval over the curated mini-tariff (lookup_hs),
// then the model picks from those candidates (or proposes an outside code, which is penalised).
import { z } from "zod";
import { structured } from "../llm";
import { MODELS } from "../models";
import { lookupHs, tariffByCode, type HsCandidate } from "../data";
import type { Flag, ShipmentInput } from "../schemas";
import { fullText, type AgentCtx, type ClassifierResult, type IntakeResult } from "./types";
import { shortErr } from "./intake";

const OUTSIDE_LIST_MAX_CONF = 0.55;

export async function runClassifier(input: ShipmentInput, intake: IntakeResult, ctx: AgentCtx): Promise<ClassifierResult> {
  const query = `${intake.normalizedText} ${intake.itemName} ${fullText(input)}`;
  const candidates = lookupHs(query, 6);
  ctx.step("Classifier", `lookup_hs → ${candidates.length} candidate${candidates.length === 1 ? "" : "s"}${candidates.length ? `: ${candidates.slice(0, 3).map((c) => fmt(c.row.code6)).join(", ")}` : ""}`, {
    kind: "tool",
    detail: { tool: "lookup_hs", query: query.slice(0, 200), results: candidates.map((c) => ({ code6: c.row.code6, title: c.row.title, score: c.score })) },
  });

  let result: ClassifierResult;
  if (!ctx.offline && candidates.length) {
    try {
      result = await llmClassify(input, intake, candidates, ctx);
    } catch (e) {
      ctx.step("Classifier", `Model unavailable, ranking by tariff match (${shortErr(e)})`, { status: "fallback" });
      result = heuristicClassify(intake, candidates);
    }
  } else {
    result = heuristicClassify(intake, candidates);
  }

  // Guardrail: a vague, unclarified description can't be confidently classified, whatever the model says.
  if (intake.descriptionScore < 40 && result.confidence > 0.4) {
    ctx.step("Classifier", `Guardrail: description score ${intake.descriptionScore} < 40 → confidence capped ${result.confidence.toFixed(2)} → 0.40`, { kind: "rule", detail: { rule: "VAGUE_CONFIDENCE_CAP", before: result.confidence, after: 0.4 } });
    result.confidence = 0.4;
  }

  const row = tariffByCode(result.code6);
  if (row) {
    result.title = row.title;
    if (row.my8) result.nationalExt = row.my8.slice(6);
  }
  ctx.step("Classifier", result.code6 ? `HS ${fmt(result.code6)} · confidence ${(result.confidence * 100).toFixed(0)}%` : "Cannot classify yet: not enough information", {
    detail: { via: result.via, code6: result.code6, title: result.title, confidence: result.confidence, rationale: result.rationale, alternates: result.alternates },
  });
  return result;
}

async function llmClassify(input: ShipmentInput, intake: IntakeResult, candidates: HsCandidate[], ctx: AgentCtx): Promise<ClassifierResult> {
  const codes = candidates.map((c) => c.row.code6);
  const Schema = z.object({
    code6: z.enum(["OUTSIDE_LIST", "NONE", ...codes] as [string, ...string[]]),
    outsideListCode: z.string().nullable().describe("6-digit HS code if code6 is OUTSIDE_LIST, else null"),
    confidence: z.number().min(0).max(1),
    rationale: z.string().describe("1-2 sentences citing GRI / heading text and the decisive fact (material, function, construction)"),
    alternates: z.array(z.object({ code6: z.string(), confidence: z.number(), why: z.string() })).max(3),
    goodsDescription: z.string().describe("Customs-ready goods description: quantity, specific item, material, use, brand/model, condition, origin. Only facts given by the sender."),
    disambiguationQuestion: z
      .string()
      .nullable()
      .describe("If confidence < 0.85 because two headings are plausible, ONE short question to the sender whose answer decides between them (e.g. 'Are the mugs porcelain/bone china, or stoneware/earthenware?'). Else null."),
  });
  const out = await structured({
    schema: Schema,
    name: "classification",
    purpose: `Pick HS code from ${candidates.length} grounded candidates + calibrate confidence + write customs description`,
    meter: ctx.meter("Classifier"),
    model: MODELS.fast,
    instructions: `You are a customs HS classification specialist (WCO HS 2022, Malaysia as destination example).
Choose the best 6-digit code from the CANDIDATES (retrieved from our curated tariff). Use OUTSIDE_LIST only if no candidate can be right; use NONE if the goods are still unknown.
Confidence must be calibrated: 0.9+ only when the decisive facts (material/function/construction) are explicit; 0.6-0.8 when a neighbouring heading is plausible; <0.5 when guessing.
Never invent brand, model, material or origin.`,
    input: JSON.stringify({
      intake: { itemName: intake.itemName, material: intake.material, use: intake.use, brand: intake.brand, model: intake.model, condition: intake.condition, quantity: intake.quantity, normalizedText: intake.normalizedText, imageObservations: intake.imageObservations },
      origin: input.originCountry,
      candidates: candidates.map((c) => ({ code6: c.row.code6, title: c.row.title, includes: c.row.includes, excludes: c.row.excludes })),
    }),
  });

  const flags: Flag[] = [];
  let code6 = out.code6;
  let confidence = out.confidence;
  if (code6 === "NONE") {
    code6 = "";
    confidence = Math.min(confidence, 0.3);
  } else if (code6 === "OUTSIDE_LIST") {
    code6 = (out.outsideListCode ?? "").replace(/\D/g, "").slice(0, 6);
    confidence = Math.min(confidence, OUTSIDE_LIST_MAX_CONF);
    flags.push({ code: "NOT_IN_TARIFF", severity: "low", message: `Proposed HS ${fmt(code6)} is outside our curated tariff; needs officer confirmation`, senderFixable: false });
  }
  return {
    code6,
    confidence,
    question: confidence < 0.85 && out.disambiguationQuestion ? { id: "hs_disambiguation", text: out.disambiguationQuestion, why: `Decides between HS ${fmt(code6)} and ${out.alternates.map((a) => fmt(a.code6.replace(/\D/g, ""))).join(" / ") || "a neighbouring heading"}` } : undefined,
    rationale: out.rationale,
    alternates: out.alternates.filter((a) => a.code6.replace(/\D/g, "") !== code6),
    goodsDescription: out.goodsDescription,
    flags,
    via: "llm",
  };
}

function heuristicClassify(intake: IntakeResult, candidates: HsCandidate[]): ClassifierResult {
  const [top, second] = candidates;
  if (!top || top.score < 2) {
    return { code6: "", confidence: 0.15, rationale: "No tariff heading matches the description.", alternates: [], goodsDescription: intake.normalizedText, flags: [], via: "heuristic" };
  }
  const gap = top.score - (second?.score ?? 0);
  const confidence = top.score >= 4 && gap >= 2 ? 0.9 : top.score >= 3 && gap >= 1 ? 0.8 : 0.65;
  const qty = intake.quantity ? `${intake.quantity} x ` : "";
  return {
    code6: top.row.code6,
    confidence,
    rationale: `Best keyword match in curated tariff: "${top.row.title}".`,
    alternates: candidates.slice(1, 3).map((c) => ({ code6: c.row.code6, confidence: Math.max(0.05, Math.min(0.5, c.score / (top.score * 2))), why: c.row.title })),
    goodsDescription: `${qty}${intake.normalizedText}`,
    flags: [],
    via: "heuristic",
  };
}

export const fmt = (code6: string) => (code6.length === 6 ? `${code6.slice(0, 4)}.${code6.slice(4)}` : code6);
