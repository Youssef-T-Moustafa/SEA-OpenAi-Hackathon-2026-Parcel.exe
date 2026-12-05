# Parcel.exe — Impact Analysis

**Team handoff · Evidence checked 5 December 2026**

One-file brief for the app and pitch, consolidated from the reviewed research published in commit `a34d985` on `Prod`. All amounts retain their conditions. Public fees are verified source facts; recorded usage comes from synthetic cases; savings below are conditional calculations, not measured customer outcomes.

## What the team can say

Our model-token calculation is **US$1,416.18 or US$1,643.84 per million processed cases**, under two explicit pricing scenarios using the recorded document workload and its two clarification rounds. Avoidable costs differ by carrier and service: use the applicable storage, document-handling or additional return charge. Freight and correctly payable duties/taxes remain payable.

At **10,000 processed cases**, model tokens cost **RM59.35 or RM68.88** using the dated exchange-rate reference. Ten qualifying DHL 5kg charged storage-days would avoid RM575, leaving **RM515.65 or RM506.12 before other costs**. FedEx and Westports examples are below. SPX, UPS and Ninja Van amounts that were not verified stay **N/A**, not zero or a borrowed DHL rate.

## 1. Volume: scale context, not customers or eligible cases

| Period | RMCD e-Declare K1 imports | K2 exports | Combined total | Calculated combined monthly average |
|---|---:|---:|---:|---:|
| 2024, 12 months | 5,424,516 | 5,685,033 | 11,109,549 | 925,795.75 |
| 2025, 12 months | 5,687,410 | 5,551,283 | 11,238,693 | 936,557.75 |
| 2026 Jan–Oct, 10 months | 4,849,936 | 4,391,583 | 9,241,519 | 924,151.90 |

Sources: [S127], [S128], [S129], monthly online-service tables. These are **transactions, not unique parcels**. Monthly average = reported total / months counted. Keep this series separate from RMCD annual-report totals, which differ. November 2026 was not reported in the inspected table; December was incomplete. No full-year 2026 actual is claimed.

Separately, MCMC reports **6,864,600 international courier packages/parcels in H1 2026**, averaging **1,144,100 per month** [S133]. Both directions are combined; counts convert published rounded thousands and do not establish individual-parcel precision. Do not add these to customs transactions or invent a directional parcel split. Neither source establishes a paperwork-error rate, our adoption, or avoidable holds.

Use a customer's **actual eligible processed cases** for commercial economics. If purely illustrating 100% coverage and one case per reported unit, the 2026 customs monthly average implies US$1,308.77 / US$1,519.15 in model tokens; the separate courier average implies US$1,620.26 / US$1,880.71. These mappings are assumptions, not market forecasts.

## 2. OpenAI cost: what was calculated

Verified GPT-6 Luna rates, **USD per million tokens**, Standard short context without regional premium [S140], [S141], [S142]:

| API | Ordinary input | Cache read | 30-minute cache write | Output |
|---|---:|---:|---:|---:|
| Responses | 0.10 | 0.01 | 0.125 | 0.50 |
| Decisions | 0.10 | 0.01 | 0.125 | 0 |

**Scenario A:** all non-cache-read input treated as ordinary input. **Scenario B:** all recorded input on both APIs treated as 30-minute cache writes. These are sensitivity scenarios, not a confidence interval or upper/lower bounds on the complete bill. Cache writes replace the ordinary rate; reasoning is already included in output. Other models, tiers, retention periods, regions and long contexts need their applicable rates.

| Recorded workload | Initial cases / runs | Calls | USD per initial case A | USD per initial case B |
|---|---:|---:|---:|---:|
| Document first pass | 13 / 13 | 69 | 0.001357146154 | 0.001576884615 |
| Structured-text first pass | 13 / 13 | 56 | 0.000465253846 | 0.000518355769 |
| **Documents plus recorded follow-ups: selected basis** | **13 / 15** | **77** | **0.001416184615** | **0.001643836538** |

Selected cohort: **118,379 input / 13,145 output tokens**, total **US$0.0184104 / US$0.021369875**, divided by **13 initial cases**, not 15 runs. Do not add the alternative structured-text route to document costs. Two follow-ups are the observed synthetic mix, not a production follow-up rate or evidence every case resolved.

These are repository recordings, not independently witnessed live execution or invoices. The meter omits cache-write details, actual tier and provider IDs; some retries/failure usage may be absent. Zero cache reads does not mean zero writes. Hosting, messaging, storage, oversight, billing additions and other costs are excluded.

**Currency reference:** US$1 = **RM4.1905**, BNM, **4 December 2026 at 12:00** [S144]. This is a dated comparison rate, not actual API billing FX.

| Assumed processed cases/month | Token USD, A / B | Token MYR, A / B | Whole 5kg charged shipment-days to cover tokens, A / B |
|---|---:|---:|---:|
| 10,000 | 14.16 / 16.44 | 59.35 / 68.88 | 2 / 2 |
| 100,000 | 141.62 / 164.38 | 593.45 / 688.85 | 11 / 12 |
| 1,000,000 | 1,416.18 / 1,643.84 | 5,934.52 / 6,888.50 | 104 / 120 |

The final column uses `ceil(unrounded token cost / RM57.50)` for the specific DHL example. It covers **tokens only**, not the business. Avoided days may belong to fewer shipments. At one million cases, even 100 such days leaves **−RM184.52 / −RM1,138.50** after tokens, before other costs.

## 3. Carrier comparison

Representative Malaysia coverage across express, last mile and sea freight—not every provider or contract. A published fee is not proof the app can prevent it.

| Provider / workflow | Verified public evidence | What can enter the impact calculation |
|---|---|---|
| **DHL Express — customs storage** | 2026 Malaysia tariff: RM50/shipment/day + RM1.50/kg/day after three working days, excluding Service Tax. [S143] | Proven reduction in **chargeable** days at carrier-assessed weight; worked example below. |
| **FedEx — trade-document handling** | **RM21.20 including stated 6% Service Tax** for product shipments with manual AWB, or digital AWB without an electronic trade document; effective 1 Dec 2024. Page announces suspension from **18 Jan 2027**. [S145] | Only an otherwise chargeable shipment for which digital AWB **and carrier electronic trade-document submission** are actually completed. Uploading to Parcel.exe alone does not avoid this fee; existing FedEx ETD users have no incremental saving from it. |
| **FedEx — storage / billing corrections** | Storage may apply, with payer determined by AWB duty/tax instructions; the inspected Malaysia FAQ supplies no rate/grace period. Separately, customer-requested billing changes after invoicing cost **RM40 per revised/rebilled invoice**, excluding tax. [S145], [S146] | Storage amount stays **N/A** without an applicable quote. Billing changes are a different event from customs-document corrections; count only an evidenced prevented billing charge. |
| **UPS — clearance exceptions** | Current Malaysia page publishes advance-payment charges and previews a new guide effective **20 Dec 2026**. A current applicable Malaysia storage/exception rate was not established in this audit. [S147] | Use the customer's dated exception invoice/rate card. Duties, tax advances and ordinary clearance charges are not automatically avoided by fixing documents. Exclude future guides and overseas-destination storage rates. |
| **SPX Express Malaysia — delivery exceptions / returns** | Terms updated 30 Oct 2026 require accurate instructions; provide up to three delivery attempts before return; allow return costs when SPX is not at fault. Return fee is individually notified, with shipping based on rate cards/quotes. [S148] (§§4.8, 5.12–5.16, 6.1) | Actual **additional return/redispatch cost** prevented by the supported workflow, plus measured handling effort. No universal SPX customs-storage or return amount was verified. Preserve domestic/cross-border scope; do not call a domestic return a customs hold or credit ordinary successful-delivery freight as saved. |
| **Ninja Van Malaysia — documentation / relabelling / returns** | B2B terms cover customs documentation, accurate contents and possible relabelling/repacking charges; freight remains payable for authority detention without Ninja fault. Address-change charges apply only for a more expensive destination area; return fees depend on service/size. [S149], [S150], [S151] | Applicable contracted marginal fee and measured rework, not a flat invented correction fee. Amount **N/A** until rate card/invoice supplied. |
| **Westports — sea-freight container storage** | Container tariff effective **1 Feb 2026**, updated 9 Feb, p4: **20ft out-of-gauge (OOG)** containers have 72 free hours, then **RM37.50 per 24h or part thereof within >72–504h**; higher band thereafter. [S152] | A prevented billable interval in that exact equipment/time band. This is terminal storage per container, not parcel storage, a general container rate, or shipping-line demurrage/detention. Confirm invoice taxes/other charges separately. |

Do not count an elapsed day as a billed day. If both baseline and assisted stays remain within a free period, storage saving is zero. Verify actual weight/equipment, grace periods, billing bands, negotiated fees, taxes and payer. Attribute the benefit to whoever would bear the charge; customer-paid fees are not automatically the forwarder's cash saving. No working carrier integration is established by this brief.

## 4. Conditional money examples

Each row assumes **10,000 processed cases with the same synthetic document/follow-up mix**, and ten eligible charge units genuinely prevented. These are separate illustrations, not provider workload measurements or a cheapest-carrier ranking.

| Example | Avoided charge | After token cost A | After token cost B |
|---|---:|---:|---:|
| DHL: ten 5kg charged shipment-days, after grace | RM575.00, excluding Service Tax | RM515.65 | RM506.12 |
| FedEx: ten qualifying manual-document fees, actual carrier ETD + digital AWB supplied | RM212.00, including stated tax | RM152.65 | RM143.12 |
| Westports: ten 20ft OOG billed intervals in the specified band | RM375.00 at tariff amount | RM315.65 | RM306.12 |

**All results exclude other operating costs.** Normalize tax/currency treatment before combining charges. Existing FedEx ETD users have no incremental saving from digitization already in place. A container may need many documents/calls; remeasure its workload. A flag, corrected document or successful upload alone is not proof of an avoided fee.

## 5. Formulas and required inputs

```text
API USD = sum across calls of:
  (ordinary input × ordinary rate
   + cache reads × read rate
   + cache writes by retention × applicable write rate
   + output × output rate) / 1,000,000
  + other billable provider charges
API MYR = API USD × documented billing MYR/USD

Avoided charge = charge without intervention − charge with intervention
Net cash benefit = evidenced avoided fees + evidenced cash labor reduction
                   − all incremental cash costs
Human hours released = sum(manual active minutes − assisted active minutes) / 60
Capacity value = hours released × documented loaded hourly cost
Whole avoided charge units needed = ceil(total incremental cost / cost per unit avoided)
```

Token categories must be mutually exclusive. Include billable retries/failures. For break-even, require positive marginal avoided cost, non-negative incremental cost and consistent currency/period; missing/invalid inputs produce **N/A**. When modeling only tokens, label the threshold token-only.

For a consistent population with `N` processed cases/month, baseline fraction `p` incurring document-preventable charged holds, prevented fraction `r`, avoided cash `k` per event, API cost `c` and other variable cost `v` per case, fixed incremental monthly cost `F`:

```text
Expected monthly net cash = N × (p × r × k − c − v) − F
Required prevention fraction = (c + v + F/N) / (p × k)
```

Require `N > 0`, `k > 0`, `0 < p ≤ 1`, `0 ≤ r ≤ 1`; a required fraction above 1 is infeasible. No measured `p` or `r` is supplied. Customs examination shares and synthetic HOLD outcomes cannot stand in for them. Use days directly if modeling billed-day equivalents rather than events.

For a mixed portfolio, calculate unique eligible charges separately by carrier/service/route, then subtract API and other costs **once**. Do not multiply national volume by every carrier fee or assume carrier shares. A known-charge subtotal is not a complete saving when other segments are unquantified. Include setup in year-one cash; do not count it twice.

## 6. Time: explicit assumptions, not invented results

At 10,000 cases, assumed net reductions of **1 / 5 / 10 active minutes per case** yield **166.67 / 833.33 / 1,666.67 hours**. No customer manual baseline has been supplied. Assisted time must include review, corrections, rework and false escalations. Capacity released is not cash saved unless expenditure is actually avoided; do not add capacity value and the same labor saving twice.

Recorded document first-pass processing averages **13.371 seconds**; adding the two follow-up processing durations per initial case gives **14.287 seconds** (11.547–19.794 range). This excludes human effort and shipper waiting. The app's `savedMs` is overlapping agent spans, not staff time saved or measured serial speedup.

To measure real impact, capture: case ID; carrier/service/route/date; payer; assessed weight/equipment; baseline and assisted chargeable days/events; tariff/contract/invoice; comparable control or other defensible evidence of prevention; paired active task time; complete API usage/billing; and all incremental costs. Report unresolved/error cases and adverse outcomes as well as successes.

## 7. Pitch wording

> Our economics are carrier-neutral: we compare the cost of processing a case with the applicable provider's avoidable storage, document-handling or return charge. Recorded synthetic document cases imply about US$1,416 or US$1,644 in model tokens per million cases under two pricing scenarios, including recorded clarification rounds. We verified numeric fee examples for DHL, FedEx and Westports, and contract-based conditions for SPX and Ninja Van. Actual customer savings require proof that our workflow prevented the applicable charge.

For a concrete example, use one row from section4 with its conditions. Do not claim a universal saving per shipment, that all holds are document-caused, or that actual customer money/hours have already been saved.

## Sources and reproduction

Sources below were checked for the published 5 December 2026 analysis; this handoff adds no new market claims. Refresh rates and applicability for another date. The UPS RM105/RM161 discovery figures were excluded because current-source verification conflicted; do not reintroduce them from search snippets. Unknown SPX fees remain unknown.

Optional repository reproduction: `node Documentation/Research/impact-analysis.mjs` (offline, no paid calls). The reviewed recording's LF-normalized SHA256 is `6b6e2209f76f273ca2c26c5cd28fde5bf0dc58cc30fd93f966f71129993e7f65`. Three independent reviews, Decimal arithmetic checks and calculator checks passed. This is research/calculation verification, not customer ROI or application acceptance testing.

[S127]: https://www.customs.gov.my/images/01-utama/statistik/sspo24-new.pdf
[S128]: https://www.customs.gov.my/images/01-utama/statistik/Statistik-PO-2025-Disember-2025.pdf
[S129]: https://www.customs.gov.my/images/01-utama/statistik/2026/Oktober_2026_Statistik.pdf
[S133]: https://www.mcmc.gov.my/skmmgovmy/media/General/pdf2/04-MCMC-2Q2026-Postal-Eng.pdf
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
