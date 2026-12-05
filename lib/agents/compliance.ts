// Compliance agent: deterministic restriction rules (restrictions.json) + a fast Decisions API
// screen for risk signals the keyword rules can miss. Rules decide severity; the model only adds signals.
// The model screen needs only Intake output, so it starts immediately and runs in parallel with the
// Classifier; the code-based rules wait for the HS code.
import { checkRestrictions, priceBand, toUSD } from "../data";
import { decidePredicates } from "../llm";
import type { Flag, ShipmentInput } from "../schemas";
import { fullText, type AgentCtx, type IntakeResult } from "./types";

const SIGNAL_THRESHOLD = 0.75;

export async function runCompliance(
  input: ShipmentInput,
  intake: IntakeResult,
  code: Promise<string> | string,
  ctx: AgentCtx,
): Promise<Flag[]> {
  const text = `${fullText(input)} ${intake.normalizedText} ${intake.brand ?? ""}`;
  const qty = declaredUnits(input, intake);
  const total = input.declaredValue === undefined ? null : toUSD(input.declaredValue, input.currency);
  const unitUSD = total === null ? null : total / qty;

  // 1) Model screen (Decisions API predicates) – starts now, doesn't need the HS code.
  const screen = ctx.offline
    ? Promise.resolve(null)
    : decidePredicates({
        purpose: "Risk screen: counterfeit + prohibited-goods probabilities",
        meter: ctx.meter("Compliance"),
        input: JSON.stringify({ goods: intake.normalizedText, brand: intake.brand, declaredUnitUSD: unitUSD, origin: input.originCountry, destination: input.destCountry }),
        predicates: [
          { name: "counterfeit_signal", instructions: "Does this shipment show signs of counterfeit or IP-infringing goods (luxury brand at a very low price, 'replica', 'inspired by', logo emphasis)?" },
          { name: "prohibited_signal", instructions: "Could these goods be prohibited or strictly controlled for import (weapons, narcotics, endangered species, explosives, vaping products, prescription drugs)?" },
        ],
      });
  if (!ctx.offline) ctx.step("Compliance", "Decisions API risk screen started (in parallel with Classifier)");

  // 2) Deterministic rules – need the HS code.
  const code6 = await code;
  const band = code6 ? priceBand(code6) : undefined;
  const { flags, matched } = checkRestrictions(code6, text, { unitValueUSD: unitUSD, bandLowUSD: band?.lowUSD ?? null, providedDocs: input.providedDocs });
  ctx.step("Compliance", `check_restrictions(${code6 || "unclassified"}, ${input.destCountry}) → ${matched.length} rule(s)`, {
    kind: "tool",
    detail: { tool: "check_restrictions", args: { hs: code6, dest: input.destCountry }, matched: matched.map((r) => r.id) },
  });
  for (const r of matched)
    ctx.step("Compliance", `Rule ${r.id}: ${r.category} (${r.severity}${r.hardStop ? ", hard stop" : ""})`, {
      kind: "rule",
      detail: { id: r.id, flagCode: r.flagCode, severity: r.severity, senderFixable: r.senderFixable, hardStop: r.hardStop, requiredDocs: r.requiredDocs, authority: r.authority },
    });

  // 3) Merge model signals. Only adds flags when confident and no rule already covers it.
  if (!ctx.offline) {
    const p = await screen;
    if (p) {
      ctx.step("Compliance", `Decisions API screen: counterfeit ${(p.counterfeit_signal * 100).toFixed(0)}%, prohibited ${(p.prohibited_signal * 100).toFixed(0)}%`, { detail: { probabilities: p, threshold: SIGNAL_THRESHOLD } });
      if (p.counterfeit_signal >= SIGNAL_THRESHOLD && !flags.some((f) => f.code === "IPR_RISK"))
        flags.push({ code: "IPR_RISK", severity: "high", message: `Model screen flagged possible counterfeit goods (p=${p.counterfeit_signal.toFixed(2)})`, requiredDocs: ["Proof of authenticity / purchase invoice"], senderFixable: false });
      if (p.prohibited_signal >= SIGNAL_THRESHOLD && !flags.some((f) => f.code === "CONTROLLED_GOODS"))
        flags.push({ code: "CONTROLLED_GOODS", severity: "high", message: `Model screen flagged possibly controlled goods (p=${p.prohibited_signal.toFixed(2)})`, senderFixable: false });
    } else {
      ctx.step("Compliance", "Decisions API screen unavailable; rules only", { status: "fallback" });
    }
  }
  if (!flags.length) ctx.step("Compliance", "No restrictions apply");
  return flags;
}

/**
 * Units to price against. The sender's declared quantity wins (e.g. "Vitamin C gummies 120 pcs" declared as
 * 1 bottle must not be priced per gummy). Only after a clarification do we trust the extracted count
 * ("gift" → "2 pairs of earbuds").
 */
export function declaredUnits(input: ShipmentInput, intake: { quantity: number | null }): number {
  const clarified = Boolean(input.clarifications && Object.keys(input.clarifications).length);
  if (clarified && intake.quantity && intake.quantity > 0) return intake.quantity;
  if (input.quantity && input.quantity > 0) return input.quantity;
  if (intake.quantity && intake.quantity > 0) return intake.quantity;
  return 1;
}
