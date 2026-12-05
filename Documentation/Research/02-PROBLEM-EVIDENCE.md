# Verified numbers and calculation reference
Checked 5 December 2026. Working file 1 of 2; [Malaysia and cross-border rules](03-MALAYSIA-REGULATORY-CASE.md) is file 2. Each external fact below has an inspected primary source. Formulas have checked arithmetic and explicit definitions; their outputs depend on supplied inputs. No measured savings or prototype results are established here. Product scope belongs to the team.

## What is factual, and how to use it

**There are verified facts here:** the official statistics below and the values read from the supplied synthetic PDFs. Example inputs and proposed measurement definitions are identified separately.

| Evidence type | Use in the app | Use in the pitch |
|---|---|---|
| **Published fact** — the six official statistics below | Display as dated background context with source, period, units and preliminary/provisional label. Do not use as a shipment decision input. | Quote with those qualifiers. Trade value is not our revenue opportunity or evidence of customer demand. |
| **Fixture fact** — values inspected in the synthetic PDFs | Use as expected values for those specific fixtures. Extract values afresh from other documents. | Say “in our synthetic sample”; claiming the app detected them requires an actual run. |
| **Calculation definition** — financial, cost and evaluation formulas | Implement the stated units, input requirements and zero-denominator handling. Missing inputs stay missing; no silent defaults. | Explain the method. Claim a result only with recorded inputs and an executed measurement. |
| **Illustrative input** — proposed 24-case split below | A labelled example for checking denominator logic; not an existing evaluated dataset. | Do not report it as completed testing. |

The conditions below govern the calculations. They are not evidence that those conditions hold in a real business or shipment.

## Malaysia, cross-border and ASEAN numbers

**Published facts:** verified against the cited publication/data version. Preserve each figure's period and publication status when copying it.

| Use | Verified figure and exact period | Source and location |
|---|---|---|
| Malaysia annual trade | **RM 3,061,950 million in goods trade in 2025**, +6.3% year on year. Rounded: **RM 3.06 trillion**. | [DOSM September 2026 bulletin][S47], released 19 October 2026, PDF p 13, Table I. MKT-01. |
| Malaysia–ASEAN trade | **RM 777.61 billion / 25.4% of Malaysia's trade in 2025**. Timor-Leste enters this series from November 2025. | [MITI 2025 trade release][S48], 20 January 2026, pp 5,16. MKT-02. |
| Regional trade | **ASEAN goods trade in 2025: US$4,370.5994 billion**, rounded **US$4.37 trillion**. Source labels these data **preliminary, as of 1 July 2026**; record updated 2 August 2026. | [ASEANstats dashboard data][S108], `trade_goods_total`, year 2025, unit US$ billion; footnote 6. XMOD-03, now verified. |
| Latest Malaysia period | **RM 3,347,510.8 million in goods trade, January–October 2026**, +33.2%. Rounded **RM 3.35 trillion**. **Provisional**, ten months. | [MITI October 2026 release][S67], 20 November 2026, p 13 Table 1. MKT-06. |
| Air freight | **816,952 metric tonnes of international air cargo handled in Malaysia in 2024**. | [MOT Transportation Statistics 2024][S51], 2025 edition, PDF p 15/printed xv, Chart 7. MKT-04. |
| International e-commerce | **RM 138.0 billion of Malaysian establishments' international-market e-commerce income in 2024**, including services. | [DOSM establishment ICT/e-commerce release][S50], 30 June 2026, p 2. MKT-05. |

These measures count trade value, cargo weight or establishment income—not software revenue, shipment counts or documentation failures. Malaysia's trade is already part of ASEAN's aggregate: do not add them together. The e-commerce figure includes services and is not physical-parcel GMV.

The annual Malaysia total and ASEAN share use different publication vintages; retain each published figure rather than recalculating their ratio. ASEAN's newer dashboard revises its 2024 total to US$3,845.5334 billion; the older *Statistical Highlights 2025* published US$3,844.3 billion for 2024. Keep the new 2025 figure and its preliminary label together [S49, S108].

**Ready-to-use statement:** “Malaysia recorded about RM 3.06 trillion in goods trade in 2025. ASEANstats reports about US$4.37 trillion regionally for 2025, using preliminary data.” [S47, S108]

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

Provenance: supplied archive SHA256 `64d4cea92ba10572e5830ecfa05854a3a33eb1d1d6ccb6abf64d10ab5d273e5b`; SAMPLE-01–04. **App condition:** use 6,000 cm³/kg only for this fixture or when the applicable carrier/service rule establishes that divisor; use the actual package count and dimensions. The divisor is not a universal airline rule. Invoice total and legally determined customs value are separate quantities. **Pitch wording:** “The sample's documented dimensions and divisor reproduce 180 kg dimensional weight.”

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

Count discrepancy findings by the agreed unique-cause rule and readiness/escalation outcomes by case; show raw counts alongside percentages. Zero denominators are **N/A**. **Illustrative inputs from a report proposal:** 7 READY + 11 BLOCK + 6 REVIEW = 24 cases, giving a false-readiness denominator of **17**, not 14. These counts are not an executed evaluation or proof that the dataset exists. Replace them with the actual adjudicated counts before reporting results.

The prior economic scenarios and report reconciliation are retained in [the audit archive](06-RESEARCH-GAPS.md#archived-working-model-and-scenario-designs). Their hypothetical inputs are excluded from this working reference. Claim-level provenance remains in [SOURCES.md](SOURCES.md).

[S47]: https://storage.dosm.gov.my/trade/trade_2026-09_headline_en.pdf
[S48]: https://www.miti.gov.my/miti/resources/Media%20Release/Press_Release_Trade_Performance_2025.pdf
[S49]: https://www.aseanstats.org/wp-content/uploads/2025/11/ASH2025v251112.pdf
[S50]: https://www.dosm.gov.my/site/downloadrelease?admin_view=&id=usage-of-ict-and-e-commerce-by-establishment2025&lang=English
[S51]: https://www.mot.gov.my/en/Statistik%20Tahunan%20Pengangkutan/Transport%20Statistics%20Malaysia%202024.pdf
[S67]: https://www.miti.gov.my/miti/resources/Media%20Release/Press_Release_Trade_Performance_Oct2026.pdf
[S108]: https://data.aseanstats.org/internal/kpi-chart-data
