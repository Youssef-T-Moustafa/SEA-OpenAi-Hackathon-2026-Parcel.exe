// POST /api/decide → DecisionResult (JSON) for a shipment.
// Body: { input: ShipmentInput, classification?: Classification } or { sampleId: "S8" }.
// With a classification, only Router + Explainer run (guardrails → Decisions API → fallback).
import { z } from "zod";
import { ClassificationSchema, ShipmentInputSchema } from "@/lib/schemas";
import { decideOnly, runPipeline } from "@/lib/pipeline";
import { cachedResultFor } from "@/lib/demoCache";
import { SAMPLES } from "@/lib/data";
import { isDemo } from "@/lib/handlers";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const Body = z.union([
  z.object({ sampleId: z.string() }),
  z.object({ input: ShipmentInputSchema, classification: ClassificationSchema.optional() }),
]);

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid body", issues: parsed.error.issues }, { status: 400 });

  let input;
  let classification = "classification" in parsed.data ? parsed.data.classification : undefined;
  if ("sampleId" in parsed.data) {
    const sampleId = parsed.data.sampleId;
    const s = SAMPLES.find((x) => x.id === sampleId);
    if (!s) return Response.json({ error: `Unknown sampleId ${sampleId}` }, { status: 404 });
    input = ShipmentInputSchema.parse({ ...s.input, sampleId: s.id });
  } else {
    input = parsed.data.input;
  }

  const demo = isDemo(req);
  if (demo) {
    const cached = cachedResultFor(input);
    if (cached) return Response.json({ ...cached.decision, metrics: cached.metrics, llmCalls: cached.llmCalls });
  }
  // Response = DecisionResult + { metrics, llmCalls } for the efficiency panel.
  if (classification) {
    const r = await decideOnly(classification, input.round, { offline: demo });
    return Response.json({ ...r.decision, metrics: r.metrics, llmCalls: r.llmCalls });
  }
  const result = await runPipeline(input, { offline: demo });
  return Response.json({ ...result.decision, metrics: result.metrics, llmCalls: result.llmCalls });
}
