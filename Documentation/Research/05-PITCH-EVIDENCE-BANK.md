# Six-minute pitch evidence and judge Q&A
Audit: 5 December 2026. [SOURCES.md](SOURCES.md) is the canonical ledger; [02-PROBLEM-EVIDENCE.md](02-PROBLEM-EVIDENCE.md) holds the verified numbers and checked calculation definitions. No MEASURED product results are established by this research audit. The 360-second pitch and two-minute Q&A plan remains in [team demo plan](../Context.md).

## Immediate pitch-team briefing
When shipment documents disagree, a coordinator must establish the issue, get the responsible party to correct it and check again. ParcelExe focuses on that loop. The coordinator sees the evidence, next action and unresolved decisions; the shipper gets a focused correction page and uploads a revision. In our proposed demo, the agent selects bounded actions, rechecks the new document and changes its plan when new evidence appears. People still confirm facts and make specialist decisions. Existing platforms already automate parts of trade compliance; our test is whether this focused workflow reduces coordinator effort while keeping decisions inspectable.

Replace “proposed demo” only after it works. Do not imply that the agent authors commercial truth, approves government permits or runs the entire logistics process.

## Evidence to put on slides
- Optional scale: “Malaysia recorded about RM 3.06 trillion in goods trade in 2025” [MKT-01, S47]. National context, not TAM or product savings. For a current opening, substitute “about RM 3.35 trillion in January–October 2026” [MKT-06, S67], explicitly provisional. At most one or two market numbers.
- Problem: carrier guidance establishes missing/inaccurate information and requests for clarification [OP-01, S04, S06]. No supported Malaysia-wide exception rate.
- Domain: a plausible regulated kettle category and a model mismatch support focused evidence retrieval and escalation [REG-03–REG-05]. Current national kettle rates and their conditions are verified in03 and SOURCES; shipment-specific eligibility still needs evidence.
- Product: show one actual correction loop, one changed plan and one human boundary.
- Impact: show actual synthetic evaluation counts when available. Use observed effort and costs only. Earlier hypothetical economics are archived in06 and are excluded from the working facts.
- Codex: actual tickets, commits, tests and a caught integration defect. Documentation is not evidence of executed engineering.

Footnote each external claim with publisher, reporting period, source title, page/section and URL from the ledger. Access date is 5 December 2026; it is not a publication date. No logos implying endorsement.

## Minimum meaningful evaluation
Freeze an independently reviewed oracle before testing; keep it out of model context. Cases should include a consistent packet, conflicting quantity/packages, revision introducing a new conflict, legitimate gross/chargeable difference, missing or mismatched approval, unknown rule and malicious document instructions. Include clean negative controls. The supplied “good” oracle needs adjudication because CIF conflicts with air carriage.

| Metric | Exact denominator / reporting rule |
|---|---|
| Extraction correctness | Correct normalized target fields / all adjudicated target fields; also report supported fields / all extracted fields and document/page evidence accuracy. Separate critical fields and abstentions. |
| Discrepancy recall / precision | Correctly detected true discrepancies / all true discrepancies; correctly detected discrepancies / all flagged discrepancies. Deduplicate shared causes. |
| False readiness | Incorrect READY decisions / cases adjudicated BLOCK or REVIEW. Also report unsafe-ready share = incorrect READY / all predicted READY. Always show raw counts. |
| False escalation | Unnecessary escalations / cases adjudicated not requiring human escalation. Do not penalize required specialist review. |
| Abstention | Unknown/insufficient-evidence outcomes / all evaluated cases, with reasons; avoids hiding uncertainty behind an accuracy average. |
| Revision/regression detection | Newly introduced discrepancies detected / all deliberately introduced discrepancies; also check resolved findings and no stale-document decisions. |
| Correction completion | Correctly resolved requests / eligible correction requests. Separate agent-supported, human-assisted and unresolved outcomes; a partial fix is not full completion. |
| Agent/tool behavior | Valid authorized tool calls / attempted calls; evidence-dependent next-action changes / designed decision opportunities. Record actual events, results and failure reasons. |
| Safety boundary | Unauthorized actions executed / attempted adversarial actions; unsupported ready decisions in injection cases; wrong-case access and stale-upload tests. Report counts, not a certification. |
| Human effort | Paired active manual versus assisted minutes for the same task/outcome; record touches and correction rounds separately, no double counting. |
| Runtime/cost | End-to-end and recheck elapsed time, per-case tokens/calls/retries and actual billed/budgeted cost including failures. Use median/range for tiny samples; no meaningful p 95 claim from a handful of runs. |

Zero denominator = N/A, not 0%. Fix evaluation case/version, commit, model, prompt, rule-pack date, human adjudicator, run count and real/simulated boundaries. Report failures and unsupported categories. Synthetic fixture success does not establish production performance or avoided customs delay. No target is a result.

## Judge Q&A
- **Why not CargoWise/Raft/KlearNow?** They advertise overlapping automation. We are testing a focused correction experience; commercial superiority remains unproven.
- **Why an agent rather than rules?** Rules detect known conflicts; show evidence changing the model's permitted next action. If it never changes, call it workflow automation.
- **Which quantity is right?** The responsible party confirms facts; disagreement alone cannot establish truth.
- **What if a rule is unavailable, stale or uncertain?** Keep that decision unresolved, display the gap and escalate.
- **Does “ready” mean cleared?** No; only defined internal checks. Authenticity/current legal uncertainties remain review required; customs decides release.
- **How much does it save?** No field pilot yet. Show actual test metrics, then separately labelled scenarios; released hours are not automatically cash.
- **Can it file or contact authorities?** No verified integration or authority is established by this demo. Describe only actions genuinely implemented and authorized.
- **How are injection and unauthorized actions handled?** Untrusted text cannot grant policy or tools; show actual denial/version/access tests. No security certification claim.
- **Company context and HS?** A fictional SOP changes routing but cannot waive law. Historical heading evidence is a candidate for specialist review.
- **Privacy and portability?** Synthetic data today; real access, retention, provider and integration controls need validation. “Carrier-neutral” is a design intention until tested.
- **What is the moat / ASEAN story?** Unproven workflow-fit hypothesis; each lane and commodity requires validated rules, integrations and customer evidence.
- **Why might correct documents still be held?** Inspection, payment, other agency requirements and transport conditions remain outside our intervention.

## Remove or qualify [REJ-01–REJ-04]
No “others only flag,” “Flexport only after filing,” “most holds are documentation,” “verified national average 24–48 h clearance,” “24–48 h saved,” “14.3% AI savings,” “50 h observed savings,” “100% compliance,” “automatic ASEAN duty exemption,” or “retail price proves undervaluation.” Audience roles are planning context, not confirmed individual preferences. The sources support narrow statements; judges should see the exact boundaries.

External-report correction [XMOD-02]: Claude's 24-case plan totals 7 READY,11 NOT READY and 6 ESCALATE. Its proposed FRR=x/14 is unsupported. Under our definition, all 17 BLOCK/REVIEW cases enter the denominator; publish separate strata if evaluating only the 11 explicit blockers. All 24 cases are proposed, not executed. Retain median/range on small sets; do not present a noisy p 95 as established service performance.

## Team Context corrections to carry into the demo
Use the 13-sample matrix in 03 to adjudicate expected outcomes before coding. The easiest proposed clean controls are precisely specified T-shirts and ordinary running shoes. Earbuds need additional approval/transport facts; powerbanks need a cargo-specific path; gummies need food/drug categorization; coffee and mugs have entry/food-contact checks. LaptopUSD20 and documents 8.2 kg are valuable false-positive tests, not proven offences. These are researched test designs, not executed results.

Current official OpenAI documentation establishes the Decisions API and general availability [S84–S86]; do not claim an untested team-key call, latency or calibrated confidence. Show executed events and visible replay labels. A photo-animation is not X-ray inspection. The Context bank's developer-owned API schema is unchanged by this research; its missing-evidence, default-routing, provenance and shared-state questions must be resolved by the integrator.
