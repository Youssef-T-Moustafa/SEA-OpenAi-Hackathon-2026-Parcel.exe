// POST /api/voice/test { phone?, sampleId? } ← dashboard "Test customer interaction" / "Presentation demo".
// phone defaults to the demo shipper's number (DEMO_SHIPPER_PHONE or the most recently linked number).
// Simulates the full flow on a demo shipment: call invite → (answer = live agent | decline/no answer = hold notice).
import { createCase, publicView } from "@/lib/voice/store";
import { startOutreach } from "@/lib/voice/outreach";
import { defaultPhone } from "@/lib/notify/telegram";
import { getCachedByKey } from "@/lib/demoCache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { phone?: string; sampleId?: string };
  // Delivered to the demo shipper's Telegram (linked number, else the bot's demo chat). No verification step.
  const phone = (b.phone || defaultPhone() || "demo-shipper").trim();
  const r = getCachedByKey(`ingest:${b.sampleId ?? "S4"}`)?.result;
  if (!r?.input?.awb) return Response.json({ error: "No recorded run for that shipment" }, { status: 404 });
  const c = createCase(r.input.awb, r, { phone, test: true });
  const out = await startOutreach(c.token, "call");
  if (out.status === "failed") return Response.json({ error: out.note ?? "Send failed" }, { status: 502 });
  return Response.json(publicView(out));
}
