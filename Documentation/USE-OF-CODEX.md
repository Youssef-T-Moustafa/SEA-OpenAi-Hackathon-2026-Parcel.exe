# Use of Codex — Engineering Parcel.exe

**Sea × OpenAI Regional Codex Hackathon · 5 December 2026**

**Evaluation criterion:** How deeply was Codex leveraged to build this product?

We used Codex across the engineering lifecycle: architecture and task decomposition, parallel implementation, code review, debugging, regression testing, research verification and integration. Humans owned the problem, scope, tradeoffs and acceptance decisions. Codex sessions inspected the repository, implemented changes, executed checks and revised work in response to failures and review findings.

The result is an engineering workflow with traceable changes and executable checks. The evidence below connects that workflow to the application, its tests and its Git history.

## Coordinated development across workstreams

Backend agents, the operations interface and domain research progressed as distinct workstreams. Repository-based decisions and shared contracts gave sessions a common reference. Separate worktrees isolated changes before integration.

| Engineering practice | Application in Parcel.exe | Repository evidence |
|---|---|---|
| Architecture and task decomposition | Defined ownership across backend, frontend, research and presentation, and the document intake → screening → correction workflow | [Team context and decisions](Context.md) |
| Shared contracts | Zod schemas, API responses and streaming event shapes connected backend and UI development | [Backend contract](Backend.md), [schemas](../lib/schemas.ts) |
| Independent implementation | Documented offline paths supported UI work without waiting for live model access | [Backend development interfaces](Backend.md), [stream state handling](../components/run-state.ts) |
| Session coordination and isolation | Research, console development and integration used separate worktrees before changes were brought together | Branches `research/verified-prod-handoff`, `codex/console-showcase`, `codex/integrate-console-prod`; [integration commit](https://github.com/Youssef-T-Moustafa/SEA-OpenAi-Hackathon-2026-Parcel.exe/commit/e2e3cc4) |
| Repository continuity | Requirements, interface definitions and decisions remained available to subsequent sessions | [Context.md](Context.md), [Backend.md](Backend.md) |
| Controlled integration | Changes were reviewed against the current branch, checked and published through scoped commits | [Console integration](https://github.com/Youssef-T-Moustafa/SEA-OpenAi-Hackathon-2026-Parcel.exe/commit/e2e3cc4), [research handoff](Research/IMPACT-ANALYSIS.md) |

Codex engineering sessions and subagents are distinct from the runtime agents inside Parcel.exe. The former built and reviewed the system; the latter screen shipment documents within the application's defined workflow.

## Implementation, review and correction

Codex contributed to both the backend and the user-facing workflow:

- **Document intelligence and routing:** structured extraction, local HS and restriction tools, policy-constrained decisions and model fallbacks. Evidence: [document agent](../lib/agents/documents.ts), [pipeline](../lib/pipeline.ts), [routing](../lib/decide.ts), [backend implementation](https://github.com/Youssef-T-Moustafa/SEA-OpenAi-Hackathon-2026-Parcel.exe/commit/cb55d3d).
- **Operations interface:** shipment lanes, concurrent agent activity, explicit failure and stall states, execution-mode labels and document details. Evidence: [flow state](../components/flow-state.ts), [console](../components/console.tsx), [UI implementation and tests](https://github.com/Youssef-T-Moustafa/SEA-OpenAi-Hackathon-2026-Parcel.exe/commit/15d87b6).
- **Shipper correction loop:** corrected documents re-enter screening, while incomplete corrections keep the case awaiting documents. Evidence: [rescreening implementation](../lib/voice/agent.ts), [document upload endpoint](../app/api/voice/documents/route.ts), [correction-flow change](https://github.com/Youssef-T-Moustafa/SEA-OpenAi-Hackathon-2026-Parcel.exe/commit/09ab194).
- **Verification:** policy tests, synthetic shipment cases, clarification rounds, mocked model traces and UI failure regressions. Evidence: [policy tests](../tests/policy.test.ts), [pipeline tests](../tests/pipeline.offline.test.ts), [model trace tests](../tests/trace.llm.test.ts), [console tests](../tests/console-flow.test.ts).

Three examples illustrate how review and correction shaped the deliverable.

### Model disagreement became an executable boundary test

The rule engine can lock a HOLD or ESCALATE before consulting the model. For unlocked outcomes, routing accepts only qualifying stricter model decisions. A mocked-model regression test requests CLEAR for a battery shipment and verifies that the result remains HOLD. Other tests cover escalation, exhausted clarification rounds and model-proposed holds without an actionable correction.

This turns a safety requirement into a repeatable check: a model response must not relax the tested rule outcome. The implementation and test are available in [policy.ts](../lib/policy.ts), [decide.ts](../lib/decide.ts) and [trace.llm.test.ts](../tests/trace.llm.test.ts), including `model cannot relax rules: a model CLEAR on a battery shipment stays HOLD`.

### Interrupted execution received explicit failure handling

An early routing decision does not mean the entire run has completed. The stream parser rejects a run that ends without a terminal event, and presentation logic prevents interrupted execution from appearing to continue indefinitely. Regression cases cover split stream chunks, interrupted early decisions, concurrent agents, stopped failure timers and live/replay/offline labels.

Codex-assisted UI development included the failure paths as well as successful execution. The resulting behavior is documented in [stream handling](../components/run-state.ts), [flow tests](../tests/console-flow.test.ts) and [presentation regression tests](../tests/console-presentation.test.ts).

### Independent agents challenged the financial analysis

Three specialist research agents separately reviewed API cost accounting, avoidable fees and the economic model. Their findings were reconciled against source evidence and the recorded inputs.

The audit identified clarification rounds omitted from the original cost report and missing cache-write billing details. The revised analysis includes the full recorded document cohort, explicit pricing scenarios and a reproducible calculator. A proposed UPS fee was excluded when the current source could not consistently substantiate it.

This review changed the published result. The evidence is retained in the [source audit](Research/SOURCES.md), [impact calculator](Research/impact-analysis.mjs), [cost-audit commit](https://github.com/Youssef-T-Moustafa/SEA-OpenAi-Hackathon-2026-Parcel.exe/commit/9693f8c) and [carrier-review commit](https://github.com/Youssef-T-Moustafa/SEA-OpenAi-Hackathon-2026-Parcel.exe/commit/859619f). The financial outputs are conditional estimates, not measured customer savings.

## Engineering quality and human oversight

| Property | Implemented evidence | Scope |
|---|---|---|
| Observable execution | Tool, rule and model traces, timing and usage information, and an interface driven by execution events | Billing instrumentation does not capture every retry or cache write |
| Corrective workflow | New document bundles trigger rescreening and unresolved cases remain actionable | Full rescreening; selective dependency invalidation and durable crash recovery are outside the current implementation |
| Bounded decisions | Deterministic routing constraints and a voice tool that records shipper responses | `CLEAR_FAST` means internal screening only; customs authorities retain clearance authority |
| Testable behavior | Policy, mocked-model and user-facing failure regression cases | These checks do not establish live-model accuracy or comprehensive prompt-injection resistance |
| Human ownership | Team members set scope, supplied domain context, directed sessions and accepted changes | Codex supported execution and review; business judgment and authorization remained with the team |

The shipment pipeline is explicitly orchestrated TypeScript combining model outputs, deterministic tools, document correction and rerouting. Regulatory lookup uses curated local data, and contact state is held in process memory. These choices define the prototype's operating scope.

## Executed verification

The following checks ran locally on **5 December 2026**, using **Node 24.22.3**, against application revision **`09ab194`**:

| Check | Result | Coverage |
|---|---|---|
| Vitest | **45 tests passed across 6 files** | Policy, synthetic offline pipeline and ingest, mocked model tracing, stream/state behavior and presentation regressions |
| TypeScript `tsc --noEmit` | **Passed** | Static type checking |

The subsequent revision `e9fc5e3` added the pitch deck without changing application or test sources. Reproduction commands are `npm ci`, `npm test` and `npm run typecheck` in a compatible Node 24 environment.

These results are tied to the recorded revision. They are local regression and type checks, not a live-service evaluation, production deployment test or accuracy percentage. No engineering productivity multiplier, code-generation percentage or measured customer saving is claimed.

## Engineering approach

Our use of Codex combined repository context, isolated parallel work, executable feedback and human acceptance. This approach is consistent with OpenAI's published accounts of [harness engineering](https://openai.com/index/harness-engineering/) and [parallel worktrees in the Codex app](https://openai.com/index/introducing-the-codex-app/). The repository links and executed checks above provide the evidence for our implementation.
