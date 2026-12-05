"use client";
// Per-shipment trace: compact timeline + one collapsible row per agent (steps, tool calls, rules, model calls).
import { useMemo, useState } from "react";
import { Check, ChevronRight, X } from "lucide-react";
import type { PipelineResult, TraceStep } from "@/lib/schemas";
import { AGENTS, fmtMs, fmtTok, fmtUsd } from "./run-state";

export function TraceSummary({ r }: { r: PipelineResult }) {
  const m = r.metrics;
  return (
    <span className="font-mono">
      {fmtMs(m.totalMs)} · {m.llm.calls} model calls · {fmtTok(m.llm.tokens.input + m.llm.tokens.output)} tokens · {fmtUsd(m.llm.estCostUSD)}
    </span>
  );
}

/* ---------- Timeline ---------- */
export function Timeline({ r }: { r: PipelineResult }) {
  const total = Math.max(1, r.metrics.totalMs);
  const llm = r.decision.trace.filter((t) => t.kind === "llm");
  return (
    <div className="space-y-1">
      {r.metrics.agents.map((a) => (
        <div key={a.agent} className="flex items-center gap-2">
          <div className="w-20 shrink-0 text-right text-[11px] text-muted">{a.agent}</div>
          <div className="relative h-4 flex-1 bg-sunken">
            <div className="absolute inset-y-0.5 bg-ink/75" style={{ left: `${(a.startMs / total) * 100}%`, width: `max(2px, ${(a.ms / total) * 100}%)` }} />
            {llm
              .filter((c) => c.agent === a.agent)
              .map((c, i) => (
                <div
                  key={i}
                  title={`${c.api} · ${c.model} · ${fmtMs(c.latencyMs)}`}
                  className={`absolute inset-y-1 ${c.api === "decisions" ? "bg-hold" : "bg-accent"}`}
                  style={{ left: `${(((c.t ?? 0) - (c.latencyMs ?? 0)) / total) * 100}%`, width: `max(2px, ${((c.latencyMs ?? 0) / total) * 100}%)` }}
                />
              ))}
          </div>
          <div className="tabular w-12 shrink-0 font-mono text-[11px] text-ink-2">{fmtMs(a.ms)}</div>
        </div>
      ))}
      <div className="flex gap-4 pl-22 pt-1 text-[10.5px] text-muted">
        <Key cls="bg-ink/75" l="agent" />
        <Key cls="bg-accent" l="Responses API" />
        <Key cls="bg-hold" l="Decisions API" />
        {r.metrics.parallel.savedMs > 0 && <span className="font-mono">parallel −{fmtMs(r.metrics.parallel.savedMs)}</span>}
      </div>
    </div>
  );
}

function Key({ cls, l }: { cls: string; l: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className={`h-2 w-3 ${cls}`} />
      {l}
    </span>
  );
}

/* ---------- Agent steps (collapsible per agent) ---------- */
export function AgentSteps({ r }: { r: PipelineResult }) {
  const groups = useMemo(() => {
    const by = new Map<string, TraceStep[]>();
    for (const t of r.decision.trace) by.set(t.agent, [...(by.get(t.agent) ?? []), t]);
    return [...by.entries()].sort((a, b) => (AGENTS as string[]).indexOf(a[0]) - (AGENTS as string[]).indexOf(b[0]));
  }, [r]);
  return (
    <div className="divide-y divide-line rounded-sm border border-line">
      {groups.map(([agent, steps]) => (
        <AgentRow key={agent} agent={agent} steps={steps} r={r} />
      ))}
    </div>
  );
}

function AgentRow({ agent, steps, r }: { agent: string; steps: TraceStep[]; r: PipelineResult }) {
  const [open, setOpen] = useState(false);
  const meta = r.metrics.agents.find((a) => a.agent === agent);
  const calls = steps.filter((s) => s.kind === "llm");
  const done = steps.find((s) => s.kind === "done");
  const fallback = steps.some((s) => s.status === "fallback");
  return (
    <div>
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-sunken">
        <ChevronRight className={`size-3.5 shrink-0 text-faint transition ${open ? "rotate-90" : ""}`} />
        <span className="w-24 shrink-0 text-[12.5px] font-semibold">{agent}</span>
        <span className="min-w-0 flex-1 truncate text-[12px] text-ink-2">{done?.output}</span>
        {fallback && <span className="rounded-sm bg-hold-soft px-1 text-[10px] font-semibold text-hold">FALLBACK</span>}
        <span className="shrink-0 font-mono text-[11px] text-muted">
          {calls.length ? `${calls.length} call${calls.length > 1 ? "s" : ""} · ` : "rules · "}
          {fmtMs(meta?.ms)}
        </span>
      </button>
      {open && (
        <div className="space-y-0.5 bg-sunken/60 px-3 pb-2 pl-9 pt-1">
          {steps
            .filter((s) => s.kind !== "done")
            .map((s, i) => (
              <Step key={i} s={s} />
            ))}
        </div>
      )}
    </div>
  );
}

const KIND_LABEL: Record<string, string> = { tool: "TOOL", llm: "MODEL", rule: "RULE", step: "" };

function Step({ s }: { s: TraceStep }) {
  const [open, setOpen] = useState(false);
  const has = s.detail !== undefined && s.detail !== null;
  const kind = s.kind ?? "step";
  return (
    <div>
      <button disabled={!has} onClick={() => setOpen((o) => !o)} className="flex w-full items-start gap-2 py-0.5 text-left disabled:cursor-default">
        <span className="tabular w-11 shrink-0 font-mono text-[10.5px] text-faint">+{fmtMs(s.t ?? 0)}</span>
        <span
          className={`w-11 shrink-0 font-mono text-[9.5px] font-semibold ${kind === "llm" ? "text-accent" : kind === "rule" ? "text-hold" : kind === "tool" ? "text-ink-2" : "text-faint"}`}
        >
          {KIND_LABEL[kind]}
        </span>
        <span className="min-w-0 flex-1 text-[12px] text-ink">
          {s.step}
          {kind === "llm" && (
            <span className="ml-2 font-mono text-[10.5px] text-muted">
              {fmtMs(s.latencyMs)}
              {s.tokens && ` · ${fmtTok(s.tokens.input)} in / ${fmtTok(s.tokens.output)} out`}
            </span>
          )}
          {s.status === "error" && <span className="ml-2 text-[10.5px] font-semibold text-escalate">ERROR</span>}
        </span>
        {has && <ChevronRight className={`mt-0.5 size-3 shrink-0 text-faint ${open ? "rotate-90" : ""}`} />}
      </button>
      {open && has && (
        <div className="my-1 ml-24">
          <Detail d={s.detail} />
        </div>
      )}
    </div>
  );
}

function Detail({ d }: { d: unknown }) {
  const o = (d && typeof d === "object" ? d : {}) as Record<string, unknown>;
  const checks = Array.isArray(o.checks) ? (o.checks as { name: string; pass: boolean; value?: string; threshold?: string; detail?: string }[]) : null;
  const probs = o.probabilities && typeof o.probabilities === "object" ? (o.probabilities as Record<string, number>) : null;
  const results = o.tool === "lookup_hs" && Array.isArray(o.results) ? (o.results as { code6: string; title: string; score: number }[]) : null;
  return (
    <div className="space-y-2 rounded-sm border border-line bg-surface p-2.5">
      {checks?.map((c, i) => (
        <div key={i} className="flex items-center gap-2 text-[12px]">
          {c.pass ? <Check className="size-3.5 text-clear" strokeWidth={3} /> : <X className="size-3.5 text-escalate" strokeWidth={3} />}
          <span>{c.name}</span>
          <span className="font-mono text-muted">
            {c.value ?? c.detail}
            {c.threshold ? ` (needs ${c.threshold})` : ""}
          </span>
        </div>
      ))}
      {probs &&
        Object.entries(probs).map(([k, v]) => (
          <div key={k} className="flex items-center gap-2 text-[11.5px]">
            <span className="w-32 truncate font-mono">{k}</span>
            <div className="h-1.5 flex-1 bg-sunken">
              <div className="h-full bg-accent" style={{ width: `${Math.round(v * 100)}%` }} />
            </div>
            <span className="tabular w-9 text-right font-mono text-muted">{Math.round(v * 100)}%</span>
          </div>
        ))}
      {results && (
        <table className="w-full text-[11.5px]">
          <tbody>
            {results.map((x) => (
              <tr key={x.code6} className="border-b border-line last:border-0">
                <td className="py-0.5 pr-2 font-mono">{x.code6.slice(0, 4)}.{x.code6.slice(4)}</td>
                <td className="py-0.5 pr-2 text-ink-2">{x.title}</td>
                <td className="py-0.5 text-right font-mono text-muted">{x.score}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {!checks && !probs && !results && (
        <pre className="max-h-56 overflow-auto whitespace-pre-wrap break-words font-mono text-[10.5px] leading-relaxed text-ink-2">{JSON.stringify(d, null, 2)}</pre>
      )}
    </div>
  );
}

/* ---------- Consumption table ---------- */
export function ModelTable({ byModel }: { byModel: PipelineResult["metrics"]["llm"]["byModel"] }) {
  return (
    <table className="w-full text-[12px]">
      <thead>
        <tr className="text-left text-[10.5px] uppercase tracking-wide text-muted">
          <th className="py-1 font-semibold">API · model</th>
          <th className="py-1 text-right font-semibold">Calls</th>
          <th className="py-1 text-right font-semibold">Latency</th>
          <th className="py-1 text-right font-semibold">Tokens in / out</th>
          <th className="py-1 text-right font-semibold">Cost</th>
        </tr>
      </thead>
      <tbody className="tabular font-mono">
        {Object.entries(byModel).map(([k, x]) => (
          <tr key={k} className="border-t border-line">
            <td className="py-1">{k.replace("responses:", "Responses · ").replace("decisions:", "Decisions · ")}</td>
            <td className="py-1 text-right">{x.calls}</td>
            <td className="py-1 text-right">{fmtMs(x.latencyMs)}</td>
            <td className="py-1 text-right">
              {fmtTok(x.tokens.input)} / {fmtTok(x.tokens.output)}
            </td>
            <td className="py-1 text-right">{fmtUsd(x.estCostUSD)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
