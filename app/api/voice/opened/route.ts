// POST /api/voice/opened { token, mode: "upload" } ← shipper opened the link to upload documents directly.
// While the call invite is still ringing, this counts as a response: no "missed call" fallback.
import { addTranscript, getCase, updateCase } from "@/lib/voice/store";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { token?: string; mode?: string };
  const c = b.token ? getCase(b.token) : undefined;
  if (!c) return Response.json({ error: "unknown" }, { status: 404 });
  if (b.mode === "upload" && ["calling", "created", "messaged", "call_unanswered"].includes(c.status)) {
    updateCase(c.token, { status: "awaiting_documents", answered: true });
    addTranscript(c.token, "system", "Shipper opened the upload link (chose to upload documents directly)");
  }
  return Response.json({ ok: true });
}
