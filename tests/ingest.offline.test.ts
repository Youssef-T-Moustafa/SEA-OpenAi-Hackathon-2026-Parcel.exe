import { describe, expect, it } from "vitest";
import { loadSampleDocs, runIngest } from "@/lib/ingest";
import { SAMPLES } from "@/lib/data";

describe("document ingest (offline fallback)", () => {
  it("every sample has a document bundle on disk", async () => {
    for (const s of SAMPLES) {
      const l = await loadSampleDocs(s.id);
      expect(l?.docs.length).toBeGreaterThan(0);
      expect(l?.docs.some((d) => d.kind === "shipping_label")).toBe(true);
    }
  });

  it("S12 documents-only bundle runs end to end with a Documents step in the trace", async () => {
    const l = (await loadSampleDocs("S12"))!;
    const r = await runIngest(l.docs, { offline: true, fallback: { input: l.input, sampleId: "S12" } });
    expect(r.decision.decision).toBe("ESCALATE");
    expect(r.decision.trace[0].agent).toBe("Documents");
    expect(r.metrics.agents[0].agent).toBe("Documents");
    expect(r.input?.sampleId).toBe("S12");
    expect(r.documents?.documents).toHaveLength(1);
  });
});
