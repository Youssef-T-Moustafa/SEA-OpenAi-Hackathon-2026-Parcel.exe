# Market evidence and business impact model
Audit: 5 December 2026. Canonical claim status, source metadata and exact provenance are in [SOURCES.md](SOURCES.md). VERIFIED describes inspected source support; ASSUMPTION describes scenarios; CALCULATED is arithmetic, never observed product impact. No prototype results or customer interviews exist.

## Operational problem and customer
DHL Malaysia identifies missing/inaccurate information as one of several hold causes; FedEx describes contacting shipper/recipient for further details [OP-01; S04, S06]. This establishes the mechanism, not Malaysian exception prevalence or minutes lost. The proposed intervention is a shared correction loop: coordinator identifies a case, agent gathers evidence and proposes/executes permitted steps, shipper supplies corrected facts/documents, and the case is rechecked. Regulatory ambiguity and unauthorized actions remain with people.

Main user is the forwarder's coordinator; the shipper is a participant. Paying buyer is an unvalidated operations-manager/forwarder hypothesis. The problem is repeated evidence reconciliation and coordination, not every cause of customs delay. No evidence establishes that all forwarders work manually or that existing systems cannot do this.

## Five verified context numbers
Use at most one or two in the six-minute pitch; these are not TAM, shipment counts, exception rates or product benefits.

| Claim ID | Inspected figure | Reporting scope and safe wording |
|---|---|---|
| MKT-01 | RM 3,061,950 million; +6.3% | Malaysia merchandise trade, 2025, later DOSM table [S47]. Say “about RM 3.06 trillion in goods trade in 2025.” |
| MKT-02 | 25.4% (RM 777.61 billion) | ASEAN share of Malaysia trade, 2025, January release [S48]. Say “roughly a quarter.” |
| MKT-03 | US$3,844.3 billion; +8.9% | ASEAN goods trade, 2024, ten-member coverage/data as of July 2025 [S49]. Say “about US$3.8 trillion in 2024.” |
| MKT-04 | 816,952 metric tonnes | Malaysia international air cargo, 2024 [S51]. Say “roughly 817,000 tonnes”; not parcels or declarations. |
| MKT-05 | RM 138.0 billion | Malaysian establishments' international-market e-commerce income, 2024 [S50]. Includes services; not retail GMV or physical cross-border parcels. Omit if this caveat cannot fit. |

January MITI reported RM 3.061 trillion; the later DOSM vintage is RM 3.061950 trillion. Both support rounded RM 3.06 trillion; do not mix their export/import/surplus details. The ASEAN 2025 publication reports 2024 data. DOSM's annual establishment e-commerce series differs from other short-term series; do not combine totals/growth rates across them.


Latest optional substitution: MITI's 20 November 2026 release reports **RM 3.3475108 trillion** in Malaysia merchandise trade for January–October 2026, +33.2% [MKT-06, S67]. October alone: **RM 436.6117 billion**; ASEAN **RM 114.2624 billion /26.2%** [MKT-07]. These 2026 figures are provisional. Use the YTD number instead of, not alongside, the full-year opening if recency matters; retain the exact period.

## Claims unsuitable as product impact
- DHL's older FAQ gives conditional 24–48-hour guidance for problematic shipments [OP-02, S08]; its April 2026 processes page describes a usual 24–48-hour clearance window [OP-05, S39]. These are carrier guidance, not an independently measured population average, avoidable human labor or our savings.
- WTO's 14.3% is a prospective estimate for full Trade Facilitation Agreement implementation, not our savings [OP-03, S10].
- WCO arrival-to-physical-release time is distinct from document handling, waiting for a reply and model latency [OP-04, S14].
- National trade values cannot be multiplied by an invented “addressable percentage” to claim revenue. Retail listing prices do not establish customs transaction value.

## Formula audit and units
The old example, 1,000 × 20% × 60% × 25 / 60 = 50 hours/month, is arithmetically correct [FIN-C01]. Its inputs are assumptions; it is gross capacity before adoption, incremental review/rework and operating costs. It is superseded for decision-making by the net model below.

Count shipment cases, not PDFs, issues or repeated uploads. Baseline/assisted handling time is active work for the same staff role and outcome; elapsed customs waiting is a separate metric. “Coverage” means supported assistance achieves the specified time reduction, not that the agent autonomously resolves the whole shipment.

| Symbol | Definition and denominator |
|---|---|
| N; a; P=N×a | Customer shipments/month; fraction actually processed; processed cases/month including clean cases |
| e; c | Exception cases / processed cases; successfully assisted cases / exception cases |
| t | Gross human minutes avoided per successfully assisted exception, before extra overhead |
| h | Additional review/administration minutes per processed case |
| r; w | Additional rework events per processed case; human minutes per event |
| W | Loaded capacity value in MYR/hour, not necessarily avoidable payroll |
| v; F | Variable AI/infrastructure MYR per processed case; fixed infrastructure/support MYR/month |
| f; K | Fraction of positive capacity value convertible to avoidable cash cost; one-time setup MYR |

```text
P = N × a
g = e × c × t − h − r × w                  net minutes per processed case
H = P × g / 60                            net capacity hours/month
V = H × W                                 capacity value MYR/month
C = P × v + F                             operating cost MYR/month
Net capacity value = V − C                 opportunity-value view, not cash savings
B = f × max(V, 0)                         modeled avoidable cash cost/month
Net cash = B − C
Year-1 net cash = 12 × (B − C) − K
Year-1 cash ROI = [12B − (K + 12C)] / (K + 12C)
Payback months = K / (B − C), only if B > C

m = f × W × max(g, 0) / 60 − v             cash contribution/processed case
Operating break-even total shipments/month = ceil(F / (a × m))
Year-1 break-even total shipments/month = ceil((F + K/12) / (a × m))
```

Break-even exists only when a>0 and m>0. Constant mix/cost/adoption and twelve steady months are assumptions; use monthly sums for rollout ramps. Negative H means extra work; any actual paid overtime it causes must be added as a cash cost. Do not add V and B together. If paired assisted timings already include review/rework, calculate H from the paired time difference and do not subtract h/rw again.

## Conservative, base and optimistic scenarios
FIN-A01–FIN-A03: ALL inputs are hypothetical, not wage research, vendor quotes, forecasts or measured performance. Model a customer directly bearing these operating costs. A commercial subscription price and vendor margin have not been modeled; include the actual customer-borne fee when available without counting supplier costs twice.

Shared assumptions: N=1,000 shipments/month; W=MYR 30/hour; w=5 minutes; average AI budget MYR 0.15 and variable infrastructure MYR 0.05 per processed case (v=MYR 0.20); fixed infrastructure MYR 100 + support MYR 50 per month (F=MYR 150); setup K=MYR 1,500.

| Input | Conservative | Base | Optimistic |
|---|---:|---:|---:|
| Adoption a | 50% | 75% | 100% |
| Exception rate e | 10% | 20% | 30% |
| Successful support c | 30% | 50% | 70% |
| Gross minutes avoided t | 10 | 15 | 20 |
| Added review h, min/processed case | 0.25 | 0.20 | 0.15 |
| Additional rework r | 3% | 2% | 1% |
| Cash-realization f | 0% | 25% | 50% |

FIN-C02–FIN-C04: independently recalculated with Decimal arithmetic by finance investigator and main agent; rounded for display, calculations use unrounded values.

| Output | Conservative | Base | Optimistic |
|---|---:|---:|---:|
| Processed cases/month | 500 | 750 | 1,000 |
| Successfully assisted exceptions/month | 15 | 75 | 210 |
| Net capacity hours/month | -0.83 | 15.00 | 66.67 |
| Capacity value/month, MYR | -25 | 450 | 2,000 |
| Operating cost/month, MYR | 250 | 300 | 350 |
| Net capacity value/month, MYR | -275 | 150 | 1,650 |
| Avoidable cash before costs/month, MYR | 0 | 112.50 | 1,000 |
| Net cash/month, MYR | -250 | -187.50 | 650 |
| Net capacity hours/year | -10 | 180 | 800 |
| Net cash/year before setup, MYR | -3,000 | -2,250 | 7,800 |
| Year-1 cash cost including setup, MYR | 4,500 | 5,100 | 5,700 |
| Year-1 net cash after setup, MYR | -4,500 | -3,750 | 6,300 |
| Year-1 cash ROI | -100% | -73.53% | 110.53% |
| Payback, months | None | None | 2.31 |
| Operating cash break-even, total shipments/month | None | None | 188 |
| Year-1 cash break-even, total shipments/month | None | None | 344 |

Base worked example: P=1,000×0.75=750; g=0.20×0.50×15−0.20−0.02×5=1.20 minutes; H=750×1.20/60=15 hours; V=15×30=MYR 450; C=750×0.20+150=MYR 300; B=0.25×450=MYR 112.50; net cash=−MYR 187.50/month. Capacity improves while cash economics remain negative. Optimistic m=0.50×30×4/60−0.20=MYR 0.80/case; ceil(150/0.80)=188 cases/month; first-year ceil((150+1500/12)/0.80)=344.

## AI cost and currency
For every extraction/planning/retry/recheck call, including failed and clean cases:
```text
USD AI cost = sum[(uncached input tokens × input price/million
                + cached input tokens × cached price/million
                + output tokens × output price/million) / 1,000,000
                + billable tool/file/storage charges]
MYR AI cost = USD AI cost × x
x = documented MYR per USD for the billing date/basis
```
No model price or FX rate is asserted here. Replace assumed averages with actual selected-model usage/billing. Keep ordinary billing FX separate from legally applicable customs FX [REG-07]. USD 3×x has MYR units; comparison with MYR 129 retail price still requires product identity, quantity and transaction-basis evidence.

## Measurement and interview priorities
Record paired manual/assisted active minutes, human touches, correction rounds, latency, tokens/costs and unresolved outcomes on the same adjudicated cases. Do not count the same saved time again as avoided emails or multiple resolved issues. Prototype metrics and exact denominators are in research/05-PITCH-EVIDENCE-BANK.md.
Ask practitioners for consented anonymized case history, current handling time, correction ownership, existing systems, approval boundaries and willingness to pay. No interviews completed. Actual cash savings require demonstrably avoided overtime, contractor spend or hiring, not a multiplication by an assumed wage.

## External-report financial reconciliation [XMOD-01]
The Claude and ChatGPT Deep Research reports use different hypothetical volumes, times and costs. Their projected results cannot be averaged or treated as corroboration of our scenario.

Claude's conservative AI cost per shipment is **MYR 21.93**, not MYR 19.93: 26.75/60 ×31.25 +2 +6000/1000 =21.9323. Its displayed figure omitted MYR 2 inference cost. Conservative cash/year-1 ROI remains negative; corrected capacity cost also exceeds manualMYR20.31. Independently recomputed base net cashMYR8,035.71/month, payback 9.96 months and year-1 ROI7.14%; optimisticMYR146,562.50/month,1.02 months and 357.50% are arithmetically consistent with that report's assumptions, not empirical evidence. Round break-even shipments upward. “Share with zero edits divided by total” must instead be a count divided by total; zero edits alone does not establish correctness or no human work.

ChatGPT's low/base/high net figures are −MYR 11,962.50, −MYR 5,600 and MYR 93,562.50/month under its stated assumptions, with other variable platform costs effectively zero in that table. Its whole-workflow paired-time method is a valid alternative to our exception model, but never add both labor savings. Its monthly operating ROI convention differs from our setup-inclusive year-1 cash ROI; label the horizon and denominator.

Neither report's labor, usage-cost or cash-realization assumptions become verified facts. Use the single canonical model above for the pitch unless the team explicitly changes inputs.

Deep Research's exception-specific formula also needs one denominator: define exception-bearing shipment cases throughout, or add exceptions per shipment explicitly. Its break-even formula is for covered cases and its simplified labor-only benefit model; convert to total volume using adoption. Negative capacity cannot be discounted away by a cash-realization factor if additional paid labor is actually incurred.

## Recovered customs statistics: limited operational context [OP-06]
The original RMCD2022 report is now inspected visually [S73], superseding the earlier source-access gap. Table 8 shows 5,416,550 processedK1 under its 2022 column, but its caption says 2020/2021 and printed−1.53% conflicts with the displayed counts (calculated−0.153%). The separate CVIP table uses 5,410,563 cases:4,266,391 direct releases(78.85%),1,134,860 documentary checks and 9,312 physical checks. Do not mix denominators. Neither table measures documentation-error prevalence, clearance duration or this product's opportunity. Prefer the cleaner market figures for the opening slide.
