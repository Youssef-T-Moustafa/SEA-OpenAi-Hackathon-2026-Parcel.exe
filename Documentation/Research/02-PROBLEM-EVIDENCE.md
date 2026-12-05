# Verified numbers, pitch evidence and calculations
Checked 5 December 2026. Working file 1 of 2; [Malaysia and cross-border rules](03-MALAYSIA-REGULATORY-CASE.md) is file 2. Each external fact below has an inspected primary source. Formulas have checked arithmetic and explicit definitions; their outputs depend on supplied inputs. No measured savings or prototype results are established here. Product scope belongs to the team.

## What is factual, and how to use it

**There are verified facts here:** the official statistics below and the values read from the supplied synthetic PDFs. Example inputs and proposed measurement definitions are identified separately.

| Evidence type | Use in the app | Use in the pitch |
|---|---|---|
| **Published fact** — official statistics below | Display as dated background context with source, period, units and preliminary/provisional label. Do not use as a shipment decision input. | Quote with those qualifiers. Trade value is not our revenue opportunity or evidence of customer demand. |
| **Fixture fact** — values inspected in the synthetic PDFs | Use as expected values for those specific fixtures. Extract values afresh from other documents. | Say “in our synthetic sample”; claiming the app detected them requires an actual run. |
| **Calculation definition** — financial, cost and evaluation formulas | Implement the stated units, input requirements and zero-denominator handling. Missing inputs stay missing; no silent defaults. | Explain the method. Claim a result only with recorded inputs and an executed measurement. |

The conditions below govern the calculations. They are not evidence that those conditions hold in a real business or shipment.

## Physical packages and parcels: verified 2026 evidence

**MCMC reports 3,458,900 international courier packages and parcels in January–March 2026.** This is a reported physical-item volume, separate from customs declarations. The source presents a single international category; it does **not** provide an inbound/outbound split [S126].

| Observed period | International packages/parcels | Domestic packages/parcels | International monthly average, calculated | Source |
|---|---:|---:|---:|---|
| July–September 2025 (Q3) | 5,039,500 | 387,075,100 | 1,679,833 | [MCMC Q4 2025][S125], p 9, previous-quarter values |
| October–December 2025 (Q4) | 3,553,100 | 434,791,300 | 1,184,367 | [MCMC Q4 2025][S125], p 9; also reproduced in S126 |
| January–March 2026 (Q1) | 3,458,900 | 452,804,300 | 1,152,967 | [MCMC Q1 2026][S126], p 9 |

**Reproduction:** the source unit is thousands (`'000`); multiply by 1,000. Monthly average = reported quarter total / 3, rounded to the nearest item. These averages are not separate observed January, February or March counts. Values retain the source's precision; conversion to whole items adds no precision. Both reports' p 11 says courier statistics cover all active courier licensees conducting courier activity and defines traffic periods by quarter. This table uses only packages/parcels, excluding the separately reported express-document and other-item categories. It is not all-mode international freight or a count of unique orders/customers.

**Ready-to-use slide:** “Malaysia's licensed couriers handled 3.46 million international packages and parcels in Q1 2026—about 1.15 million per month on average.” Footnote: MCMC, *Postal and Courier Facts & Figures, Q1 2026*, pp 9,11. This is a historical quarter, not full-year 2026 or a forecast.

**Which number to use:** use MCMC for physical international courier volume; use K1/K2 below for directional customs-document workload. Do not add the two series, turn the international category into inbound or outbound counts, or use the customs import/export ratio to manufacture a parcel split. Neither table establishes how many items need our app or have documentation errors. A nationwide physical-parcel inbound/outbound split remains unverified.

## Malaysia inbound and outbound declaration workload

**Published counts, independently checked in the original RMCD reports.** K1 is the import series and K2 the export series here. These are the reports' electronic customs-declaration counts across commodity groups, not unique physical shipments, parcels, orders, containers or AWBs. They do not establish coverage of all non-electronic or special procedures.

| Year | K1 imports | K2 exports | K1 + K2, calculated | K1/month, calculated | K2/month, calculated | Combined/month, calculated | Source |
|---|---:|---:|---:|---:|---:|---:|---|
| 2024 | 5,494,560 | 5,760,360 | 11,254,920 | 457,880 | 480,030 | 937,910 | [RMCD 2024 report][S123], printed p 272 / PDF page 273 |
| 2025 | 5,729,787 | 5,598,464 | 11,328,251 | 477,482 | 466,539 | 944,021 | [RMCD 2025 report][S124], printed p 224 / PDF page 226 |

Monthly averages = annual count / 12, rounded to the nearest whole declaration; they are not observed monthly counts. The 2024 K2 bar prints `5,760360`; the table normalizes the separator to 5,760,360. Both charts were rendered and visually inspected. The supplied volume brief's 2025 verification gap is now resolved by direct retrieval of the official PDF.

**Ready-to-use slide:** “Malaysia recorded 5.60 million electronic export declarations in 2025—about 467,000 per month on average.” Footnote: RMCD Annual Report 2025, p 224, electronic K2 series. Use “declarations,” not “parcels” or “customers.”

### Document-processing context: separate populations

| Published workflow measure | 2024 | 2025 | Source/location and interpretation |
|---|---:|---:|---|
| MyOGA K2 transactions, all statuses | 544,839 | 678,848 | S123 p 281 / PDF 282: **11 March–31 December**; S124 p 231 / PDF 233: **full year**. No like-for-like growth claim. |
| MyOGA K2 records in Approval status | 499,167 | 661,725 | Same tables; all-status totals also include Not Applicable and other statuses. |
| ATIGA e-Form D incoming / outgoing | 171,066 / 149,441 | 241,470 / 153,888 | S123 p 277 / PDF 278; S124 p 227 / PDF 229. Document exchanges. |
| ACDD incoming / outgoing | 236,133 / 1,833,533 | 191,162 / 1,766,706 | S123 p 277 / PDF 278; S124 p 228 / PDF 230. Document exchanges. |

Do not add these to K1/K2 or to each other as unique shipment volume. MyOGA status counts are not national documentation-error rates. The 2025 report also describes MyCIEDS as a document-management system integrated with SMK (p 231); the problem is not that Malaysian customs has no digital infrastructure.

**Separate K1 verification series:** S124 p 202 / PDF 204 reports 5,908,738 K1 records in 2025: 4,710,398 direct releases (79.72%), 1,196,727 document examinations (20.25%) and 1,613 physical inspections (0.03%). Components sum to the reported total. This population exceeds the electronic K1 chart by **178,951**; the inspected tables do not explain the reconciliation. Use the electronic series for the inbound/outbound table above. A document examination is not proof of an error, avoidable delay or addressable case, and these import rates cannot be applied to exports.

**Commercial use:** national workload is context, not TAM. Use a customer's actual eligible case count for economics; do not assume a market share, one declaration per case, minutes saved, wage or cash-realization rate. No comparable 2026 national declaration count or national hold-cost/error-rate estimate is established by this handoff.

## Malaysia, cross-border and ASEAN numbers

**Published facts:** verified against the cited publication/data version. Preserve each figure's period and publication status when copying it.

| Use | Verified figure and exact period | Source and location |
|---|---|---|
| Malaysia annual trade | **RM 3,061,950 million in goods trade in 2025**, +6.3% year on year. Rounded: **RM 3.06 trillion**. | [DOSM September 2026 bulletin][S47], released 19 October 2026, PDF p 13, Table I. |
| Malaysia–ASEAN trade | **RM 777.61 billion / 25.4% of Malaysia's trade in 2025**. Timor-Leste enters this series from November 2025. | [MITI 2025 trade release][S48], 20 January 2026, pp 5,16. |
| Regional trade | **ASEAN goods trade in 2025: US$4,370.5994 billion**, rounded **US$4.37 trillion**. Source labels these data **preliminary, as of 1 July 2026**; record updated 2 August 2026. | [ASEANstats dashboard data][S108], `trade_goods_total`, year 2025, unit US$ billion; footnote 6. |
| Latest Malaysia period | **RM 3,347,510.8 million in goods trade, January–October 2026**, +33.2%. Rounded **RM 3.35 trillion**. **Provisional**, ten months. | [MITI October 2026 release][S67], 20 November 2026, p 13 Table 1. |
| Air freight | **816,952 metric tonnes of international air cargo handled in Malaysia in 2024**. | [MOT Transportation Statistics 2024][S51], 2025 edition, PDF p 15/printed xv, Chart 7. |
| International e-commerce | **RM 138.0 billion of Malaysian establishments' international-market e-commerce income in 2024**, including services. | [DOSM establishment ICT/e-commerce release][S50], 30 June 2026, p 2. |

These measures count trade value, cargo weight or establishment income—not software revenue, shipment counts or documentation failures. Malaysia's trade is already part of ASEAN's aggregate: do not add them together. The e-commerce figure includes services and is not physical-parcel GMV.

The annual Malaysia total and ASEAN share use different publication vintages; retain each published figure rather than recalculating their ratio. ASEAN's newer dashboard revises its 2024 total to US$3,845.5334 billion; the older *Statistical Highlights 2025* published US$3,844.3 billion for 2024. Keep the new 2025 figure and its preliminary label together [S49, S108].

**Ready-to-use statement:** “Malaysia recorded about RM 3.06 trillion in goods trade in 2025. ASEANstats reports about US$4.37 trillion regionally for 2025, using preliminary data.” [S47, S108]

## Problem and competitor facts for the pitch

**Operational fact:** DHL's Malaysia guidance lists missing/incorrect information among hold causes, alongside inspections, compliance checks and unpaid duties/taxes [S04]. This supports the problem mechanism; it does not establish that paperwork causes most holds or a national average delay/cost.

**Verified vendor advertising, not independently measured performance:** all pages below were inspected on 5 December 2026. Preserve roadmap labels. Do not infer Malaysian availability, absence of a capability, superiority or customer outcomes from these pages.

| Vendor | What its own page advertises |
|---|---|
| CargoWise | Smart Auto Request Agent automatically requests missing information by party. Document Validation, Readiness and Workflow Execution & Reasoning agents are listed under “Coming soon.” [S20] |
| KlearNow | Document capture, HS/value/document checks and shared resolution tasks with brokers and suppliers. [S30] |
| Descartes CustomsInfo | AI classification, pre-submission customs-data validation and compliance workflows. [S22] |
| Raft | Stakeholder routing, SOP context and cross-document/regulatory audit with broker control. [S63, S64] |
| Flexport | Historical audit and business-rule checks before entry finalization. [S65] |
| Shipsy | Trade-document generation/management and multimodal handoff coordination. [S66] |

**Pitch guidance:** demonstrate the team's actual evidence-based correction/replanning and human handoff. Do not claim “others only flag,” “first/only,” “Flexport only audits after filing,” or a proven commercial advantage. Show actual run metrics for accuracy, latency and cost; source research does not validate runtime results, confidence calibration or saved customs time.

## Calculations the team can use

### Document arithmetic

**Fixture facts + derived arithmetic.** Every numeric input in this table comes from the supplied synthetic packet. These values are not defaults for live shipments.

| Calculation | Reproduced result from the supplied synthetic PDFs |
|---|---|
| Invoice goods value | 100 units × USD 25/unit = **USD 2,500** |
| Invoice total | USD 2,500 + USD 210 freight + USD 15 insurance = **USD 2,725** |
| Packing quantity | 10 cartons × 10 units/carton = **100 units** |
| Dimensional weight using the fixture's divisor | 10 × 60 cm × 45 cm × 40 cm / 6,000 cm³/kg = **180 kg** |
| Revised gross-weight discrepancy | AWB 150 kg − revised packing list 125 kg = **25 kg** |

Provenance: supplied archive SHA256 `64d4cea92ba10572e5830ecfa05854a3a33eb1d1d6ccb6abf64d10ab5d273e5b`. **App condition:** use 6,000 cm³/kg only for this fixture or when the applicable carrier/service rule establishes that divisor; use the actual package count and dimensions. The divisor is not a universal airline rule. Invoice total and legally determined customs value are separate quantities. **Pitch wording:** “The sample's documented dimensions and divisor reproduce 180 kg dimensional weight.”

### Measured effort and cash impact

**Calculation definitions; no measured business outcome supplied.** Use observed values from the same cases, staff role and completed outcome:

```text
Net human hours released = Σ(manual active minutes − assisted active minutes) / 60
Capacity value (MYR) = net hours released × documented loaded MYR/hour

Net cash benefit = documented cash expenditure avoided − incremental cash costs
Year-1 net cash = Σ(months 1…12 net cash benefit) − one-time setup cost
Year-1 cash ROI (ratio) = year-1 net cash / (setup cost + Σ incremental cash costs)
Year-1 cash ROI (%) = ratio × 100
```

Assisted time includes review, corrections and rework. A shorter model response is not a measured reduction in human work. Capacity value is not automatically cash saved; cash benefit requires evidence of avoided expenditure. Do not add the two.

**Inputs required:** paired active-time records, documented loaded hourly cost, evidence of avoided cash expenditure, incremental costs and setup cost, with currency and period. None is populated by this reference. Include each cost once; do not count setup again in monthly incremental costs. A one-month observation extrapolated over a year is a labelled scenario, not an observed year-1 result.

**Conditional payback calculation:** setup cost / positive monthly net cash benefit, in months, assumes non-negative setup cost, constant monthly net benefit and excludes discounting. Otherwise use cumulative monthly cash flows. A positive setup cost has no finite payback with non-positive constant monthly benefit; zero setup cost means no setup outlay to recover. ROI with a zero cost denominator is **N/A**.

**Conditional operating break-even calculation:** for constant per-processed-case cash contribution `m` (cash avoided minus variable costs), fixed monthly cash cost `F`, and processed fraction `a`, total cases/month = `ceil(F / (a × m))`. Required domain: `0 < a ≤ 1`, `m > 0`, `F ≥ 0`, consistent currency and month; fixed costs stay constant over the modelled range. This excludes recovery of one-time setup cost. Supply measured inputs for an evidence-based result; assumed inputs produce a labelled scenario. Invalid/missing inputs produce **N/A**, not a fabricated threshold. No volume forecast is supplied.

### AI usage cost

**Calculation definition; no service price or measured spend supplied.**

```text
USD cost = Σ[(uncached input tokens × input USD/million
            + cached input tokens × cached USD/million
            + output tokens × output USD/million) / 1,000,000
            + other billable tool/storage charges]
MYR cost = USD cost × documented MYR per USD
```

Use mutually exclusive token categories and the selected service's applicable price and billing date. Include billable usage from failed calls and retries. Match any other billable units to that service's rate card; a provider using a different billing basis needs its corresponding calculation. **Inputs required:** actual usage records, applicable rates, other charges and documented billing FX. Estimated usage produces an estimate; measured usage multiplied by list prices is a calculated usage cost, not necessarily the final invoice after taxes, credits or discounts. Billing FX and customs FX are different bases. No fixed token price, wage or exchange rate is asserted in this reference.

### Evaluation definitions

**Proposed project measurement definitions, not official regulatory standards or measured performance.** Use adjudicated expected outcomes and actual run outputs. Freeze the case set, scoring/matching rules and unit of counting before comparing runs; READY/BLOCK/REVIEW are project labels, not customs decisions.

| Metric | Exact numerator / denominator |
|---|---|
| Extraction correctness | Correct adjudicated fields / all adjudicated target fields |
| Discrepancy precision | True discrepancies detected / all discrepancies flagged |
| Discrepancy recall | True discrepancies detected / all adjudicated true discrepancies |
| False readiness rate | Incorrect READY decisions / all cases adjudicated BLOCK or REVIEW |
| Unsafe share of READY | Incorrect READY decisions / all predicted READY decisions |
| False escalation rate | Unnecessary escalations / all cases adjudicated not requiring escalation |
| New-error detection | New discrepancies detected after revision / all adjudicated new discrepancies |

Count discrepancy findings by the agreed unique-cause rule and readiness/escalation outcomes by case; show raw counts alongside percentages. Zero denominators are **N/A**. Use the actual adjudicated BLOCK + REVIEW count as the false-readiness denominator. Proposed test-set counts from the incoming model reports are excluded; they are not executed results.

The [source index](SOURCES.md) provides the inspected locations and provenance. Raw model reports, unverified historical volume rows and hypothetical savings forecasts are excluded from this published research package. The supplied kettle PDFs are a separate fixture set from the developer-generated S1–S13 documents in `public/samples/`; their findings do not certify those newer files.

[S47]: https://storage.dosm.gov.my/trade/trade_2026-09_headline_en.pdf
[S48]: https://www.miti.gov.my/miti/resources/Media%20Release/Press_Release_Trade_Performance_2025.pdf
[S49]: https://www.aseanstats.org/wp-content/uploads/2025/11/ASH2025v251112.pdf
[S50]: https://www.dosm.gov.my/site/downloadrelease?admin_view=&id=usage-of-ict-and-e-commerce-by-establishment2025&lang=English
[S51]: https://www.mot.gov.my/en/Statistik%20Tahunan%20Pengangkutan/Transport%20Statistics%20Malaysia%202024.pdf
[S67]: https://www.miti.gov.my/miti/resources/Media%20Release/Press_Release_Trade_Performance_Oct2026.pdf
[S108]: https://data.aseanstats.org/internal/kpi-chart-data
[S123]: https://www.customs.gov.my/images/penerbitan/laporan-tahunan-kastam-2024-new.pdf
[S124]: https://www.customs.gov.my/images/penerbitan/laporan-tahunan-JKDM-2025.pdf
[S125]: https://www.mcmc.gov.my/skmmgovmy/media/General/pdf2/MCMC-4Q2025-Postal-Eng.pdf
[S126]: https://www.mcmc.gov.my/skmmgovmy/media/General/pdf2/MCMC-1Q2026-Postal-Eng.pdf
[S04]: https://www.dhl.com/my-en/home/express/shipping-and-tracking/customs/customs-clearance.html
[S20]: https://www.cargowise.com/ai/
[S22]: https://www.customsinfo.com/customs-compliance-software/
[S30]: https://klearnow.ai/trade-compliance/
[S63]: https://raft.ai/customs
[S64]: https://raft.ai/customs-automation
[S65]: https://www.flexport.com/technology/customs-suite/
[S66]: https://www.shipsy.ai/international-logistics
