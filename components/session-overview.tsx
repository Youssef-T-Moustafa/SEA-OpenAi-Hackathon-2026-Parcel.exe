"use client";

import { ArrowDownLeft, ArrowUpRight, Check, CirclePause } from "lucide-react";
import { handlingOf, isStuck, stageOf, type Ship } from "./engine";
import { fmtMs, fmtUsd } from "./run-state";
import "./session-overview.css";

/** Session facts only: no projected trends or assumed savings. */
export function SessionOverview({ ships, now, queued, compact = false }: { ships: Ship[]; now: number; queued: number; compact?: boolean }) {
  const completed = ships.filter((ship) => ship.run.result);
  const count = (decision: "CLEAR_FAST" | "HOLD" | "ESCALATE") => completed.filter((ship) => ship.run.result!.decision.decision === decision).length;
  const active = ships.filter((ship) => !["done", "inbound", "error"].includes(stageOf(ship))).length;
  const stuck = ships.filter((ship) => isStuck(ship, now)).length;
  const handled = ships.map(handlingOf).filter((handling) => handling !== null);
  const automated = handled.filter((handling) => handling.kind === "auto").length;
  const manual = ships.filter((ship) => handlingOf(ship)?.kind === "manual");
  const percent = (value: number) => handled.length ? `${Math.round(value / handled.length * 100)}%` : "";

  // Missing measurements are unknown, not zero. An actual measured zero stays zero.
  const times = completed.map((ship) => ship.run.result!.decision.trace.find((step) => step.agent === "Router" && step.kind === "done")?.t);
  const hasTimes = times.length > 0 && times.every((time) => time != null && Number.isFinite(time));
  const average = hasTimes ? times.reduce<number>((sum, time) => sum + time!, 0) / times.length : null;
  const costs = completed.map((ship) => ship.run.result!.metrics.llm.estCostUSD);
  const hasCosts = costs.length > 0 && costs.every((cost) => cost != null && Number.isFinite(cost));
  const spend = hasCosts ? costs.reduce<number>((sum, cost) => sum + cost!, 0) : null;

  const primary = [
    { label: "Received", value: ships.length, tone: "received", Icon: ArrowDownLeft, detail: `${queued.toLocaleString()} inbound · ${active.toLocaleString()} in process` },
    { label: "Cleared", value: count("CLEAR_FAST"), tone: "passed", Icon: Check, detail: "Passed all checks" },
    { label: "On hold · contacted", value: completed.filter((ship) => ship.run.result!.decision.decision !== "CLEAR_FAST" && handlingOf(ship)?.kind === "auto").length, tone: "hold", Icon: CirclePause, detail: "Shipper contacted · awaiting documents" },
    { label: "On hold · manual", value: completed.filter((ship) => handlingOf(ship)?.kind === "manual").length, tone: "review", Icon: ArrowUpRight, detail: "Corrections not determinable" },
  ];
  const secondary = [
    { label: "Screening now", value: String(active), detail: "In process", tone: active ? "active" : "" },
    { label: "Stuck / errors", value: String(stuck), detail: stuck ? "Needs attention" : "No stalled runs", tone: stuck ? "attention" : "" },
    { label: "Fully automated", value: handled.length ? String(automated) : "—", detail: handled.length ? `${percent(automated)} · cleared or shipper contacted` : "No outcomes yet", tone: "" },
    { label: "Manual validation", value: handled.length ? String(manual.length) : "—", detail: handled.length ? `${percent(manual.length)} · corrections not determinable` : "No outcomes yet", tone: "" },
    { label: "Avg. time to decision", value: average == null ? "—" : fmtMs(Math.round(average)), detail: completed.length && !hasTimes ? "Timing unavailable" : "Router completion timing", tone: "" },
    { label: "Model cost (est.)", value: spend == null ? "—" : fmtUsd(spend), detail: completed.length && !hasCosts ? "Cost estimate unavailable" : "Latest run per shipment", tone: "" },
  ];

  return <section className="session-overview" aria-label="Session overview">
    <div className="session-primary">
      {primary.map(({ label, value, tone, Icon, detail }) => <div className={`session-card session-${tone}`} key={label}>
        <div className="session-card-heading"><span>{label}</span><Icon size={17} strokeWidth={1.7} aria-hidden="true" /></div>
        <div className="session-card-value"><strong>{value.toLocaleString()}</strong><span>{value === 1 ? "shipment" : "shipments"}</span></div>
        <p>{detail}</p>
      </div>)}
    </div>
    {!compact && <dl className="session-secondary" tabIndex={0} aria-label="Additional session metrics; scroll on small screens">
      {secondary.map(({ label, value, detail, tone }) => <div key={label} className={`session-measure ${tone ? `session-${tone}` : ""}`}>
        <dt>{label}</dt><dd><strong>{value}</strong><span>{detail}</span></dd>
      </div>)}
    </dl>}
  </section>;
}
