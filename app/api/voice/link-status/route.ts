// GET /api/voice/link-status?phone=… → has this number opted in on Telegram? (+ the bot link to opt in)
import { botUsername, isLinked, linkCodeFor, telegramConfigured } from "@/lib/notify/telegram";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const phone = new URL(req.url).searchParams.get("phone") ?? "";
  if (!telegramConfigured()) return Response.json({ configured: false, linked: false });
  const bot = `https://t.me/${await botUsername()}`;
  const linked = phone ? isLinked(phone) : false;
  const code = !linked && phone.replace(/\D/g, "").length >= 8 ? linkCodeFor(phone) : null;
  return Response.json({ configured: true, linked, bot, code, deepLink: code ? `${bot}?start=${code}` : null });
}
