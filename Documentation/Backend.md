# Parcel.exe backend: API, trace and efficiency contract

**For:** Yasith (frontend) · **Owner:** Youssef · Types live in [`lib/schemas.ts`](../lib/schemas.ts): import them, don't re-declare.

## Run it

```bash
npm install
cp .env.example .env.local   # add OPENAI_API_KEY (works without it: rules + heuristics, metrics.offline = true)
npm run dev                  # http://localhost:3000
npm test                     # policy + 13-sample truth table + trace/metering tests
```

Every endpoint works **with no API key** and with `?demo=1`, so the UI can be built without waiting on the backend.

## Endpoints

**Main flow = documents in.** Parcel.exe sits between the shipper and customs: its input is the shipper's paperwork (commercial invoice, packing list, shipping label / air waybill), not manual typing. Use `/api/ingest`; `/api/classify` stays for the clarification loop, tests and structured (EDI/API) feeds.

| Method | Path | Returns |
|---|---|---|
| `POST` | `/api/ingest` | **SSE stream**, same events + a first `Documents` agent. Body `{ sampleId: "S4" }` (loads `public/samples/S4/*`) or `{ documents: [{ name, kind?, dataUrl }] }` (≤6 images, ≤4 MB total; `kind`: `commercial_invoice` · `packing_list` · `shipping_label` · `other`). `result.documents` = extracted fields + cross-document checks; `result.input` = the derived `ShipmentInput` (send it to `/api/clarify` with the answers) |
| `POST` | `/api/classify` | **SSE stream** (see events). Add `?stream=0` for plain JSON `PipelineResult` |
| `POST` | `/api/clarify` | Same as classify. Send the original input (with its current `round`) + `clarifications: { [questionId]: answer }`. Server increments `round` |
| `POST` | `/api/decide` | `DecisionResult & { metrics, llmCalls }`. Body `{ sampleId: "S8" }` or `{ input, classification? }` |
| `GET` | `/api/shipments` | `{ shipments: [...] }` Control Tower queue (S1–S13). `?id=S8` for one. Each has `status`, `lane`, `arrivedMinutesAgo`, `demoClarifications`, and `result` (full `PipelineResult`) once recorded |
| `GET` | `/api/health` | key/model config. `?probe=1` pings the models + Decisions API |

**Query flags:** `?demo=1` (or header `x-demo: 1`) replays a recorded run with realistic pacing (~4 s), or runs offline if nothing is recorded. **Put a demo toggle in the UI.**

`ShipmentInput` minimum: `{ description, originCountry }`. Optional: `destCountry` (default `MY`), `quantity`, `declaredValue`, `currency` (default `USD`), `weightKg`, `imageDataUrl` (`data:image/...;base64,`; **downscale to ≤1600 px / <3 MB client-side**; Vercel's request body limit is ~4.5 MB), `clarifications`, `round`, `sampleId`.

## SSE events (`/api/classify`, `/api/clarify`)

Read them with `fetch` + a `ReadableStream` reader (EventSource can't POST). Each message is `event: <name>\ndata: <json>\n\n`.

| event | data | UI use |
|---|---|---|
| `agent_start` | `{ agent, t }` | light up the agent node (spinner) |
| `agent_step` | `{ agent, text, kind, t, detail? }` | live "thinking" line under the node. `kind`: `step` · `tool` · `rule` |
| `llm_call` | `{ agent, purpose, api, model, latencyMs, ok, tokens?, error?, output?, t }` | **model chip** on the node: `Decisions API · gpt-6-luna · 268 ms · 312 tok` |
| `agent_done` | `{ agent, ms, t, output }` | ✓ + latency on the node (`Classifier · 1.4 s`) |
| `decision` | `{ decision, confidence, decidedBy, reasons, requiredActions, t }` | **slam the stamp now**. Arrives ~3.5 s before `result` (Explainer still writing) |
| `result` | `PipelineResult` | render the customs form, stamp, trace drawer, metrics |
| `error` | `{ message }` | friendly error state; offer "Try demo mode" |

Agent order: **Intake → (Classifier ‖ Compliance ‖ Valuation) → Router → Explainer**. Compliance's Decisions API screen starts with the Classifier; Valuation starts once the HS code is known. `t` = ms since the run started.

**Questions:** `classification.questions[]` can include `id: "hs_disambiguation"` (the classifier's "porcelain or stoneware?" style question when two headings are close). Answer it via `/api/clarify` with `clarifications: { [id]: answer }` like any other question.

**Real-model timings (13 samples, today):** decision stamp at ~4.5–7.5 s, full result ~8–11 s. Decisions API calls take ~300–550 ms; Responses calls ~2.5–4.5 s. Design the live beam for ~8 s.

## `PipelineResult` (the `result` event)

```ts
{
  classification: Classification,   // goodsDescription, descriptionScore, hs{code6,nationalExt,title,confidence,rationale,alternates}, flags[], questions[], valuation
  decision: DecisionResult,          // decision, confidence, reasons[], requiredActions[], customerMessage, officerSummary, decidedBy, trace[]
  metrics: RunMetrics,               // efficiency (below)
  llmCalls: LlmCall[],               // every OpenAI call in order
}
```

`decision.decidedBy`: `guardrail` (hard rule, model not consulted) · `decisions_api` · `responses_fallback` · `rules_only` (offline). **Show this**, because it's the trust story.

## The trace (required in the UI)

`decision.trace: TraceStep[]` holds every step of the run in order:

| field | meaning |
|---|---|
| `agent`, `step`, `output` | who, what, result summary |
| `kind` | `step` narration · `tool` local tool call (`lookup_hs`, `check_restrictions`, `price_band`) · `llm` one OpenAI call · `rule` deterministic guardrail · `done` agent finished |
| `t`, `ms` | ms since run start / since agent start |
| `api`, `model`, `latencyMs`, `tokens{input,output,reasoning,cached}`, `status` | on `llm` steps (`status`: `ok` / `error`); `status: "fallback"` also marks steps where a heuristic replaced the model |
| `detail` | structured payload, shown in an expandable row (see below) |

Useful `detail` payloads:
- **Classifier `tool`**: `{ tool: "lookup_hs", query, results: [{code6, title, score}] }` → render the candidate list and highlight the chosen code.
- **Router `rule`**: `{ decision, locked, checks: [{name, pass, value, threshold}], triggers: {escalate[], hold[]} }` → **render as a checklist** (✓ Description score 88 ≥ 80, ✗ HS confidence 0.72 ≥ 0.85…). This is the single best "why" visual.
- **Router step after the model**: `{ modelChoice, probabilities: {CLEAR_FAST, HOLD, ESCALATE}, ruleDecision, final, overruled, overrideMinP }` → small probability bar per option, and a badge when rules overruled the model. The model can only make the outcome **stricter**, and only if its p ≥ `overrideMinP` (0.6).
- **Compliance `rule`**: `{ id, flagCode, severity, senderFixable, hardStop, requiredDocs, authority }`.
- **Compliance step**: `{ probabilities: {counterfeit_signal, prohibited_signal}, threshold }`.
- **Valuation `tool`/`rule`**: band, unit value, ratio, ranges → a band bar with a marker for the declared value.
- **`llm` steps**: `detail` = what the model returned (parsed JSON / choice + probabilities).

## Efficiency (`metrics: RunMetrics`, required in the UI)

```ts
{
  totalMs, offline,
  agents: [{ agent, startMs, ms, llmCalls, via }],   // via: llm | heuristic | fallback | rules | decisions_api | guardrail | template
  llm: { calls, failed, latencyMs, tokens{input,output,reasoning,cached}, byModel: { "decisions:gpt-6-luna": {api, calls, latencyMs, tokens} } },
  parallel: { agents: ["Classifier","Compliance","Valuation"], wallMs, sumMs, savedMs },   // savedMs ≈ 2.5–4.8 s in real runs
}
```

Suggested UI (Decision drawer, "Trace" + "Efficiency" tabs):
1. **Timeline / Gantt**: one bar per agent from `startMs` to `startMs + ms`. Compliance and Valuation overlap (parallel), with `llm` calls as ticks on the bar.
2. **Efficiency strip**: total time · # model calls · total tokens (cached share) · time saved by running agents in parallel · `decidedBy`.
3. **Per-model table** from `byModel`: API, model, calls, latency, tokens.
4. **Fallback badges** wherever `status === "fallback"` or `via === "heuristic"`, so we're honest when a model wasn't used.
5. `metrics.offline === true` → show a small "offline / demo" pill.

## Cost (`metrics.llm.estCostUSD`)

Each run carries an estimated USD cost at list prices (`lib/models.ts` `PRICES`, **[VERIFY]**), also per model in `byModel[...].estCostUSD`. Show it on the Efficiency tab ("$0.0013 for this shipment"). `npm run cost-report` turns the recorded runs into a per-1M-shipments figure.

## Demo data

- Queue: `data/samples.json` (S1–S13, hero = S1, S4, S8, S12). `demoClarifications` holds the answer to type for the S1 "gift" loop and the S11 porcelain/stoneware question.
- **Shipper documents:** `public/samples/<ID>/commercial-invoice.png`, `packing-list.png`, `shipping-label.png` (S12 is label-only "Documents"). Listed per shipment in `/api/shipments` → `documents[]`. All synthetic, watermarked, fictional parties. Show them in a document viewer next to the extracted fields. Regenerate: `python3 scripts/gen-documents.py`.
- Built-in problems: S1 "Gift" on every document · S4 invoice declares HS 8504.40 (wrong, → `HS_MISMATCH`) · S8 laptop at USD 20 · S12 "Documents" at 8.2 kg · S13 unspecified prescription medicines.
- Recording real runs for demo mode: with a key set, `npm run dev` then `npm run record-demo` writes `data/demo-cache.json`. Commit that file; `?demo=1` replays it on Vercel.
- `data/hs-tariff.json`, `restrictions.json` and `price-bands.json` are **illustrative seed rows** until Hasan replaces or verifies them (same schema).
