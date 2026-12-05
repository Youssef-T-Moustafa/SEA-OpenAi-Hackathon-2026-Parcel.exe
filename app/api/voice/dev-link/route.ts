// DEV ONLY: GET /api/voice/dev-link[?id=S4] → creates a talk case from a recorded shipment and redirects to /talk/<token>.
// Skips Telegram/Twilio so the voice agent can be tested in the browser. Disabled in production.
import { SAMPLES } from "@/lib/data";
import { ShipmentInputSchema } from "@/lib/schemas";
import { cachedResultFor, getCachedByKey } from "@/lib/demoCache";
import { createCase } from "@/lib/voice/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(req: Request) {
  if (process.env.NODE_ENV === "production") return Response.json({ error: "disabled" }, { status: 404 });
  const url = new URL(req.url);
  const want = url.searchParams.get("id");
  const candidates = SAMPLES.map((s) => {
    const input = ShipmentInputSchema.parse({ ...s.input, sampleId: s.id });
    const result = getCachedByKey(`ingest:${s.id}`)?.result ?? cachedResultFor(input) ?? null;
    return { s, result };
  }).filter((x) => x.result && x.result.input);
  const pick = (want ? candidates.find((x) => x.s.id === want) : null) ?? candidates.find((x) => x.result!.decision.decision !== "CLEAR_FAST") ?? candidates[0];
  if (!pick) return Response.json({ error: "No recorded shipment results available" }, { status: 404 });
  const c = createCase(pick.s.awb, pick.result!, { phone: "dev", test: true });
  return Response.redirect(new URL(`/talk/${c.token}`, url.origin), 302);
}
