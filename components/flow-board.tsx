"use client";
import { useLayoutEffect, useRef } from "react";
import { ArrowRight, Check, Clock3, GitBranch, Package, TriangleAlert } from "lucide-react";
import { isStuck, type Ship } from "./engine";
import { activeAgents, executionLabel, FLOW_LANES, flowDetail, flowLane } from "./flow-state";
import { StatusBadge } from "./ui";

export function FlowBoard({ ships, now, queued, onOpen, selected, enhanced = false }: { ships: Ship[]; now: number; queued: number; onOpen: (awb: string) => void; selected: string | null; enhanced?: boolean }) {
  const grid = useRef<HTMLDivElement>(null);
  const positions = useRef(new Map<string, { x: number; y: number }>());
  const slots = new Map<string, number>();
  const placements = [...ships].sort((a, b) => a.receivedAt - b.receivedAt).filter((s) => flowLane(s) !== "error").map((s) => {
    const lane = flowLane(s);
    const row = (slots.get(lane) ?? 0) + 1;
    slots.set(lane, row);
    return { s, lane, row, col: FLOW_LANES.findIndex((l) => l.key === lane) + 1 };
  });
  const layoutKey = placements.map(({ s, row, col }) => `${s.awb}:${row}:${col}`).join("|");

  // FLIP preserves each AWB's identity across columns. Only received state changes move it.
  // No timers, invented progress, or staged completions. Resize/scroll are not shipment events.
  useLayoutEffect(() => {
    if (!grid.current) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const next = new Map<string, { x: number; y: number }>();
    for (const el of grid.current.querySelectorAll<HTMLElement>("[data-parcel]")) {
      const id = el.dataset.parcel!;
      const pos = { x: el.offsetLeft, y: el.offsetTop };
      const prev = positions.current.get(id);
      next.set(id, pos);
      el.getAnimations().forEach((a) => a.cancel());
      if (!reduceMotion && prev && (prev.x !== pos.x || prev.y !== pos.y)) {
        el.animate([{ transform: `translate(${prev.x - pos.x}px, ${prev.y - pos.y}px)`, zIndex: 2 }, { transform: "translate(0, 0)", zIndex: 2 }], { duration: 400, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
      } else if (!reduceMotion && !prev) {
        el.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 250, easing: "ease-out" });
      }
    }
    positions.current = next;
  }, [layoutKey]);

  const errors = ships.filter((s) => s.run.status === "error");
  const working = ships.filter((s) => s.run.status === "running").length;
  const complete = ships.filter((s) => s.run.status === "done").length;
  const agentTasks = ships.reduce((n, s) => n + (isStuck(s, now) ? 0 : activeAgents(s).length), 0);
  const rowHeight = enhanced ? 84 : 66;
  return (
    <section className={`flow-board ${enhanced ? "flow-board-refined" : ""} rounded-md border border-line bg-surface`} aria-label="Shipment pipeline">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2">
        <div className="flex items-center gap-2"><GitBranch className="size-4 text-accent" aria-hidden /><h2 className="text-[12px] font-semibold">Shipment pipeline</h2><span className="text-[11px] text-muted">{queued} inbound</span></div>
        {enhanced ? <div className="flow-summary" aria-label="Pipeline activity"><span className={working ? "is-active" : ""}><strong>{working}</strong> processing</span><span className={agentTasks ? "is-active" : ""}><strong>{agentTasks}</strong> agent tasks</span><span className={complete ? "is-complete" : ""}><Check size={12} aria-hidden /><strong>{complete}</strong> completed</span></div> : <div className="flex gap-3 font-mono text-[11px] text-muted"><span className={working ? "text-accent" : ""}>{working} processing</span><span>{complete} completed</span></div>}
      </header>
      <div className={enhanced ? "flow-scroll overflow-auto" : "overflow-x-auto"} tabIndex={0} aria-label={enhanced ? "Pipeline lanes; scroll to see all shipments and stages" : "Pipeline lanes; scroll horizontally on small screens"}>
        <div className="flow-canvas">
          <div className="flow-headings">
            {FLOW_LANES.map((l, i) => (
              <div key={l.key} className={`flow-heading tone-${l.tone}`}>
                <div className="mb-1 flex items-center justify-between"><span className="font-mono text-[10px] text-muted">{i < 4 ? `0${i + 1}` : "OUTCOME"}</span>{i < 3 ? <ArrowRight className="size-3 text-muted" aria-hidden /> : i === 3 ? <GitBranch className="size-3 text-muted" aria-hidden /> : null}</div>
                <div className="flex items-baseline justify-between gap-1"><h3 className="text-[12px] font-semibold">{l.label}</h3><span className={`flow-count font-mono text-[18px] font-semibold ${(slots.get(l.key) ?? 0) > 0 ? "has-shipments" : ""}`}>{slots.get(l.key) ?? 0}</span></div>
                <p className="text-[10.5px] leading-snug text-muted">{l.hint}</p>
              </div>
            ))}
          </div>
          <div ref={grid} className="flow-parcels" style={{ minHeight: Math.max(enhanced && !ships.length ? 1.5 : 2, ...slots.values()) * rowHeight + 16, ...(enhanced ? { gridAutoRows: rowHeight } : {}) }}>
            {FLOW_LANES.map((l, i) => <div key={l.key} className={`flow-track tone-${l.tone}`} style={enhanced ? { position: "absolute", top: 0, bottom: 0, left: `${i / FLOW_LANES.length * 100}%`, width: `${100 / FLOW_LANES.length}%` } : { gridColumn: i + 1, gridRow: `1 / span ${Math.max(2, ...slots.values())}` }} />)}
            {placements.map(({ s, lane, row, col }) => {
              const stuck = isStuck(s, now);
              const agents = activeAgents(s);
              const tone = stuck ? "escalate" : FLOW_LANES.find((l) => l.key === lane)!.tone;
              const detail = flowDetail(s, stuck);
              return (
                <button key={s.awb} data-parcel={s.awb} data-lane={lane} style={{ gridColumn: col, gridRow: row }}
                  onClick={() => onOpen(s.awb)} aria-label={`Shipment ${s.awb}: ${detail}. ${executionLabel(s)}`} aria-pressed={selected === s.awb}
                  title={`${s.awb} · ${s.declared}\n${detail}\n${executionLabel(s)}`}
                  className={`flow-parcel tone-${tone} ${selected === s.awb ? "is-selected" : ""} ${stuck ? "is-stuck" : ""}`}>
                  <span className="flex items-center gap-1.5">{stuck || lane === "ESCALATE" ? <TriangleAlert className="size-3 shrink-0" aria-hidden /> : lane === "HOLD" ? <Clock3 className="size-3 shrink-0" aria-hidden /> : s.run.status === "done" ? <Check className="size-3 shrink-0" aria-hidden /> : <Package className="size-3 shrink-0" aria-hidden />}<span className="font-mono text-[11px] font-semibold">{s.awb.slice(-6)}</span>{agents.length > 1 && <span className="ml-auto text-[10px]">×{agents.length}</span>}</span>
                  {enhanced && <strong className="flow-goods">{s.declared}</strong>}
                  <span className="mt-1 block truncate text-[10px]">{stuck ? "Needs attention" : s.run.early && s.run.status !== "done" ? `${s.run.early.decision.replace("_", " ")} · finalizing` : s.run.status === "done" || s.run.status === "idle" ? detail : agents.join(" + ") || "Waiting for event"}</span>
                  {s.run.status === "running" && !stuck && <span className="agent-beats" aria-hidden>{agents.map((a) => <i key={a} />)}</span>}
                </button>
              );
            })}
            {!ships.length && <div className="flow-empty"><Package className="size-5 text-muted" aria-hidden /><span>Start intake to follow each AWB from documents to decision.</span></div>}
          </div>
        </div>
      </div>
      {errors.length > 0 && <div className="flex flex-wrap items-center gap-2 border-t border-line bg-escalate-soft px-3 py-2 text-[12px] text-escalate"><TriangleAlert className="size-4" aria-hidden /><span>{errors.length} failed · inspect before retrying</span>{errors.map((s) => <button key={s.awb} className="rounded border border-escalate/30 px-2 py-1 font-mono" onClick={() => onOpen(s.awb)}>{s.awb.slice(-6)}</button>)}</div>}
      <footer className="flex flex-wrap justify-between gap-2 border-t border-line px-3 py-2 text-[10.5px] text-muted"><span>{enhanced ? `${ships.length} shipments · Movement follows received events${Math.max(0, ...slots.values()) > 2 ? " · Scroll to see all" : ""}` : "Movement follows received events · parallel checks share a lane"}</span><span>Screening passed ≠ official customs release</span></footer>
    </section>
  );
}

export function ShipmentProgress({ s, now }: { s: Ship; now: number }) {
  const decision = s.run.result?.decision ?? s.run.early;
  const detail = flowDetail(s, isStuck(s, now));
  return <div className="space-y-1"><div key={`${s.run.status}-${decision?.decision}`} className="decision-arrival">{s.run.status === "error" ? <span className="font-semibold text-escalate">ERROR</span> : decision ? <StatusBadge d={decision.decision} /> : <span className="text-accent">{detail}</span>}</div>{decision && <div className="text-[10.5px] text-muted">{detail}</div>}</div>;
}
