// GET /api/shipments → seeded Control Tower queue (data/samples.json).
// GET /api/shipments?id=S8 → one shipment. Each item carries the recorded result when demo cache has it.
import { SAMPLES } from "@/lib/data";
import { ShipmentInputSchema } from "@/lib/schemas";
import { cachedResultFor, getCachedByKey } from "@/lib/demoCache";

export const dynamic = "force-dynamic";

function toItem(s: (typeof SAMPLES)[number], i: number) {
  const input = ShipmentInputSchema.parse({ ...s.input, sampleId: s.id });
  // Prefer the recorded document-ingest run (the real flow), then a recorded text run.
  const result = getCachedByKey(`ingest:${s.id}`)?.result ?? cachedResultFor(input) ?? null;
  return {
    id: s.id,
    awb: s.awb,
    hero: s.hero,
    input,
    lane: `${input.originCountry}→${input.destCountry}`,
    status: result?.decision.decision ?? s.expected.decision,
    statusSource: result ? "recorded" : "expected",
    expected: s.expected,
    demoClarifications: s.demoClarifications ?? null,
    /** Synthetic shipper paperwork, served as static files (e.g. /samples/S4/commercial-invoice.png). */
    documents: s.documents ?? [],
    /** The corrected bundle the shipper re-submits in the outreach demo (public/samples/<id>/corrected/). */
    correctedDocuments: s.correctedDocuments ?? [],
    // Staggered synthetic arrival times for the "live queue" animation (minutes ago).
    arrivedMinutesAgo: (SAMPLES.length - i) * 3,
    result,
  };
}

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  if (id) {
    const i = SAMPLES.findIndex((s) => s.id === id);
    if (i < 0) return Response.json({ error: `Unknown id ${id}` }, { status: 404 });
    return Response.json(toItem(SAMPLES[i], i));
  }
  return Response.json({ shipments: SAMPLES.map(toItem) });
}
