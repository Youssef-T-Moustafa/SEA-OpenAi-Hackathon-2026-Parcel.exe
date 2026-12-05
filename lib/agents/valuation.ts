// Valuation agent: deterministic. Declared unit value vs. an illustrative price band.
import { priceBand, toUSD } from "../data";
import { POLICY } from "../policy";
import type { Classification, Flag, ShipmentInput } from "../schemas";
import type { AgentCtx } from "./types";
import { declaredUnits } from "./compliance";

export type ValuationResult = NonNullable<Classification["valuation"]> & { flags: Flag[] };

export function runValuation(input: ShipmentInput, code6: string, quantity: number | null, ctx: AgentCtx): ValuationResult {
  const band = code6 ? priceBand(code6) : undefined;
  const qty = declaredUnits(input, { quantity });
  const totalUSD = input.declaredValue === undefined ? null : toUSD(input.declaredValue, input.currency);
  const unitUSD = totalUSD === null ? null : totalUSD / qty;

  ctx.step("Valuation", band ? `price_band(${code6}) → USD ${band.lowUSD}–${band.highUSD} per ${band.unit}` : "No price band for this code", {
    kind: "tool",
    detail: { tool: "price_band", args: { hs: code6, qty }, result: band ?? null, declaredTotalUSD: totalUSD, unitUSD },
  });

  if (!band || unitUSD === null) {
    return { declaredUnitUSD: unitUSD, band: band ?? null, ratio: null, note: band ? "No declared value" : "No reference band; value not assessed", flags: [] };
  }
  const ratio = unitUSD / band.typicalUSD;
  const flags: Flag[] = [];
  let note = `Declared USD ${unitUSD.toFixed(2)} per ${band.unit} = ${ratio.toFixed(2)}× typical`;
  const [eLo, eHi] = POLICY.escalateValuationRange;
  const [cLo, cHi] = POLICY.clearValuationRange;
  if (ratio < eLo || ratio > eHi) {
    flags.push({
      code: "VALUATION_ANOMALY",
      severity: "high",
      message: `Declared value USD ${unitUSD.toFixed(2)}/${band.unit} is ${ratio < 1 ? "far below" : "far above"} the typical USD ${band.typicalUSD} (illustrative band)`,
      senderFixable: false,
    });
    note += ratio < 1 ? " — possible undervaluation" : " — unusually high";
  } else if (ratio < cLo || ratio > cHi) {
    flags.push({ code: "VALUE_OUTSIDE_BAND", severity: "low", message: `Declared value is ${ratio.toFixed(2)}× typical; slightly outside the normal band`, senderFixable: true });
  }
  ctx.step("Valuation", note, { kind: "rule", detail: { ratio: round2(ratio), clearRange: POLICY.clearValuationRange, escalateRange: POLICY.escalateValuationRange, flags: flags.map((f) => f.code) } });
  return { declaredUnitUSD: round2(unitUSD), band: { lowUSD: band.lowUSD, typicalUSD: band.typicalUSD, highUSD: band.highUSD, unit: band.unit }, ratio: round2(ratio), note, flags };
}

const round2 = (n: number) => Math.round(n * 100) / 100;
