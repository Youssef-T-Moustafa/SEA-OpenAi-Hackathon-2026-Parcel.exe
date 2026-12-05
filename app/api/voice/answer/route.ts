// POST /api/voice/answer { token, answer, identity_confirmed } ← tool call relayed by the talk-link page.
import { submitAnswer } from "@/lib/voice/agent";
import { getCase } from "@/lib/voice/store";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { token?: string; answer?: string; identity_confirmed?: boolean };
  if (!b.token || !getCase(b.token)) return Response.json({ error: "unknown case" }, { status: 404 });
  const output = await submitAnswer(b.token, b.answer ?? "", Boolean(b.identity_confirmed));
  return Response.json({ output });
}
