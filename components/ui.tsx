"use client";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import type { Decision } from "@/lib/schemas";

/** Operational wording: what happens to the parcel. */
export const OUTCOME: Record<Decision, { label: string; short: string; text: string; bg: string; dot: string; border: string }> = {
  CLEAR_FAST: { label: "Cleared", short: "CLEARED", text: "text-clear", bg: "bg-clear-soft", dot: "bg-clear", border: "border-clear" },
  HOLD: { label: "On hold", short: "ON HOLD", text: "text-hold", bg: "bg-hold-soft", dot: "bg-hold", border: "border-hold" },
  // Two statuses only (on hold / cleared): the router's ESCALATE is shown as on hold · manual validation.
  ESCALATE: { label: "On hold", short: "ON HOLD", text: "text-hold", bg: "bg-hold-soft", dot: "bg-hold", border: "border-hold" },
};

export const DECIDED_BY: Record<string, string> = {
  guardrail: "Hard rule",
  decisions_api: "Rules + Decisions API",
  responses_fallback: "Rules + Responses API",
  rules_only: "Rules only",
};

export function StatusBadge({ d }: { d: Decision }) {
  const s = OUTCOME[d];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-sm px-1.5 py-0.5 text-[11px] font-semibold tracking-wide ${s.bg} ${s.text}`}>
      <span className={`size-1.5 rounded-full ${s.dot}`} />
      {s.short}
    </span>
  );
}

export function Panel({ title, right, children, className = "", bodyClass = "" }: { title?: React.ReactNode; right?: React.ReactNode; children: React.ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={`rounded-md border border-line bg-surface ${className}`}>
      {title && (
        <header className="flex h-9 items-center justify-between border-b border-line px-3">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">{title}</h2>
          {right}
        </header>
      )}
      <div className={bodyClass}>{children}</div>
    </section>
  );
}

/** Collapsible section with a one-line summary shown when closed. */
export function Section({ title, summary, defaultOpen = false, children }: { title: string; summary?: React.ReactNode; defaultOpen?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-line last:border-0">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-2 px-4 py-2.5 text-left hover:bg-sunken">
        <ChevronRight className={`size-3.5 shrink-0 text-faint transition ${open ? "rotate-90" : ""}`} />
        <span className="text-[12px] font-semibold uppercase tracking-[0.05em] text-ink-2">{title}</span>
        {!open && summary && <span className="ml-auto truncate pl-3 text-[12px] text-muted">{summary}</span>}
      </button>
      {open && <div className="px-4 pb-4">{children}</div>}
    </div>
  );
}

export function Flag({ code, severity }: { code: string; severity: string }) {
  const cls = severity === "high" ? "border-escalate/30 text-escalate" : severity === "medium" ? "border-hold/30 text-hold" : "border-line-strong text-muted";
  return <span className={`inline-block rounded-sm border px-1.5 py-px font-mono text-[10.5px] ${cls}`}>{code}</span>;
}

export function fmtAwb(a?: string) {
  if (!a) return "—";
  const d = a.replace(/\D/g, "");
  return d.length === 10 ? `${d.slice(0, 2)} ${d.slice(2, 6)} ${d.slice(6)}` : a;
}
