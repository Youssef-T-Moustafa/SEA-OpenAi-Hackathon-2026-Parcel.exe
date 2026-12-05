// Router agent: deterministic guardrails first, then OpenAI's Decisions API (closed choice),
// with a Responses-API structured-output fallback. The model can only make a decision STRICTER than the rules.
import { z } from "zod";
import { decideChoice, structured } from "./llm";
import { MODELS, MODEL_OVERRIDE_MIN_P } from "./models";
import { applyPolicy, stricter } from "./policy";
import type { Classification, Decision } from "./schemas";
import type { AgentCtx } from "./agents/types";

export type RouterResult = {
  decision: Decision;
  confidence: number;
  reasons: string[];
  requiredActions: string[];
  decidedBy: "guardrail" | "decisions_api" | "responses_fallback" | "rules_only";
};

const CHOICES: { value: Decision; description: string }[] = [
  { value: "CLEAR_FAST", description: "Specific description, confident HS code, no open compliance flags, value in band. Safe to auto-release without a human." },
  { value: "HOLD", description: "Something is missing or wrong that the SENDER can fix (answer a question, add a battery Wh rating, a permit or notification number)." },
  { value: "ESCALATE", description: "A human customs officer must review: low confidence after clarification, valuation anomaly, counterfeit/IP risk, prohibited or controlled goods, or conflicting evidence." },
];

const INSTRUCTIONS = "You are the routing judge of a customs pre-clearance system. Given the shipment's classification, flags, valuation and the rule engine's view, choose how this parcel should be routed. When in doubt between two options, choose the more cautious one.";

export async function route(c: Classification, round: number, ctx: AgentCtx): Promise<RouterResult> {
  const full = applyPolicy(c, round);
  const { checks, triggers, ...rules } = full;
  const passed = checks.filter((k) => k.pass).length;
  ctx.step("Router", `Guardrails → ${rules.decision}${rules.locked ? " (hard stop, locked)" : ""} · ${passed}/${checks.length} clear-fast checks passed`, {
    kind: "rule",
    detail: { decision: rules.decision, locked: rules.locked, checks, triggers, round },
  });

  if (rules.locked) {
    ctx.step("Router", "Hard stop: model not consulted; rules decide", { kind: "rule" });
    return { ...rules, confidence: 0.97, decidedBy: "guardrail" };
  }
  if (ctx.offline) {
    return { ...rules, confidence: ruleConfidence(c, rules.decision), decidedBy: "rules_only" };
  }

  const context = JSON.stringify({
    goodsDescription: c.goodsDescription,
    descriptionScore: c.descriptionScore,
    hs: { code6: c.hs.code6, confidence: c.hs.confidence, rationale: c.hs.rationale },
    flags: c.flags.map((f) => ({ code: f.code, severity: f.severity, senderFixable: f.senderFixable ?? null, message: f.message })),
    openQuestions: c.questions.map((q) => q.text),
    valuation: c.valuation ?? null,
    clarificationRound: round,
    ruleEngineDecision: rules.decision,
    ruleEngineReasons: rules.reasons,
  });

  // 1) OpenAI Decisions API
  const t0 = Date.now();
  const d = await decideChoice<Decision>({ name: "route", purpose: "Route parcel: CLEAR_FAST / HOLD / ESCALATE", meter: ctx.meter("Router"), instructions: INSTRUCTIONS, input: context, choices: CHOICES });
  if ("choice" in d) {
    const p = d.probabilities[d.choice] ?? d.confidence;
    const r = combine(rules, d.choice, p, "decisions_api");
    ctx.step("Router", `Decisions API → ${d.choice} (p=${p.toFixed(2)}, ${Date.now() - t0} ms) · final ${r.decision}`, {
      detail: { modelChoice: d.choice, probabilities: d.probabilities, ruleDecision: rules.decision, final: r.decision, overruled: r.decision !== d.choice, overrideMinP: MODEL_OVERRIDE_MIN_P },
    });
    return r;
  }
  ctx.step("Router", `Decisions API unavailable (${d.error}); falling back to Responses API`, { status: "fallback" });

  // 2) Responses API + Structured Outputs fallback
  try {
    const out = await structured({
      schema: z.object({ decision: z.enum(["CLEAR_FAST", "HOLD", "ESCALATE"]), confidence: z.number().min(0).max(1), reason: z.string() }),
      name: "route",
      purpose: "Route parcel (fallback): CLEAR_FAST / HOLD / ESCALATE",
      meter: ctx.meter("Router"),
      model: MODELS.fast,
      instructions: `${INSTRUCTIONS}\nOptions:\n${CHOICES.map((c) => `- ${c.value}: ${c.description}`).join("\n")}`,
      input: context,
    });
    const r = combine(rules, out.decision, out.confidence, "responses_fallback");
    ctx.step("Router", `Responses API → ${out.decision} (p=${out.confidence.toFixed(2)}) · final ${r.decision}`, {
      detail: { modelChoice: out.decision, modelReason: out.reason, ruleDecision: rules.decision, final: r.decision, overruled: r.decision !== out.decision },
    });
    if (out.reason && r.decision === out.decision) r.reasons.push(out.reason);
    return r;
  } catch {
    ctx.step("Router", "Model unavailable; rules decide", { status: "fallback" });
    return { ...rules, confidence: ruleConfidence(c, rules.decision), decidedBy: "rules_only" };
  }
}

function combine(rules: Omit<ReturnType<typeof applyPolicy>, "checks" | "triggers">, model: Decision, modelConf: number, via: RouterResult["decidedBy"]): RouterResult {
  // The model may only make the outcome stricter, and only when it is reasonably sure.
  const wantsStricter = stricter(rules.decision, model) !== rules.decision;
  // A HOLD must ask the shipper for something: the model can't hold a parcel when nothing sender-fixable remains.
  const emptyHold = model === "HOLD" && rules.requiredActions.length === 0;
  const decision = wantsStricter && modelConf >= MODEL_OVERRIDE_MIN_P && !emptyHold ? model : rules.decision;
  const reasons = [...rules.reasons];
  if (decision !== rules.decision) {
    reasons.unshift(`Model judgement escalated the rule outcome ${rules.decision} → ${decision} (p=${modelConf.toFixed(2)})`);
  } else if (wantsStricter && emptyHold) {
    reasons.push(`Model leaned HOLD (p=${modelConf.toFixed(2)}) but nothing remains for the shipper to fix; rules stand`);
  } else if (wantsStricter) {
    reasons.push(`Model leaned ${model} (p=${modelConf.toFixed(2)}) but below the ${MODEL_OVERRIDE_MIN_P} override threshold; rules stand`);
  }
  const confidence = decision === model ? modelConf : Math.max(0.8, 1 - modelConf); // rules decided
  return { decision, confidence, reasons, requiredActions: rules.requiredActions, decidedBy: via };
}

function ruleConfidence(c: Classification, d: Decision): number {
  if (d === "CLEAR_FAST") return Math.min(0.95, c.hs.confidence);
  return 0.85;
}
