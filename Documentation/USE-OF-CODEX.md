# Use of Codex — How we engineered Parcel.exe

**Rubric supplied by the team:** “How deeply was Codex leveraged to build this product?”

**Presenter brief · 5 December 2026.** The team confirms Codex was used throughout development. This brief connects that workflow to the current repository and this session's executed research/review work. It is a pitch about engineering with Codex, not merely about calling OpenAI models inside the product.

## Say this in the pitch — approximately 40 seconds

> We used Codex across the engineering lifecycle: breaking down the work, coordinating parallel sessions, implementing the backend and UI, reviewing changes, correcting defects, and writing and running tests. Shared schemas and API contracts let workstreams progress independently, while separate worktrees kept changes isolated before integration. We used Codex to make the workflow inspectable: real execution events, policy checks, model usage and explicit failure states. We also assigned independent agents to challenge our cost analysis; that caught omitted correction rounds and unsupported fee assumptions. Humans owned scope and acceptance. Codex executed the work, and we checked it against code, tests and source evidence before merging it.

**One-line takeaway:** “Codex was our engineering workflow—from implementation through review and correction—not just our code generator.”

## The one slide to show

**Title: Codex across the full engineering loop**

| Slide point | What to show beside it |
|---|---|
| **Coordinate** — divide ownership, share contracts, isolate work | Codex sessions + worktree branches + `Backend.md` |
| **Build** — backend agents, shipper correction flow, operations UI | A small implementation diff tied to the running feature |
| **Challenge and correct** — independent review, concrete defects, targeted fixes | The interrupted-stream fix and its regression test |
| **Verify and integrate** — tests, type checks, reviewed diffs, sequential integration | Current test output + integration commit |

Keep the slide to these four points. Show a real artifact for each; a collage of prompts or a count of generated lines is weaker evidence.

**Fit with the latest deck:** the `openai` slide in [Pitching Deck/index.html](../Pitching%20Deck/index.html) currently labels Codex “Code review · Tests · Deck + backups.” Suggested stronger replacement: **“Parallel implementation · Review and correction · Regression tests · Controlled integration.”** Keep Responses/Decisions/Realtime under runtime technology and Codex under the engineering workflow. Use the spoken segment above to supply the concrete story; the deck itself is unchanged by this brief.

## What we actually used Codex for

| Engineering activity | Our concrete example | Evidence to open |
|---|---|---|
| Architecture and task decomposition | Split backend/agents, frontend, domain research and presentation responsibilities; define the document → screening → correction workflow | [Context: team ownership and decisions](Context.md) |
| Repository context and shared memory | Keep requirements and decisions in the repo so sessions can recover context; use current contracts rather than stale recollection | [Context.md](Context.md), [Backend.md](Backend.md); root `AGENTS.md` currently contains Next.js-specific instructions |
| Contract-first parallel work | Shared Zod types, API responses and streaming event shapes; documented offline paths allow UI development without waiting for live API access | [Backend contract](Backend.md), [schemas](../lib/schemas.ts), [run-state reducer](../components/run-state.ts) |
| Agent/session coordination | Separate research, UI and integration worktrees; bring the reviewed changes together while preserving other developers' work | Observed branches `research/verified-prod-handoff`, `codex/console-showcase`, `codex/integrate-console-prod`; [integration commit](https://github.com/Youssef-T-Moustafa/SEA-OpenAi-Hackathon-2026-Parcel.exe/commit/e2e3cc4) |
| Backend implementation | Document extraction, structured outputs, local HS/restriction tools, guarded routing and model fallbacks | [Documents](../lib/agents/documents.ts), [pipeline](../lib/pipeline.ts), [routing](../lib/decide.ts); [backend commit](https://github.com/Youssef-T-Moustafa/SEA-OpenAi-Hackathon-2026-Parcel.exe/commit/cb55d3d) |
| Frontend implementation and iteration | Shipment lanes, simultaneous agent activity, explicit failure/stall states, live/replay labels and document detail | [Flow state](../components/flow-state.ts), [console](../components/console.tsx); [UI implementation and tests](https://github.com/Youssef-T-Moustafa/SEA-OpenAi-Hackathon-2026-Parcel.exe/commit/15d87b6) |
| Correction and rechecking | Corrected documents enter the document pipeline again; an incomplete result keeps the case awaiting documents | [rescreenWithDocuments](../lib/voice/agent.ts), [upload endpoint](../app/api/voice/documents/route.ts), [corrected-document change](https://github.com/Youssef-T-Moustafa/SEA-OpenAi-Hackathon-2026-Parcel.exe/commit/09ab194) |
| Testing and debugging | Policy boundaries, sample routing, clarification rounds, model-call traces and frontend stream failures | [Policy tests](../tests/policy.test.ts), [pipeline tests](../tests/pipeline.offline.test.ts), [trace tests](../tests/trace.llm.test.ts), [console tests](../tests/console-flow.test.ts) |
| Independent specialist review | Three research agents separately audited API accounting, avoidable fees and the economic model; the integrator reconciled disagreements | [Audit record](Research/SOURCES.md), [reproducible calculator](Research/impact-analysis.mjs) |
| Integration and handoff | Pull current `Prod`, inspect scoped diffs, validate, commit named files and verify the pushed revision | Git history; [standalone impact handoff](Research/IMPACT-ANALYSIS.md); this brief |

The application has its own runtime agents. Those are separate from the Codex sessions/subagents that built and reviewed it. Describe both clearly; runtime agent count alone does not answer this rubric.

## Three concrete stories that prove depth

### 1. We tested a dangerous model disagreement

The rule engine can lock a HOLD or ESCALATE before consulting the model. For unlocked outcomes, routing only accepts a qualifying stricter model decision. The mocked-model test explicitly asks for CLEAR on a battery case and expects HOLD. Other tests exercise escalation, exhausted clarification rounds and the rule that a model cannot invent a HOLD with nothing left for the shipper to fix.

**Say:** “We used Codex to turn the decision boundary into executable tests, including a model response that disagrees with the rules.”

**Show:** [policy.ts](../lib/policy.ts), [decide.ts](../lib/decide.ts), and the test named `model cannot relax rules: a model CLEAR on a battery shipment stays HOLD` in [trace.llm.test.ts](../tests/trace.llm.test.ts).

This establishes the tested routing property, not that the model's extracted facts are always true, all rules are legally complete, or prompt injection is solved. `CLEAR_FAST` is internal screening, not official customs clearance.

### 2. We made failures visible and added regression coverage

The UI does not treat an early routing decision as a completed run. A stream that ends without a terminal event throws an error. Error/stall presentation stops misleading agent activity and avoids leaving a failed case looking as though it is still finalizing. Tests cover split stream chunks, interrupted early decisions, concurrent agents and truthful execution-mode labels.

**Say:** “Codex helped us build the interface around actual execution events, then test the failure paths—not just animate the happy path.”

**Show:** [stream parser](../components/run-state.ts), [flow tests](../tests/console-flow.test.ts), [presentation regression tests](../tests/console-presentation.test.ts), and commit `15d87b6`.

### 3. We used other agents to challenge the first answer

The cost audit found that the original report excluded clarification rounds and did not record cache-write billing details. We recalculated the full recorded document cohort, published two explicit pricing scenarios, and added an offline calculator. In the carrier expansion, an initially recommended UPS fee could not be consistently retrieved from the current source; the integrator rejected it. Independent reviewers then checked the revised arithmetic and applicability.

**Say:** “We did not just ask agents to agree. We split implementation and checking responsibilities, resolved disagreements against primary evidence, and changed the deliverable when the evidence did not support the first answer.”

**Show:** [source audit and excluded UPS claim](Research/SOURCES.md), [calculator](Research/impact-analysis.mjs), commits [`9693f8c`](https://github.com/Youssef-T-Moustafa/SEA-OpenAi-Hackathon-2026-Parcel.exe/commit/9693f8c) and [`859619f`](https://github.com/Youssef-T-Moustafa/SEA-OpenAi-Hackathon-2026-Parcel.exe/commit/859619f).

This is a demonstrated review/correction example. It is not evidence of measured customer savings or a numerical speedup in engineering productivity.

## How to connect this to the OpenAI judge

The supplied notes identify Ian Ho and Akmal Ahamad as the Room 3 judges; room assignment is team-provided context. We verified the relevant public writing, not anyone's private preferences or scoring weights.

Ian's [4 July 2026 reflection](https://www.linkedin.com/pulse/reflections-from-ai-engineer-worlds-fair-2026-ian-ho-1eboc) emphasizes observability, recovery, bounded authority and testing, and distinguishes a coding agent supervised by an engineer from a product used by non-developers. **Our interpretation:** show the engineering mechanisms behind those qualities, then connect them to what the operator experiences. Do not claim that using these words guarantees his approval.

| Engineering point to emphasize | Product evidence | Honest boundary |
|---|---|---|
| Inspectable execution | Tool/rule/model trace, timings and usage; UI follows streamed events | Not every billed retry or cache write is metered |
| Correction and recovery | A new document bundle triggers rescreening; incomplete corrections remain actionable | This is a full re-screen, not selective dependency invalidation or durable crash recovery |
| Bounded decisions | Deterministic routing constraints; voice tool records a response rather than granting clearance | Not certified legal compliance or a comprehensive authorization/security audit |
| Testable behavior | Explicit policy and user-facing failure regression cases | Offline/mocked tests are not a live-model accuracy benchmark |

Akmal's [public post on conversational e-commerce](https://www.linkedin.com/posts/akmalahamad_ai-ecommerce-shopee-activity-7483776258468630528-W6ZF) connects AI to usable customer experiences and business value. **Our interpretation:** end the engineering story with the user's benefit: the coordinator can see what happened, what is missing and who needs to act next. Avoid turning this section into an architecture lecture.

These choices also align with OpenAI's published [harness-engineering account](https://openai.com/index/harness-engineering/)—repository knowledge and feedback loops—and the [Codex app's parallel-worktree workflow](https://openai.com/index/introducing-the-codex-app/). These references explain the approach; they do not prove our implementation or confer endorsement.

## Questions and answers

**“How deep was your use of Codex?”**  
“Across planning, implementation, review, debugging, tests, integration and evidence preparation. Here is one feature, the correction we made, and the test protecting it.” Then show the stream-failure example.

**“How did the sessions avoid conflicting with each other?”**  
“We separated work in worktrees and used shared schemas/API contracts. Integration was a separate step against the current branch. Humans retained scope and acceptance decisions.” Do not claim no conflicts ever happened or that every team session followed identical discipline.

**“What did humans do?”**  
“Chose the problem, scope, demo and tradeoffs; supplied domain context; directed the sessions; reviewed evidence; and decided what to accept.” Do not attribute business judgment or authorization to an autonomous coding agent.

**“What is the agentic behavior?”**  
“For engineering, Codex inspected files, edited code, ran tools/checks, reviewed failures and iterated. In the product, a bounded pipeline combines model outputs, deterministic tools, corrective document intake and rerouting.” The core shipment pipeline is explicitly orchestrated TypeScript, not an unrestricted model-generated plan.

**“How did you test it?”**  
Use the current check record below. Explain which tests are offline, which use a mocked API, and what still needs live evaluation. Never turn a passing unit-test count into an accuracy percentage.

## Current check record and show-ready evidence

Code inspected and checked at `09ab194` on **5 December 2026**, using **Node 24.22.3**:

| Check | Executed result | What it establishes |
|---|---|---|
| Vitest suite | **45 tests passed across 6 files** | Policy, synthetic offline pipeline/ingest, mocked model tracing, stream/state behavior and presentation regressions |
| TypeScript `tsc --noEmit` | **Passed** | Current static type checking |
| Independent impact calculator | Reviewed in preceding research work, with raw-token arithmetic and source checks | Reproducible conditional economics; not actual customer savings |

**Say:** “Our current local suite passes 45 tests, including model-versus-rule disagreement and interrupted execution. We distinguish those regression checks from live-model evaluation.” No paid model call, external message, production deployment check or live accuracy experiment was performed in this run. The original environment had Node18 and a missing Windows Rolldown binding; the check used the installed Node24 runtime and local native dependency. No dependency manifests or application files were changed for this brief.

Reproduce with a compatible Node24 environment: `npm ci`, `npm test`, and `npm run typecheck`. Rerun on the final demo revision if application code changes; do not carry this count forward as an unqualified latest result.

The subsequent pull to `e9fc5e3` added the pitch deck only; application/test sources were unchanged from the checked revision.

Before presenting, capture **three real screenshots**: (1) Codex sessions/worktree ownership, with secrets hidden; (2) the concrete code correction beside its regression test; (3) terminal check results and their Git revision. Keep the commit links above as backup. Screenshots are presenter preparation, not claimed completed artifacts.

The older Context file asks for `Codex-Log.md`, but that file was absent when inspected. This brief provides a reconstructed, linked evidence account; do not pretend a contemporaneous prompt log exists. Do not invent prompt transcripts, exact simultaneous-session counts, percentage of code generated, hours saved or "10× faster" claims.

Other claims to keep precise: current contact state is process-memory in [store.ts](../lib/voice/store.ts), not durable production state; regulatory lookup uses curated local JSON in [data.ts](../lib/data.ts), not a live national regulatory search; comprehensive prompt-injection resistance and customer savings have not been established. These boundaries make the technical story defensible without weakening the demonstrated Codex workflow.
