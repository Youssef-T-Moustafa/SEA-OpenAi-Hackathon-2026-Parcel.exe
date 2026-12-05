// DEV ONLY: pick a sample shipment and open the shipper voice chat for it (no Telegram/Twilio needed).
import { notFound } from "next/navigation";
import { SAMPLES } from "@/lib/data";
import { ShipmentInputSchema } from "@/lib/schemas";
import { cachedResultFor, getCachedByKey } from "@/lib/demoCache";

export const dynamic = "force-dynamic";

export default function DevTalkPicker() {
  if (process.env.NODE_ENV === "production") notFound();
  const rows = SAMPLES.map((s) => {
    const input = ShipmentInputSchema.parse({ ...s.input, sampleId: s.id });
    const result = getCachedByKey(`ingest:${s.id}`)?.result ?? cachedResultFor(input) ?? null;
    return { id: s.id, awb: s.awb, goods: input.description, lane: `${input.originCountry} → ${input.destCountry}`, decision: result?.decision.decision ?? null };
  });
  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="text-[18px] font-semibold">Dev: open shipper chat for a sample</h1>
      <p className="mb-4 text-[13px] text-muted">Creates a fresh case from a recorded result and opens /talk/&lt;token&gt;. Samples without a recorded result are disabled.</p>
      <ul className="divide-y divide-line rounded-md border border-line">
        {rows.map((r) => (
          <li key={r.id} className="flex items-center gap-3 p-3 text-[13px]">
            <span className="w-10 font-mono font-semibold">{r.id}</span>
            <span className="flex-1">
              {r.goods} <span className="font-mono text-muted">· {r.lane}</span>
              <span className="ml-2 text-[11px] text-muted">{r.decision ?? "no recorded result"}</span>
            </span>
            {r.decision ? (
              <a href={`/api/voice/dev-link?id=${r.id}`} className="rounded-sm bg-accent px-3 py-1.5 font-semibold text-white">Open chat</a>
            ) : (
              <span className="text-faint">n/a</span>
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}
