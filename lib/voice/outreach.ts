// Outreach orchestration.
// 1. "Call" the shipper: real phone via Twilio (if configured) or a Telegram call invite (Answer / Decline).
// 2. No answer within 30 s, declined, or call over → hold notice (reason · required documents · call link).
// 3. Still no corrected documents → reminder every 4 hours.
// Corrected documents are re-screened by Parcel.exe before anything goes to customs, so the shipment isn't held again.
import { editInviteToNotice, sendCallInvite, sendHoldNotice, telegramConfigured } from "../notify/telegram";
import { addTranscript, getCase, updateCase, type ContactCase } from "./store";

export const publicBase = () => (process.env.PUBLIC_BASE_URL || "").replace(/\/$/, "");
export const talkLink = (token: string) => `${publicBase()}/talk/${token}`;

export const REMINDER_MS = 4 * 60 * 60 * 1000;
const RING_TIMEOUT_MS = 60_000;

export const twilioConfigured = () =>
  Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_PHONE_NUMBER && process.env.OPENAI_PROJECT_ID && publicBase());

/** One plain sentence (or two) on why the shipment is held. */
export function reasonFor(c: ContactCase): string {
  const parts = c.brief.reasons
    .filter((r) => !/^Sender must answer|^Not auto-clearable|^Model /i.test(r))
    .map((r) => r.split(/(?<=\.)\s|: /)[0].replace(/\.$/, ""))
    .slice(0, 2);
  return parts.join("; ") || "Some information on the shipping documents is missing or incorrect";
}

/** The official documents we need back. */
export function requiredDocsFor(c: ContactCase): string[] {
  const docs = c.brief.actions.flatMap((a) => a.split(/,\s*(?=[A-Z])/)).map((a) => a.trim()).filter(Boolean);
  if (docs.length) return docs;
  return ["Corrected commercial invoice with a specific goods description (what it is, material, quantity, brand/model)"];
}

export async function startOutreach(token: string, prefer: "call" | "message" = "call") {
  const c = getCase(token);
  if (!c) throw new Error("case not found");
  if (!telegramConfigured() && !twilioConfigured()) {
    updateCase(token, { status: "failed", note: "No outreach channel configured" });
    return getCase(token)!;
  }
  if (!publicBase()) {
    updateCase(token, { status: "failed", note: "PUBLIC_BASE_URL not set: links must be reachable from the phone" });
    return getCase(token)!;
  }
  if (prefer === "message") return sendNotice(token, "none");
  if (twilioConfigured()) return placePhoneCall(c);
  return ringOnTelegram(c);
}

async function ringOnTelegram(c: ContactCase) {
  try {
    const invite = await sendCallInvite({
      phone: c.phone,
      awb: c.awb,
      reason: reasonFor(c),
      requiredDocs: requiredDocsFor(c),
      answerUrl: `${talkLink(c.token)}?answer=1`,
      declineUrl: `${talkLink(c.token)}/decline`,
      uploadUrl: `${talkLink(c.token)}?upload=1`,
    });
    updateCase(c.token, { invite });
  } catch (e) {
    updateCase(c.token, { status: "failed", note: e instanceof Error ? e.message : String(e) });
    return getCase(c.token)!;
  }
  updateCase(c.token, { status: "calling", channel: "telegram" });
  addTranscript(c.token, "system", "Calling shipper (Telegram call invite)…");
  setTimeout(() => {
    const cur = getCase(c.token);
    if (cur?.status === "calling") {
      addTranscript(c.token, "system", "No answer after 60 s");
      void declineOrMiss(c.token);
    }
  }, RING_TIMEOUT_MS);
  return getCase(c.token)!;
}

/** Declined or not answered → hold notice. */
export async function declineOrMiss(token: string) {
  const c = getCase(token);
  if (!c || c.status !== "calling") return c;
  updateCase(token, { status: "call_unanswered" });
  return sendNotice(token, "unanswered");
}

async function placePhoneCall(c: ContactCase) {
  const sid = process.env.TWILIO_ACCOUNT_SID!;
  const auth = Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString("base64");
  const sip = `sip:${process.env.OPENAI_PROJECT_ID}@sip.api.openai.com;transport=tls?X-Parcel-Token=${c.token}`;
  const twiml = `<Response><Dial answerOnBridge="true"><Sip>${sip.replace(/&/g, "&amp;")}</Sip></Dial></Response>`;
  const form = new URLSearchParams({
    To: c.phone,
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
    addTranscript(c.token, "system", `Phone call failed (${json.message ?? res.status}); using Telegram`);
    return ringOnTelegram(c);
  }
  updateCase(c.token, { status: "calling", channel: "phone", twilioCallSid: json.sid });
  addTranscript(c.token, "system", "Calling shipper…");
  return getCase(c.token)!;
}

/**
 * Sends the hold notice (idempotent per case except reminders) and schedules a 4-hour reminder.
 * call: "none" | "unanswered" | "discussed" is recorded for the log only; the message itself is always the same.
 */
export async function sendNotice(token: string, call: "none" | "unanswered" | "discussed", reminder = false) {
  const c = getCase(token);
  if (!c) throw new Error("case not found");
  if (c.status === "resolved") return c;
  if (!reminder && c.noticeSentAt) return c;
  try {
    const body = { awb: c.awb, reason: reasonFor(c), requiredDocs: requiredDocsFor(c), link: talkLink(token) };
    if (c.invite && !reminder) {
      // One message: the call invite becomes the notice.
      const header = call === "discussed" ? "✅ <b>Call ended</b> · Customs pre-clearance desk" : "📵 <b>Missed call</b> · Customs pre-clearance desk";
      await editInviteToNotice({ ...c.invite, header, ...body });
    } else {
      await sendHoldNotice({ phone: c.phone, ...body, header: reminder ? "🔔 <b>Reminder</b> · Customs pre-clearance desk" : undefined });
    }
  } catch (e) {
    updateCase(token, { status: "failed", note: e instanceof Error ? e.message : String(e) });
    return getCase(token)!;
  }
  const now = Date.now();
  updateCase(token, {
    status: c.status === "awaiting_documents" || call === "discussed" ? "awaiting_documents" : "messaged",
    channel: c.channel ?? "telegram",
    noticeSentAt: c.noticeSentAt ?? now,
    remindersSent: (c.remindersSent ?? 0) + (reminder ? 1 : 0),
    nextReminderAt: now + REMINDER_MS,
  });
  addTranscript(
    token,
    "system",
    reminder ? "Reminder sent: corrected documents still pending" : `${call === "unanswered" ? "Call not answered → " : ""}Hold notice sent (reason, required documents, call link). Reminder in 4 h.`,
  );
  scheduleReminder(token);
  return getCase(token)!;
}

/**
 * One message per shipment: the 4-hour reminder is shown (dashboard + shipper page) but not sent as a second
 * message. Set SEND_REMINDERS=1 to actually send it.
 */
function scheduleReminder(token: string) {
  if (process.env.SEND_REMINDERS !== "1") return;
  const t = setTimeout(() => {
    const c = getCase(token);
    if (c && c.status !== "resolved") void sendNotice(token, "none", true);
  }, REMINDER_MS);
  t.unref?.();
}

/** Back-compat for the phone sideband / Twilio status hooks. */
export const fallbackToMessage = (token: string, call: "none" | "unanswered" | "discussed") => sendNotice(token, call);
