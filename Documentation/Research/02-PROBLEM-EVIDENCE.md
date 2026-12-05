# Verified numbers, pitch evidence and calculations
Checked 5 December 2026. Working file 1 of 2; [Malaysia and cross-border rules](03-MALAYSIA-REGULATORY-CASE.md) is file 2. Each external fact below has an inspected primary source. Formulas have checked arithmetic and explicit definitions; their outputs depend on supplied inputs. The impact section audits recorded synthetic-case telemetry, not live execution, billed spend or measured customer savings. Product scope belongs to the team.

For volumes, start with [reported monthly inbound/outbound counts](#reported-monthly-counts), then [yearly/YTD totals and averages](#yearly--year-to-date-totals-and-monthly-averages-same-monthly-series). [Physical parcel figures](#physical-courier-packagesparcels-20242026) are a separate series.

For economics and the pitch, start with [impact analysis](#impact-analysis-api-cost-versus-avoidable-charges). Reproduce its numbers offline with `node Documentation/Research/impact-analysis.mjs` from the repository root; no credentials, dependencies or paid calls are needed. The script outputs JSON and rejects a changed recording rather than silently reusing an old audit.

## Impact analysis: API cost versus avoidable charges

**Result:** under the explicit pricing scenarios below, processing 10,000 cases with the recorded document/follow-up mix costs **RM59.35 or RM68.88 in metered model tokens**. Compare that with the applicable provider's avoidable charges: the carrier table covers **DHL, FedEx, UPS, SPX, Ninja Van and Westports**, with numeric examples where verified and contract inputs where amounts remain unknown. This is conditional arithmetic, not an observed saving, forecast or complete operating budget. Freight and correctly payable duties/taxes remain payable; their full value cannot be subtracted from API cost and called savings.

### 1. Verified rates and recorded usage

OpenAI's inspected rates [S140–S142], USD per million tokens:

| GPT-6 Luna API | Ordinary input | Cache reads | 30-minute cache writes | Output |
|---|---:|---:|---:|---:|
| Responses | 0.10 | 0.01 | 0.125 | 0.50 |
| Decisions | 0.10 | 0.01 | 0.125 | 0 |

These are Standard, short-context rates without regional premiums. Cache writes replace the ordinary-input rate for those tokens; they are not added on top. Longer retention, other tiers/regions/models and long contexts require their applicable rates. Reasoning is already included in output tokens. All captured calls use Luna; no Sol usage was recorded.

The audited `data/demo-cache.json` contains 28 saved runs, 133 logical calls and no **recorded** failed calls or missing token objects. It is a latest-per-key snapshot of synthetic document-image and structured-text cases, not a production sample or complete billing ledger. The lead audit and independent agent recalculations agree. No paid rerun was performed.

| Recorded cohort | Initial cases / saved runs | Calls | Token USD per initial case: A | Token USD per initial case: B |
|---|---:|---:|---:|---:|
| Document first pass | 13 / 13 | 69 | 0.001357146154 | 0.001576884615 |
| Structured-text first pass | 13 / 13 | 56 | 0.000465253846 | 0.000518355769 |
| **Documents plus two recorded clarification rounds** | **13 / 15** | **77** | **0.001416184615** | **0.001643836538** |

**A:** treat non-cache-read input as ordinary input. **B:** sensitivity calculation treating all recorded input on both APIs as 30-minute cache writes. These are two explicit scenarios, **not a confidence interval, observed cache-write mix or bounds on the full bill**. Cache-read counts are zero; write counts were discarded by the current meter. Actual write retention, service tier and provider request IDs are not preserved. SDK retries and some failed/parse-error usage can escape the meter. Taxes, discounts, credits, billing FX and any unrecorded usage require invoice reconciliation.

The selected document cohort totals **118,379 input tokens** (107,762 Responses; 10,617 Decisions), **13,145 output tokens** and **US$0.0184104 under A / US$0.021369875 under B**. Divide by 13 initial cases, not 15 runs. Two follow-ups cost another US$0.0007675 under A in total. Their inclusion does not prove all cases reached resolution or that 2/13 is a real-world follow-up rate. Never add the structured-text cohort to the document cohort as though both paths run for every shipment.

The first-pass document cohort averages **13.371 seconds** of recorded processing; structured text **8.062 seconds**. Adding recorded follow-up processing per initial document case gives **14.287 seconds**, range **11.547–19.794 seconds**. This excludes shipper waiting and staff effort. The app's overlapping-agent `savedMs` is neither a measured serial speedup nor human time saved: some timed spans include waiting for another agent. Do not use it in an hours-saved claim.

### 2. Carrier comparison: express, last mile and sea freight

**Carrier-neutral method, carrier-specific charges.** Coverage checked on 5 December 2026: DHL, FedEx, UPS, SPX, Ninja Van and Westports. This is a representative Malaysia comparison, not a claim to cover every logistics provider or contract. Apply the charge for the actual service, route, date and payer; do not transfer DHL's storage tariff to other carriers. Published fees establish a possible cost, not that the current app can avoid it.

| Provider / workflow | Verified public evidence | What can enter the impact calculation |
|---|---|---|
| **DHL Express — customs storage** | 2026 Malaysia tariff: RM50/shipment/day + RM1.50/kg/day after three working days, excluding Service Tax. [S143] | Proven reduction in **chargeable** days at carrier-assessed weight; worked example below. |
| **FedEx — trade-document handling** | **RM21.20 including stated 6% Service Tax** for product shipments with manual AWB, or digital AWB without an electronic trade document; effective 1 Dec 2024. Page announces suspension from **18 Jan 2027**. [S145] | Only an otherwise chargeable shipment for which digital AWB **and carrier electronic trade-document submission** are actually completed. Uploading to Parcel.exe alone does not avoid this fee; existing FedEx ETD users have no incremental saving from it. |
| **FedEx — storage / billing corrections** | Storage may apply, with payer determined by AWB duty/tax instructions; the inspected Malaysia FAQ supplies no rate/grace period. Separately, customer-requested billing changes after invoicing cost **RM40 per revised/rebilled invoice**, excluding tax. [S145, S146] | Storage amount stays **N/A** without an applicable quote. Billing changes are a different event from customs-document corrections; count only an evidenced prevented billing charge. |
| **UPS — clearance exceptions** | Current Malaysia page publishes advance-payment charges and previews a new guide effective **20 Dec 2026**. A current applicable Malaysia storage/exception rate was not established in this audit. [S147] | Use the customer's dated exception invoice/rate card. Duties, tax advances and ordinary clearance charges are not automatically avoided by fixing documents. Exclude future guides and overseas-destination storage rates. |
| **SPX Express Malaysia — delivery exceptions / returns** | Terms updated 30 Oct 2026 require accurate instructions; provide up to three delivery attempts before return; allow return costs when SPX is not at fault. Return fee is individually notified, with shipping based on rate cards/quotes. [S148, §§4.8, 5.12–5.16, 6.1] | Actual **additional return/redispatch cost** prevented by the supported workflow, plus measured handling effort. No universal SPX customs-storage or return amount was verified. Preserve domestic/cross-border scope; do not call a domestic return a customs hold or credit ordinary successful-delivery freight as saved. |
| **Ninja Van Malaysia — documentation / relabelling / returns** | B2B terms cover customs documentation, accurate contents and possible relabelling/repacking charges; freight remains payable for authority detention without Ninja fault. Address-change charges apply only for a more expensive destination area; return fees depend on service/size. [S149–S151] | Applicable contracted marginal fee and measured rework, not a flat invented correction fee. Amount **N/A** until rate card/invoice supplied. |
| **Westports — sea-freight container storage** | Container tariff effective **1 Feb 2026**, updated 9 Feb, p4: **20ft out-of-gauge (OOG)** containers have 72 free hours, then **RM37.50 per 24h or part thereof within >72–504h**; higher band thereafter. [S152] | A prevented billable interval in that exact equipment/time band. This is terminal storage per container, not parcel storage, a general container rate, or shipping-line demurrage/detention. Confirm invoice taxes/other charges separately. |

For **SPX and Ninja Van**, an unknown fee is **N/A, not RM0 and not the DHL rate**. Their terms establish the failure/return mechanism; they do not establish its frequency or this app's ability to prevent it. These research examples do not approve new product scope or claim carrier integrations exist.

**Non-DHL arithmetic examples:** reuse the 10,000-case token budget A/B only as an explicit workload assumption, not a measured FedEx or container workload. Ten genuinely prevented FedEx manual-document charges total **RM212 including the stated tax**, leaving **RM152.65 / RM143.12 after model tokens**. Ten prevented Westports 20ft OOG intervals in the specified band total **RM375 at the tariff amount**, leaving **RM315.65 / RM306.12**. Both exclude other operating costs. Do not compare these as a cheapest-carrier ranking or combine their different tax bases without normalization. One container may require many documents/calls; remeasure that cohort before commercial use.

**Portfolio calculation:** split actual cases by carrier, service, route and charge type. For each unique charge, calculate the evidenced or explicitly assumed `charge without intervention − charge with intervention`, preserving its grace period, bands, currency and tax treatment. Sum supported differences, then subtract all API and other incremental costs **once**. Do not multiply total national volume by every carrier fee, or assume carrier shares/prevented-event rates. A missing segment stays unquantified; a known-charge subtotal is not a complete portfolio saving. Multiple fees may be counted on one shipment only if distinct charges would actually have been incurred and prevented, with no double-counting or pass-through benefit claimed by two parties.

**Inputs for any additional provider:** carrier/service; route and shipment date; charge event and unit; amount/currency/tax; assessed weight or equipment; free period and billing bands; payer; dated tariff/contract/invoice; supported corrective action; evidence of prevented charge; actual model usage and active human time. This allows other forwarders, airlines, couriers and terminals to use the same method without an invented industry-wide cost.

#### DHL worked tariff example

DHL's **Malaysia 2026** guide [S143], pp13 and22, lists bonded storage at **RM50 per shipment per day + RM1.50 per kg per day**, both after three working days. Its description starts charging three working days after freight arrival when customs cannot release the shipment, billed to the duty/tax payer. Published prices exclude Service Tax. This is a carrier/service-specific tariff, not Malaysia's average hold cost. The current HTML already advertises 2027 terms; those are excluded here.

| Illustrative carrier-assessed storage weight | One chargeable day | Two chargeable days |
|---|---:|---:|
| 5 kg | RM57.50 | RM115.00 |
| 20 kg | RM80.00 | RM160.00 |
| 100 kg | RM200.00 | RM400.00 |

Weights and prevented days above are **example inputs**, not observed averages. Determine assessed weight, day counting, grace period and negotiated charges from the applicable carrier quote/invoice; the storage row alone does not establish a gross-versus-volumetric-weight rule. If baseline and assisted stays both remain inside the applicable free period, storage saving is **RM0**. Inspections, unavailable permits, unpaid taxes and unrelated delays may remain even when documents are corrected. A flag is not a prevented charge.

The same guide lists **RM400 per shipment for the post-clearance modification service** (requested amendments supported by documents). Count a prevented qualifying shipment charge, not each individual edit. Do not assume every correction incurs it, or add it to every storage-day example. The beneficiary is the party that would bear the fee; a forwarder cannot claim customer-paid charges as its own cash savings.

### 3. Cost at volume and conditional savings

Currency reference [S144]: **US$1 = RM4.1905**, BNM, **4 December 2026 at 12:00**. Used consistently for these dated comparisons; it is not the actual API billing conversion or a forecast. All rows repeat the synthetic document/follow-up mix above and exclude other costs.

| Assumed processed cases/month | Token USD, A / B | Token MYR, A / B | Whole 5kg charged shipment-days to cover tokens, A / B |
|---|---:|---:|---:|
| 10,000 | 14.16 / 16.44 | 59.35 / 68.88 | 2 / 2 |
| 100,000 | 141.62 / 164.38 | 593.45 / 688.85 | 11 / 12 |
| 1,000,000 | 1,416.18 / 1,643.84 | 5,934.52 / 6,888.50 | 104 / 120 |

Break-even column = `ceil(unrounded token MYR / 57.50)`. These are **API-token-only** thresholds, not total-business break-even or a measured prevention rate. Day equivalents may belong to fewer shipments. Reprice the actual workload if models, document lengths, correction rounds or exception mix change.

At **10,000 processed cases/month**:

| Assumed 5kg chargeable shipment-days actually prevented | Avoided tariff amount | Amount after token cost A | Amount after token cost B |
|---|---:|---:|---:|
| 0 | RM0.00 | −RM59.35 | −RM68.88 |
| 1 | RM57.50 | −RM1.85 | −RM11.38 |
| 10 | RM575.00 | RM515.65 | RM506.12 |
| 100 | RM5,750.00 | RM5,690.65 | RM5,681.12 |

**Actual net cash = evidenced avoided fees + evidenced cash labor reduction − all incremental cash costs.** Subtract hosting, storage, messaging, human oversight/rework, billing additions and other attributable operating costs; include setup in year-one cash/ROI. Do not count labor twice or silently default missing operating costs to zero. The table deliberately reports only the amount left after model tokens. At 1M cases, even 100 such days is insufficient to cover tokens under either scenario: **−RM184.52 / −RM1,138.50** before other costs.

**Applying the published volume context:** if, purely as a scale illustration, each reported unit were one processed document case at 100% coverage, the Jan–Oct 2026 e-Declare monthly average **924,151.9 transactions** would imply **US$1,308.77 / US$1,519.15** in model tokens under A/B. The separate H1 2026 physical international courier average **1,144,100 items/month** would imply **US$1,620.26 / US$1,880.71**. The mapping and 100% coverage are assumptions; these populations overlap and must not be added. Neither series establishes customers, eligible DHL shipments, documentation errors, preventable days, revenue or national savings. Use actual eligible customer cases for a commercial model.

### 4. Time and full-business calculation

API cost cannot tell us human minutes saved. For 10,000 cases, **assumed net active-time reductions of 1 / 5 / 10 minutes per case** imply **166.67 / 833.33 / 1,666.67 staff-hours**. These are sensitivity examples only. No manual baseline or customer timing has been supplied. Value capacity using a documented loaded hourly rate; it becomes cash savings only when an actual expenditure is avoided.

For a consistent customer/carrier population, let `N` be processed cases/month, `p` the baseline share with document-preventable charged holds, `r` the fraction of those holds prevented, and `k` the marginal cash avoided per prevented event. With API cost `c`, other variable cash cost `v` per case, and fixed incremental monthly cash cost `F`:

```text
Expected monthly net cash = N × (p × r × k − c − v) − F
Whole avoided events needed = ceil((N × (c + v) + F) / k)
Required prevention fraction r = (c + v + F/N) / (p × k)
```

These are conditional model definitions. Require `N > 0`, `k > 0`, `0 < p ≤ 1`, `0 ≤ r ≤ 1`, non-negative costs and consistent currency/month. A required fraction above 1 is infeasible for that population; missing inputs produce **N/A**. If using days instead of events, supply expected prevented billed days directly and do not label that ratio a prevention probability. A 20.25% customs document-examination share is not `p`; synthetic HOLD outcomes are not `p` or `r` either.

**To turn this into measured business impact:** record case ID, carrier/service/date, fee payer, carrier-assessed weight, actual chargeable days/amendments, tariff/negotiated fee, manual and assisted active minutes for the same completed outcome (including review/rework/false escalations), paired/control evidence that the intervention prevented the charge, full API usage/billing and other incremental costs. Distinguish comparable controls from assumed counterfactuals; a better document does not itself prove an avoided charge. Report attempted/completed/unresolved cases and adverse outcomes, not only successful corrections. Required measurement definitions continue below.

**Summary:** “Our economics are carrier-neutral: measure avoidable storage, document handling or return charges using each provider's actual terms. Recorded synthetic document cases imply about US$1,416 or US$1,644 in model tokens per million cases under two pricing scenarios, including recorded clarification rounds. We verified fee examples across express and sea freight, and contract-based return conditions for SPX and Ninja Van. Actual customer savings require proof that the supported workflow prevented the applicable charge.” For a concrete number, use one qualified example above; do not claim a universal saving per shipment.

## What is factual, and how to use it

**There are verified facts here:** the official statistics below and the values read from the supplied synthetic PDFs. Example inputs and proposed measurement definitions are identified separately.

| Evidence type | Use in the app | Use in the pitch |
|---|---|---|
| **Published fact** — official statistics below | Display as dated background context with source, period, units and preliminary/provisional label. Do not use as a shipment decision input. | Quote with those qualifiers. Trade value is not our revenue opportunity or evidence of customer demand. |
| **Fixture fact** — values inspected in the synthetic PDFs | Use as expected values for those specific fixtures. Extract values afresh from other documents. | Say “in our synthetic sample”; claiming the app detected them requires an actual run. |
| **Calculation definition** — financial, cost and evaluation formulas | Implement the stated units, input requirements and zero-denominator handling. Missing inputs stay missing; no silent defaults. | Explain the method. Claim a result only with recorded inputs and an executed measurement. |

The conditions below govern the calculations. They are not evidence that those conditions hold in a real business or shipment.

## Monthly inbound/outbound counts, 2024–2026

**34 reported months verified:** January–December 2024, January–December 2025 and January–October 2026. These are RMCD **e-Declare K1 import / K2 export online-service transactions**, read directly from the monthly tables, not annual totals divided into months. Sources: [2024][S127], [2025][S128], [2026 through October][S129], page 1, rows 1–2. The [official statistics index][S135] links these editions as checked on 5 December 2026.

### Reported monthly counts

| Month | 2024 inbound K1 | 2024 outbound K2 | 2025 inbound K1 | 2025 outbound K2 | 2026 inbound K1 | 2026 outbound K2 |
|---|---:|---:|---:|---:|---:|---:|
| January | 463,288 | 520,892 | 450,930 | 454,542 | 521,121 | 502,021 |
| February | 388,047 | 429,710 | 416,869 | 434,424 | 445,079 | 406,751 |
| March | 442,496 | 482,769 | 450,930 | 454,542 | 384,912 | 304,606 |
| April | 397,922 | 405,986 | 415,634 | 390,321 | 451,490 | 344,314 |
| May | 476,963 | 496,064 | 500,354 | 496,268 | 426,531 | 303,093 |
| June | 433,072 | 442,252 | 444,584 | 430,083 | 547,528 | 513,126 |
| July | 492,282 | 509,703 | 532,236 | 523,380 | 564,526 | 541,361 |
| August | 490,355 | 514,274 | 509,154 | 496,261 | 511,785 | 486,051 |
| September | 422,658 | 441,566 | 442,431 | 424,712 | 438,035 | 459,147 |
| October | 488,587 | 512,193 | 519,187 | 507,933 | 558,929 | 531,113 |
| November | 480,042 | 475,082 | 511,726 | 484,364 | Not reported | Not reported |
| December | 448,804 | 454,542 | 493,375 | 454,453 | Month incomplete | Month incomplete |

November 2026 is blank in the latest linked table; December is still in progress on the research date. Neither is zero. **No full-year 2026 actual total exists yet.** No interpolation, forecast or invented monthly parcel count is included.

### Yearly / year-to-date totals and monthly averages: same monthly series

| Period | Months counted | Inbound K1 total | Outbound K2 total | Combined, calculated | K1 monthly average | K2 monthly average | Combined monthly average |
|---|---:|---:|---:|---:|---:|---:|---:|
| 2024 full year | 12 | 5,424,516 | 5,685,033 | 11,109,549 | 452,043.00 | 473,752.75 | 925,795.75 |
| 2025 full year | 12 | 5,687,410 | 5,551,283 | 11,238,693 | 473,950.83 | 462,606.92 | 936,557.75 |
| 2026 Jan–Oct (YTD) | 10 | 4,849,936 | 4,391,583 | 9,241,519 | 484,993.60 | 439,158.30 | 924,151.90 |

**Exact calculation:** total = sum of the displayed reported months; monthly average = total / months counted. The K1/K2 sums reproduce all six printed totals exactly. Averages above are rounded to two decimals, not new observations; retain the integer total and denominator for exact arithmetic. The source's January and March 2025 K1 values match each other, as do K2; that repetition is present in the original PDF and has not been altered or explained away.

**Use:** label charts “RMCD e-Declare online-service transactions.” K1/K2 provide direction for declaration workload, not unique parcels, shipments, customers or orders. AEO registrations are separate rows and are not added without a proven coverage/deduplication rule. Published-source verification does not prove every underlying record or explain differences between RMCD publications.

### Annual-report series: keep separate from the monthly tables

The previously published annual-report figures remain correctly transcribed. They are a **different published series** from the online-service table above; the sources do not explain the reconciliation. Do not splice an annual-report total onto the monthly series or allocate the difference to a particular month.

| Year | Annual-report electronic K1 | Annual-report electronic K2 | Combined | K1/month average | K2/month average | Combined/month average | Source |
|---|---:|---:|---:|---:|---:|---:|---|
| 2024 | 5,494,560 | 5,760,360 | 11,254,920 | 457,880.00 | 480,030.00 | 937,910.00 | [S123], printed p 272 / PDF 273 |
| 2025 | 5,729,787 | 5,598,464 | 11,328,251 | 477,482.25 | 466,538.67 | 944,020.92 | [S124], printed p 224 / PDF 226 |

Annual-report minus monthly-table totals: **2024 K1 +70,044; K2 +75,327; 2025 K1 +42,377; K2 +47,181.** Cause not established. Annual-report averages use 12 months, rounded to two decimals. The 2024 K2 chart prints `5,760360`; the separator is normalized above. No comparable 2026 annual-report count is established.

**Monthly-series summary:** “RMCD recorded 4,849,936 import and 4,391,583 export e-Declare transactions in January–October 2026: 9,241,519 combined, averaging 924,151.9 per month.” [S129] For the prior annual-report pitch, retain its series label: “Malaysia recorded 5.60 million electronic export declarations in RMCD's 2025 annual-report series.” [S124]

## Physical courier packages/parcels, 2024–2026

MCMC publishes an **international category without inbound/outbound columns**. The inspected public releases give quarterly and annual counts, not January/February/etc. physical-parcel observations. No monthly physical-parcel series or national directional parcel split was verified. Use customs transactions above for the reported monthly directional workload; they are not a conversion into parcels.

### Reported quarters and calculated monthly averages

| Quarter / months | International packages/parcels | Domestic packages/parcels | International monthly average | Domestic monthly average | Source / selected vintage |
|---|---:|---:|---:|---:|---|
| 2024 Q1 (Jan–Mar) | 5,900,200 | 276,731,800 | 1,966,733.33 | 92,243,933.33 | [S130] p 8, Q1 comparator |
| 2024 Q2 (Apr–Jun) | 5,404,000 | 271,800,000 | 1,801,333.33 | 90,600,000.00 | [S130] p 8 |
| 2024 Q3 (Jul–Sep) | 6,050,100 | 299,063,700 | 2,016,700.00 | 99,687,900.00 | [S131] p 8, revised Q3 comparator |
| 2024 Q4 (Oct–Dec) | 4,358,300 | 346,650,900 | 1,452,766.67 | 115,550,300.00 | [S131] p 8 |
| 2025 Q1 (Jan–Mar) | 3,895,600 | 350,076,800 | 1,298,533.33 | 116,692,266.67 | [S132] p 9, revised Q1 comparator |
| 2025 Q2 (Apr–Jun) | 4,873,500 | 341,649,500 | 1,624,500.00 | 113,883,166.67 | [S132] p 9 |
| 2025 Q3 (Jul–Sep) | 5,039,500 | 387,075,100 | 1,679,833.33 | 129,025,033.33 | [S125] p 9, Q3 comparator |
| 2025 Q4 (Oct–Dec) | 3,553,100 | 434,791,300 | 1,184,366.67 | 144,930,433.33 | [S125] p 9 |
| 2026 Q1 (Jan–Mar) | 3,458,900 | 452,804,300 | 1,152,966.67 | 150,934,766.67 | [S133] p 9, Q1 comparator |
| 2026 Q2 (Apr–Jun) | 3,405,700 | 449,025,100 | 1,135,233.33 | 149,675,033.33 | [S133] p 9 |

### Annual / year-to-date parcel totals and averages

| Period / basis | International | Domestic | Combined, calculated | International/month average | Domestic/month average | Combined/month average |
|---|---:|---:|---:|---:|---:|---:|
| 2024 annual report [S134] | 21,767,800 | 1,192,927,200 | 1,214,695,000 | 1,813,983.33 | 99,410,600.00 | 101,224,583.33 |
| 2025, sum of four quarters [S132, S125] | 17,361,700 | 1,513,592,700 | 1,530,954,400 | 1,446,808.33 | 126,132,725.00 | 127,579,533.33 |
| 2026 Jan–Jun (H1), sum of two quarters [S133] | 6,864,600 | 901,829,400 | 908,694,000 | 1,144,100.00 | 150,304,900.00 | 151,449,000.00 |

**Precision and method:** MCMC source units are thousands (`'000`) with one decimal; multiply by 1,000. These are exact conversions of published rounded values, **not single-parcel precision**. Quarterly monthly averages = quarter / 3; yearly averages = annual / 12; H1 averages = H1 / 6. Displayed averages are rounded to two decimals. The 2025 and H1 2026 totals are our sums of published quarters, not separately published annual totals. These cover packages/parcels only, excluding express documents and other courier items. MCMC's 2025/2026 notes specify active courier licensees conducting courier activity.

**Revisions matter:** S132 revises Q1 2025 international parcels from 3,887,600 to **3,895,600** and domestic from 350,066,200 to **350,076,800**. Use the revised values. The 2024 quarterly vintages above sum to 21,712,600 international and 1,194,246,400 domestic items; the later annual report [S134], printed p 269 / PDF 271, instead reports 21,767,800 and 1,192,927,200. Preserve both: annual minus quarter-sum = **+55,200 international / −1,319,200 domestic**. No quarter-level allocation of that revision is established. Use the annual report for the 2024 annual headline and the cited quarter vintages for quarterly history.

**2026 coverage:** Q2 is the latest release linked on the [MCMC quarterly index][S136] when checked on 5 December 2026. July–December parcel counts and a full-year 2026 total are not established. The report describes a Parcel Analytics Dashboard [S134, printed pp 147–148], but its existence is not evidence of a public monthly dataset; no monthly export was retrieved.

Further checks of the national data catalogue and UN/UPU sources did not supply the missing observed monthly parcel split. The [source index records the checks and data availability limits](SOURCES.md#further-checks-for-the-missing-monthly-parcel-series). No request has been sent; monthly physical-parcel observations remain unavailable in the inspected sources.

**Parcel-volume summary:** “Malaysia's licensed couriers handled 6.8646 million international packages and parcels in the first half of 2026—an average of 1.1441 million per month.” [S133] These are physical courier items; do not add them to customs declarations or use the K1/K2 ratio to invent an inbound/outbound parcel split. Neither series establishes documentation-error rates, eligible app cases or TAM.

## Document-processing context: separate populations

| Published workflow measure | 2024 | 2025 | Source/location and interpretation |
|---|---:|---:|---|
| MyOGA K2 transactions, all statuses | 544,839 | 678,848 | S123 p 281 / PDF 282: **11 March–31 December**; S124 p 231 / PDF 233: **full year**. No like-for-like growth claim. |
| MyOGA K2 records in Approval status | 499,167 | 661,725 | Same tables; all-status totals also include Not Applicable and other statuses. |
| ATIGA e-Form D incoming / outgoing | 171,066 / 149,441 | 241,470 / 153,888 | S123 p 277 / PDF 278; S124 p 227 / PDF 229. Document exchanges. |
| ACDD incoming / outgoing | 236,133 / 1,833,533 | 191,162 / 1,766,706 | S123 p 277 / PDF 278; S124 p 228 / PDF 230. Document exchanges. |

Do not add these to K1/K2 or to each other as unique shipment volume. MyOGA status counts are not national documentation-error rates. The 2025 report also describes MyCIEDS as a document-management system integrated with SMK (p 231); the problem is not that Malaysian customs has no digital infrastructure.

**Separate K1 verification series:** S124 p 202 / PDF 204 reports 5,908,738 K1 records in 2025: 4,710,398 direct releases (79.72%), 1,196,727 document examinations (20.25%) and 1,613 physical inspections (0.03%). Components sum to the reported total. This population exceeds the annual report's electronic K1 chart by **178,951**; the inspected tables do not explain the reconciliation. Keep it separate from both the monthly e-Declare table and annual electronic-declaration series. A document examination is not proof of an error, avoidable delay or addressable case, and these import rates cannot be applied to exports.

**Commercial use:** national workload is context, not TAM. Use a customer's actual eligible case count for economics; do not assume a market share, one declaration per case, minutes saved, wage or cash-realization rate. The 2026 monthly e-Declare series above now establishes January–October transaction counts; a full-year total and national hold-cost/error-rate estimate remain unestablished.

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

**Trade summary:** “Malaysia recorded about RM 3.06 trillion in goods trade in 2025. ASEANstats reports about US$4.37 trillion regionally for 2025, using preliminary data.” [S47, S108]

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

**Comparison scope:** demonstrate the team's actual evidence-based correction/replanning and human handoff. Do not claim “others only flag,” “first/only,” “Flexport only audits after filing,” or a proven commercial advantage. Show actual run metrics for accuracy, latency and cost; source research does not validate runtime results, confidence calibration or saved customs time.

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

**Conditional operating break-even calculation:** for constant per-processed-case cash contribution `m` (cash avoided minus variable costs) and fixed monthly cash cost `F`, required whole processed cases/month = `ceil(F / m)`. If only fraction `a` of incoming cases is processed, `ceil(F / (a × m))` is a **rate-based estimate of incoming volume**, not a guarantee of that many completed cases. Actual break-even requires actual processed cases × `m` ≥ `F`. Required domain: `0 < a ≤ 1`, `m > 0`, `F ≥ 0`, consistent currency and month; fixed costs and per-case contribution stay constant over the modelled range. This excludes recovery of one-time setup cost. Supply measured inputs for an evidence-based result; assumed inputs produce a labelled scenario. Invalid/missing inputs produce **N/A**, not a fabricated threshold. No volume forecast is supplied.

### AI usage cost

**Calculation definition; the dated rates and conditional recorded-token estimates above supply the current worked example, not reconciled billed spend.**

```text
USD cost = Σ[(uncached input tokens × input USD/million
            + cached input tokens × cached USD/million
            + cache-write tokens by retention × applicable write USD/million
            + output tokens × output USD/million) / 1,000,000
            + other billable tool/storage charges]
MYR cost = USD cost × documented MYR per USD
```

Use mutually exclusive token categories: ordinary input excludes both cache reads and writes. Apply the selected service's rate and billing date, without double-counting reasoning already in output. Include billable usage from failed calls and retries. Match any other billable units to that service's rate card. **Inputs required:** actual usage records, applicable rates, other charges and documented billing FX. Estimated usage produces an estimate; recorded usage multiplied by list prices is not necessarily the final invoice after taxes, credits or discounts. Billing FX and customs FX are different bases. The worked comparison above uses dated public prices and reference FX, not permanent constants or a wage assumption.

### Evaluation definitions

**Proposed project measurement definitions, not official regulatory standards or measured performance.** Use adjudicated expected outcomes and actual run outputs. Freeze the case set, scoring/matching rules and unit of counting before comparing runs. READY/BLOCK/REVIEW below are research scoring categories, not the API's enum names or customs decisions. For the current app, define the scoring map before a run: `CLEAR_FAST` → READY, `HOLD` → BLOCK, `ESCALATE` → REVIEW. A technical error or unfinished case is not a successful decision. Report attempted, completed, error and unfinished counts alongside the metrics. If scoring only completed cases, label that subset explicitly; do not imply full-cohort coverage.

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

The [source index](SOURCES.md) provides inspected locations and provenance. Raw model reports, unverified historical volume rows and unsupported savings forecasts are excluded. Explicit conditional examples in the impact section are not observed results. The supplied kettle PDFs are a separate fixture set from the developer-generated S1–S13 documents in `public/samples/`; their findings do not certify those newer files.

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

[S127]: https://www.customs.gov.my/images/01-utama/statistik/sspo24-new.pdf
[S128]: https://www.customs.gov.my/images/01-utama/statistik/Statistik-PO-2025-Disember-2025.pdf
[S129]: https://www.customs.gov.my/images/01-utama/statistik/2026/Oktober_2026_Statistik.pdf
[S130]: https://www.mcmc.gov.my/skmmgovmy/media/General/Resources/P-C-2Q-2024_Eng.pdf
[S131]: https://www.mcmc.gov.my/skmmgovmy/media/General/Resources/Statistics/2025/P-C-4Q-2024_BI.pdf
[S132]: https://www.mcmc.gov.my/skmmgovmy/media/General/pdf2/MCMC-2Q2025-Postal-Eng-181125.pdf
[S133]: https://www.mcmc.gov.my/skmmgovmy/media/General/pdf2/04-MCMC-2Q2026-Postal-Eng.pdf
[S134]: https://www.mcmc.gov.my/skmmgovmy/media/General/pdf2/MCMC-IPR-2024_V-241025-2.pdf
[S135]: https://www.customs.gov.my/en/statistic
[S136]: https://www.mcmc.gov.my/en/resources/statistics/postal-courier-pocket-book-of-statistics
[S140]: https://developers.openai.com/api/docs/models/gpt-6-luna
[S141]: https://developers.openai.com/api/docs/guides/decisions
[S142]: https://developers.openai.com/api/docs/guides/prompt-caching
[S143]: https://mydhl.express.dhl/content/dam/downloads/my/en/rate-guide/service_and_rate_guide_my_en_2026.pdf.coredownload.pdf
[S144]: https://data.bnm.gov.my/dashboards/exchange-rates
[S145]: https://www.fedex.com/en-my/shipping/surcharges/other-surcharges.html
[S146]: https://www.fedex.com/en-my/customer-support/faq/receiving/tracking-questions/storage-fees.html
[S147]: https://www.ups.com/my/en/support/shipping-support/shipping-costs-rates
[S148]: https://spx.com.my/en/terms-of-service.html
[S149]: https://www.ninjavan.co/en-my/b2b-terms-and-conditions
[S150]: https://www.ninjavan.co/en-my/support/shipper-support/how-to-ship/making-changes-to-my-order
[S151]: https://www.ninjavan.co/en-my/support/consignee-support/parcel-return
[S152]: https://www.westportsholdings.com/wp-content/uploads/2025/2025%20Tariff%20file/New%20Tariff%20Increase_1st%20Feb%202026%281%29.pdf?_t=1772682293
