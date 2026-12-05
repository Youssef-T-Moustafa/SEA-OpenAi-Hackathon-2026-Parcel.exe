// /api/ingest orchestration: Documents agent → normal pipeline, one trace.
import fs from "node:fs/promises";
import path from "node:path";
import { runDocuments, type IncomingDoc } from "./agents/documents";
import { runPipeline, Tracer } from "./pipeline";
import { hasApiKey } from "./openai";
import { SAMPLES } from "./data";
import { ShipmentInputSchema, type DocKind, type PipelineResult, type ShipmentInputRaw, type StreamEvent } from "./schemas";

export async function runIngest(
  docs: IncomingDoc[],
  opts: { offline?: boolean; emit?: (e: StreamEvent) => void; fallback?: { input: ShipmentInputRaw; sampleId?: string } } = {},
): Promise<PipelineResult> {
  const tracer = new Tracer(opts.emit ?? (() => {}));
  const offline = Boolean(opts.offline) || !hasApiKey();
  const ctx = { offline, step: tracer.step, meter: tracer.meter };

  const doc = await tracer.run(
    "Documents",
    () => runDocuments(docs, ctx, opts.fallback),
    (r) => `${r.extraction.documents.length} doc(s) read · ${r.flags.length} flag(s)`,
    (r) => r.via,
  );
  // The AWB the shipment was registered under wins if the model couldn't read one off the documents.
  const providedDocs = [...new Set([...doc.extraction.documents.map((d) => d.kind), ...docs.map((d) => d.kind).filter(Boolean)])] as string[];
  const input = ShipmentInputSchema.parse({ ...doc.input, awb: doc.input.awb ?? opts.fallback?.input.awb, sampleId: opts.fallback?.sampleId, providedDocs });
  return runPipeline(input, { offline, tracer, extraFlags: doc.flags, documents: doc.extraction });
}

const MIME: Record<string, string> = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp" };

/** Loads a seeded sample's document bundle from public/samples/<id>/ as data URLs. */
export async function loadSampleDocs(sampleId: string): Promise<{ docs: IncomingDoc[]; input: ShipmentInputRaw } | null> {
  const s = SAMPLES.find((x) => x.id === sampleId);
  if (!s) return null;
  const docs: IncomingDoc[] = [];
  for (const d of s.documents ?? []) {
    const file = path.join(process.cwd(), "public", d.path);
    const buf = await fs.readFile(file);
    docs.push({ name: path.basename(d.path), kind: d.kind as DocKind, dataUrl: `data:${MIME[path.extname(file)] ?? "image/png"};base64,${buf.toString("base64")}` });
  }
  return { docs, input: { ...s.input, awb: s.awb } };
}

/** Demo: the corrected bundle a shipper re-submits (public/samples/<id>/corrected/). */
export async function loadCorrectedDocs(sampleId: string): Promise<IncomingDoc[] | null> {
  const s = SAMPLES.find((x) => x.id === sampleId);
  if (!s?.correctedDocuments?.length) return null;
  return Promise.all(
    s.correctedDocuments.map(async (d) => {
      const file = path.join(process.cwd(), "public", d.path);
      const buf = await fs.readFile(file);
      return { name: path.basename(d.path), kind: d.kind as DocKind, dataUrl: `data:${MIME[path.extname(file)] ?? "image/png"};base64,${buf.toString("base64")}` };
    }),
  );
}
