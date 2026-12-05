// Telegram fallback channel: text with a "Talk to our agent" button + a short voice note (OpenAI TTS).
// Setup: TELEGRAM_BOT_TOKEN in .env.local; the demo shipper presses Start on the bot once.
// TELEGRAM_CHAT_ID is optional: if unset we use the most recent chat that messaged the bot.
import { getOpenAI } from "../openai";

const API = "https://api.telegram.org";
let cachedChatId: string | null = null;

export const telegramConfigured = () => Boolean(process.env.TELEGRAM_BOT_TOKEN);

async function tg(method: string, body: Record<string, unknown> | FormData) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN not set");
  const res = await fetch(`${API}/bot${token}/${method}`, {
    method: "POST",
    ...(body instanceof FormData ? { body } : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
  });
  const json = (await res.json()) as { ok: boolean; result?: unknown; description?: string };
  if (!json.ok) throw new Error(`Telegram ${method}: ${json.description ?? res.status}`);
  return json.result;
}

export async function resolveChatId(): Promise<string> {
  if (process.env.TELEGRAM_CHAT_ID) return process.env.TELEGRAM_CHAT_ID;
  if (cachedChatId) return cachedChatId;
  const updates = (await tg("getUpdates", { limit: 50 })) as { message?: { chat: { id: number } } }[];
  const id = updates.map((u) => u.message?.chat.id).filter(Boolean).at(-1);
  if (!id) throw new Error("No Telegram chat yet: open the bot on your phone and press Start");
  cachedChatId = String(id);
  return cachedChatId;
}

const fmtAwb = (a: string) => (a.length === 10 ? `${a.slice(0, 2)} ${a.slice(2, 6)} ${a.slice(6)}` : a);

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function sendOutreach(opts: {
  awb: string;
  triedCall: boolean;
  goods: string;
  message: string;
  required: string[];
  link: string;
  withVoiceNote?: boolean;
}) {
  const chatId = await resolveChatId();
  const lines = [
    `📦 <b>Shipment AWB ${fmtAwb(opts.awb)}: on hold at customs pre-clearance</b>`,
    `<i>${esc(opts.goods)}</i>`,
    ``,
    opts.triedCall ? `We tried to call you about this shipment but couldn't reach you.` : `We need a few details before this shipment can clear.`,
    ``,
    esc(opts.message),
    ``,
    `<b>What we need from you:</b>`,
    ...opts.required.slice(0, 5).map((i) => `• ${esc(i)}`),
    ``,
    `Tap <b>Talk to our agent</b> below (about 2 minutes). Your shipment is re-screened as soon as you answer.`,
  ];
  await tg("sendMessage", {
    chat_id: chatId,
    parse_mode: "HTML",
    text: lines.join("\n"),
    reply_markup: { inline_keyboard: [[{ text: "🎙 Talk to our agent", url: opts.link }]] },
    disable_web_page_preview: true,
  });

  if (opts.withVoiceNote !== false) {
    const client = getOpenAI();
    if (client) {
      const speech = await client.audio.speech.create({
        model: process.env.MODEL_TTS || "gpt-4o-mini-tts",
        voice: "marin",
        response_format: "opus",
        instructions: "Calm, professional logistics customer-service tone.",
        input: `Hello, this is the customs pre-clearance desk. ${opts.triedCall ? "We just tried to call you" : "We are contacting you"} about your shipment with air waybill ending ${opts.awb.slice(-4)}. ${opts.required[0] ? `We need: ${opts.required[0]}.` : "Some information is missing."} Please tap the button in this chat to talk to our agent. It only takes two minutes.`,
      });
      const form = new FormData();
      form.append("chat_id", chatId);
      form.append("voice", new Blob([await speech.arrayBuffer()], { type: "audio/ogg" }), "message.ogg");
      await tg("sendVoice", form);
    }
  }
  return { chatId };
}
