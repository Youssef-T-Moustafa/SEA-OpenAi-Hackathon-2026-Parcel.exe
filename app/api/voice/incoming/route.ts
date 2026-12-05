// POST /api/voice/incoming ← OpenAI webhook `realtime.call.incoming` (our Twilio call arriving over SIP).
// Verify the signature, find the case from the X-Parcel-Token SIP header, accept with the agent brief, attach sideband.
import { getOpenAI } from "@/lib/openai";
import { getCase, updateCase, addTranscript } from "@/lib/voice/store";
import { sessionConfig } from "@/lib/voice/agent";
import { attachSideband } from "@/lib/voice/sideband";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const client = getOpenAI();
  if (!client) return new Response("no key", { status: 500 });
  const raw = await req.text();
  let event: { type: string; data?: { call_id?: string; sip_headers?: { name: string; value: string }[] } };
  try {
    event = (await client.webhooks.unwrap(raw, Object.fromEntries(req.headers), process.env.OPENAI_WEBHOOK_SECRET)) as typeof event;
  } catch {
    return new Response("invalid signature", { status: 400 });
  }
  if (event.type !== "realtime.call.incoming" || !event.data?.call_id) return new Response("ignored");
  const callId = event.data.call_id;
  const token = event.data.sip_headers?.find((h) => h.name.toLowerCase() === "x-parcel-token")?.value ?? "";
  const c = getCase(token);
  if (!c) {
    await client.realtime.calls.reject(callId, { status_code: 404 }).catch(() => {});
    return new Response("unknown case");
  }
  await client.realtime.calls.accept(callId, sessionConfig(c, "phone"));
  updateCase(token, { status: "in_call", openaiCallId: callId });
  addTranscript(token, "system", "Agent connected to the call");
  attachSideband(token, callId); // also triggers the agent's greeting
  return new Response("accepted");
}
