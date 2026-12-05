"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import { ArrowRight, X } from "lucide-react";
import type { Ship } from "./engine";
import { AUTO_SEND_MIN_CONF, stageOf } from "./engine";
import { fmtHs, fmtMs } from "./run-state";
import { AgentSteps, ModelTable, Timeline, TraceSummary } from "./trace-panel";
import { DECIDED_BY, Flag, OUTCOME, Section, StatusBadge, fmtAwb } from "./ui";
import { activeAgents, executionLabel, flowDetail } from "./flow-state";
import { DOC_MARKS, missingFor } from "./doc-annotations";

export function ShipmentDrawer({
  readOnly,
  s,
  onClose,
  onAnswer,
  onApprove,
  onContact,
}: {
  s: Ship;
  onClose: () => void;
  onAnswer: (text: string) => void;
  onApprove: () => void;
  onContact: (prefer: "call" | "message") => void;
  /** Outreach case opened from the Shipper outreach panel: view only. */
  readOnly?: boolean;
}) {
  const r = s.run.result;
  const early = s.run.early;
  const d = r?.decision ?? early;
  const stage = stageOf(s);
  const c = r?.classification;
  const declared = r?.input?.declaredHsCode?.replace(/\D/g, "").slice(0, 6);
  const mismatch = declared && c?.hs.code6 && declared !== c.hs.code6;
  const flags = (c?.flags ?? []).filter((f) => f.severity !== "low");
  const panel = useRef<HTMLElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panel.current?.querySelector<HTMLButtonElement>('button[aria-label="Close"]')?.focus();
    const keys = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); close.current(); }
      if (e.key !== "Tab") return;
      const focusable = Array.from(panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex="0"]') ?? []);
      const first = focusable[0], last = focusable.at(-1);
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
      if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    };
    document.addEventListener("keydown", keys);
    return () => { document.removeEventListener("keydown", keys); previous?.focus(); };
  }, []);

  return (
    <><button aria-label="Close shipment details" onClick={onClose} className="fixed inset-0 z-40 bg-ink/15" tabIndex={-1} /><aside ref={panel} role="dialog" aria-modal="true" aria-label={`Shipment ${s.awb}`} className="slide-in fixed inset-y-0 right-0 z-40 flex w-[600px] max-w-full flex-col border-l border-line-strong bg-surface shadow-2xl">
      {/* Header */}
      <div className="flex items-start gap-3 border-b border-line px-4 py-3">
        <div className="min-w-0 flex-1">
          <div className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-muted">Air waybill</div>
          <div className="font-mono text-[20px] font-semibold tracking-tight">{fmtAwb(s.awb)}</div>
          <div className="mt-0.5 flex items-center gap-2 text-[12px] text-muted">
            <span className="font-mono">{s.lane}</span>·<span>{s.shipper ?? "shipper"}</span>·<span className="font-mono">{new Date(s.receivedAt).toLocaleTimeString([], { hour12: false })}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {s.history.length > 1 && (
            <span className="flex items-center gap-1">
              {s.history.map((h, i) => (
                <span key={i} className="flex items-center gap-1">
                  {i > 0 && <ArrowRight className="size-3 text-faint" />}
                  <StatusBadge d={h} />
                </span>
              ))}
            </span>
          )}
          {s.history.length <= 1 && d && <StatusBadge d={d.decision} />}
          <button onClick={onClose} className="rounded-sm p-1 text-muted hover:bg-sunken hover:text-ink" aria-label="Close">
            <X className="size-4" />
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {s.run.status === "error" && <div role="alert" className="border-b border-escalate/30 bg-escalate-soft px-4 py-3 text-[12px] text-escalate"><strong>Screening failed.</strong> {s.run.error}<div className="mt-1">This run is incomplete. Close this panel and reset the session to retry.</div></div>}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-sunken px-4 py-2 text-[11px] text-muted"><span className="font-mono font-semibold">{executionLabel(s)}</span><span>{flowDetail(s, false)}</span></div>
        {s.run.status === "running" && <div className="flex flex-wrap gap-1.5 border-b border-line px-4 py-2">{activeAgents(s).map((a) => <span key={a} className="rounded-sm bg-accent-soft px-2 py-1 text-[11px] text-accent">● {a}</span>)}</div>}
        {/* Decision: the one thing that matters */}
        {d ? (
          <div className={`border-b border-line px-4 py-4 ${OUTCOME[d.decision].bg}`}>
            <div className={`text-[18px] font-semibold ${OUTCOME[d.decision].text}`}>{OUTCOME[d.decision].label}</div>
            <ul className="mt-1.5 space-y-0.5 text-[13px] text-ink">
              {d.reasons.slice(0, 2).map((x, i) => (
                <li key={i}>– {x}</li>
              ))}
            </ul>
            <div className="mt-2 font-mono text-[11px] text-ink-2">
              {DECIDED_BY[d.decidedBy ?? "rules_only"]} · confidence {Math.round(d.confidence * 100)}%{r && ` · decided in ${fmtMs(r.decision.trace.find((t) => t.agent === "Router" && t.kind === "done")?.t)}`}
            </div>
          </div>
        ) : (
          <div className="border-b border-line px-4 py-4 text-[13px] text-muted">
            {stage === "inbound" ? "Queued for screening." : stage === "error" ? <span className="text-escalate">Failed: {s.run.error}</span> : <span className="blink">Screening in progress…</span>}
          </div>
        )}

        {/* Key facts */}
        {c && (
          <div className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 border-b border-line px-4 py-4">
            <div>
              <div className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-muted">HS code</div>
              <div className="font-mono text-[22px] font-semibold">{fmtHs(c.hs.code6)}</div>
              <div className="font-mono text-[11px] text-muted">confidence {Math.round(c.hs.confidence * 100)}%</div>
            </div>
            <div className="min-w-0">
              <div className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-muted">Customs description</div>
              <div className="mt-0.5 text-[13px] leading-snug">{c.goodsDescription}</div>
              <div className="mt-1 text-[11.5px] text-muted">
                Shipper wrote: <span className="font-mono text-ink-2">“{s.declared}”</span>
              </div>
            </div>
            {mismatch && (
              <div className="col-span-2 rounded-sm border border-hold/30 bg-hold-soft px-2.5 py-1.5 text-[12.5px] text-hold">
                Invoice HS <span className="font-mono font-semibold">{fmtHs(declared)}</span> is wrong → <span className="font-mono font-semibold">{fmtHs(c.hs.code6)}</span>
              </div>
            )}
            {flags.length > 0 && (
              <div className="col-span-2 flex flex-wrap gap-1">
                {flags.map((f) => (
                  <Flag key={f.code} code={f.code} severity={f.severity} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Action */}
        {s.comms && !readOnly && <Dispatch s={s} onApprove={onApprove} />}
        {(s.contact || (r && r.decision.decision === "HOLD")) && <Outreach s={s} onContact={readOnly ? () => {} : onContact} />}
        {r && r.decision.decision === "HOLD" && !readOnly && <HoldAction s={s} onAnswer={onAnswer} />}
        {r && s.comms?.status === "manual" && (
          <div className="border-b border-line px-4 py-3">
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-muted">Needs manual validation</div>
            <div className="mt-1 text-[13px] text-ink-2">The agents couldn&apos;t determine which documents the shipper must correct. An operator reviews:</div>
            <div className="mt-1 text-[13px]">{r.decision.reasons[0]}</div>
          </div>
        )}

        {/* Collapsed by default */}
        {r && (
          <>
            <Section title="Agent trace" summary={<TraceSummary r={r} />}>
              <div className="space-y-3">
                <Timeline r={r} />
                <AgentSteps r={r} />
                <ModelTable byModel={r.metrics.llm.byModel} />
              </div>
            </Section>
            <Section title="Messages" summary="to shipper · case file">
              <div className="space-y-3 text-[12.5px] leading-relaxed">
                <div>
                  <div className="mb-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-muted">To shipper</div>
                  <pre className="whitespace-pre-wrap font-sans">{r.decision.customerMessage}</pre>
                </div>
                <div>
                  <div className="mb-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-muted">Case file</div>
                  <pre className="whitespace-pre-wrap font-sans text-ink-2">{r.decision.officerSummary}</pre>
                </div>
              </div>
            </Section>
          </>
        )}
        <ShipperDocuments s={s} />
      </div>
    </aside></>
  );
}

const CONTACT_LABEL: Record<string, string> = {
  created: "Preparing outreach",
  calling: "Calling shipper (call invite sent)…",
  in_call: "On the phone with the shipper",
  call_unanswered: "Call not answered",
  call_ended: "Call ended without the information",
  messaged: "Hold notice sent · awaiting corrected documents (reminder every 4 h)",
  link_opened: "Shipper opened the talk link",
  talking: "Shipper talking to the agent (link)",
  awaiting_documents: "Shipper informed: awaiting corrected documents",
  rescreening: "Corrected documents received: re-screening…",
  resolved: "Re-screened from corrected documents",
  failed: "Outreach failed",
};

function Outreach({ s, onContact }: { s: Ship; onContact: (p: "call" | "message") => void }) {
  const c = s.contact;
  const active = c && !["resolved", "failed"].includes(c.status);
  return (
    <div className="border-b border-line px-4 py-3">
      <div className="flex items-center gap-2">
        <div className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-muted">Shipper outreach</div>
        {c && (
          <span className={`text-[12px] font-medium ${c.status === "resolved" ? "text-clear" : c.status === "failed" ? "text-escalate" : "text-accent"}`}>
            {active && <span className="blink mr-1">●</span>}
            {CONTACT_LABEL[c.status] ?? c.status}
          </span>
        )}
        {!active && s.run.result?.decision.decision === "HOLD" && (
          <span className="ml-auto flex gap-1.5">
            <button onClick={() => onContact("call")} className="rounded-sm bg-ink px-2.5 py-1 text-[12px] font-semibold text-white hover:bg-ink-2">
              Call shipper
            </button>
            <button onClick={() => onContact("message")} className="rounded-sm border border-line-strong px-2.5 py-1 text-[12px] font-semibold hover:bg-sunken">
              Send Telegram
            </button>
          </span>
        )}
      </div>
      {c?.note && <div className="mt-1 text-[12px] text-escalate">{c.note}</div>}
      {c && c.transcript.length > 0 && (
        <div className="mt-2 max-h-56 space-y-1 overflow-y-auto rounded-sm bg-sunken p-2">
          {c.transcript.map((l, i) => (
            <div key={i} className="text-[12px]">
              <span className="font-mono text-[10.5px] text-faint">{new Date(l.at).toLocaleTimeString([], { hour12: false })} </span>
              <span className={`font-semibold ${l.role === "agent" ? "text-accent" : l.role === "shipper" ? "text-ink" : "text-muted"}`}>
                {l.role === "agent" ? "Agent" : l.role === "shipper" ? "Shipper" : "·"}
              </span>{" "}
              <span className={l.role === "system" ? "text-muted" : "text-ink"}>{l.text}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Dispatch({ s, onApprove }: { s: Ship; onApprove: () => void }) {
  const c = s.comms!;
  const t = new Date(c.at).toLocaleTimeString([], { hour12: false });
  const pct = `${Math.round(c.confidence * 100)}%`;
  const line =
    c.status === "sent_auto"
      ? { cls: "text-clear", text: `✓ Request sent to shipper automatically · ${t} · confidence ${pct} ≥ ${AUTO_SEND_MIN_CONF * 100}%` }
      : c.status === "sent_manual"
        ? { cls: "text-clear", text: `✓ Request approved by operator and sent · ${t}` }
        : c.status === "replied"
          ? { cls: "text-accent", text: `↺ Shipper replied${c.simulated ? " (simulated)" : ""} · re-screened automatically · ${t}` }
          : c.status === "contacted"
            ? { cls: "text-clear", text: `✓ Shipper contacted automatically${c.simulated ? "" : " on Telegram"} · awaiting corrected documents · ${t}` }
          : c.status === "received"
            ? { cls: "text-clear", text: `✓ Corrected documents received · screened · passed · ${t}` }
          : c.status === "manual"
            ? { cls: "text-ink-2", text: `Needs manual validation: corrections to request could not be determined · ${t}` }
          : c.status === "officer"
            ? { cls: "text-ink-2", text: `Needs manual validation · ${t}` }
            : { cls: "text-hold", text: `Held for review · confidence ${pct} is below the ${AUTO_SEND_MIN_CONF * 100}% auto-send threshold` };
  return (
    <div className="flex items-center gap-3 border-b border-line bg-sunken px-4 py-2.5">
      <span className={`text-[12.5px] font-medium ${line.cls}`}>{line.text}</span>
      {c.status === "review" && (
        <button onClick={onApprove} className="ml-auto rounded-sm bg-ink px-3 py-1 text-[12px] font-semibold text-white hover:bg-ink-2">
          Approve & send
        </button>
      )}
    </div>
  );
}

function HoldAction({ s, onAnswer }: { s: Ship; onAnswer: (t: string) => void }) {
  const r = s.run.result!;
  const actions = r.decision.requiredActions.filter((a) => !a.startsWith("Answer:")).map((a) => a.replace(/^Provide: /, ""));
  const q = r.classification.questions[0];
  const [answer, setAnswer] = useState(s.demoAnswer ? Object.values(s.demoAnswer)[0] : "");
  const busy = s.run.status === "running";
  return (
    <div className="border-b border-line px-4 py-3">
      <div className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-muted">Requested from shipper</div>
      <ul className="mt-1 space-y-0.5 text-[13px]">
        {actions.map((a, i) => (
          <li key={i}>– {a}</li>
        ))}
        {q && <li>– {q.text}</li>}
      </ul>
      {q && (r.input?.round ?? 0) < 2 && s.comms?.status !== "replied" && (
        <form
          className="mt-2.5 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (answer.trim()) onAnswer(answer.trim());
          }}
        >
          <input
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Enter shipper reply manually (optional)"
            className="min-w-0 flex-1 rounded-sm border border-line-strong px-2.5 py-1.5 text-[13px] outline-none focus:border-accent focus:ring-2 focus:ring-accent/15"
          />
          <button disabled={busy || !answer.trim()} className="rounded-sm bg-ink px-3 py-1.5 text-[12.5px] font-semibold text-white hover:bg-ink-2 disabled:opacity-40">
            {busy ? "Re-screening…" : "Re-screen"}
          </button>
        </form>
      )}
    </div>
  );
}

/** Shipper documents with field-level highlights: what was wrong as submitted, and what changed after re-submission. */
function ShipperDocuments({ s }: { s: Ship }) {
  const resubmitted = Boolean(s.docsResubmittedAt && s.correctedDocs?.length);
  const annotated = s.docs.some((d) => DOC_MARKS[d.src]?.length);
  const [view, setView] = useState<"corrected" | "original">("corrected");
  const showCorrected = resubmitted && view === "corrected";
  const docs = showCorrected ? s.correctedDocs! : s.docs;
  const issues = s.docs.reduce((n, d) => n + (DOC_MARKS[d.src]?.length ?? 0), 0) + missingFor(s.docs).length;
  const summary = resubmitted ? `corrected documents received · ${s.correctedDocs!.length} files` : annotated ? `${issues} issue${issues === 1 ? "" : "s"} highlighted` : `${s.docs.length} file${s.docs.length === 1 ? "" : "s"}`;
  return (
    <Section key={resubmitted ? "resubmitted" : "original"} title="Shipper documents" summary={summary} defaultOpen={annotated}>
      {resubmitted && (
        <div className="mb-3 flex items-center gap-2">
          <div className="flex rounded-md bg-sunken p-0.5 text-[12px] font-semibold" role="tablist" aria-label="Document version">
            {(["original", "corrected"] as const).map((v) => (
              <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)} className={`rounded px-2.5 py-1 ${view === v ? (v === "corrected" ? "bg-clear text-white" : "bg-escalate text-white") : "text-ink-2 hover:text-ink"}`}>
                {v === "corrected" ? "Corrected (re-submitted)" : "As first submitted"}
              </button>
            ))}
          </div>
          <span className="text-[11.5px] text-muted">received {new Date(s.docsResubmittedAt!).toLocaleTimeString([], { hour12: false })}</span>
        </div>
      )}
      <Docs key={showCorrected ? "c" : "o"} docs={docs} missing={showCorrected ? [] : missingFor(s.docs)} />
    </Section>
  );
}

function Docs({ docs, missing = [] }: { docs: { kind: string; src: string }[]; missing?: string[] }) {
  const [i, setI] = useState(0);
  if (!docs.length) return <div className="text-muted">None</div>;
  const marks = DOC_MARKS[docs[i].src] ?? [];
  const toneBox = (t: string) => (t === "wrong" ? "border-escalate bg-escalate/10" : "border-clear bg-clear/10");
  const toneDot = (t: string) => (t === "wrong" ? "bg-escalate" : "bg-clear");
  return (
    <div>
      {missing.length > 0 && (
        <div className="mb-2 rounded-sm border border-escalate/30 bg-escalate-soft px-2.5 py-1.5 text-[12px] text-escalate">
          <span className="font-semibold">Missing:</span> {missing.join(" · ")}
        </div>
      )}
      <div className="mb-2 flex flex-wrap gap-1">
        {docs.map((d, k) => {
          const m = DOC_MARKS[d.src] ?? [];
          return (
            <button key={d.src} onClick={() => setI(k)} className={`flex items-center gap-1.5 rounded-sm px-2 py-1 text-[11.5px] font-medium ${k === i ? "bg-ink text-white" : "bg-sunken text-ink-2 hover:bg-line"}`}>
              {d.kind.replace(/_/g, " ")}
              {m.length > 0 && <span className={`grid size-4 place-items-center rounded-full text-[10px] font-bold text-white ${toneDot(m[0].tone)}`}>{m.length}</span>}
            </button>
          );
        })}
      </div>
      <div className="relative">
        <img src={docs[i].src} alt={docs[i].kind} className="block w-full border border-line" />
        {marks.map((m, k) => (
          <div key={k} title={m.label} className={`pointer-events-none absolute rounded-[3px] border-2 ${toneBox(m.tone)}`} style={{ left: `${m.box[0]}%`, top: `${m.box[1]}%`, width: `${m.box[2]}%`, height: `${m.box[3]}%` }}>
            <span className={`absolute -left-2 -top-2 grid size-4 place-items-center rounded-full text-[10px] font-bold text-white shadow ${toneDot(m.tone)}`}>{k + 1}</span>
          </div>
        ))}
      </div>
      {marks.length > 0 && (
        <ol className="mt-2 space-y-1">
          {marks.map((m, k) => (
            <li key={k} className={`flex items-start gap-2 text-[12.5px] ${m.tone === "wrong" ? "text-escalate" : "text-clear"}`}>
              <span className={`mt-0.5 grid size-4 shrink-0 place-items-center rounded-full text-[10px] font-bold text-white ${toneDot(m.tone)}`}>{k + 1}</span>
              <span><span className="font-semibold">{m.tone === "wrong" ? "Wrong:" : "Corrected:"}</span> {m.label}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
