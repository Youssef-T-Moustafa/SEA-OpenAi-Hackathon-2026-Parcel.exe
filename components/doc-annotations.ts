// Field-level highlights drawn over the synthetic shipper documents (public/samples/...), for presenting:
// red = a field the agents flagged as wrong / incomplete, green = the field as corrected on re-submission.
// Boxes are percentages of the image (left, top, width, height) so they scale with the rendered size.

export type Mark = { box: [number, number, number, number]; label: string; tone: "wrong" | "fixed" };

export const DOC_MARKS: Record<string, Mark[]> = {
  // ---- S4 power bank: as first submitted ----
  "/samples/S4/commercial-invoice.png": [
    { box: [5.2, 32.0, 45.4, 3.3], label: "Description omits lithium-ion chemistry and the Wh rating", tone: "wrong" },
    { box: [51.2, 32.0, 10.2, 3.3], label: "HS 8504.40 is a power adapter, not a battery", tone: "wrong" },
  ],
  "/samples/S4/packing-list.png": [
    { box: [13.4, 25.3, 47.2, 3.0], label: "Contents don't disclose a lithium-ion battery", tone: "wrong" },
  ],
  "/samples/S4/shipping-label.png": [
    { box: [2.6, 43.0, 32.4, 9.8], label: "No Li-ion / UN3480 marking on the label", tone: "wrong" },
  ],
  // ---- S4 power bank: corrected bundle re-submitted after the call ----
  "/samples/S4/corrected/commercial-invoice.png": [
    { box: [5.2, 32.0, 45.4, 6.4], label: "Lithium-ion, 74 Wh, brand and model declared", tone: "fixed" },
    { box: [51.2, 32.0, 10.2, 3.3], label: "HS 8507.60: lithium-ion accumulators", tone: "fixed" },
  ],
  "/samples/S4/corrected/shipping-label.png": [
    { box: [2.6, 43.0, 32.4, 9.8], label: "Marked Li-ion, UN3480", tone: "fixed" },
  ],
  "/samples/S4/corrected/dangerous-goods-declaration.png": [
    { box: [4.6, 23.3, 69.8, 24.4], label: "DG declaration added: UN3480, Class 9, PI 965, 74 Wh, SoC ≤ 30%", tone: "fixed" },
  ],
};

/** Documents the original submission was missing, keyed by the first document's folder (e.g. "/samples/S4/"). */
export const MISSING_DOCS: Record<string, string[]> = {
  "/samples/S4/": ["Dangerous goods declaration (lithium battery, UN3480)"],
};

export const missingFor = (docs: { src: string }[]) => {
  const first = docs[0]?.src ?? "";
  return MISSING_DOCS[first.slice(0, first.lastIndexOf("/") + 1)] ?? [];
};
