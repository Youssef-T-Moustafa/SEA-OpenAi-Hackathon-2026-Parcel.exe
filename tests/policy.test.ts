import { describe, expect, it } from "vitest";
import { applyPolicy, stricter } from "@/lib/policy";
import type { Classification } from "@/lib/schemas";

const base = (over: Partial<Classification> = {}): Classification => ({
  goodsDescription: "20 x men's cotton knitted T-shirts",
  descriptionScore: 90,
  hs: { code6: "610910", confidence: 0.92, rationale: "", alternates: [] },
  flags: [],
  questions: [],
  valuation: { declaredUnitUSD: 7, band: { lowUSD: 2, typicalUSD: 7, highUSD: 40, unit: "piece" }, ratio: 1, note: "" },
  ...over,
});

describe("policy", () => {
  it("clears a clean shipment and reports all checks passing", () => {
    const r = applyPolicy(base(), 0);
    expect(r.decision).toBe("CLEAR_FAST");
    expect(r.checks.every((c) => c.pass)).toBe(true);
  });
  it("holds a sender-fixable flag (battery) and locks on hard stop", () => {
    const r = applyPolicy(base({ flags: [{ code: "LITHIUM_BATTERY", severity: "medium", message: "x", senderFixable: true, hardStop: true, requiredDocs: ["Wh"] }] }), 0);
    expect(r.decision).toBe("HOLD");
    expect(r.locked).toBe(true);
    expect(r.requiredActions[0]).toContain("Wh");
  });
  it("escalates valuation anomaly", () => {
    const r = applyPolicy(base({ valuation: { declaredUnitUSD: 20, band: null, ratio: 0.03, note: "" } }), 0);
    expect(r.decision).toBe("ESCALATE");
    expect(r.locked).toBe(true);
  });
  it("holds with questions at round 0, escalates when rounds are exhausted", () => {
    const q = [{ id: "contents", text: "What is inside?", why: "" }];
    expect(applyPolicy(base({ questions: q, descriptionScore: 20, hs: { code6: "", confidence: 0.2, rationale: "", alternates: [] } }), 0).decision).toBe("HOLD");
    expect(applyPolicy(base({ questions: q, descriptionScore: 20, hs: { code6: "", confidence: 0.2, rationale: "", alternates: [] } }), 2).decision).toBe("ESCALATE");
  });
  it("does not auto-clear below the confidence threshold", () => {
    const r = applyPolicy(base({ hs: { code6: "610910", confidence: 0.7, rationale: "", alternates: [] } }), 0);
    expect(r.decision).toBe("HOLD");
    expect(r.checks.find((c) => c.name === "HS confidence")?.pass).toBe(false);
  });
  it("stricter() never relaxes", () => {
    expect(stricter("HOLD", "CLEAR_FAST")).toBe("HOLD");
    expect(stricter("HOLD", "ESCALATE")).toBe("ESCALATE");
  });
});
