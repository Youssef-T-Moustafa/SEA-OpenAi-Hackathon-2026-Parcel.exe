// Aggregates the recorded real runs (data/demo-cache.json) into per-shipment consumption figures
// for the judge-facing Impact view. Clarification rounds are excluded (one screening per shipment).
import cacheJson from "@/data/demo-cache.json";
import type { CachedRun } from "./demoCache";
import type { Decision } from "./schemas";

const CACHE = cacheJson as unknown as Record<string, CachedRun>;

export type PathSummary = {
  runs: number;
  avgCostUSD: number;
  avgTotalMs: number;
  avgDecisionMs: number;
  avgCalls: number;
  avgTokensIn: number;
  avgTokensOut: number;
  decisionMix: Record<Decision, number>;
  byModel: Record<string, { callsPerShipment: number; costPerShipment: number }>;
};

function summarize(runs: CachedRun[]): PathSummary | null {
  const rs = runs.map((r) => r.result).filter((r) => r.metrics?.llm?.estCostUSD != null);
  if (!rs.length) return null;
  const n = rs.length;
  const avg = (f: (r: (typeof rs)[number]) => number) => rs.reduce((s, r) => s + f(r), 0) / n;
  const mix: Record<Decision, number> = { CLEAR_FAST: 0, HOLD: 0, ESCALATE: 0 };
  const byModel: PathSummary["byModel"] = {};
  for (const r of rs) {
    mix[r.decision.decision]++;
    for (const [k, m] of Object.entries(r.metrics.llm.byModel)) {
      byModel[k] ??= { callsPerShipment: 0, costPerShipment: 0 };
      byModel[k].callsPerShipment += m.calls / n;
      byModel[k].costPerShipment += (m.estCostUSD ?? 0) / n;
    }
  }
  const decisionAt = (r: (typeof rs)[number]) => r.decision.trace.find((t) => t.agent === "Router" && t.kind === "done")?.t ?? r.metrics.totalMs;
  return {
    runs: n,
    avgCostUSD: avg((r) => r.metrics.llm.estCostUSD ?? 0),
    avgTotalMs: avg((r) => r.metrics.totalMs),
    avgDecisionMs: avg(decisionAt),
    avgCalls: avg((r) => r.metrics.llm.calls),
    avgTokensIn: avg((r) => r.metrics.llm.tokens.input),
    avgTokensOut: avg((r) => r.metrics.llm.tokens.output),
    decisionMix: { CLEAR_FAST: mix.CLEAR_FAST / n, HOLD: mix.HOLD / n, ESCALATE: mix.ESCALATE / n },
    byModel,
  };
}

export function metricsSummary() {
  const docs: CachedRun[] = [];
  const text: CachedRun[] = [];
  for (const [k, v] of Object.entries(CACHE)) {
    if (/\|.+=/.test(k)) continue; // clarification rounds
    (k.startsWith("ingest:") ? docs : text).push(v);
  }
  return {
    source: "Recorded real runs of the 13 demo shipments (data/demo-cache.json). Prices: list prices in lib/models.ts [VERIFY].",
    documents: summarize(docs),
    structured: summarize(text),
  };
}
