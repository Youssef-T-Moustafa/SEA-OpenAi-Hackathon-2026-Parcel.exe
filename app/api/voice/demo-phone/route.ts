// GET /api/voice/demo-phone → is there a default demo number (linked / DEMO_SHIPPER_PHONE)? Only the last 4 digits leave the server.
import { botUsername, defaultPhone, demoChat } from "@/lib/notify/telegram";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const p = defaultPhone();
  const chat = demoChat();
  return Response.json({
    available: Boolean(chat || p),
    last4: p ? p.replace(/\D/g, "").slice(-4) : null,
    name: chat?.name ?? null,
    bot: await botUsername().catch(() => null),
  });
}
