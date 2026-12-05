// Deterministic guardrails. "The LLM proposes, rules dispose."
// Thresholds are [ASSUMPTION]s from Context.md §4.3 – tweak here, one line each.
import type { Classification, Decision, Flag } from "./schemas";

export const POLICY = {
  clearMinDescriptionScore: 80,
  clearMinHsConfidence: 0.85,
  clearValuationRange: [0.5, 2.0] as const,
  escalateBelowHsConfidence: 0.6,
  escalateValuationRange: [0.3, 3.0] as const,
  maxClarificationRounds: 2,
};

const SEVERITY_RANK = { low: 0, medium: 1, high: 2 } as const;
const DECISION_RANK: Record<Decision, number> = { CLEAR_FAST: 0, HOLD: 1, ESCALATE: 2 };

export function stricter(a: Decision, b: Decision): Decision {
  return DECISION_RANK[a] >= DECISION_RANK[b] ? a : b;
}

export type RuleOutcome = {
  /** Decision the rules alone reach. */
  decision: Decision;
  /** true when a hard stop fired: the model is not consulted and cannot change it. */
  locked: boolean;
  reasons: string[];
  requiredActions: string[];
  /** Every CLEAR_FAST check with its value and threshold (shown in the trace). */
  checks: { name: string; pass: boolean; value: string; threshold: string }[];
  /** Which triggers fired, by outcome. */
  triggers: { escalate: string[]; hold: string[] };
};

export function applyPolicy(c: Classification, round: number): RuleOutcome {
  const reasons: string[] = [];
  const actions: string[] = [];
  const escalate: string[] = [];
  const hold: string[] = [];
  let locked = false;

  const conf = c.hs.confidence;
  const ratio = c.valuation?.ratio ?? null;
  const roundsExhausted = round >= POLICY.maxClarificationRounds;

  // --- ESCALATE triggers (need a human officer) ---
  for (const f of c.flags) {
    if (f.hardStop && f.senderFixable === false) {
      escalate.push(`Hard stop: ${f.message}`);
      locked = true;
    } else if (f.severity === "high" && f.senderFixable === false) {
      escalate.push(f.message);
    }
  }
  if (ratio !== null && (ratio < POLICY.escalateValuationRange[0] || ratio > POLICY.escalateValuationRange[1])) {
    escalate.push(`Declared value is ${ratio.toFixed(2)}× the typical price band`);
    locked = true;
  }
  if (c.questions.length > 0 && roundsExhausted) {
    escalate.push(`${POLICY.maxClarificationRounds} clarification rounds exhausted without a confident classification`);
    locked = true;
  } else if (conf < POLICY.escalateBelowHsConfidence && roundsExhausted) {
    escalate.push(`HS confidence ${(conf * 100).toFixed(0)}% after clarification`);
    locked = true;
  } else if (conf < POLICY.escalateBelowHsConfidence && round > 0 && c.questions.length === 0) {
    escalate.push(`HS confidence ${(conf * 100).toFixed(0)}% even after clarification`);
  }

  // --- HOLD triggers (sender can fix) ---
  for (const f of c.flags) {
    if (SEVERITY_RANK[f.severity] >= SEVERITY_RANK.medium && f.senderFixable !== false) {
      hold.push(f.message);
      if (f.requiredDocs?.length) actions.push(`Provide: ${f.requiredDocs.join(", ")}`);
      if (f.hardStop) locked = true;
    }
  }
  if (c.questions.length > 0 && !roundsExhausted) {
    hold.push("Sender must answer follow-up questions before classification is final");
    for (const q of c.questions) actions.push(`Answer: ${q.text}`);
  }

  // --- CLEAR FAST requires every condition ---
  const severeFlags = c.flags.filter((f) => SEVERITY_RANK[f.severity] >= SEVERITY_RANK.medium);
  const checks: RuleOutcome["checks"] = [
    { name: "Description score", pass: c.descriptionScore >= POLICY.clearMinDescriptionScore, value: String(c.descriptionScore), threshold: `≥ ${POLICY.clearMinDescriptionScore}` },
    { name: "HS confidence", pass: conf >= POLICY.clearMinHsConfidence, value: conf.toFixed(2), threshold: `≥ ${POLICY.clearMinHsConfidence}` },
    { name: "No medium+ flags", pass: severeFlags.length === 0, value: severeFlags.map((f) => f.code).join(", ") || "none", threshold: "none" },
    {
      name: "Value in band",
      pass: ratio === null || (ratio >= POLICY.clearValuationRange[0] && ratio <= POLICY.clearValuationRange[1]),
      value: ratio === null ? "n/a" : `${ratio.toFixed(2)}×`,
      threshold: `${POLICY.clearValuationRange[0]}–${POLICY.clearValuationRange[1]}×`,
    },
    { name: "No open questions", pass: c.questions.length === 0, value: String(c.questions.length), threshold: "0" },
  ];
  const clearFailures = checks.filter((k) => !k.pass).map((k) => `${k.name} ${k.value} (needs ${k.threshold})`);

  let decision: Decision;
  if (escalate.length) {
    decision = "ESCALATE";
    reasons.push(...escalate);
  } else if (hold.length) {
    decision = "HOLD";
    reasons.push(...hold);
  } else if (clearFailures.length === 0) {
    decision = "CLEAR_FAST";
    reasons.push("All clearance checks passed: specific description, confident HS code, no open flags, value in band");
  } else {
    // Not clean, but nothing sender-specific identified: ask the sender to improve the declaration.
    decision = "HOLD";
    reasons.push(...clearFailures.map((w) => `Not auto-clearable: ${w}`));
    actions.push("Improve the goods description (what it is, material, use, brand/model)");
  }

  return { decision, locked, reasons, requiredActions: dedupe(actions), checks, triggers: { escalate, hold } };
}

function dedupe(xs: string[]) {
  return [...new Set(xs)];
}

export function isSevere(f: Flag) {
  return SEVERITY_RANK[f.severity] >= SEVERITY_RANK.medium;
}
