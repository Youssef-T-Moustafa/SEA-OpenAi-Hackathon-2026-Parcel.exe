// Telegram channel for shipper outreach.
// - Opt-in registry: a customer taps "Share my phone number" in the bot once; we map phone → chat so every later
//   message (and the test button) is addressed by PHONE NUMBER. Bots cannot message a number that never opted in.
// - Messages: a short hold notice (reason, required documents, call link) and a "call" invite with Answer/Decline.
// The registry is stored locally in .data/telegram-contacts.json (git-ignored: it contains phone numbers).
import fs from "node:fs";
import path from "node:path";

const API = "https://api.telegram.org";
const FILE = path.join(process.cwd(), ".data", "telegram-contacts.json");

export const telegramConfigured = () => Boolean(process.env.TELEGRAM_BOT_TOKEN);

type Registry = Record<string, { chatId: string; name?: string; linkedAt: string }>; // key = normalized phone
const CODES_FILE = path.join(process.cwd(), ".data", "telegram-link-codes.json");
const CHATS_FILE = path.join(process.cwd(), ".data", "telegram-chats.json");
type KnownChat = { chatId: string; name?: string; lastAt: string };
function loadChats(): KnownChat[] {
  try {
    return JSON.parse(fs.readFileSync(CHATS_FILE, "utf8"));
  } catch {
    return [];
  }
}
function rememberChat(chatId: string, name?: string) {
  T.chats = [{ chatId, name, lastAt: new Date().toISOString() }, ...T.chats.filter((c) => c.chatId !== chatId)].slice(0, 20);
  fs.mkdirSync(path.dirname(CHATS_FILE), { recursive: true });
  fs.writeFileSync(CHATS_FILE, JSON.stringify(T.chats));
}
function loadCodes(): Map<string, string> {
  try {
    return new Map(Object.entries(JSON.parse(fs.readFileSync(CODES_FILE, "utf8"))));
  } catch {
    return new Map();
  }
}
function saveCodes() {
  fs.mkdirSync(path.dirname(CODES_FILE), { recursive: true });
  fs.writeFileSync(CODES_FILE, JSON.stringify(Object.fromEntries(T.codes)));
}
type TgState = { registry: Registry; polling: boolean; offset: number; username?: string; codes: Map<string, string>; chats: KnownChat[]; lastError?: string; lastPollAt?: number; seen?: number };
const g = globalThis as unknown as { __tg?: TgState };
const T: TgState = (g.__tg ??= { registry: loadRegistry(), polling: false, offset: 0, codes: loadCodes(), chats: loadChats() });
T.chats ??= loadChats();
T.codes ??= new Map();

/** One-time 6-digit code that links the chat that sends it to `phone` (alternative to sharing the contact). */
export function linkCodeFor(phone: string): string {
  const n = normalizePhone(phone);
  for (const [code, p] of T.codes) if (p === n) return code;
  const code = String(100000 + Math.floor(Math.random() * 900000));
  T.codes.set(code, n);
  saveCodes();
  return code;
}

function loadRegistry(): Registry {
  try {
    return JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch {
    return {};
  }
}
function saveRegistry() {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(T.registry, null, 1));
}

export const normalizePhone = (p: string) => p.replace(/\D/g, "").replace(/^00/, "");

/** Same number written with/without country code or leading 0 (e.g. +60 12…, 012…). */
function findChat(phone: string): string | undefined {
  const n = normalizePhone(phone);
  if (!n) return;
  for (const [k, v] of Object.entries(T.registry)) if (k === n || k.endsWith(n.replace(/^0/, "")) || n.endsWith(k.slice(-9))) return v.chatId;
}

async function tg(method: string, body: Record<string, unknown>) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN not set");
  const res = await fetch(`${API}/bot${token}/${method}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const json = (await res.json()) as { ok: boolean; result?: unknown; description?: string };
  if (!json.ok) throw new Error(`Telegram ${method}: ${json.description ?? res.status}`);
  return json.result;
}

export async function botUsername(): Promise<string> {
  if (!T.username) T.username = ((await tg("getMe", {})) as { username: string }).username;
  return T.username;
}

/** Long-polls the bot for /start and shared contacts (one poller per server process). */
export function ensurePolling() {
  if (T.polling || !telegramConfigured()) return;
  T.polling = true;
  void (async () => {
    for (;;) {
      try {
        const updates = (await tg("getUpdates", { offset: T.offset, timeout: 25, allowed_updates: ["message"] })) as {
          update_id: number;
          message?: { chat: { id: number }; from?: { id: number; first_name?: string }; text?: string; contact?: { phone_number: string; user_id?: number; first_name?: string } };
        }[];
        T.lastPollAt = Date.now();
        T.lastError = undefined;
        for (const u of updates) {
          T.seen = (T.seen ?? 0) + 1;
          T.offset = u.update_id + 1;
          const m = u.message;
          if (!m) continue;
          rememberChat(String(m.chat.id), m.from?.first_name);
          const digits = (m.text ?? "").replace(/\D/g, "");
          const code = digits.length >= 6 ? [...T.codes.keys()].find((k) => digits.includes(k)) : undefined;
          if (code) {
            const phone = T.codes.get(code)!;
            T.codes.delete(code);
            saveCodes();
            T.registry[phone] = { chatId: String(m.chat.id), name: m.from?.first_name, linkedAt: new Date().toISOString() };
            saveRegistry();
            await tg("sendMessage", { chat_id: m.chat.id, text: `✅ Shipment notifications enabled for +${phone}. We'll contact you here if a shipment needs attention.`, reply_markup: { remove_keyboard: true } });
            continue;
          }
          if (m.contact) {
            if (m.contact.user_id && m.from && m.contact.user_id !== m.from.id) {
              await tg("sendMessage", { chat_id: m.chat.id, text: "Please share your own number using the button." });
              continue;
            }
            T.registry[normalizePhone(m.contact.phone_number)] = { chatId: String(m.chat.id), name: m.contact.first_name, linkedAt: new Date().toISOString() };
            saveRegistry();
            await tg("sendMessage", {
              chat_id: m.chat.id,
              text: "✅ Shipment notifications enabled for this number. We'll contact you here if a shipment needs attention.",
              reply_markup: { remove_keyboard: true },
            });
          } else if (m.text?.startsWith("/start")) {
            await tg("sendMessage", {
              chat_id: m.chat.id,
              text: "Parcel.exe customs pre-clearance desk.\nTo receive shipment notifications on this number, tap the button below.",
              reply_markup: { keyboard: [[{ text: "📱 Share my phone number", request_contact: true }]], resize_keyboard: true, one_time_keyboard: true },
            });
          }
        }
      } catch (e) {
        T.lastError = e instanceof Error ? e.message : String(e);
        console.error("[telegram poller]", T.lastError);
        await new Promise((r) => setTimeout(r, 3000));
      }
    }
  })();
}

/** Chat for a phone number; throws a helpful error if the number hasn't opted in. */
export async function chatForPhone(phone: string): Promise<string> {
  ensurePolling();
  const id = (phone && findChat(phone)) || process.env.TELEGRAM_CHAT_ID || T.chats[0]?.chatId;
  if (id) return id;
  const u = await botUsername().catch(() => "the bot");
  throw new Error(`NO_CHAT: send any message (e.g. "hi") to @${u} in Telegram once, then try again.`);
}

/** Is there a Telegram chat we can deliver the demo to? */
export function demoChat(): KnownChat | null {
  ensurePolling();
  if (process.env.TELEGRAM_CHAT_ID) return { chatId: process.env.TELEGRAM_CHAT_ID, lastAt: "" };
  return T.chats[0] ?? null;
}

/** The demo shipper's number: DEMO_SHIPPER_PHONE, else the most recently linked number. */
export function defaultPhone(): string | null {
  if (process.env.DEMO_SHIPPER_PHONE) return process.env.DEMO_SHIPPER_PHONE;
  ensurePolling();
  const latest = Object.entries(T.registry).sort((a, b) => b[1].linkedAt.localeCompare(a[1].linkedAt))[0];
  return latest ? `+${latest[0]}` : null;
}

export function isLinked(phone: string) {
  ensurePolling();
  return Boolean(findChat(phone));
}

const fmtAwb = (a: string) => (a.length === 10 ? `${a.slice(0, 2)} ${a.slice(2, 6)} ${a.slice(6)}` : a);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function noticeText(opts: { header?: string; awb: string; reason: string; requiredDocs: string[]; link: string }) {
  return [
    ...(opts.header ? [opts.header, ``] : []),
    `📦 Shipment <b>AWB ${fmtAwb(opts.awb)}</b> is on hold.`,
    ``,
    `<b>Reason:</b> ${esc(opts.reason)}`,
    ``,
    `<b>Required documents:</b>`,
    ...opts.requiredDocs.map((d) => `• ${esc(d)}`),
    ``,
    `For more info, call us: ${opts.link}`,
  ].join("\n");
}

/** Turns the call-invite message into the notice (missed call / call ended), so the shipper gets one message. */
export async function editInviteToNotice(opts: { chatId: string; messageId: number; header: string; awb: string; reason: string; requiredDocs: string[]; link: string }) {
  await tg("editMessageText", {
    chat_id: opts.chatId,
    message_id: opts.messageId,
    parse_mode: "HTML",
    text: noticeText(opts),
    disable_web_page_preview: true,
    reply_markup: { inline_keyboard: [[{ text: "📞 Call us", url: opts.link }, { text: "📄 Upload documents", url: `${opts.link}?upload=1` }]] },
  });
}

/** The hold notice: on hold · reason · required documents · call link. Nothing else. */
export async function sendHoldNotice(opts: { phone: string; awb: string; reason: string; requiredDocs: string[]; link: string; header?: string }) {
  const chatId = await chatForPhone(opts.phone);
  const text = noticeText(opts);
  await tg("sendMessage", {
    chat_id: chatId,
    parse_mode: "HTML",
    text,
    disable_web_page_preview: true,
    reply_markup: { inline_keyboard: [[{ text: "📞 Call us", url: opts.link }, { text: "📄 Upload documents", url: `${opts.link}?upload=1` }]] },
  });
}

/** Telegram "call": Answer opens the live voice agent, Decline triggers the hold notice. */
export async function sendCallInvite(opts: { phone: string; awb: string; reason: string; requiredDocs: string[]; answerUrl: string; declineUrl: string; uploadUrl: string }) {
  const chatId = await chatForPhone(opts.phone);
  const msg = (await tg("sendMessage", {
    chat_id: chatId,
    parse_mode: "HTML",
    text: [
      `📞 <b>Incoming call</b> · Customs pre-clearance desk`,
      ``,
      `📦 Shipment <b>AWB ${fmtAwb(opts.awb)}</b> is on hold.`,
      ``,
      `<b>Reason:</b> ${esc(opts.reason)}`,
      ``,
      `<b>Required documents:</b>`,
      ...opts.requiredDocs.map((d) => `• ${esc(d)}`),
    ].join("\n"),
    reply_markup: {
      inline_keyboard: [
        [
          { text: "✅ Answer", url: opts.answerUrl },
          { text: "❌ Decline", url: opts.declineUrl },
        ],
        [{ text: "📄 Upload documents", url: opts.uploadUrl }],
      ],
    },
  })) as { message_id: number };
  return { chatId, messageId: msg.message_id };
}

export function pollerStatus() {
  return { polling: T.polling, lastPollAgoS: T.lastPollAt ? Math.round((Date.now() - T.lastPollAt) / 1000) : null, updatesSeen: T.seen ?? 0, pendingCodes: T.codes.size, linkedNumbers: Object.keys(T.registry).length, lastError: T.lastError ?? null };
}
