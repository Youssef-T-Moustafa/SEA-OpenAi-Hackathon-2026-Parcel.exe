// GET /api/voice/config → which outreach channels are configured (no secrets).
import { publicBase, twilioConfigured } from "@/lib/voice/outreach";
import { telegramConfigured } from "@/lib/notify/telegram";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ phone: twilioConfigured(), telegram: telegramConfigured(), publicUrl: Boolean(publicBase()) });
}
