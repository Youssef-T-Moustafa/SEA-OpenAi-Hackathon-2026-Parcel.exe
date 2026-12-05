// POST /api/voice/contact → start shipper outreach for a HOLD shipment.
// Body: { awb, result: PipelineResult, phone?: string, prefer?: "call" | "message" }.
// phone defaults to DEMO_SHIPPER_PHONE (the demo shipper). Outreach is addressed by phone number.
import { createCase, publicView } from "@/lib/voice/store";
import { startOutreach } from "@/lib/voice/outreach";
import type { PipelineResult } from "@/lib/schemas";
import { defaultPhone } from "@/lib/notify/telegram";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { awb?: string; result?: PipelineResult; phone?: string; prefer?: "call" | "message" } | null;
  if (!body?.awb || !body.result?.input) return Response.json({ error: "awb and result (with input) required" }, { status: 400 });
  // Demo shipper: linked number / DEMO_SHIPPER_PHONE, else the bot's demo chat (resolved when sending).
  const phone = body.phone || defaultPhone() || "demo-shipper";
  const c = createCase(body.awb, body.result, { phone });
  const out = await startOutreach(c.token, body.prefer ?? "call");
  return Response.json(publicView(out));
}
