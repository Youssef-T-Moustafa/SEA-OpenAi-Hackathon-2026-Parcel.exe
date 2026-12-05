import { afterEach, describe, expect, it, vi } from "vitest";
import cache from "@/data/demo-cache.json";
import type { PipelineResult, StreamEvent } from "@/lib/schemas";
import type { Ship } from "@/components/engine";
import { isStuck } from "@/components/engine";
import { activeAgents, executionLabel, flowDetail, flowLane } from "@/components/flow-state";
import { initialRun, reduce, streamRun } from "@/components/run-state";

const recorded = Object.values(cache)[0].result as PipelineResult;
const ship = (): Ship => ({ awb: "UI-TEST", declared: "Synthetic parcel", lane: "CN → MY", docs: [], receivedAt: 0, lastProgressAt: 0, run: { ...initialRun(), status: "running" }, history: [], executionMode: "replay" });
const event = (s: Ship, e: StreamEvent) => { s.run = reduce(s.run, e); };

describe("event-driven console", () => {
  it("shows simultaneous agents without completing an unfinished check", () => {
    const s = ship();
    event(s, { event: "agent_start", data: { agent: "Classifier", t: 10 } });
    event(s, { event: "agent_start", data: { agent: "Compliance", t: 12 } });
    expect(activeAgents(s)).toEqual(["Classifier", "Compliance"]);
    expect(flowLane(s)).toBe("screen");
    event(s, { event: "agent_done", data: { agent: "Compliance", t: 20, ms: 8, output: "Checked" } });
    expect(activeAgents(s)).toEqual(["Classifier"]);
    expect(flowLane(s)).toBe("screen");
  });

  // Two statuses: cleared, or on hold → shipper contacted (corrections known) / manual validation (not determinable).
  it.each([
    ["CLEAR_FAST", "CLEAR_FAST"],
    ["HOLD", "HOLD"],
    ["ESCALATE", "MANUAL"],
  ] as const)("keeps %s in routing until the result arrives, then lane %s", (decision, lane) => {
    const s = ship();
    event(s, { event: "decision", data: { decision, confidence: 0.9, reasons: [], requiredActions: [], decidedBy: "guardrail", t: 40 } });
    expect(flowLane(s)).toBe("route");
    expect(flowDetail(s, false)).toBe("Decision received · finalizing");
    const requiredActions = decision === "HOLD" ? ["Provide: Corrected commercial invoice"] : [];
    event(s, { event: "result", data: { ...recorded, decision: { ...recorded.decision, decision, confidence: 0.95, requiredActions } } });
    expect(flowLane(s)).toBe(lane);
    expect(activeAgents(s)).toEqual([]);
  });

  it("moves a clarified HOLD back into processing, not the old outcome", () => {
    const s = ship();
    s.history = ["HOLD"];
    s.comms = { status: "replied", confidence: 0.9, at: 0, simulated: true };
    event(s, { event: "agent_start", data: { agent: "Intake", t: 0 } });
    expect(flowLane(s)).toBe("screen");
  });

  it("shows failure and stops agent activity even if an agent never emitted done", () => {
    const s = ship();
    event(s, { event: "agent_start", data: { agent: "Documents", t: 0 } });
    expect(isStuck(s, 20_001)).toBe(true);
    event(s, { event: "error", data: { message: "Fixture stream failed" } });
    expect(flowLane(s)).toBe("error");
    expect(activeAgents(s)).toEqual([]);
    expect(flowDetail(s, true)).toContain("Run failed");
  });

  it.each([
    ["replay", false, "Recorded replay"], ["replay", true, "Offline demo"],
    ["live", false, "Live execution"], ["live", true, "Offline fallback"],
  ] as const)("labels %s with offline=%s truthfully", (mode, offline, label) => {
    const s = ship();
    s.executionMode = mode;
    s.run.result = { ...recorded, metrics: { ...recorded.metrics, offline } };
    expect(executionLabel(s)).toBe(label);
  });
});

describe("stream completion", () => {
  afterEach(() => vi.unstubAllGlobals());
  const response = (chunks: string[]) => {
    const encoder = new TextEncoder();
    vi.stubGlobal("fetch", vi.fn(async () => new Response(new ReadableStream({ start(c) { chunks.forEach((s) => c.enqueue(encoder.encode(s))); c.close(); } }))));
  };
  it("treats a stream ending without a terminal event as an error", async () => {
    response(['event: agent_start\ndata: {"agent":"Documents","t":0}\n\n']);
    await expect(streamRun("/fixture", {}, () => {})).rejects.toThrow("ended before a result");
  });
  it("parses chunked events and preserves a server error", async () => {
    response(['event: error\ndata: {"mess', 'age":"Fixture failure"}\n\n']);
    const events: StreamEvent[] = [];
    await streamRun("/fixture", {}, (e) => events.push(e));
    expect(events).toEqual([{ event: "error", data: { message: "Fixture failure" } }]);
  });
});
