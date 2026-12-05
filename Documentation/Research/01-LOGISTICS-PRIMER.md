# Human learning guide — how cross-border logistics actually works
## 1. Mental model
Physical flow (goods) and information flow (documents, declarations, approvals) are parallel. A shipment can be physically ready while its information is not. The proposed product addresses information readiness, not all logistics operations. A carrier transports; a forwarder coordinates transport and consolidation; a customs broker prepares/submits declarations for authorized clients; an importer bears relevant import obligations; customs and other government agencies decide release/approval. One business may perform several roles. Shipper may be exporter/seller or another sending party. Consignee is recipient, not necessarily importer of record. Authority and liability depend on jurisdiction and arrangements.

## 2. Typical commercial air import journey
1. Seller/importer establish goods, sale terms and product details.
2. Shipper books transport with forwarder/carrier; commercial and packing information is prepared.
3. Carrier/forwarder issues transport record; shipper provides documents, including regulatory evidence when applicable.
4. Forwarder or broker checks information, classifies goods, determines missing details and prepares declaration. Pre-arrival submission may be possible [S09, S11].
5. Discrepancies trigger clarification, revised source documents or specialist review. Multiple parties may own different fields; never overwrite an invoice merely because a packing list differs.
6. Declaration and supporting records reach customs and relevant agencies. Risk assessment, duties/taxes, inspections or additional requests may follow.
7. Customs releases goods when requirements met; carrier/terminal handover and final delivery follow. Release is not the same as delivery or permission to sell regulated products.
This is a simplified process map; ordering can differ by shipment, clearance model and country. [S04, S05, S15, S39, S45]

## 3. Document literacy
| Record | What it represents | Typical fields | What not to infer |
|---|---|---|---|
| Commercial invoice | Sale/transaction and goods description | parties, invoice ID, items, quantities, prices, currency, terms, origin | invoice total not necessarily customs value; freight/insurance adjustments may matter |
| Packing list | Physical packaging | item/SKU quantities, packages, dimensions, net/gross weights | package count not item count; net weight not gross |
| Air waybill (AWB) | Air carriage contract [S15] | shipper/consignee, airports, packages, gross/chargeable weight | chargeable weight not necessarily actual; master and house AWBs may cover different scope |
| Bill of lading | Sea transport record; functions vary by type | vessel, ports, packages, parties | not interchangeable with AWB |
| Certificate of origin | Evidence of origin under specified framework | origin, exporter, goods, reference | country shipped from not necessarily origin; preferential claim requires qualification |
| Permit/approval | Regulator's authorization for specified scope | issuer, product/model, holder, validity, conditions | presence of PDF not proof authenticity or coverage |
| Customs declaration | Formal information submitted to customs | classification, customs value, origin, regime, tax and references | not itself release |

## 4. Classification, valuation and origin
HS is an internationally shared six-digit commodity structure [REG-02, S52]; national tariffs may extend it. Classification depends on legal headings, notes, product composition/function, and sometimes rulings. LLM suggests candidates and asks questions; never invent a definitive code. Customs value differs from simple invoice total where relevant adjustments apply. Origin can differ from seller location and dispatch airport. Incoterms describe contractual allocation of certain delivery responsibilities/costs/risks, not a universal ownership or customs-liability rule. Keep these separate in extraction schemas. Duties and taxes not included in MVP calculation.

## 5. Exceptions and causal chain
Missing data → clarification request → document correction → revalidation → readiness recommendation. Other delays include payment, inspection, agency review, carrier capacity and weather. Product can address only data/coordination-related issues it has coverage for. Even an accurate document set may be held. Avoid claims about all holds.

## 6. Why AI instead of another form?
Documents vary by supplier and layout; extracting semantics and asking a precise question is useful. Numeric comparisons and mandatory conditions are better deterministic. A stateful agent may select clarification, re-extraction, rule lookup or specialist escalation rather than relying on free-form chat. Existing systems do some of these tasks; differentiation requires demonstrating a particular correction lifecycle, not just using AI.

## 7. Teach-back (answer without notes)
- Why can a 100-unit invoice and 10-carton AWB both be correct? Different units.
- Who changes the invoice? Authorized source party, not the AI.
- Why does a packing-list replacement invalidate some checks? Evidence version changed; downstream comparisons may be stale.
- What if no rule is retrieved? Unknown coverage, not unrestricted.
- What does a green verdict mean? Readiness within scoped checks, never official release.
- Why might a correct shipment be held? Inspections, taxes, other agency processes or physical logistics.
- What is the actual customer? Forwarder's coordinator is the confirmed main user, with shippers as collaborators. Economic buyer and willingness to pay remain hypotheses.
- Why not build our own customs platform? Existing systems and legal integrations; our wedge is an upstream assistant.

For a concrete question, use the claim ledger in [SOURCES.md](SOURCES.md) and the scoped [Malaysia case](03-MALAYSIA-REGULATORY-CASE.md). Carrier guidance is operational context, not a universal legal document list; declarations, permits and origin proofs depend on the regime. Historical discovery links are retained without blanket verification. No need to read every source.
