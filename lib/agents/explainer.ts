// Explainer agent: plain-language message for the sender + one-screen case file for the officer.
import { z } from "zod";
import { structured } from "../llm";
import { MODELS } from "../models";
import type { Classification } from "../schemas";
import type { RouterResult } from "../decide";
import type { AgentCtx } from "./types";
import { fmt } from "./classifier";
import { shortErr } from "./intake";

const Schema = z.object({
  customerMessage: z.string().describe("2-4 friendly sentences to the sender. For HOLD: exactly what to provide. For CLEAR_FAST: confirm it's ready. For ESCALATE: neutral, no accusations."),
  officerSummary: z.string().describe("Compact case file for a customs officer: goods, HS + confidence, flags, valuation, decision, and THE precise question the officer must resolve."),
});

export async function runExplainer(c: Classification, r: RouterResult, ctx: AgentCtx): Promise<z.infer<typeof Schema>> {
  if (r.decision === "CLEAR_FAST") {
    // Nothing to explain or request: a template is enough and saves a model call on ~half the volume.
    ctx.step("Explainer", "CLEAR_FAST: template message, no model call (cost saving)", { kind: "rule" });
    return templateExplain(c, r);
  }
  ctx.step("Explainer", "Writing sender request and officer case file");
  if (!ctx.offline) {
    try {
      return await structured({
        schema: Schema,
        name: "explanation",
        purpose: "Write sender message + officer case file",
        meter: ctx.meter("Explainer"),
        model: MODELS.explainer,
        instructions: "You write for a customs pre-clearance product. Be precise, short and neutral. Never claim the classification is legally binding. Use only the facts provided.",
        input: JSON.stringify({ classification: c, routing: r }),
      });
    } catch (e) {
      ctx.step("Explainer", `Model unavailable, using templates (${shortErr(e)})`, { status: "fallback" });
    }
  }
  return templateExplain(c, r);
}

export function templateExplain(c: Classification, r: RouterResult) {
  const hs = c.hs.code6 ? `HS ${fmt(c.hs.code6)}` : "no HS code yet";
  let customerMessage: string;
  if (r.decision === "CLEAR_FAST") {
    customerMessage = `Your parcel is customs-ready. We declared it as "${c.goodsDescription}" under ${hs}. No further action needed.`;
  } else if (r.decision === "HOLD") {
    const asks = r.requiredActions.length ? r.requiredActions.map((a) => `• ${a}`).join("\n") : "• Please add more detail about the goods.";
    customerMessage = `We need a little more information before your parcel can clear customs:\n${asks}`;
  } else {
    customerMessage = "Your parcel needs a quick review by a customs specialist. We'll contact you if anything else is required.";
  }
  const flags = c.flags.length ? c.flags.map((f) => `${f.code} (${f.severity})`).join(", ") : "none";
  const val = c.valuation?.ratio != null ? `${c.valuation.ratio}× typical` : "not assessed";
  const officerSummary = [
    `Goods: ${c.goodsDescription}`,
    `Classification: ${hs} · confidence ${(c.hs.confidence * 100).toFixed(0)}%`,
    `Flags: ${flags}`,
    `Valuation: ${val}`,
    `Decision: ${r.decision} (${r.decidedBy})`,
    `To resolve: ${r.reasons[0] ?? "n/a"}`,
  ].join("\n");
  return { customerMessage, officerSummary };
}
