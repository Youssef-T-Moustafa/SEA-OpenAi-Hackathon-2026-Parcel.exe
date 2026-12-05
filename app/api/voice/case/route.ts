// GET /api/voice/case?token=… → what the talk page shows (AWB, what's needed, status).
import { getCase, publicView } from "@/lib/voice/store";

export const dynamic = "force-dynamic";

export function GET(req: Request) {
  const c = getCase(new URL(req.url).searchParams.get("token") ?? "");
  if (!c) return Response.json({ error: "Link expired or unknown" }, { status: 404 });
  const v = publicView(c);
  return Response.json({ ...v, result: v.result ? { decision: v.result.decision.decision, hs: v.result.classification.hs.code6 } : null });
}
