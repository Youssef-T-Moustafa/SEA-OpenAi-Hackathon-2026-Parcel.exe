// POST /api/ingest → the main entry point: the shipper's document bundle in, decision out (SSE like /api/classify).
// Body: { sampleId: "S4" }  → loads public/samples/S4/* (synthetic invoice, packing list, label, photo)
//    or { documents: [{ name, kind?, dataUrl }] }  (kind: commercial_invoice | packing_list | shipping_label | product_photo | other)
// Query: ?demo=1 · ?stream=0 · ?record=1 (dev)
import { createHash } from "node:crypto";
import { z } from "zod";
import { handleRun } from "@/lib/handlers";
import { loadSampleDocs, runIngest } from "@/lib/ingest";
import { DocKindEnum } from "@/lib/schemas";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const MAX_DOCS = 6;
const MAX_TOTAL_BYTES = 4_000_000; // Vercel request body limit is ~4.5 MB

const Body = z.union([
  z.object({ sampleId: z.string() }),
  z.object({
    documents: z
      .array(z.object({ name: z.string().max(200), kind: DocKindEnum.optional(), dataUrl: z.string().regex(/^data:image\/(png|jpe?g|webp);base64,/) }))
      .min(1)
      .max(MAX_DOCS),
  }),
]);

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid body", issues: parsed.error.issues }, { status: 400 });

  if ("sampleId" in parsed.data) {
    const sampleId = parsed.data.sampleId;
    const loaded = await loadSampleDocs(sampleId);
    if (!loaded) return Response.json({ error: `Unknown sampleId ${sampleId}` }, { status: 404 });
    return handleRun(req, `ingest:${sampleId}`, ({ offline, emit }) =>
      runIngest(loaded.docs, { offline, emit, fallback: { input: loaded.input, sampleId } }),
    );
  }

  const docs = parsed.data.documents;
  const bytes = docs.reduce((s, d) => s + d.dataUrl.length, 0);
  if (bytes > MAX_TOTAL_BYTES) return Response.json({ error: "Documents too large; downscale images (≤1600 px, JPEG)" }, { status: 413 });
  const key = "ingest:" + createHash("sha1").update(docs.map((d) => d.dataUrl).join("|")).digest("hex");
  return handleRun(req, key, ({ offline, emit }) => runIngest(docs, { offline, emit }));
}
