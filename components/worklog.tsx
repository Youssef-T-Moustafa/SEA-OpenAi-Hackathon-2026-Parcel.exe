"use client";
// Work log: what the engine actually did this session. Measured only, no assumptions.
import { useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";
import type { AgentName } from "@/lib/schemas";
import { handlingOf, type Ship } from "./engine";
import { AGENTS, fmtHs, fmtMs, fmtTok, fmtUsd } from "./run-state";
import { AgentSteps, ModelTable, Timeline } from "./trace-panel";
import { Panel, StatusBadge, fmtAwb } from "./ui";

const VOLUMES = [10_000, 100_000, 1_000_000, 5_000_000];

export function WorkLog({ ships, onOpen }: { ships: Ship[]; onOpen: (awb: string) => void }) {
  const done = ships.filter((s) => s.run.result);
  const [vol, setVol] = useState(1_000_000);

  const agg = useMemo(() => {
    const rs = done.map((s) => s.run.result!);
    const n = rs.length || 1;
    const sum = (f: (r: (typeof rs)[number]) => number) => rs.reduce((a, r) => a + f(r), 0);
    const byModel: Record<string, { api: string; calls: number; latencyMs: number; tokens: { input: number; output: number; reasoning: number; cached: number }; estCostUSD: number | null }> = {};
    for (const r of rs)
      for (const [k, x] of Object.entries(r.metrics.llm.byModel)) {
        const t = (byModel[k] ??= { api: x.api, calls: 0, latencyMs: 0, tokens: { input: 0, output: 0, reasoning: 0, cached: 0 }, estCostUSD: 0 });
        t.calls += x.calls;
        t.latencyMs += x.latencyMs;
        t.tokens.input += x.tokens.input;
        t.tokens.output += x.tokens.output;
        t.estCostUSD = (t.estCostUSD ?? 0) + (x.estCostUSD ?? 0);
      }
    const agents = AGENTS.map((a: AgentName) => {
      const ms = rs.map((r) => r.metrics.agents.find((x) => x.agent === a)?.ms ?? 0);
      const calls = rs.reduce((c, r) => c + r.llmCalls.filter((x) => x.agent === a).length, 0);
      return { a, runs: ms.filter((x) => x > 0).length, avgMs: ms.reduce((x, y) => x + y, 0) / n, calls };
    }).filter((x) => x.runs > 0);
    const decisionAt = rs.map((r) => r.decision.trace.find((t) => t.agent === "Router" && t.kind === "done")?.t ?? r.metrics.totalMs);
    return {
      n: rs.length,
      cost: sum((r) => r.metrics.llm.estCostUSD ?? 0),
      calls: sum((r) => r.metrics.llm.calls),
      tokIn: sum((r) => r.metrics.llm.tokens.input),
      tokOut: sum((r) => r.metrics.llm.tokens.output),
      avgDecision: decisionAt.reduce((a, b) => a + b, 0) / n,
      avgTotal: sum((r) => r.metrics.totalMs) / n,
      byModel,
      agents,
    };
  }, [done]);

  if (!done.length)
    return <div className="p-10 text-center text-[13px] text-muted">No completed shipments yet. Start intake on the Operations tab.</div>;

  const per = agg.cost / agg.n;
  const autoN = done.filter((s) => handlingOf(s)?.kind === "auto").length;
  return (
    <main className="space-y-3 p-3">
      <div className="grid grid-cols-4 divide-x divide-line rounded-md border border-line bg-surface lg:grid-cols-8">
        {(
          [
            ["Shipments screened", String(agg.n)],
            ["Fully automated", `${autoN} · ${Math.round((autoN / agg.n) * 100)}%`],
            ["Manual validation", `${agg.n - autoN} · ${Math.round(((agg.n - autoN) / agg.n) * 100)}%`],
            ["Model calls", String(agg.calls)],
            ["Tokens in / out", `${fmtTok(agg.tokIn)} / ${fmtTok(agg.tokOut)}`],
            ["Model spend", fmtUsd(agg.cost)],
            ["Avg time to decision", fmtMs(Math.round(agg.avgDecision))],
            ["Cost per shipment", fmtUsd(per)],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="px-3 py-2">
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.05em] text-muted">{k}</div>
            <div className="tabular font-mono text-[20px] font-semibold">{v}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title="Consumption by model (this session)" bodyClass="p-3">
          <ModelTable byModel={agg.byModel} />
        </Panel>
        <Panel
          title="Projected monthly consumption (measured cost × volume)"
          right={
            <div className="flex gap-0.5">
              {VOLUMES.map((v) => (
                <button key={v} onClick={() => setVol(v)} className={`rounded-sm px-1.5 py-0.5 font-mono text-[11px] ${vol === v ? "bg-ink text-white" : "text-muted hover:bg-sunken"}`}>
                  {v >= 1e6 ? `${v / 1e6}M` : `${v / 1e3}k`}
                </button>
              ))}
            </div>
          }
          bodyClass="p-3"
        >
          <table className="w-full text-[12px]">
            <thead>
              <tr className="text-left text-[10.5px] uppercase tracking-wide text-muted">
                <th className="py-1 font-semibold">At {vol.toLocaleString()} shipments / month</th>
                <th className="py-1 text-right font-semibold">Per shipment</th>
                <th className="py-1 text-right font-semibold">Per month</th>
              </tr>
            </thead>
            <tbody className="tabular font-mono">
              <tr className="border-t border-line">
                <td className="py-1 font-sans">Model spend</td>
                <td className="py-1 text-right">{fmtUsd(per)}</td>
                <td className="py-1 text-right font-semibold">${Math.round(per * vol).toLocaleString()}</td>
              </tr>
              <tr className="border-t border-line">
                <td className="py-1 font-sans">Model calls</td>
                <td className="py-1 text-right">{(agg.calls / agg.n).toFixed(1)}</td>
                <td className="py-1 text-right">{fmtTok(Math.round((agg.calls / agg.n) * vol))}</td>
              </tr>
              <tr className="border-t border-line">
                <td className="py-1 font-sans">Tokens</td>
                <td className="py-1 text-right">{fmtTok(Math.round((agg.tokIn + agg.tokOut) / agg.n))}</td>
                <td className="py-1 text-right">{fmtTok(Math.round(((agg.tokIn + agg.tokOut) / agg.n) * vol))}</td>
              </tr>
              <tr className="border-t border-line">
                <td className="py-1 font-sans">Screening time (machine, parallel)</td>
                <td className="py-1 text-right">{fmtMs(Math.round(agg.avgTotal))}</td>
                <td className="py-1 text-right">{Math.round((agg.avgTotal * vol) / 3_600_000).toLocaleString()} h</td>
              </tr>
            </tbody>
          </table>
          <p className="mt-2 text-[11px] text-muted">List prices, estimate. Projection scales this session&apos;s measured averages linearly.</p>
        </Panel>
      </div>

      <Panel title="Time per agent (avg per shipment)" bodyClass="p-3">
        <div className="space-y-1">
          {agg.agents.map((x) => {
            const max = Math.max(...agg.agents.map((y) => y.avgMs), 1);
            return (
              <div key={x.a} className="flex items-center gap-2 text-[12px]">
                <span className="w-24 shrink-0">{x.a}</span>
                <div className="h-3 flex-1 bg-sunken">
                  <div className="h-full bg-ink/75" style={{ width: `${(x.avgMs / max) * 100}%` }} />
                </div>
                <span className="tabular w-16 text-right font-mono text-ink-2">{fmtMs(Math.round(x.avgMs))}</span>
                <span className="tabular w-20 text-right font-mono text-muted">{x.calls} calls</span>
              </div>
            );
          })}
        </div>
      </Panel>

      <Panel title="Shipment traces" right={<span className="text-[11px] text-muted">expand a shipment to see every agent step</span>}>
        <div className="divide-y divide-line">
          {done.map((s) => (
            <TraceRow key={s.awb} s={s} onOpen={onOpen} />
          ))}
        </div>
      </Panel>
    </main>
  );
}

function TraceRow({ s, onOpen }: { s: Ship; onOpen: (awb: string) => void }) {
  const [open, setOpen] = useState(false);
  const r = s.run.result!;
  return (
    <div>
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-sunken">
        <ChevronRight className={`size-3.5 text-faint transition ${open ? "rotate-90" : ""}`} />
        <span className="w-32 font-mono text-[12.5px] font-medium">{fmtAwb(s.awb)}</span>
        <span className="w-28">
          <StatusBadge d={r.decision.decision} />
        </span>
        <span className={`w-20 text-[11px] font-medium ${handlingOf(s)?.kind === "auto" ? "text-clear" : "text-hold"}`}>{handlingOf(s)?.kind === "auto" ? "Automated" : "Manual"}</span>
        <span className="w-20 font-mono text-[12px]">{fmtHs(r.classification.hs.code6)}</span>
        <span className="min-w-0 flex-1 truncate text-[12px] text-ink-2">{s.declared}</span>
        <span className="tabular font-mono text-[11px] text-muted">
          {fmtMs(r.metrics.totalMs)} · {r.metrics.llm.calls} calls · {fmtUsd(r.metrics.llm.estCostUSD)}
        </span>
      </button>
      {open && (
        <div className="space-y-3 bg-sunken/50 px-3 pb-3 pl-9 pt-1">
          <Timeline r={r} />
          <AgentSteps r={r} />
          <button onClick={() => onOpen(s.awb)} className="text-[12px] font-semibold text-accent hover:underline">
            Open shipment →
          </button>
        </div>
      )}
    </div>
  );
}
