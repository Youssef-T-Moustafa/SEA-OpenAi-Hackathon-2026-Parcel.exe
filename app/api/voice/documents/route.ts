// POST /api/voice/documents { token, documents: [{ name, kind?, dataUrl }] } or { token, demo: true }
// The shipper submits corrected official documents from the secure link → full document re-screen.
import { z } from "zod";
import { rescreenWithDocuments } from "@/lib/voice/agent";
import { getCase } from "@/lib/voice/store";
import { loadCorrectedDocs } from "@/lib/ingest";
import { DocKindEnum } from "@/lib/schemas";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const Body = z.object({
  token: z.string(),
  demo: z.boolean().optional(),
  documents: z
    .array(z.object({ name: z.string().max(200), kind: DocKindEnum.optional(), dataUrl: z.string().regex(/^data:image\/(png|jpe?g|webp);base64,/) }))
    .max(6)
    .optional(),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid body" }, { status: 400 });
  const c = getCase(parsed.data.token);
  if (!c) return Response.json({ error: "Link expired or unknown" }, { status: 404 });
  let docs = parsed.data.documents ?? [];
  if (parsed.data.demo) {
    const demo = c.input.sampleId ? await loadCorrectedDocs(c.input.sampleId) : null;
    if (!demo) return Response.json({ error: "No demo documents for this shipment" }, { status: 404 });
    docs = demo;
  }
  if (!docs.length) return Response.json({ error: "No documents" }, { status: 400 });
  if (docs.reduce((n, d) => n + d.dataUrl.length, 0) > 4_000_000) return Response.json({ error: "Documents too large" }, { status: 413 });
  const r = await rescreenWithDocuments(c.token, docs);
  return Response.json({
    decision: r.decision.decision,
    hs: r.classification.hs.code6,
    reasons: r.decision.reasons.slice(0, 2),
    requiredActions: r.decision.requiredActions.map((a) => a.replace(/^(Provide|Answer): /, "")),
  });
}
