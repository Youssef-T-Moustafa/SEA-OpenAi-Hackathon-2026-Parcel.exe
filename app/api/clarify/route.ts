// POST /api/clarify → same as /api/classify, with the sender's answers merged in.
// Body: the original ShipmentInput (including its current `round`) + `clarifications: { [questionId]: answer }`.
// The round counter is incremented here; after 2 rounds without a confident answer the policy escalates.
import { handlePipeline, parseInput } from "@/lib/handlers";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const parsed = await parseInput(req, (b) => ({ ...b, round: (typeof b.round === "number" ? b.round : 0) + 1 }));
  if ("error" in parsed) return parsed.error;
  if (!parsed.input.clarifications || !Object.keys(parsed.input.clarifications).length) {
    return Response.json({ error: "clarifications are required" }, { status: 400 });
  }
  return handlePipeline(req, parsed.input);
}
