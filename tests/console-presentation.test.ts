import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Ship } from "@/components/engine";
import { initialRun, reduce } from "@/components/run-state";
import { ShipmentList } from "@/components/shipment-list";

const running = (): Ship => ({ awb: "UI-TEST", declared: "Synthetic parcel", lane: "CN → MY", docs: [], receivedAt: 0, startedAt: 0, lastProgressAt: 0, executionMode: "replay", run: { ...initialRun(), status: "running" }, history: [] });
const render = (s: Ship, now = 0) => renderToStaticMarkup(createElement(ShipmentList, { ships: [s], now, selected: null, onOpen: () => {} }));

describe("shipment presentation boundaries", () => {
  it("does not describe an interrupted early decision as still finalizing", () => {
    const s = running();
    s.run = reduce(s.run, { event: "decision", data: { decision: "HOLD", confidence: 0.9, reasons: [], requiredActions: [], decidedBy: "guardrail", t: 10 } });
    s.run = reduce(s.run, { event: "error", data: { message: "Fixture stream interrupted" } });
    expect(render(s)).toContain("Run failed");
    expect(render(s)).not.toContain("finalizing");
  });
  it("shows a started run at zero milliseconds instead of claiming it has not started", () => {
    expect(render(running())).toContain("0 ms");
    expect(render(running())).not.toContain("Not started");
  });
  it("does not keep the elapsed timer running after a stream failure", () => {
    const s = running();
    s.run = reduce(s.run, { event: "error", data: { message: "Fixture stream interrupted" } });
    expect(render(s, 10_000)).toContain("Interrupted");
    expect(render(s, 20_000)).toBe(render(s, 10_000));
    s.finishedAt = 5_000;
    expect(render(s, 20_000)).toContain("5.0 s");
    expect(render(s, 20_000)).not.toContain("Interrupted");
  });
  it("describes a stalled early decision as needing attention", () => {
    const s = running();
    s.run = reduce(s.run, { event: "decision", data: { decision: "CLEAR_FAST", confidence: 0.9, reasons: [], requiredActions: [], decidedBy: "guardrail", t: 10 } });
    expect(render(s, 21_000)).toContain("Needs attention");
    expect(render(s, 21_000)).not.toContain("finalizing");
  });
});
