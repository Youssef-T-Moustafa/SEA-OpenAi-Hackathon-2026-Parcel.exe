// POST /api/voice/session { token } → short-lived client secret for the talk-link page (browser WebRTC → OpenAI).
import { getOpenAI } from "@/lib/openai";
import { getCase, updateCase, addTranscript } from "@/lib/voice/store";
import { sessionConfig } from "@/lib/voice/agent";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const { token } = ((await req.json().catch(() => ({}))) ?? {}) as { token?: string };
  const c = token ? getCase(token) : undefined;
  if (!c) return Response.json({ error: "Link expired or unknown" }, { status: 404 });
  if (c.status === "resolved") return Response.json({ error: "Already resolved" }, { status: 409 });
  const client = getOpenAI();
  if (!client) return Response.json({ error: "Voice unavailable" }, { status: 503 });
  const secret = await client.realtime.clientSecrets.create({ expires_after: { anchor: "created_at", seconds: 600 }, session: sessionConfig(c, "link") });
  updateCase(c.token, { status: "talking", channel: "link" });
  addTranscript(c.token, "system", "Shipper opened the talk link");
  return Response.json({ clientSecret: secret.value, model: sessionConfig(c, "link").model });
}
