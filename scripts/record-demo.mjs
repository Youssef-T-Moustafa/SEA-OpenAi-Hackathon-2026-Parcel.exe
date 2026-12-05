// Records real pipeline runs into data/demo-cache.json (demo mode replays them).
// For every sample: document ingest (/api/ingest, the real flow) + its clarification round, and the text path (/api/classify).
// Usage: `npm run dev` with OPENAI_API_KEY set, then `npm run record-demo` (BASE_URL to override; ONLY=S4,S12 to limit).
import fs from "node:fs";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;
const samples = JSON.parse(fs.readFileSync(new URL("../data/samples.json", import.meta.url), "utf8")).filter((s) => !ONLY || ONLY.includes(s.id));

async function post(path, body) {
  const res = await fetch(`${BASE}${path}?record=1`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const text = await res.text(); // consume SSE fully so the server finishes and records
  const m = [...text.matchAll(/event: result\ndata: (.*)\n/g)].pop();
  if (!m) throw new Error(`${path} ${res.status}: ${text.slice(0, 300)}`);
  return JSON.parse(m[1]);
}
const line = (r) =>
  `${r.decision.decision.padEnd(10)} HS ${(r.classification.hs.code6 || "—").padEnd(6)} (${r.classification.hs.confidence}) flags[${r.classification.flags.map((f) => f.code).join(",")}] via ${r.decision.decidedBy} · ${(r.metrics.totalMs / 1000).toFixed(1)}s`;

await Promise.all(
  samples.map(async (s) => {
    const out = [];
    const doc = await post("/api/ingest", { sampleId: s.id });
    out.push(`${s.id.padEnd(4)} docs  ${line(doc)}   expected ${s.expected.decision}`);
    if (s.demoClarifications) {
      const r2 = await post("/api/clarify", { ...doc.input, clarifications: s.demoClarifications });
      out.push(`     ↳ clarified ${line(r2)}   expected ${s.expected.decisionAfterClarification ?? "?"}`);
    }
    const txt = await post("/api/classify", { ...s.input, sampleId: s.id });
    out.push(`     text  ${line(txt)}`);
    console.log(out.join("\n"));
  }),
);
