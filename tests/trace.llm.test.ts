// Mocked OpenAI: verifies every model call lands in the trace with model, API, latency and tokens,
// and that the Decisions API cannot relax a rule outcome.
import { beforeEach, describe, expect, it, vi } from "vitest";

const usage = { input_tokens: 120, output_tokens: 40, input_tokens_details: { cached_tokens: 20 }, output_tokens_details: { reasoning_tokens: 10 } };
let routeChoice = "CLEAR_FAST";
let routeP = 0.9;

vi.mock("@/lib/openai", () => ({
  hasApiKey: () => true,
  errMsg: (e: unknown) => String(e),
  getOpenAI: () => ({
    responses: {
      parse: async ({ text, input }: { text: { format: { name: string } }; input: { content: { text?: string }[] }[] }) => {
        const name = text.format.name;
        const battery = /power bank/i.test(JSON.stringify(input));
        const out = battery && name === "intake"
          ? { itemName: "power bank", material: null, use: "charging", brand: null, model: null, condition: "new", quantity: 1, language: "en", normalizedText: "1 lithium-ion power bank 20000mAh", descriptionScore: 85, missingFields: [], questions: [], imageObservations: null }
          : battery && name === "classification"
            ? { code6: "850760", outsideListCode: null, confidence: 0.9, rationale: "Li-ion accumulator.", alternates: [], goodsDescription: "1 x lithium-ion power bank 20000mAh" }
          : name === "intake"
            ? { itemName: "cotton T-shirts", material: "cotton", use: "apparel", brand: null, model: null, condition: "new", quantity: 20, language: "en", normalizedText: "20 men's cotton knitted T-shirts", descriptionScore: 88, missingFields: [], questions: [], imageObservations: null }
            : name === "classification"
              ? { code6: "610910", outsideListCode: null, confidence: 0.93, rationale: "Knitted cotton T-shirts, heading 6109.", alternates: [], goodsDescription: "20 x men's cotton knitted T-shirts, new" }
              : { customerMessage: "Ready.", officerSummary: "Clean." };
        return { model: "gpt-test-fast", usage, output_parsed: out };
      },
    },
    decisions: {
      create: async ({ questions }: { questions: { type: string; name: string }[] }) => ({
        model: "gpt-6-luna",
        usage,
        answers:
          questions[0].type === "choice"
            ? [{ type: "choice", name: "route", choice: routeChoice, confidence: routeP, probabilities: [{ value: routeChoice, probability: routeP }] }]
            : questions.map((q) => ({ type: "predicate", name: q.name, probability: 0.02 })),
      }),
    },
  }),
}));

import { runPipeline } from "@/lib/pipeline";
import { ShipmentInputSchema } from "@/lib/schemas";

const input = ShipmentInputSchema.parse({ description: "Men's cotton knitted T-shirts, 20 pcs", originCountry: "VN", quantity: 20, declaredValue: 140 });

describe("trace with model calls", () => {
  beforeEach(() => {
    routeChoice = "CLEAR_FAST";
    routeP = 0.9;
  });

  it("a low-confidence model veto cannot overrule a clean rule pass", async () => {
    routeChoice = "HOLD";
    routeP = 0.43;
    const r = await runPipeline(input);
    expect(r.decision.decision).toBe("CLEAR_FAST");
    expect(r.decision.reasons.at(-1)).toMatch(/rules stand/);
  });

  it("a confident model HOLD cannot hold a parcel when nothing is left for the shipper to fix", async () => {
    routeChoice = "HOLD";
    routeP = 0.9;
    const r = await runPipeline(input);
    expect(r.decision.decision).toBe("CLEAR_FAST");
    expect(r.decision.reasons.at(-1)).toMatch(/nothing remains for the shipper to fix/);
  });

  it("records every OpenAI call with model, api, latency and tokens", async () => {
    const r = await runPipeline(input);
    expect(r.decision.decision).toBe("CLEAR_FAST");
    expect(r.decision.decidedBy).toBe("decisions_api");
    const apis = r.llmCalls.map((c) => `${c.agent}:${c.api}`);
    // CLEAR_FAST: the Explainer uses a template (no model call)
    expect(apis.sort()).toEqual(["Classifier:responses", "Compliance:decisions", "Intake:responses", "Router:decisions"]);
    const llmSteps = r.decision.trace.filter((t) => t.kind === "llm");
    expect(llmSteps).toHaveLength(4);
    for (const s of llmSteps) {
      expect(s.model).toBeTruthy();
      expect(s.tokens?.input).toBe(120);
      expect(typeof s.latencyMs).toBe("number");
    }
    expect(r.metrics.llm.calls).toBe(4);
    expect(r.metrics.llm.tokens).toEqual({ input: 480, output: 160, reasoning: 40, cached: 80 });
    expect(Object.keys(r.metrics.llm.byModel).sort()).toEqual(["decisions:gpt-6-luna", "responses:gpt-test-fast"]);
    // unknown test model has no price → total cost null; Decisions calls are priced
    expect(r.metrics.llm.byModel["decisions:gpt-6-luna"].estCostUSD).toBeGreaterThan(0);
    expect(r.metrics.llm.estCostUSD).toBeNull();
  });

  it("model cannot relax rules: a model CLEAR on a battery shipment stays HOLD", async () => {
    const r = await runPipeline(ShipmentInputSchema.parse({ description: "Power bank 20000mAh", originCountry: "CN", quantity: 1, declaredValue: 35 }));
    expect(r.decision.decision).toBe("HOLD");
    expect(r.decision.decidedBy).toBe("guardrail");
  });

  it("model can make it stricter", async () => {
    routeChoice = "ESCALATE";
    const r = await runPipeline(input);
    expect(r.decision.decision).toBe("ESCALATE");
    expect(r.decision.reasons[0]).toMatch(/Model judgement escalated/);
  });
});
