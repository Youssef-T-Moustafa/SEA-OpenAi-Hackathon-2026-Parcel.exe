// POST /api/voice/twilio-status?token=… ← Twilio call status callbacks (signature-verified).
// No answer / busy / failed, or a call that ends before the shipper gave the info → Telegram fallback.
import { createHmac, timingSafeEqual } from "node:crypto";
import { getCase, updateCase, addTranscript } from "@/lib/voice/store";
import { publicBase } from "@/lib/voice/outreach";
import { onCallEnded } from "@/lib/voice/sideband";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function validTwilioSignature(req: Request, params: URLSearchParams): boolean {
  const sig = req.headers.get("x-twilio-signature");
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!sig || !token) return false;
  const u = new URL(req.url);
  const url = `${publicBase()}${u.pathname}${u.search}`;
  const data = url + [...params.keys()].sort().map((k) => k + params.getAll(k).join("")).join("");
  const expected = createHmac("sha1", token).update(data).digest("base64");
  return expected.length === sig.length && timingSafeEqual(Buffer.from(expected), Buffer.from(sig));
}

export async function POST(req: Request) {
  const params = new URLSearchParams(await req.text());
  if (!validTwilioSignature(req, params)) return new Response("invalid signature", { status: 403 });
  const token = new URL(req.url).searchParams.get("token") ?? "";
  const c = getCase(token);
  if (!c) return new Response("ok");
  const status = params.get("CallStatus");
  if (status === "ringing") addTranscript(token, "system", "Ringing…");
  if (status === "in-progress") {
    updateCase(token, { status: "in_call" });
    addTranscript(token, "system", "Shipper picked up");
  }
  if (status && ["no-answer", "busy", "failed", "canceled"].includes(status)) {
    addTranscript(token, "system", `Call ${status}`);
    updateCase(token, { status: "call_unanswered" });
    await onCallEnded(token);
  }
  if (status === "completed") {
    addTranscript(token, "system", "Call ended");
    await onCallEnded(token);
  }
  return new Response("ok");
}
