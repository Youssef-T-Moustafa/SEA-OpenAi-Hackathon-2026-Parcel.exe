// Offline (no OpenAI) run of every seeded sample: rules + heuristics must already produce the expected routing.
import { describe, expect, it } from "vitest";
import { runPipeline } from "@/lib/pipeline";
import { SAMPLES } from "@/lib/data";
import { ShipmentInputSchema, type StreamEvent } from "@/lib/schemas";

describe("offline pipeline vs samples.json truth table", () => {
  for (const s of SAMPLES) {
    it(`${s.id}: ${s.input.description} → ${s.expected.decision}`, async () => {
      const events: StreamEvent[] = [];
      const r = await runPipeline(ShipmentInputSchema.parse(s.input), { offline: true, emit: (e) => events.push(e) });
      expect(r.decision.decision).toBe(s.expected.decision);
      if (s.expected.code6 && !s.demoClarifications) expect(r.classification.hs.code6).toBe(s.expected.code6);
      for (const f of s.expected.flags) expect(r.classification.flags.map((x) => x.code)).toContain(f);
      // trace + metrics are always present
      expect(r.decision.trace.length).toBeGreaterThan(5);
      expect(r.decision.trace.every((t) => typeof t.t === "number" && t.kind)).toBe(true);
      expect(r.metrics.agents.map((a) => a.agent)).toEqual(["Intake", "Classifier", "Compliance", "Valuation", "Router", "Explainer"]);
      expect(r.metrics.offline).toBe(true);
      expect(r.metrics.llm.calls).toBe(0);
      expect(events.at(-1)?.event).toBe("result");
      expect(r.decision.trace.some((t) => t.kind === "rule" && t.agent === "Router")).toBe(true);
    });
  }

  it("S5 is priced per declared bottle, not per gummy (no false valuation anomaly)", async () => {
    const s = SAMPLES.find((x) => x.id === "S5")!;
    const r = await runPipeline(ShipmentInputSchema.parse(s.input), { offline: true });
    expect(r.classification.valuation?.ratio).toBeCloseTo(1.8, 1);
    expect(r.classification.flags.map((f) => f.code)).not.toContain("VALUATION_ANOMALY");
  });

  it("S1 clarification flips HOLD → CLEAR_FAST", async () => {
    const s = SAMPLES.find((x) => x.id === "S1")!;
    const r = await runPipeline(ShipmentInputSchema.parse({ ...s.input, clarifications: s.demoClarifications, round: 1 }), { offline: true });
    expect(r.classification.hs.code6).toBe("851830");
    expect(r.decision.decision).toBe("CLEAR_FAST");
  });

  it("S2 escalates once clarification rounds are exhausted", async () => {
    const s = SAMPLES.find((x) => x.id === "S2")!;
    const r = await runPipeline(ShipmentInputSchema.parse({ ...s.input, clarifications: { contents: "various parts" }, round: 2 }), { offline: true });
    expect(r.decision.decision).toBe("ESCALATE");
  });
});
