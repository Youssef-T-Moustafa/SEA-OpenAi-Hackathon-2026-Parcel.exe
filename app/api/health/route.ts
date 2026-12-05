// GET /api/health → config status. GET /api/health?probe=1 → also pings Responses + Decisions APIs with the key
// (answers Context.md gaps G1/G7: does our key cover these models / the Decisions API?).
import { getOpenAI, hasApiKey, errMsg } from "@/lib/openai";
import { MODELS, USE_DECISIONS_API } from "@/lib/models";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const base = { ok: true, hasApiKey: hasApiKey(), models: MODELS, decisionsApiEnabled: USE_DECISIONS_API };
  if (new URL(req.url).searchParams.get("probe") !== "1") return Response.json(base);
  const client = getOpenAI();
  if (!client) return Response.json({ ...base, probe: "skipped: no OPENAI_API_KEY" });

  const probe: Record<string, unknown> = {};
  for (const [role, model] of Object.entries({ fast: MODELS.fast, explainer: MODELS.explainer })) {
    const t = Date.now();
    try {
      await client.responses.create({ model, input: "Reply with OK.", max_output_tokens: 16 });
      probe[`responses_${role}`] = { model, ok: true, ms: Date.now() - t };
    } catch (e) {
      probe[`responses_${role}`] = { model, ok: false, error: errMsg(e) };
    }
  }
  const t = Date.now();
  try {
    const d = await client.decisions.create({
      model: MODELS.decisions,
      input: "Power bank 20000mAh, lithium-ion",
      questions: [{ type: "choice", name: "route", instructions: "Route this parcel", choices: [{ value: "CLEAR_FAST" }, { value: "HOLD" }, { value: "ESCALATE" }] }],
    });
    probe.decisions = { model: MODELS.decisions, ok: true, ms: Date.now() - t, answer: d.answers[0] };
  } catch (e) {
    probe.decisions = { model: MODELS.decisions, ok: false, error: errMsg(e) };
  }
  return Response.json({ ...base, probe });
}
