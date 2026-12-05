// POST /api/voice/decline { token } ← shipper tapped ❌ Decline on the Telegram call invite → hold notice.
import { declineOrMiss } from "@/lib/voice/outreach";
import { addTranscript, getCase } from "@/lib/voice/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const { token } = ((await req.json().catch(() => ({}))) ?? {}) as { token?: string };
  const c = token ? getCase(token) : undefined;
  if (!c) return Response.json({ error: "unknown" }, { status: 404 });
  if (c.status === "calling") {
    addTranscript(c.token, "system", "Shipper declined the call");
    await declineOrMiss(c.token);
  }
  return Response.json({ ok: true });
}
