# Parcel.exe: Project context

**Sea × OpenAI Regional Codex Hackathon, Malaysia · 5 December 2026**

Parcel.exe is a carrier-neutral shipment compliance copilot for freight forwarders and shippers. It connects document screening, correction requests and rechecking in one visible workflow.

## 1. Start here

| Reference | Purpose |
|---|---|
| [Project write-up](PROJECT-WRITE-UP.md) | Submission text covering the problem, solution, build directions and Codex workflow |
| [Use of Codex](USE-OF-CODEX.md) | Implementation, review, correction and test evidence |
| [Backend contract](Backend.md) | API routes, event shapes and runtime metrics |
| [Impact analysis](Research/IMPACT-ANALYSIS.md) | Conditional economics and recorded model-token costs |
| [Numbers and calculations](Research/02-PROBLEM-EVIDENCE.md) | Reported volumes, source periods and calculation definitions |
| [Malaysia and cross-border rules](Research/03-MALAYSIA-REGULATORY-CASE.md) | Regulatory conditions and synthetic scenario guidance |
| [Source index](Research/SOURCES.md) | Source locations, exclusions and verification records |

Current code and shared schemas govern implementation. Research governs the cited external claims, with its conditions and verification dates intact. Neither synthetic fixtures nor source research establish live accuracy, customer savings or official customs clearance.

## 2. Team and ownership

| Person | Responsibility |
|---|---|
| Youssef | Backend, agents, API contracts, deployment and final integration |
| Yasith | Frontend, design system, motion and user experience |
| Yap | Pitch, presentation and submission |
| Hasan | Domain research, source verification and impact analysis |

Parallel work uses shared contracts and isolated worktrees. Integration preserves other contributors' changes. Secrets belong in local or deployment environment variables; customer records and employer-internal material do not belong in this public repository.

## 3. Product and workflow

**Primary user:** the forwarder's coordinator, who needs to see the issue, supporting details and next action. **Shipper view:** a focused link for clarification and corrected-document upload.

The main input is a bundle of invoices, packing lists and shipping labels or air waybills. The Documents agent extracts fields and identifies discrepancies. Screening combines classification, compliance and valuation checks, then returns one of three internal outcomes:

| Outcome | Meaning |
|---|---|
| `CLEAR_FAST` | Supported internal screening checks passed; not an official customs release |
| `HOLD` | A fixable information or document issue requires shipper action |
| `ESCALATE` | The case requires human judgment |

Corrected documents trigger a new screening run. An incomplete correction keeps the case awaiting documents. Deterministic rules constrain model routing; thresholds are prototype policy choices, not legally mandated or statistically calibrated guarantees.

**Build directions:** Autonomous & Adaptive AI and Deep Domain AI. The application responds to revised evidence within a defined logistics workflow. The current pipeline is explicitly orchestrated TypeScript, not an unrestricted model-generated plan.

## 4. Architecture and contracts

| Area | Current reference |
|---|---|
| Framework and dependencies | Next.js, React, TypeScript, Tailwind CSS, OpenAI SDK, Zod and Vitest; [package.json](../package.json) |
| Shared types and validation | [lib/schemas.ts](../lib/schemas.ts) |
| Document intake | [lib/ingest.ts](../lib/ingest.ts), [Documents agent](../lib/agents/documents.ts) |
| Pipeline | [lib/pipeline.ts](../lib/pipeline.ts) |
| Policy and routing | [lib/policy.ts](../lib/policy.ts), [lib/decide.ts](../lib/decide.ts) |
| Model configuration | [lib/models.ts](../lib/models.ts); environment overrides select the configured models |
| Reference data | [lib/data.ts](../lib/data.ts), curated JSON in `data/` |
| Shipper correction | [lib/voice/agent.ts](../lib/voice/agent.ts), [document endpoint](../app/api/voice/documents/route.ts) |
| Operations console | [components/console.tsx](../components/console.tsx), [flow state](../components/flow-state.ts) |

Intake runs first. Classifier and the model-based compliance screen start together; code-based compliance and valuation depend on a trusted classification. Routing follows the combined checks, with explanation generation where needed. Document ingestion adds extraction before this pipeline.

The Router uses the Decisions API with a Responses structured-output fallback and a rules-only fallback. The frontend receives server-sent events. An early `decision` event is not proof that the full run completed; the terminal `result` or `error` event determines completion.

The selected deployment platform is Vercel, with `Prod` as the integration branch. Deployment configuration and submission-portal acceptance are operational checks, not conclusions from local tests. Public reference data is stored in the repository; contact state is process-memory, not durable production storage.

## 5. Interface and demo data

The operations console is the accepted interface direction. Shipment movement, parallel agent activity, holds, escalations and failures follow execution state. Shipment detail exposes documents and traces. The work log reports recorded processing and usage; it does not present assumed staff savings as measured performance.

The earlier dark workbench, decorative globe and photo-first mockups were superseded by the operations console and document-first workflow.

[Sample definitions](../data/samples.json) and `public/samples/` contain synthetic S1–S13 cases. [Research scenario guidance](Research/03-MALAYSIA-REGULATORY-CASE.md#the-teams-sample-categories-verified-distinctions) supplies the relevant domain distinctions. Expected fixture decisions are test inputs, not regulatory rulings or real-world outcome rates. Price bands remain illustrative.

Replay, offline and live execution are distinct modes. A cached run or seeded fallback must retain its mode label. Arbitrary document extraction needs model access; bundled cases support offline development.

## 6. Verification and boundaries

The [engineering evidence](USE-OF-CODEX.md#executed-verification) records 45 passing local tests across six files and a passing TypeScript check on 5 December 2026. It identifies the checked code revision and test scope. These are regression checks, not a live-model accuracy percentage or production acceptance.

The following limits remain material:

- Curated rules and tariff rows do not provide complete national or global regulatory coverage.
- No customs filing, official clearance, carrier-system acceptance or production authorization audit is established by the prototype.
- Regulatory research does not authenticate shipment permits or certify all runtime data rows.
- Model-token estimates omit some billing metadata and other operating costs; customer savings and active staff time remain unmeasured.
- `savedMs` describes overlap in timed agent spans, not measured staff time saved or a controlled serial-versus-parallel benchmark.
- Contact state does not provide durable crash recovery. Comprehensive prompt-injection resistance is not established by the local suite.

## 7. Submission materials

The [project write-up](PROJECT-WRITE-UP.md) contains **1,477 characters including paragraph breaks**, within the team's 1,500-character submission limit. It is the canonical submission copy.

The [pitch deck](../Pitching%20Deck/parcel-exe-pitch.pdf), [Codex evidence](USE-OF-CODEX.md) and [impact analysis](Research/IMPACT-ANALYSIS.md) support the submission. The team uses a six-minute pitch followed by two minutes of Q&A. Submission and deployment ownership remain with Yap and Youssef respectively.

## 8. Decision record

| Date / sequence | Decision | Owner / rationale |
|---|---|---|
| 5 December, initial scope | General logistics and customs, with Malaysia as the worked example | Team; concrete domain scope |
| 5 December, architecture | Next.js on Vercel, repository JSON reference data, shared schemas | Youssef; limited infrastructure and independent frontend/backend work |
| 5 December, routing | Deterministic constraints, Decisions API, Responses fallback | Youssef; bounded model authority and fallback behavior |
| 5 December, document intake | Invoices, packing lists and shipping labels are the main workflow input | Youssef; matches the paperwork correction problem |
| 5 December, UI revision | Operations console supersedes the earlier workbench design | Youssef; visible execution and exception handling |
| 5 December, research | Publish source-backed volumes and conditional regulatory guidance | Hasan; preserve periods, units and applicability |
| 5 December, impact audit | Include recorded clarification rounds and cache-write sensitivity; compare provider-specific fees | Hasan; no invented customer savings or national preventable-hold rate |
| 5 December, submission cleanup | Retain implementation links and substantive evidence; remove superseded planning tasks and duplicate contract sketches | Documentation-only cleanup; application behavior unchanged |

## 9. Research and background sources

The [research source index](Research/SOURCES.md) is authoritative for the supported research claims and inspected locations. The additional links below preserve background provenance; historical tutorials and another country's event page do not establish the current implementation or Malaysia-specific event rules.

- Published research and inspected locations: [Research/SOURCES.md](Research/SOURCES.md).
- Impact rates: https://developers.openai.com/api/docs/models/gpt-6-luna ; https://developers.openai.com/api/docs/guides/decisions ; https://developers.openai.com/api/docs/guides/prompt-caching
- Carrier fee benchmark (2026, pp13/22): https://mydhl.express.dhl/content/dam/downloads/my/en/rate-guide/service_and_rate_guide_my_en_2026.pdf.coredownload.pdf ; reference FX: https://data.bnm.gov.my/dashboards/exchange-rates
- RMCD monthly-service tables, 2024: https://www.customs.gov.my/images/01-utama/statistik/sspo24-new.pdf ; 2025: https://www.customs.gov.my/images/01-utama/statistik/Statistik-PO-2025-Disember-2025.pdf ; Jan–Oct 2026: https://www.customs.gov.my/images/01-utama/statistik/2026/Oktober_2026_Statistik.pdf
- MCMC quarterly parcel releases (current linked edition Q2 2026): https://www.mcmc.gov.my/en/resources/statistics/postal-courier-pocket-book-of-statistics ; 2024 annual parcel table, printed p 269: https://www.mcmc.gov.my/skmmgovmy/media/General/pdf2/MCMC-IPR-2024_V-241025-2.pdf#page=271
- RMCD Annual Report 2025, electronic K1/K2 p 224: https://www.customs.gov.my/images/penerbitan/laporan-tahunan-JKDM-2025.pdf#page=226
- Current ordinary-duty order, P.U.(A)384/2025: https://www.customs.gov.my/images/06-prosedur/perintah-kastam/perintah/PUA_384.pdf
- DHL Malaysia hold causes: https://www.dhl.com/my-en/home/express/shipping-and-tracking/customs/customs-clearance.html

- Sea x OpenAI Regional Codex Hackathon (Malaysia): https://luma.com/rugks7th
- Hackathon background (Vietnam edition; not evidence of Malaysia-specific rules): https://codexhackathon.sea.com/
- WCO, What is the Harmonized System: https://www.wcoomd.org/en/topics/nomenclature/overview/what-is-the-harmonized-system
- EU Access2Markets, HS structure: https://trade.ec.europa.eu/access-to-markets/pl/content/harmonised-system-0
- trade.gov, HS codes overview: https://www.trade.gov/feature-article/overview-harmonized-system-codes
- DHL Malaysia, HS code basics / RMCD: https://www.dhl.com/discover/en-my/logistics-advice/import-export-advice/understanding-hs-codes-clearance
- DHL Malaysia FAQ (8-digit): https://dhl.com/discover/en-my/faq/customs/hs-code
- DHL Malaysia HS code (10-digit, AHTN): https://www.dhl.com/discover/en-my/business/getting-to-market/unanswered-questions-about-hs-code-for-malaysia
- Thomson Reuters, Malaysia tariff schedules (HS 2022 adoption): https://www.thomsonreuters.com/en-us/help/onesource-global-trade/content/world-customs-organization-tariff-updates/wco-changes-of-malaysia.html
- MATRADE tariff code references (HS vs AHTN, JKDM HS Explorer): https://www.matrade.gov.my/export-to-the-world/getting-started-page/tariff-code-references
- ClearTax, Malaysia HS structure and coffee example: https://www.cleartax.com/my/en/hs-code-malaysia
- FedEx, why customs hold shipments: https://www.fedex.com/en-ch/shipping-channel/customs-clearance/why-can-customs-hold-shipments.html
- ShipStation, customs delays (descriptions, HS codes): https://www.shipstation.com/blog/customs-delays-holiday-shipping/
- DHL, customs clearance delays: https://www.dhl.com/discover/en-ro/ship-with-dhl/import-with-dhl/customs-clearance-and-restrictions
- DHL LOT glossary (background only; error-rate claim excluded): https://lot.dhl.com/glossary/hs-code/
- OpenAI Decisions API, overview/tutorial (public beta, `/v1/decisions`, choices/score, image input): https://www.analyticsvidhya.com/blog/2026/10/openai-decisions-api/
- OpenAI Decisions API tutorial: https://www.datacamp.com/tutorial/open-ai-decisions-api-tutorial
- Historical Decisions API commentary (implementation uses SDK types): https://www.eesel.ai/blog/openai-decisions-api
- OpenAI, ChatGPT Sites help (not used; kept for the submission flag): https://help.openai.com/en/articles/20001339-creating-and-managing-chatgpt-sites
