# Verified numbers and calculation reference
Checked 5 December 2026. Working file 1 of 2; [Malaysia and cross-border rules](03-MALAYSIA-REGULATORY-CASE.md) is file 2. Each external fact below has an inspected primary source. Formulas are checked identities with defined inputs; no assumed savings or prototype results are presented. Product scope belongs to the team.

## Malaysia, cross-border and ASEAN numbers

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

| Calculation | Reproduced result from the supplied synthetic PDFs |
|---|---|
| Invoice goods value | 100 units × USD 25/unit = **USD 2,500** |
| Invoice total | USD 2,500 + USD 210 freight + USD 15 insurance = **USD 2,725** |
| Packing quantity | 10 cartons × 10 units/carton = **100 units** |
| Dimensional weight using the fixture's divisor | 10 × 60 cm × 45 cm × 40 cm / 6,000 cm³/kg = **180 kg** |
| Revised gross-weight discrepancy | AWB 150 kg − revised packing list 125 kg = **25 kg** |

Provenance: supplied archive SHA256 `64d4cea92ba10572e5830ecfa05854a3a33eb1d1d6ccb6abf64d10ab5d273e5b`; SAMPLE-01–04. The divisor is fixture-specific, not a universal airline rule. Invoice total and legally determined customs value are separate quantities.

### Measured effort and cash impact

Use observed values from the same cases, staff role and completed outcome:

```text
Net human hours released = Σ(manual active minutes − assisted active minutes) / 60
Capacity value (MYR) = net hours released × documented loaded MYR/hour

Net cash benefit = documented cash expenditure avoided − incremental cash costs
Year-1 net cash = Σ(months 1…12 net cash benefit) − one-time setup cost
Year-1 cash ROI = year-1 net cash / (setup cost + Σ incremental cash costs)
```

Assisted time includes review, corrections and rework. A shorter model response is not a measured reduction in human work. Capacity value is not automatically cash saved; cash benefit requires evidence of avoided expenditure. Do not add the two.

For constant monthly values, payback = setup cost / positive monthly net cash benefit. Otherwise use cumulative monthly cash flows. ROI with a zero cost denominator is undefined.

For a measured constant per-case cash contribution `m` (cash avoided minus variable costs), fixed monthly cash cost `F`, and processed fraction `a`: operating break-even total cases/month = `ceil(F / (a × m))`, with `a > 0`, `m > 0`. This is an algebraic threshold, not a volume forecast.

### AI usage cost

```text
USD cost = Σ[(uncached input tokens × input USD/million
            + cached input tokens × cached USD/million
            + output tokens × output USD/million) / 1,000,000
            + other billable tool/storage charges]
MYR cost = USD cost × documented MYR per USD
```

Use mutually exclusive token categories and the selected service's applicable price and billing date. Include failed calls and retries. Billing FX and customs FX are different bases. No fixed token price, wage or exchange rate is asserted in this reference.

### Evaluation definitions

| Metric | Exact numerator / denominator |
|---|---|
| Extraction correctness | Correct adjudicated fields / all adjudicated target fields |
| Discrepancy precision | True discrepancies detected / all discrepancies flagged |
| Discrepancy recall | True discrepancies detected / all adjudicated true discrepancies |
| False readiness rate | Incorrect READY decisions / all cases adjudicated BLOCK or REVIEW |
| Unsafe share of READY | Incorrect READY decisions / all predicted READY decisions |
| False escalation rate | Unnecessary escalations / all cases adjudicated not requiring escalation |
| New-error detection | New discrepancies detected after revision / all adjudicated new discrepancies |

Deduplicate a shared cause; show raw counts alongside percentages. Zero denominators are **N/A**. In the report's proposed 24-case split, 7 READY + 11 BLOCK + 6 REVIEW = 24, so the false-readiness denominator is **17**, not 14. That is a checked count, not an executed evaluation.

The prior economic scenarios and report reconciliation are retained in [the audit archive](06-RESEARCH-GAPS.md#archived-working-model-and-scenario-designs). Their hypothetical inputs are excluded from this working reference. Claim-level provenance remains in [SOURCES.md](SOURCES.md).

[S47]: https://storage.dosm.gov.my/trade/trade_2026-09_headline_en.pdf
[S48]: https://www.miti.gov.my/miti/resources/Media%20Release/Press_Release_Trade_Performance_2025.pdf
[S49]: https://www.aseanstats.org/wp-content/uploads/2025/11/ASH2025v251112.pdf
[S50]: https://www.dosm.gov.my/site/downloadrelease?admin_view=&id=usage-of-ict-and-e-commerce-by-establishment2025&lang=English
[S51]: https://www.mot.gov.my/en/Statistik%20Tahunan%20Pengangkutan/Transport%20Statistics%20Malaysia%202024.pdf
[S67]: https://www.miti.gov.my/miti/resources/Media%20Release/Press_Release_Trade_Performance_Oct2026.pdf
[S108]: https://data.aseanstats.org/internal/kpi-chart-data
