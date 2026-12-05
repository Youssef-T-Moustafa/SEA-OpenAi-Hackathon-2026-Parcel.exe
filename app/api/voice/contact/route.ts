// POST /api/voice/contact → start shipper outreach for a HOLD shipment.
// Body: { awb, result: PipelineResult, prefer?: "call" | "message" }. Calls via Twilio if configured, else Telegram.
import { createCase, publicView } from "@/lib/voice/store";
import { startOutreach } from "@/lib/voice/outreach";
import type { PipelineResult } from "@/lib/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { awb?: string; result?: PipelineResult; prefer?: "call" | "message" } | null;
  if (!body?.awb || !body.result?.input) return Response.json({ error: "awb and result (with input) required" }, { status: 400 });
  const c = createCase(body.awb, body.result);
  const out = await startOutreach(c.token, body.prefer ?? "call");
  return Response.json(publicView(out));
}
