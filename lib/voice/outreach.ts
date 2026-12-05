// Outreach orchestration: phone call first (Twilio → OpenAI SIP), Telegram message with a talk link as fallback.
import { sendOutreach, telegramConfigured } from "../notify/telegram";
import { getCase, updateCase, addTranscript, type ContactCase } from "./store";

export const publicBase = () => (process.env.PUBLIC_BASE_URL || "").replace(/\/$/, "");
export const talkLink = (token: string) => `${publicBase()}/talk/${token}`;

export const twilioConfigured = () =>
  Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_PHONE_NUMBER && process.env.DEMO_SHIPPER_PHONE && process.env.OPENAI_PROJECT_ID && publicBase());

/** Short, plain-language list of what's wrong, for the message. */
export function issuesFor(c: ContactCase): string[] {
  const out = [...c.brief.actions, ...c.brief.questions.map((q) => q.text)];
  return out.length ? out : c.brief.reasons;
}

export async function startOutreach(token: string, prefer: "call" | "message" = "call") {
  const c = getCase(token);
  if (!c) throw new Error("case not found");
  if (prefer === "call" && twilioConfigured()) return placeCall(c);
  return fallbackToMessage(token, false);
}

async function placeCall(c: ContactCase) {
  const sid = process.env.TWILIO_ACCOUNT_SID!;
  const auth = Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString("base64");
  const sip = `sip:${process.env.OPENAI_PROJECT_ID}@sip.api.openai.com;transport=tls?X-Parcel-Token=${c.token}`;
  const twiml = `<Response><Dial answerOnBridge="true"><Sip>${sip.replace(/&/g, "&amp;")}</Sip></Dial></Response>`;
  const form = new URLSearchParams({
    To: process.env.DEMO_SHIPPER_PHONE!,
    From: process.env.TWILIO_PHONE_NUMBER!,
    Twiml: twiml,
    StatusCallback: `${publicBase()}/api/voice/twilio-status?token=${c.token}`,
    StatusCallbackMethod: "POST",
    Timeout: "25",
  });
  for (const ev of ["initiated", "ringing", "answered", "completed"]) form.append("StatusCallbackEvent", ev);
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Calls.json`, {
    method: "POST",
    headers: { authorization: `Basic ${auth}`, "content-type": "application/x-www-form-urlencoded" },
    body: form,
  });
  const json = (await res.json()) as { sid?: string; message?: string };
  if (!res.ok || !json.sid) {
    addTranscript(c.token, "system", `Call could not be placed (${json.message ?? res.status}); falling back to message`);
    return fallbackToMessage(c.token, false);
  }
  updateCase(c.token, { status: "calling", channel: "phone", twilioCallSid: json.sid });
  addTranscript(c.token, "system", "Calling shipper…");
  return getCase(c.token)!;
}

/** Idempotent: sends the Telegram message at most once per case. */
export async function fallbackToMessage(token: string, triedCall: boolean) {
  const c = getCase(token);
  if (!c) throw new Error("case not found");
  if (c.status === "messaged" || c.answered) return c;
  if (!telegramConfigured()) {
    updateCase(token, { status: "failed", note: "Telegram not configured (TELEGRAM_BOT_TOKEN)" });
    return getCase(token)!;
  }
  if (!publicBase()) {
    updateCase(token, { status: "failed", note: "PUBLIC_BASE_URL not set: the talk link must be reachable from the phone" });
    return getCase(token)!;
  }
  try {
    await sendOutreach({ awb: c.awb, triedCall, goods: c.brief.goods, message: c.brief.customerMessage, required: issuesFor(c), link: talkLink(token) });
    updateCase(token, { status: "messaged", channel: "telegram" });
    addTranscript(token, "system", `${triedCall ? "Call not completed → " : ""}Telegram message + voice note sent with talk link`);
  } catch (e) {
    updateCase(token, { status: "failed", note: e instanceof Error ? e.message : String(e) });
  }
  return getCase(token)!;
}
