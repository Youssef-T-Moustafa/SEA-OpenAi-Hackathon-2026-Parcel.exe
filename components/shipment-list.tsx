"use client";
import { ArrowUpRight, Check, CirclePause, LoaderCircle, TriangleAlert } from "lucide-react";
import { handlingOf, isStuck, stageOf, type Ship } from "./engine";
import { executionLabel, flowDetail } from "./flow-state";
import { fmtHs, fmtMs } from "./run-state";
import { fmtAwb } from "./ui";

const STAGES = ["inbound", "documents", "classify", "screen", "route", "done"];
const OUTCOMES = {
  CLEAR_FAST: { label: "Cleared", tone: "clear", icon: Check },
  HOLD: { label: "On hold", tone: "hold", icon: CirclePause },
  ESCALATE: { label: "On hold", tone: "hold", icon: CirclePause }, // two statuses only: shown as on hold (manual validation)
};

export function ShipmentList({ ships, now, selected, onOpen }: { ships: Ship[]; now: number; selected: string | null; onOpen: (awb: string) => void }) {
  return <table className="refined-shipment-table"><thead><tr><th>Shipment</th><th>Route / received</th><th>Progress</th><th>Outcome</th><th>Handling</th><th>HS / elapsed</th><th><span className="sr-only">Details</span></th></tr></thead><tbody>{ships.map((s) => {
    const stage = stageOf(s);
    const stuck = isStuck(s, now);
    const decision = s.run.result?.decision ?? s.run.early;
    const outcome = decision && OUTCOMES[decision.decision];
    const handling = handlingOf(s);
    const step = STAGES.indexOf(stage);
    const elapsed = s.startedAt != null ? Math.max(0, (s.finishedAt ?? now) - s.startedAt) : 0;
    const Icon = s.run.status === "error" || stuck ? TriangleAlert : outcome ? outcome.icon : LoaderCircle;
    const tone = s.run.status === "error" || stuck ? "escalate" : outcome?.tone ?? "active";
    return <tr key={s.awb} onClick={() => onOpen(s.awb)} className={`row-in ${selected === s.awb ? "is-selected" : ""}`}>
      <td><button className="shipment-id" onClick={(e) => { e.stopPropagation(); onOpen(s.awb); }} aria-label={`Open shipment ${s.awb}`}>{fmtAwb(s.awb)}</button><span className="shipment-goods" title={s.declared}>{s.declared}</span><small className="shipment-provenance">{executionLabel(s)}</small></td>
      <td><span className="shipment-route">{s.lane}</span><small className="tabular">{new Date(s.receivedAt).toLocaleTimeString([], { hour12: false })}</small></td>
      <td><span className="shipment-progress-bars" aria-label={`Current stage: ${stage}`}>{STAGES.slice(1).map((key, i) => <i key={key} className={s.run.status === "error" ? "failed" : stage === "done" ? "finished" : i + 1 < step ? "finished" : i + 1 === step ? stuck ? "failed" : "working" : ""} />)}</span><small>{flowDetail(s, stuck)}</small></td>
      <td><span className={`shipment-outcome ${tone}`}><Icon size={13} strokeWidth={1.8} />{s.run.status === "error" ? "Run failed" : stuck ? "Needs attention" : outcome?.label ?? (s.run.status === "idle" ? "Queued" : "Processing")}</span>{s.run.early && !s.run.result && s.run.status === "running" && !stuck && <small>Decision received · finalizing</small>}{s.history.length > 1 && s.run.result && <small>Cleared after re-upload</small>}</td>
      <td>{handling ? <><span className="shipment-handling">{handling.kind === "auto" ? "Automated" : "Manual review"}</span><small>{handling.label}</small></> : <span className="text-muted">—</span>}</td>
      <td><span className="shipment-hs" title={s.run.result ? `Confidence ${Math.round(s.run.result.classification.hs.confidence * 100)}%` : undefined}>{fmtHs(s.run.result?.classification.hs.code6 ?? "")}</span><small className="tabular">{s.run.status === "error" && s.finishedAt == null ? "Interrupted" : s.startedAt != null ? fmtMs(Math.round(elapsed / 100) * 100) : "Not started"}</small></td>
      <td><button className="shipment-open" aria-label={`Inspect shipment ${s.awb}`} onClick={(e) => { e.stopPropagation(); onOpen(s.awb); }}><ArrowUpRight size={17} strokeWidth={1.5} /></button></td>
    </tr>;
  })}</tbody></table>;
}
