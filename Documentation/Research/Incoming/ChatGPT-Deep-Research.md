# Malaysia-First Cross-Border Shipment Compliance: Evidence, Formulas, Rules, and Pitch Claims

## Independent research prompts

### Copy-paste prompt for Claude

```text
You are independently researching and adversarially fact-checking a hackathon concept: a carrier-neutral autonomous shipment compliance, pre-clearance readiness, and exception-resolution copilot, Malaysia-first with ASEAN regional expansion.

Your job is NOT to agree with the concept. Your job is to try to break every claim, number, formula, rule, and business assumption before it reaches a six-minute pitch.

Use current information as of 5 December 2026.

Research primarily from primary and authoritative sources:
- Royal Malaysian Customs Department (RMCD / JKDM)
- DOSM / OpenDOSM
- MATRADE / MITI
- ASEAN Secretariat / ASEANstats
- WTO
- WCO
- Ministry of Transport Malaysia / CAAM
- Suruhanjaya Tenaga
- official regulator websites
- official carrier documentation from DHL, FedEx, UPS
- official Shopee/SPX materials where relevant

Secondary/vendor sources may be used only for competitor claims or clearly labelled context.

Research and fact-check:

1. Malaysia merchandise trade:
   - latest available monthly and YTD 2026 figures
   - 2025 full-year figures
   - ASEAN share and China share
   - imports, exports, total trade
   - exact period, units, denominator, and publication date

2. Malaysia and ASEAN e-commerce:
   - Malaysian e-commerce income
   - international vs domestic e-commerce income
   - ASEAN goods trade
   - cross-border e-commerce evidence
   - MSME/export adoption where primary data exists
   - do NOT confuse e-commerce income with parcel GMV or customs shipment volume

3. Logistics:
   - air cargo volumes
   - parcel/courier volumes only where recent and reliably measured
   - customs documentation and clearance delay evidence
   - exact distinction between elapsed delay, active human touch time, customs processing time, and carrier guidance

4. Malaysian customs process:
   - Customs Form No. 1 / K1
   - commercial invoice
   - packing list
   - AWB / B/L
   - MyCIEDS
   - Pre-Arrival Processing
   - ePAM
   - permits / other government agencies
   - HS classification
   - country of origin
   - preferential origin / ATIGA / ACFTA
   - Low Value Goods regime
   - duty and tax basis where verified

5. Commodity case:
   Validate a realistic synthetic China-to-Malaysia air shipment involving a 1.7L consumer electric kettle.
   Verify whether the Malaysian Energy Commission regulatory category applies.
   Identify what can and cannot safely be claimed about Certificate of Approval, exemption, SIRIM, import clearance, and sale/distribution.
   Do NOT invent an HS subheading or duty rate if not found in an authoritative tariff source.

6. ASEAN lane:
   Design one defensible ASEAN example, preferably Thailand-to-Malaysia or Malaysia-to-Singapore/Brunei.
   Verify the relevant customs/origin framework.
   Clearly distinguish destination regulatory requirements from preferential-origin documentation.
   Do not imply ASEAN has one unified customs regime.

7. Business impact:
   Audit formulas for:
   - baseline human touch time
   - automated human touch time
   - exception rate
   - addressable exception rate
   - human review rate
   - false readiness
   - false positive rate
   - rework
   - adoption
   - capacity savings
   - realized cash savings
   - model/API cost
   - fixed cost
   - net monthly savings
   - ROI
   - payback
   - break-even volume
   - sensitivity analysis

   Perform dimensional/unit checks.
   Separate:
   A. verified external facts
   B. measured prototype metrics
   C. assumptions
   D. illustrative worked examples
   E. projections

   Do not convert national trade value into TAM.
   Do not claim a reduction in customs holds without causal measurement.
   Do not equate labor capacity released with cash savings unless staffing/overtime actually changes.

8. Competitors:
   Fact-check overlapping capabilities from CargoWise, KlearNow.AI, Descartes, DHL, FedEx and other relevant systems.
   Identify what is actually differentiated versus merely table stakes.

9. Pitch:
   Produce only 3–5 strong numeric claims suitable for a judge-facing slide.
   Every claim must include:
   - exact number
   - exact denominator
   - geography
   - period
   - publication date
   - source title
   - exact URL
   - limitation/caveat
   - slide-ready sentence
   - likely skeptical judge question and answer

10. Claims to ban:
   Explicitly list any attractive but unsupported claims we should NOT use.

11. Evidence ledger:
   Create a Markdown table with:
   claim_id | claim | value | unit | geography | period | source | URL | publication date | page/table/section | confidence | caveat | pitch-safe?

12. Adversarial review:
   Assume another researcher has independently produced findings. For each major claim, write:
   - what would falsify it
   - what wording would overstate it
   - how you would independently reproduce it

Be especially skeptical of:
- “most customs delays are documentation errors”
- generic average customs-delay statistics
- “we save 24–48 hours”
- unsupported customs-hold costs
- using RM trillions as TAM
- “AI replaces customs checking”
- “ASEAN has unified rules”
- fabricated parcel counts
- made-up duty rates or HS codes
- vendor productivity claims presented as industry averages

Output should be concise enough to use during a hackathon, but evidence-heavy and source-complete.
```

### Concise Codex repo-audit prompt

```text
Audit this repository READ-ONLY.

Use parallel read-only subagents if available.

Objectives:
1. Locate every existing research, source, evidence-bank, regulatory, business-impact, pitch, ROI, savings, timing, volume, exception-rate, API-cost, and formula reference.
2. Do not modify application code.
3. Produce research/EVIDENCE-AUDIT.md containing:
   - file/path and line reference
   - existing claim/formula
   - variable definitions
   - units
   - source URL/source ID
   - calculation check
   - status: VERIFIED / ASSUMPTION / ILLUSTRATIVE / STALE / UNSUPPORTED / CONFLICT
   - recommended corrected wording
4. Dimensional-check every formula.
5. Specifically detect:
   - national trade value treated as TAM
   - hours confused with elapsed delay
   - shipments/parcels/declarations confused
   - gross/net/chargeable weight confused
   - items/cartons/packages confused
   - capacity savings treated as cash savings
   - double-counted savings
   - ROI denominator mistakes
   - monthly/annual mismatches
   - percentage vs percentage-point errors
6. Identify all claims requiring fresh web verification.
7. Create research/FORMULAS.md with corrected formula definitions and no invented inputs.
8. Create research/CLAIM-LEDGER.md containing only claims that can be traced to a source or explicitly labelled assumption.
9. If Claude findings and OpenAI Deep Research findings are later placed in the repo, compare them claim-by-claim and output research/CROSS-CHECK.md.
10. Do not infer missing numbers. Mark blockers explicitly.

Return a concise summary of:
- strongest verified claims
- formulas that changed
- unsupported claims removed
- missing inputs we must measure during the hackathon
- exact files that need human review.
```

I can independently research the same material here, but I cannot run Claude or Codex or see their outputs unless you provide them.

## What your existing repository already gets right — and what needs upgrading

I could access several of the preparation documents through your uploaded-file library, though not a live Git checkout of the entire repository. The current evidence file already correctly warns against converting Malaysia's trade value into TAM, claiming undocumented error prevalence, or presenting 24–48 hours as product savings. fileciteturn2file0 The pitch evidence bank also explicitly bans claims such as “most holds are documentation failures,” “14.3% savings from our AI,” “24–48h saved per shipment,” or “100% legal compliance.” fileciteturn2file2

The repository also already contains one business-impact formula:

`monthly shipments × issue fraction × fraction resolved × minutes avoided / 60 = potential staff hours`

and gives an illustrative `1,000 × 20% × 60% × 25 / 60 = 50 hours/month` example. fileciteturn2file0

That formula is **dimensionally correct** if each term is defined very narrowly:

`shipments/month × dimensionless × dimensionless × minutes/shipment × hour/60 minutes = hours/month`

But it is incomplete as an ROI formula. It measures **potential staff-capacity release on addressable exceptions**, not actual cash savings. It currently omits adoption, false positives, residual human review, unresolved cases, model cost, platform cost, fixed cost, and whether released capacity can actually be converted into avoided payroll or overtime. fileciteturn2file0

The kettle demo scenario is also already sensibly constrained: 100 units on the invoice, 120 units / 12 cartons initially on the packing list, 10 cartons / 50 kg on the AWB, then document revisions that resolve one issue and introduce another. The file correctly warns that a prototype cannot prove regulatory approval authenticity without an authoritative service. fileciteturn2file1

So the repository has a good safety instinct. The next step is to give it **current 2026 numbers, cleaner formulas, and stronger regional evidence**.

## The strongest Malaysia and ASEAN numbers you can safely use

The most current official Malaysian merchandise-trade release available as of 5 December 2026 is DOSM's **October 2026** release, published 20 November 2026. Malaysia recorded **RM436.6 billion in merchandise trade in October 2026**, with exports of **RM239.2 billion** and imports of **RM197.4 billion**. From January through October 2026, total merchandise trade reached about **RM3.3 trillion**, up 33.2% year-on-year. These are merchandise-trade values, not shipment counts, logistics revenue, or TAM. citeturn205019search0turn205019search2

The regional angle is unusually strong this year. In October 2026, Malaysia's trade with ASEAN reached **RM114.26 billion**, equal to **26.2% of Malaysia's total trade that month**; ASEAN exports were RM65.54 billion and imports RM48.73 billion. citeturn205019search1 Earlier MITI data put January–September 2026 Malaysia–ASEAN trade at **RM744.02 billion**, up 29.0% year-on-year. citeturn474132search8

For a full-year stable comparison, Malaysia–ASEAN trade was **RM777.61 billion in 2025**, representing **25.4% of Malaysia's total trade**; exports to ASEAN were RM457.62 billion. Singapore, Thailand and Vietnam were the three largest ASEAN export markets listed in MITI's 2025 report. citeturn474132search9

At the ASEAN-wide level, ASEANstats reports **US$4.3706 trillion of merchandise trade in 2025**, comprising US$2.2260 trillion of exports and US$2.1446 trillion of imports. That is regional merchandise trade, not e-commerce, parcel count or customs-declaration count. citeturn708085search4

Malaysia's e-commerce economy gives you another useful, but very different, number. DOSM reports **RM1.2881 trillion of e-commerce income in 2024**, of which **RM138.0 billion was international-market e-commerce income** and RM1.1501 trillion domestic. B2C income was RM374.7 billion and B2B RM879.6 billion. “E-commerce income” is DOSM's establishment-level transaction-income measure; it is **not cross-border parcel GMV, customs value or logistics revenue**. citeturn708085search7

More recent DOSM quarterly data show **RM335.8 billion of e-commerce income in Q3 2026**, and approximately RM1.3 trillion for full-year 2025. Again, these are economy-wide e-commerce transactions, including B2B and services, so they should support the “digitized commerce is economically large” story rather than size your product market. citeturn831944search5turn831944search0

Air freight gives the physical-flow story. Malaysia handled **1.0731 million metric tonnes of air cargo in 2024**, up 15.5% from 2023; **817,000 tonnes, or 76.1%, were international air cargo**. The Ministry of Transport attributes the improvement partly to international cargo, e-commerce shipments and supply-chain changes. citeturn831944search8 CAAM's 2026 outlook forecast Malaysia's air-cargo traffic measured in FTK to grow **2%–5% in 2026**, with e-commerce among the cited supporting factors. Do not compare the FTK growth forecast directly with tonnes handled—they are different units. citeturn831944search9

For the regional digitization thesis, the ASEAN Single Window is real and already substantial: **all ASEAN Member States were exchanging ATIGA e-Form D and the ASEAN Customs Declaration Document through the ASW by June 2025**. ASEAN's own 2025 trade-facilitation assessment reports an **83% implementation rate** across its core facilitation measures, versus 70.4% globally. This strongly supports a pitch that the region is already digitizing trade documents and that your product is an intelligence/exception-resolution layer on top—not an attempt to “digitize paper customs from scratch.” citeturn205019search4turn708085search2

A particularly relevant Malaysia-business bridge is MDEC's National E-Commerce Strategic Roadmap data: it reports **277,233 cumulative businesses exporting via e-commerce from 2017–2024**. MDEC warns that some programme counts can contain overlap in other MSME metrics, so use the exporting-business number as an ecosystem indicator, not as a count of unique potential buyers for your software. citeturn831944search4

### The five pitch-safe numeric claims I would shortlist

| Pitch claim | Exact boundary | Why it is useful |
|---|---|---|
| **RM3.3T** Malaysia merchandise trade, Jan–Oct 2026 | goods trade; national; cumulative | Establishes scale of trade flows |
| **RM114.26B / 26.2%** Malaysia–ASEAN trade in Oct 2026 | one month; total trade | Supports regional ASEAN thesis |
| **US$4.3706T** ASEAN merchandise trade in 2025 | all ASEAN; goods | Shows regional economic scale |
| **1.0731M tonnes** Malaysian air cargo in 2024; 76.1% international | airport cargo tonnage | Grounds the air-freight workflow |
| **RM138.0B** Malaysia international e-commerce income in 2024 | establishment e-commerce income | Supports cross-border digital-commerce relevance |

Every one of those is defensible if you retain the denominator and period. None is your TAM. citeturn205019search0turn205019search1turn708085search4turn831944search8turn708085search7

## Malaysian customs rules that support the product

Your product should be described as operating **before or around declaration readiness and supporting-document resolution**, not as “AI clearing customs.”

Royal Malaysian Customs' Pre-Arrival Processing permits importers to lodge the import declaration before arrival for **air and sea** shipments. RMCD states that Customs Form No. 1 must be submitted before the vessel or aircraft arrives under the PAP flow, and permits or approvals from other agencies must be submitted where necessary. Customs can then determine immediate release, physical examination or other action. That is excellent support for the core idea: the value of having shipment information correct **before arrival** is already embedded in Malaysian customs procedure. citeturn474132search2

RMCD's MyCIEDS system is the official system for electronic submission of supporting documents associated with customs declarations. Its stated document categories include **invoice, packing list, Certificate of Origin, exemption letters and other relevant documents**. RMCD says importers, exporters or customs agents making declarations generally submit supporting documents through MyCIEDS, subject to stated exceptions such as AEO arrangements. MyCIEDS does not replace permit systems such as ePermit. citeturn474132search0

For courier air imports, RMCD's ePAM documentation is especially useful because it explicitly lists data fields including **air waybill number, importer/exporter, quantity, package weight, CIF commercial value, goods description, six-digit tariff code and country of origin**. This is almost a direct specification for the normalized shipment object your prototype should produce. citeturn474132search3

FedEx's Malaysia regulatory alert dated **13 August 2025** states that Malaysian import/export declarations must contain full and accurate item details, including package description, goods description, weight/measurement/quantity, actual value and country of origin; its implementation note references 3 July 2025. This is carrier guidance rather than the statute itself, but it is highly useful for operational language. citeturn873781search13

DHL Malaysia's April 2026 customs guidance lists commercial invoice, packing list, K1, B/L or AWB, and additional licensing/origin/permit material depending on the shipment. DHL also says Malaysia clearance normally takes 24–48 hours after arrival and identifies document accuracy as one factor affecting clearance. That **must not be turned into “our product saves 24–48 hours.”** citeturn873781search0 DHL separately says shipment/documentation issues may cause release to take 24–48 hours after arrival. That is carrier operational guidance, not an industry-wide observed mean. citeturn873781search1

Preferential origin is another concrete intelligence layer. RMCD states that an importer claiming preferential treatment under an FTA needs the import declaration, appropriate proof of origin and supporting documents. Under **ATIGA**, acceptable proof includes Form D, a Declaration of Origin by a Certified Exporter, or e-Form D; under the **ASEAN–China FTA**, the listed proof is Form E. citeturn474132search1

This gives you a clean contrast:

- **China → Malaysia:** same Malaysian destination compliance may apply, while a preferential-tariff claim can involve ACFTA origin proof such as Form E. citeturn474132search1
- **Thailand → Malaysia:** Malaysian destination requirements still apply, while a qualifying preferential claim may use ATIGA origin proof such as e-Form D. citeturn474132search1turn205019search4

That is a much more defensible “regional intelligence” demo than pretending the regulations themselves become universal across ASEAN.

The Low Value Goods regime must be kept separate. Malaysia's LVG sales-tax rules apply to qualifying goods sold online at a price not exceeding **RM500**, with a **10% LVG sales-tax rate** and seller-registration threshold of **RM500,000 in LVG sales over 12 months**. The tax has applied since 1 January 2024. That regime is not the right basis for your 100-kettle commercial consignment demo unless you intentionally design an LVG e-commerce case. citeturn474132search4turn474132search5

### The kettle case is defensible

The Malaysian Energy Commission explicitly lists **kettles** among consumer electrical equipment requiring attention to Certificate of Approval requirements. Its 2024 equipment-approval guideline specifies the kettle category as portable liquid-heating equipment with capacity not exceeding **15 litres** for specified uses such as hot beverages or cooking. A 1.7L consumer electric kettle therefore fits the published category description far better than a generic “electrical device” example. citeturn474132search6turn474132search7

For the hackathon, the safe logic is:

> “The product appears to match a regulated consumer electrical-equipment category. The system therefore requires the applicable approval or exemption evidence before marking its supported compliance checks complete.”

Do **not** say:

> “HS 8516.xx automatically means CoA required and duty is X%.”

I have not established a current official Malaysian tariff-line ruling or exact applicable duty rate for your synthetic kettle from an authoritative tariff source in this research. Keep HS classification as a suggestion/evidence task unless you verify the exact tariff item separately.

### Shipment data model for the demo

Your current synthetic scenario remains good. fileciteturn2file1

A credible version is:

| Data | Invoice | Packing list v1 | AWB | Regulatory evidence |
|---|---:|---:|---:|---|
| Product | 1.7L household electric kettle | same | general shipment description | ST category evidence |
| Quantity | 100 units | 120 units | not necessarily item-level | — |
| Packages | — | 12 cartons | 10 packages/cartons if same packaging scope | — |
| Gross weight | — | 50 kg or other chosen value | 50 kg | — |
| Origin | China | China | China | — |
| Destination | Malaysia | Malaysia | Malaysia | — |
| Approval | — | — | — | initially missing |

The key domain point is that **100 items and 10 cartons are not contradictory** because they use different units. The system must compare like-for-like fields and understand unit semantics. Gross weight, net weight and chargeable weight must also not be automatically compared as though they are the same measurement.

Then upload packing list v2:

`120 units → 100 units`, `12 cartons → 10 cartons`, but change gross weight `50 kg → 55 kg`.

That creates the replanning moment: two issues close; a new one appears.

## Business-impact formulas that will survive judge scrutiny

The safest business model begins with **measured human touch time**, not customs-delay time.

Let:

- `N` = shipments processed per month `[shipments/month]`
- `A` = adoption/coverage fraction `[0–1]`
- `T_base` = measured average active human touch time per covered shipment before product `[minutes/shipment]`
- `T_auto` = measured average active human touch time per covered shipment after product, including escalations and correction handling `[minutes/shipment]`
- `C_labor` = loaded human labor cost `[MYR/hour]`
- `R_cash` = fraction of released capacity that genuinely converts to avoided cash expenditure `[0–1]`
- `C_model` = model/API cost per covered shipment `[MYR/shipment]`
- `C_var` = other variable platform cost per covered shipment `[MYR/shipment]`
- `C_fixed` = fixed monthly operating cost `[MYR/month]`
- `I0` = one-time implementation/integration cost `[MYR]`

Then:

**Covered shipments**

`N_covered = N × A`

Units: shipments/month.

**Baseline human hours**

`H_base = N_covered × T_base / 60`

Units: hours/month.

**Post-automation human hours**

`H_auto = N_covered × T_auto / 60`

Units: hours/month.

**Capacity hours released**

`H_saved = H_base − H_auto`

Units: hours/month.

This is a **capacity** metric, not automatically cash savings.

**Capacity value**

`V_capacity = H_saved × C_labor`

Units: MYR/month.

**Realized labor cash savings**

`S_labor = V_capacity × R_cash`

Units: MYR/month.

If `R_cash = 0`, the product may still improve capacity/SLA without lowering payroll. If `R_cash = 1`, you are assuming every released hour becomes avoided labor spend—which is rarely safe without evidence.

**Monthly variable AI/platform cost**

`C_usage = N_covered × (C_model + C_var)`

Units: MYR/month.

**Net monthly operating benefit**

`B_net = S_labor + S_other_verified − C_usage − C_fixed`

Units: MYR/month.

`S_other_verified` should only include costs you have actually measured or can defensibly attribute. Do **not** insert “avoided customs delay cost” unless you have a measured causal estimate.

**Operating ROI**

`ROI = B_net / (C_usage + C_fixed)`

This is one valid operating ROI convention if `B_net` already means net benefit. If you instead define gross benefits separately, use:

`ROI = (Gross benefit − Total cost) / Total cost`

State which convention you use.

**Payback period**

`Payback_months = I0 / positive monthly operating cash benefit`

Only compute this if monthly benefit is positive.

**Break-even covered shipment volume**

Let per-covered-shipment realized labor value be:

`v = ((T_base − T_auto) / 60) × C_labor × R_cash`

and variable cost:

`c = C_model + C_var`

Then:

`N_break-even = C_fixed / (v − c)`

This only exists if `v > c`.

**Annualization**

`Annual net benefit = Σ monthly net benefit`

Prefer summing actual monthly values rather than simply multiplying by 12 if volumes or adoption vary.

### Exception-specific formula from your current repo

Your existing narrow formula can stay as a secondary metric:

`H_exception_saved = N × A × E × R × ΔT / 60`

where:

- `E` = fraction of shipments containing addressable exceptions
- `R` = fraction of those exceptions actually resolved with reduced human work
- `ΔT` = human minutes avoided per successfully addressed exception

This yields potential exception-handling capacity hours/month. fileciteturn2file0

Do not add that saving again to the average-touch-time saving above; that would double count the same labor improvement.

### Safety and quality formulas

For a compliance application, I would actually make **false readiness** more important than generic “accuracy.”

`False readiness rate = cases marked ready that are truly not ready / all truly-not-ready cases`

This is effectively the false-negative rate for blockers.

`False positive rate = truly-ready cases incorrectly blocked / all truly-ready cases`

`Readiness precision = truly-ready cases marked ready / all cases marked ready`

`Rework rate = cases requiring another correction cycle / cases processed`

`Human review rate = cases escalated for human review / cases processed`

`Automation completion rate = cases completed without human intervention / cases processed`

Keep “automation rate” separate from “correctness.” A system can automate 90% and be unsafe.

### Hypothetical sensitivity example — do not pitch as observed

The table below is **illustrative mathematics only**. Every operational input is invented solely to show how sensitivity works.

| Input | Low | Base | High |
|---|---:|---:|---:|
| Monthly shipments | 5,000 | 20,000 | 50,000 |
| Coverage/adoption | 60% | 80% | 90% |
| Baseline avg touch | 4 min | 6 min | 8 min |
| Post-product avg touch | 3 min | 3 min | 3 min |
| Loaded labor | RM35/h | RM40/h | RM45/h |
| Cash-realization factor | 25% | 50% | 75% |
| Model cost | RM0.80/covered shipment | RM0.60 | RM0.40 |
| Fixed monthly cost | RM10,000 | RM12,000 | RM15,000 |
| Capacity hours released | 50 h | 800 h | 3,750 h |
| Capacity value | RM1,750 | RM32,000 | RM168,750 |
| Realized labor cash value | RM438 | RM16,000 | RM126,563 |
| Model cost | RM2,400 | RM9,600 | RM18,000 |
| **Net after model + fixed** | **−RM11,963** | **−RM5,600** | **RM93,563** |

That is actually a useful business story: **automation does not automatically create ROI**. Volume, touch-time reduction, labor economics and ability to convert capacity into real cash matter. A product-minded judge will respect that more than a fake “80% savings” slide.

## What the market reality means for positioning

Do not pitch “AI reads customs documents” as differentiation. CargoWise explicitly markets an AI Document Validation Agent embedded in customs workflows, turning shipment documents and product details into structured information and compliance recommendations. citeturn357715search2turn357715search12

KlearNow.AI publicly markets document structuring, exception management, customs filing and compliance audits; its trade-compliance product also describes AI checks around HS codes, values and required documents. citeturn357715search11turn357715search34

Descartes already provides customs-compliance tooling, AI-related compliance products and document/declaration automation integrations. citeturn357715search6turn357715search36

Shopee itself is directly relevant to cross-border logistics: its Malaysia Direct Programme describes cross-border services including warehouse handling, international transport, import/export customs clearance and final delivery; its terms also contemplate incorrect or untimely invoice/material provision and goods being detained because of border or prohibited-item issues. citeturn357715search0turn357715search1

That means your pitch should be:

> **Existing systems digitize customs and documents. We focus on the unresolved operational loop: detecting an exception, grounding it in destination and enterprise rules, getting the right correction, preserving case state, and re-planning when new evidence changes the shipment.**

That is a prototype differentiation. Do not claim nobody else has adaptive exception-resolution workflows; CargoWise's recent public messaging explicitly discusses connected AI agents across customs workflows, so commercial uniqueness remains something you would need to validate. citeturn357715search3

### ASEAN regional story that is concrete rather than hand-wavy

Your regional slide can say:

> “We start with Malaysian destination rules, but the architecture separates shipment facts, destination regulation, commodity rules, enterprise SOPs and origin frameworks. That matters because regional trade is already digitally interconnected—but regulatory obligations remain jurisdiction-specific.”

That is supported by the ASEAN Single Window's regional document exchange, AHTN's common eight-digit ASEAN tariff nomenclature, and continuing member-state customs systems rather than a single supranational customs authority. citeturn205019search4turn205019search7

A demonstrable second lane could be:

**Thailand → Malaysia, 1.7L electric kettles**

Malaysia destination compliance remains the same ST/RMCD case; the regional difference shown in the demo is **origin evidence**, where an eligible ATIGA preferential claim can use e-Form D rather than the ACFTA Form E used for an eligible China-origin claim. citeturn474132search1turn205019search4

That gives you regional proof without pretending to have encoded Thailand's entire export-control regime.

## Judge-ready evidence ledger and immediate test protocol

### Evidence ledger

| Claim ID | Claim | Source / publication | Exact boundary | Confidence | Pitch-safe? |
|---|---|---|---|---|---|
| MY-TRADE-01 | Jan–Oct 2026 Malaysia trade ≈ RM3.3T | DOSM, Monthly External Trade Statistics Oct 2026, released 20 Nov 2026 | merchandise goods, cumulative Jan–Oct | Very high | Yes citeturn205019search0 |
| MY-ASEAN-01 | Oct 2026 Malaysia–ASEAN trade RM114.26B, 26.2% of Malaysia total | MATRADE Oct 2026 Trade Performance | one month | Very high | Yes citeturn205019search1 |
| ASEAN-01 | ASEAN 2025 merchandise trade US$4.3706T | ASEANstats | goods, all ASEAN | Very high | Yes citeturn708085search4 |
| ECOM-01 | Malaysia international e-commerce income RM138.0B in 2024 | DOSM ICT & E-Commerce by Establishment | establishment e-commerce income, not parcel GMV | Very high | Yes with caveat citeturn708085search7 |
| CARGO-01 | Malaysia 2024 air cargo 1.0731M tonnes, 76.1% international | MOT Malaysia Transport Statistics 2024 | airport cargo, 2024 | Very high | Yes citeturn831944search8 |
| PAP-01 | Malaysia supports pre-arrival processing for air and sea | RMCD PAP | conditional procedure | Very high | Yes citeturn474132search2 |
| DOC-01 | MyCIEDS accepts invoice, packing list, COO, exemptions etc. | RMCD MyCIEDS FAQ | supporting-document submission | Very high | Yes citeturn474132search0 |
| ORIGIN-01 | ATIGA includes e-Form D; ACFTA uses Form E | RMCD Rules of Origin FAQ | preferential claims; conditions apply | Very high | Yes citeturn474132search1 |
| KETTLE-01 | Portable ≤15L kettle category appears in ST regulated equipment guidance | Energy Commission | category fit only; not complete legal determination | Very high | Yes with caveat citeturn474132search6turn474132search7 |
| DELAY-01 | DHL Malaysia says clearance commonly 24–48h after arrival / issues may affect release | DHL Malaysia | carrier guidance, not average product saving | Medium-high | Only attributed citeturn873781search0turn873781search1 |

### The actual prototype measurements to collect today

Run a tiny controlled test set of perhaps 10–20 **synthetic, labelled** cases. Do not wait for a statistically meaningful benchmark; the purpose is to have honest prototype evidence.

Include:

- clean matching shipment;
- quantity mismatch;
- package-count mismatch;
- gross-weight mismatch;
- legitimate 100-items/10-cartons case that must **not** be flagged;
- missing regulatory evidence;
- ambiguous commodity;
- corrected document resolving an old issue;
- corrected document introducing a new issue;
- unavailable regulatory coverage;
- malicious instruction embedded in an uploaded document.

For each case record:

`expected readiness`, `actual readiness`, `expected issues`, `detected issues`, `false-ready?`, `false-block?`, `human review?`, `elapsed runtime`, `model calls`, `token usage`, `API cost`.

Then compute:

`false readiness`, `false positive rate`, `issue recall`, `readiness precision`, `median runtime`, `average model cost`, and `replanning success`.

These become **measured prototype results**, distinct from every market statistic above.

### Slide-ready wording

**Problem framing**

> “Malaysia moved about RM3.3 trillion in merchandise trade in just the first ten months of 2026. In October alone, ASEAN represented 26.2% of Malaysia's trade. The region is highly digitized, but every cross-border shipment still has to reconcile shipment data, origin, permits and destination-specific rules.” citeturn205019search0turn205019search1

**Why now**

> “ASEAN already exchanges customs and origin documents digitally through the ASEAN Single Window. The opportunity is no longer merely digitizing documents—it is making the exception-resolution process intelligent.” citeturn205019search4

**Malaysia grounding**

> “Malaysia's own customs systems support pre-arrival processing and electronic supporting-document submission. Our prototype sits before the legal release decision: it tries to make the shipment package complete, internally consistent and evidence-backed.” citeturn474132search2turn474132search0

**Regional expansion**

> “The same shipment facts can produce different required evidence depending on destination and trade framework. For example, an eligible ASEAN preferential claim can use ATIGA e-Form D, while an eligible ASEAN–China claim uses Form E.” citeturn474132search1

**Business impact**

> “We don't claim 24 hours saved. Today we measure active human touch time, false-readiness rate, correction cycles and model cost on the same test set. Those are the variables that determine whether this is actually worth deploying.”

### Q&A defenses

**“How much money does this save?”**

> “We don't have a real production pilot yet, so we won't invent a savings percentage. We measure touch-time reduction and model cost today. In production, we'd multiply measured capacity hours by the portion that actually converts into overtime or staffing savings. Capacity and cash savings are deliberately separated.”

**“Why aren't you using Malaysia's RM3.3T trade as your market size?”**

> “Because that would be dimensionally wrong. RM3.3T is goods value crossing the economy, not software spend or shipments. We use it only to establish the economic significance of the workflow.”

**“Why autonomous AI instead of rules?”**

> “Rules are better for deterministic checks such as quantity equality and mandatory gating. The model handles document interpretation, uncertainty, knowledge retrieval, tool selection and deciding what information to request next. The differentiating demo is the stateful correction/replanning loop.”

**“Is the shipment now customs-cleared?”**

> “No. We mark it ready for the supported submission workflow. Customs and other authorized authorities retain the legal clearance/release decision.” citeturn474132search2

**“Does ASEAN mean one ruleset?”**

> “No. ASEAN has regional digitization and common mechanisms such as ASW and AHTN, but destination-country regulation remains jurisdiction-specific. Our architecture deliberately separates regional/origin knowledge from local regulatory requirements.” citeturn205019search4turn205019search7

### Claims I would ban from the pitch

Do not say “most customs delays are caused by documentation.” I found strong operational evidence that bad documentation can cause delays, but no credible current denominator establishing “most.” citeturn873781search2turn873781search6

Do not say “we save 24–48 hours.” DHL's 24–48-hour figure is clearance/release guidance, not measured causal savings from your software. citeturn873781search0turn873781search1

Do not say “RM3.3 trillion is our TAM.” It is Malaysia's Jan–Oct 2026 merchandise-trade value. citeturn205019search0

Do not say “ASEAN has one customs system.” The ASEAN Single Window connects national systems; member-state customs requirements continue to matter. citeturn205019search4turn205019search7

Do not say “100 items vs 10 cartons is a mismatch.” They are different units.

Do not compare AWB chargeable weight with packing-list gross weight unless you know the fields have the same semantic meaning.

Do not claim exact kettle duty rates or definitive tariff classifications until an authoritative Malaysian tariff source has been verified for the exact product.

Do not present a vendor case-study productivity figure as an industry average. Descartes, CargoWise and KlearNow can be used to prove that the category is commercially real, not to prove your product's savings. citeturn357715search9turn357715search2turn357715search11

### Cross-check protocol for Claude, Codex and this research

Use one shared claim ID per claim. Each researcher independently records `value, unit, geography, period, denominator, primary URL, publication date, caveat`.

A claim only becomes **GREEN / PITCH-SAFE** when:

1. at least one authoritative primary source directly supports it;
2. every number has a unit and time period;
3. the denominator is explicit;
4. Claude and Deep Research do not materially disagree;
5. Codex's repo audit finds no conflicting use elsewhere;
6. arithmetic can be reproduced;
7. its pitch wording is narrower than or equal to what the source actually establishes.

If two sources conflict, keep both and prefer the more recent authoritative release only after checking whether one is provisional, revised, monthly, annual or uses a different statistical definition.

The remaining major blocker is **not the market evidence**. It is the absence of measured real-world human touch time and exception prevalence for your target operator. Your repository already acknowledges that limitation. fileciteturn2file0 For today's pitch, the correct move is to use authoritative scale and regulatory evidence externally, then generate your own clearly labelled prototype metrics during the hackathon rather than inventing industry savings.