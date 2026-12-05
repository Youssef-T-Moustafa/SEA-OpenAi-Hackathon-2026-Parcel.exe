# Malaysia regulatory reference and shipment scenarios
Audit: 5 December 2026. Scope: proposed commercial air import of household kettles from China to KLIA, Peninsular Malaysia. This is a bounded research pack, not a legal determination. Claim IDs and inspected source locations are in [SOURCES.md](SOURCES.md). Historical rule support does not establish all current amendments or shipment-specific applicability. Post-2023 amendments exist, including inspected P.U.(A)151/2026 and 338/2026 [REG-10, S69, S70]; the external report's two-amendment summary is stale. These inspections do not establish a consolidated current kettle rule.

## Requirements and their authority
| Topic | Verified reference and applicability | Demo consequence |
|---|---|---|
| Declaration and documents [REG-01] | RMCD's 2023 guide describes accurate K1 declaration with invoice, packing list and AWB/BOL; origin certificates and permits depend on the goods/regime [S54]. | Compare the same consignment and units; do not turn every carrier checklist item into a universal legal requirement. |
| Classification [REG-02] | HS shares six digits internationally [S52]. The 2023 import order distinguishes kettle 8516.79.10 00 from coffee/tea maker 8516.71.00 00 [S55, p 244]. | Sample 8516.71 needs specialist review. Historical heading evidence supports a candidate, not a binding current code or duty rate. |
| Regulated commodity [REG-03] | ST's 2024 guideline lists portable liquid-heating equipment including kettles up to 15 litres [S56, p 25]. | The 1.7L mains kettle plausibly fits; verify exact use, construction, territory, importer and exemptions. This applicability is an inference. |
| Approval process [REG-04] | ST section 6.2 requires importer registration before CoA and identifies equipment/brand/model [S57, pp 49–50]. Conditional Release Letter routes exist [S19]. | Request existing applicable evidence; do not invent an exemption or suggest the agent can issue an approval. A 100-unit commercial resale batch has no demonstrated exemption here. |
| Testing and marking [REG-05] | ST section 6.2 E specifies SIRIM consignment testing OR Product Certification Scheme within CoA validity, with marking obligations [S57]. FAQ describes post-arrival/clearance testing and labels before sale [S18]. | Do not present consignment testing as the only route, or every post-import obligation as a pre-clearance document blocker. |
| Value and FX [REG-07] | RMCD valuation regulations use transaction value subject to conditions/adjustments and official conversion rules [S58, regs 4,5,13]. | USD 2,725 invoice total is not automatically the final customs value. Establish freight/insurance inclusion, valuation basis and official FX; never add included freight twice. |
| Duty/sales tax [REG-08] | Current kettle tariff, preference, exemptions and sales-tax rate remain UNVERIFIED. Historical 2019 sales-tax guide indexed paragraph describes customs value plus duty and excise, if any [S59]; full/current verification incomplete. | No invented flat 5%/10%, landed-cost promise or numeric tax calculation. |
| Origin and ASEAN [REG-09] | RMCD distinguishes ATIGA Form D/e-Form D, ACFTA Form E and RCEP proof pathways [S60]. ASEAN announced e-Form D exchange from January 2024 with technical fallback [S61]. | China dispatch does not prove origin or preference; investigate ACFTA/RCEP where eligible. ATIGA is not automatic because Malaysia is in ASEAN. Each lane needs its own rules. |
| Existing infrastructure [REG-06] | RMCD PAP supports conditional pre-arrival air/sea processing [S11]; MyCIEDS supports document submission after declaration, with AEO and already-submitted NSW/ePermit exceptions [S12]. | Complement these systems. No public filing API or authorized integration was verified. A reported January 2026 rollout plan is not evidence of completed rollout. |

## Responsibility and readiness
Agent: extract with locations, run comparisons, retrieve scoped evidence, choose allowed clarification/recheck/escalation tools and keep versioned history. Deterministic code: arithmetic, access restrictions, stale-version checks and readiness gates. Shipper: confirm commercial truth and supply authorized corrected documents. Coordinator/specialist: resolve ambiguity, classify goods and interpret disputed permits/value; authorize any consequential external action. Customs/regulators retain their authority.

A company SOP is an explicitly fictional routing policy; it cannot waive law. A matching approval PDF is not authentic merely because fields match. Missing or unverifiable mandatory evidence stays review required. “Document checks passed within scope” is different from customs release or permission to sell. External messages, authority lookups and filing are simulated unless actually authorized and implemented.

## Audit of the supplied archive [SAMPLE-01–SAMPLE-05]
Source: user-provided `parcelexe-sample-documents.zip`, SHA256 `64d4cea92ba10572e5830ecfa05854a3a33eb1d1d6ccb6abf64d10ab5d273e5b`. Nine one-page PDFs, optional listing and expectation JSON reviewed; originals unchanged. Dates in November/December 2026 are a historical replay on the audit date, not a live shipment.

- “Good” set: invoice 100 × USD 25 = USD 2,500; freight USD 210 + insurance USD 15 = total USD 2,725. Packing list 10 cartons × 10 = 100 units, net 120 kg/gross 150 kg. AWB 10 pieces, gross 150 kg, chargeable 180 kg. With the fixture's divisor 6000, 10 × 60 × 45 × 40 / 6000 = 180 kg: chargeable greater than gross is legitimate.
- “Problem” revision 1: invoice 100 units with vague “Household items” and HS8516.71; packing list 12 cartons ×10=120 units, net 144 kg/gross 150 kg; AWB10 pieces/gross 150 kg/chargeable 180 kg. Permit modelKT150 differs from packing-listKT170. Consignee abbreviation with matching address is an identity question, not proof of a different company.
- Supplied revised packing list: 100 units/10 cartons/net 100 kg/gross 125 kg. It resolves quantity AND carton count but introduces a 25 kg gross-weight conflict with AWB150 kg. Net-weight change alone is not another contradiction without an authoritative comparison. Other issues remain.
- Twelve identically sized cartons imply 216 kg dimensional weight under the same divisor, but that stems from the carton discrepancy; avoid counting one cause as multiple independent defects. AWB “pieces” must first be mapped to cartons for this case; it is not a universal equivalence.
- Every invoice uses CIF despite air carriage. ICC's CIF rule is sea/inland-waterway only [S62; S53 explanation]. The “good” JSON oracle missed this. Treat it as a draft expectation, not truth.
- Optional earbuds listing compares USD 3 declared value with MYR 129 retail. No separate supporting invoice, exchange basis or matched commercial transaction establishes undervaluation/fraud. Earbuds would require separate radio/battery/transport research; defer.
- “Good” and “problem” sets reuse references. Keep distinct case IDs so fixtures never merge. Keep oracle labels outside runtime model/retrieval context.

## Two coherent scenarios for event-day fixture preparation
These are documentation designs, not newly created PDFs or approved product scope. Preserve the original archive and record any permitted fixture revisions. Contradictions in scenario B are intentional and precisely adjudicated.

| Field | A: KETTLE-CLEAN | B: KETTLE-EXCEPTION |
|---|---|---|
| Lane/product | China → KLIA; declared China origin to be evidenced; 1.7L, 220–240V, 1850W, KT170 | Same product/lane, distinct case identity |
| Commercial facts | 100 units × USD 25; goods 2,500 + freight 210 + insurance 15 = USD 2,725 | Same invoice arithmetic; vague goods description and suspect HS remain explicit issues |
| Initial packing/transport | 10 cartons ×10; net 120 kg, gross 150 kg; AWB10 pieces/gross 150 kg/chargeable 180 kg | Packing 120 units/12 cartons/net 144 kg/gross 150 kg; AWB10 pieces/gross 150 kg/chargeable 180 kg |
| Terms | Propose commercially agreed CIP named KLIA cargo terminal, Malaysia, Incoterms 2020; verify insurance conditions | Same proposed terms correction, requiring parties' agreement; never silently rewrite a contract |
| Classification/approval | Candidate kettle heading from historical source; matching synthetic KT170 approval clearly labelled, authenticity unverified | Supplied KT150 approval mismatch plus uncertain classification; specialist decision required |
| Expected end | Arithmetic/consistency pass within scope; permit authenticity/current legal applicability still review required | After supplied revision: quantity/cartons resolved; gross 125 vs 150 newly conflicting; other blockers retained |

Scenario B adaptive sequence: model selects precise clarification → shipper confirms facts and uploads revision 2 → invalidate checks using revision 1 → re-extract and compare → detect resolved issues and new gross-weight conflict → change plan to weight clarification plus remaining specialist review. Coordinator and shipper views reflect the same case. Human determines actual weight and which authorized source must change; the agent cannot guess it.

The archive contains no final fully corrected sequence. If the team wants a later consistency-passing revision, create it during the permitted build window only after declaring the underlying synthetic facts. Never narrate that outcome as already supplied or measured.

## What must remain unresolved
Current consolidated import orders/amendments, binding classification, tariff/tax/exemption rates, specific approval validity/holder/model/consignment coverage and authenticity, insurance/contract terms, actual origin entitlement, broker validation and lawful filing access. These gaps support a credible escalation demonstration; they do not justify fake regulatory certainty.

## Team Context bank:13-sample research matrix
This expands research to the team's proposed parcels without approving a scope change or replacing the audited kettle packet. Sample IDs here are the Context bank's S1–S13, not source-ledger IDs. No current national tariff extension or product-specific ruling is implied.

| Team sample | Supported candidate and branch | Evidence needed / safe outcome | Sources |
|---|---|---|---|
| S1 Bluetooth earbuds | 8518.30 candidate; communications and battery checks separate | Brand/model, personal/resale, approval route, battery configuration. Naming goods cannot alone end HOLD. | S75, S78; S55 pp 266–269 |
| S2 spare parts | Insufficient information for a code | Exact component/material/use and host equipment; unresolved→specialist review. | HS method S52 |
| S3 cotton knit T-shirts | 6109.10 candidate for ordinary cotton knitted/crocheted T-shirts | Fibre percentages/construction/design; define new 100%cotton clean fixture explicitly. Scoped pass, not universal clearance. | S90, S91 |
| S4 power bank | 8507.60 if lithium-ion; UN3480/PI965 cargo branch | Chemistry, model, nominalV/ratedWh, quantity/condition, packaging, test/transport evidence and operator acceptance. Hold for DG-qualified review. BatteryUSB alone is not blanket STCoA. | S75, S79–S83 |
| S5 vitaminC gummies | Food/drug category unresolved;1704/2106 candidates, not definitive 2106.90 | Ingredients/dose/claims/label/form and 120 pieces versus packs. Conventional gummy forms occur in NPRA food examples; do not invent supplement-registration rule. | S92, S93, S99 |
| S6 skincare serum | 3304.99 if nonmedicinal skincare | Commercial cosmetic notification/holder/import authority and validity; ingredients/claims/category.12 bottles alone do not establish commercial purpose. | S94, S100 |
| S7 roasted coffee | 0901.21 nondecaf or 0901.22 decaf; MYextension unresolved | Additives, presentation, destination territory, purpose and food/MAQIS entry evidence. Hold until applicable checks established. | S95, S103, S104; S55 pp 124–125 |
| S8 laptopUSD20 | 8471.30 only if portableADP conditions match | Full laptop/parts,≤10 kg, processor/keyboard/display, used/broken/new, transaction evidence, radio/battery/adapter. Clarify, not fraud finding. | S76, S55, S79–S81, S58 |
| S9 luxury-logo handbag | 4202.21 if outer surface leather/composition leather | Material/species, provenance, quantity/purpose and authenticity evidence. Price/logo alone cannot prove counterfeit. | S77, S82 |
| S10 running shoes | 6404.11 plausible;6404.19 alternative | Actual upper/sole materials under surface rules and running/training design. No simplistic no-spikes exclusion. Define clean fixture precisely. | S96 |
| S11 ceramic mugs | 6911.10 porcelain/china versus 6912.00 other ceramic | Food-contact/material facts and applicable lead/cadmium analysis. Blanket clean outcome rejected. | S97, S105–S107 |
| S12 documents 8.2 kg | Weight alone supplies no contradiction or code | Actual contents, packing/count, value/purpose and carrier-service eligibility. Clarify before escalation; legitimate heavy papers are a negative control. | Research inference; no universal weight rule verified |
| S13 medicines | No default 3004.90; ingredient-specific headings | Exact product/ingredients/strength/form/quantity, registration/import route, purpose and postal/baggage distinction. Hold progression and specialist review. | S98, S101, S102 |

### Battery cargo: use the correct regime [TEAM-04]
IATA2026 guidance identifies ordinary power banks as standalone lithium-ion batteries, UN3480/PI965. Baseline cargo conditions include≤30%state-of-charge and prohibition on ordinary passenger-aircraft cargo; operator/state exceptions need qualified review. A Shipper's DG Declaration applies on this path. Equipment-contained batteries have different provisions; do not transpose PI965 or PI966 requirements wholesale to PI967.

`Wh = mAh × nominalV /1000`:20,000 mAh gives 74Wh only with evidenced 3.7V nominal voltage, not USB output voltage. UN38.3 test-summary availability does not mean paper must accompany every consignment. SourceS83 is guidance, not a substitute for full applicable packing/label/training rules and carrier acceptance. No passenger-baggage allowance is a commercialcargo approval.

### Product-specific caveats
- **Food and medicines:** regulatory categorization and HS classification are separate. NPRA's July 2026 FDI guidance includes conventional gummies among food examples; precise formulation/claims can change the branch. Personal medicine baggage provisions do not automatically cover post [S99, S101, S102].
- **Coffee:** S55's historical roasted-coffee provisions distinguish PeninsularMalaysia/Labuan inspection/approval from Sabah/Sarawak permit plus agricultural checks. Reconcile current amendments. MOH entry checks through FoSIM do not mean every food requires an MOH import permit, or that other agencies' controls disappear [S103, S104].
- **Ceramic foodware:** MOH guideline§4 describes consignment lead/cadmium analysis and Hold, Test&Release where evidence is missing/unrecognized. The 2026 amendment updates Reg 28/testing criteria; do not hard-code the older table. Voluntary registration is separate from mandatory food-contact compliance [S105–S107].
- **IP:** the Trademarks Act's narrow small-noncommercial-consignment exception concerns that Part's border measures; it is not blanket permission for counterfeits. No price threshold proves infringement [S82].
- **LVG versus de minimis [REG-11]:** RMCD's current FAQ states 10%LVG sales tax, qualifying sold goods≤MYR 500, and seller registration aboveMYR500,000/12 months. Import de minimis uses a separate CIF-per-consignment and air-courier/postal test; point-of-sale tax does not waive permits. Excluded goods and proof of prior tax matter [S71, S72]. No generic “underRM500 means tax-free” or automatic application to the 100-kettle packet.
