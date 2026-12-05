// GET /api/voice/case?token=… → what the talk page shows (AWB, what's needed, status).
import { getCase, publicView } from "@/lib/voice/store";
import { SAMPLES } from "@/lib/data";

export const dynamic = "force-dynamic";

export function GET(req: Request) {
  const c = getCase(new URL(req.url).searchParams.get("token") ?? "");
  if (!c) return Response.json({ error: "Link expired or unknown" }, { status: 404 });
  const v = publicView(c);
  const hasDemoDocs = Boolean(SAMPLES.find((s) => s.id === c.input.sampleId)?.correctedDocuments?.length);
  return Response.json({ ...v, hasDemoDocs, result: v.result ? { decision: v.result.decision.decision, hs: v.result.classification.hs.code6 } : null });
}
