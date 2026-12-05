// POST /api/voice/transcript { token, role, text } ← talk-link page posts transcript lines.
import { addTranscript, getCase } from "@/lib/voice/store";
import { sendNotice } from "@/lib/voice/outreach";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { token?: string; role?: "agent" | "shipper"; text?: string; ended?: boolean };
  const c = b.token ? getCase(b.token) : undefined;
  if (!c) return Response.json({ error: "unknown case" }, { status: 404 });
  if (b.text && (b.role === "agent" || b.role === "shipper")) addTranscript(c.token, b.role, b.text.slice(0, 2000));
  if (b.ended) {
    addTranscript(c.token, "system", "Call ended by shipper");
    await sendNotice(c.token, c.answered ? "discussed" : "none");
  }
  return Response.json({ ok: true });
}
