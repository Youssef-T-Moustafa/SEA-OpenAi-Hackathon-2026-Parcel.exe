// GET /api/voice/tg-status → Telegram bot listener health (no personal data).
import { ensurePolling, pollerStatus } from "@/lib/notify/telegram";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  ensurePolling();
  return Response.json(pollerStatus());
}
