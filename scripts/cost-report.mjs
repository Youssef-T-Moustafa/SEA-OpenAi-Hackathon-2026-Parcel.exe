// Cost per shipment from recorded real runs (data/demo-cache.json) at list prices (lib/models.ts PRICES, [VERIFY]).
// Usage: npm run cost-report [-- 1000000]   (monthly volume, default 1M)
import fs from "node:fs";

const volume = Number(process.argv[2] || 1_000_000);
const cache = JSON.parse(fs.readFileSync(new URL("../data/demo-cache.json", import.meta.url), "utf8"));
const groups = { "documents (/api/ingest)": [], "text (/api/classify)": [] };
for (const [k, v] of Object.entries(cache)) {
  if (/\|.+=/.test(k)) continue; // skip clarification rounds
  (k.startsWith("ingest:") ? groups["documents (/api/ingest)"] : groups["text (/api/classify)"]).push(v.result);
}
for (const [name, runs] of Object.entries(groups)) {
  if (!runs.length) continue;
  const costs = runs.map((r) => r.metrics.llm.estCostUSD).filter((x) => x != null);
  const avg = costs.reduce((s, x) => s + x, 0) / costs.length;
  const byModel = {};
  for (const r of runs)
    for (const [m, x] of Object.entries(r.metrics.llm.byModel)) {
      byModel[m] ??= { calls: 0, cost: 0, inTok: 0, outTok: 0 };
      byModel[m].calls += x.calls;
      byModel[m].cost += x.estCostUSD ?? 0;
      byModel[m].inTok += x.tokens.input;
      byModel[m].outTok += x.tokens.output;
    }
  const avgMs = runs.reduce((s, r) => s + r.metrics.totalMs, 0) / runs.length;
  const byDecision = runs.reduce((a, r) => ((a[r.decision.decision] = (a[r.decision.decision] ?? 0) + 1), a), {});
  console.log(`\n== ${name}: ${runs.length} runs · avg ${(avgMs / 1000).toFixed(1)} s · decisions ${JSON.stringify(byDecision)}`);
  for (const [m, x] of Object.entries(byModel))
    console.log(`   ${m.padEnd(26)} ${(x.calls / runs.length).toFixed(2)} calls · in ${Math.round(x.inTok / runs.length)} · out ${Math.round(x.outTok / runs.length)} tok · $${(x.cost / runs.length).toFixed(6)}`);
  console.log(`   per shipment $${avg.toFixed(5)} → ${volume.toLocaleString()} shipments/month ≈ $${Math.round(avg * volume).toLocaleString()}`);
  for (const holdCost of [1, 5, 20])
    console.log(`   break-even if each avoided hold saves $${holdCost}: avoid 1 hold per ${Math.round(holdCost / avg).toLocaleString()} shipments (${((avg / holdCost) * 100).toFixed(3)}%)`);
}
