"use client";
// Focus-view spotlight: one shipment's full journey (on hold → shipper contacted → corrected documents → cleared),
// built only from real events: engine timestamps + the contact case's timestamped log.
import { Check, CircleDashed, FileUp, MessageSquare, PhoneCall, ScanSearch, Package, X } from "lucide-react";
import type { Ship } from "./engine";
import { fmtHs, fmtMs } from "./run-state";
import { fmtAwb } from "./ui";

type Step = { key: string; title: string; detail?: React.ReactNode; at?: number; done: boolean; tone: "ink" | "hold" | "clear" | "fail"; icon: React.ReactNode };

const hhmmss = (t: number) => new Date(t).toLocaleTimeString([], { hour12: false });
const first = (lines: { text: string; at: number }[], re: RegExp) => lines.find((l) => re.test(l.text));
const last = (lines: { text: string; at: number }[], re: RegExp) => [...lines].reverse().find((l) => re.test(l.text));

export function ShipmentJourney({ ship, onOpen }: { ship: Ship; onOpen: () => void }) {
  const log = (ship.contact?.transcript ?? []).filter((l) => l.role === "system");
  const firstR = ship.firstResult ?? ship.run.result;
  const finalR = ship.run.result;
  const cleared = finalR?.decision.decision === "CLEAR_FAST" && ship.history.length > 1;
  const REASON: Record<string, string> = {
    HS_MISMATCH: "Wrong HS code on invoice",
    LITHIUM_BATTERY: "Lithium battery: DG paperwork",
    VAGUE_DESCRIPTION: "Vague description",
    COSMETIC: "Cosmetic notification needed",
    CONTROLLED_GOODS: "Permit needed",
    DOC_DISCREPANCY: "Documents don't match",
    QUANTITY_MISMATCH: "Quantity mismatch",
    MISSING_INVOICE: "Missing invoice",
  };
  const holdReasons = (firstR?.classification.flags ?? [])
    .filter((f) => f.severity !== "low")
    .map((f) => REASON[f.code] ?? f.code.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase()));

  const contacted = first(log, /Calling shipper/);
  const response = first(log, /declined|No answer|picked up|Agent connected|opened the talk link|opened the upload link/i);
  const responseLabel = !response
    ? undefined
    : /declined/i.test(response.text)
      ? "Declined the call"
      : /No answer/i.test(response.text)
        ? "Didn't answer"
        : /upload link/i.test(response.text)
          ? "Opened the upload link"
          : "Answered the call";
  const uploads = log.filter((l) => /Corrected documents received/.test(l.text));
  const rejected = log.filter((l) => /still on hold/.test(l.text));
  const clearedAt = last(log, /Documents screened → CLEAR/)?.at ?? (cleared ? ship.finishedAt : undefined);

  const steps: Step[] = [
    { key: "received", title: "Documents received", detail: "Invoice · packing list · label", at: ship.receivedAt, done: true, tone: "ink", icon: <Package className="size-4" /> },
    {
      key: "hold",
      title: firstR ? "Screened → ON HOLD" : "Screening…",
      detail: firstR ? (
        <>
          {holdReasons.join(" · ") || "information missing"}
          {firstR.input?.declaredHsCode && firstR.classification.hs.code6 && (
            <div className="mt-0.5 font-mono">
              HS {fmtHs(firstR.input.declaredHsCode.replace(/\D/g, "").slice(0, 6))} → {fmtHs(firstR.classification.hs.code6)}
            </div>
          )}
        </>
      ) : undefined,
      at: ship.firstResultAt,
      done: Boolean(firstR),
      tone: "hold",
      icon: <ScanSearch className="size-4" />,
    },
    { key: "contacted", title: "Shipper contacted", detail: "Telegram call · reason + required documents", at: contacted?.at, done: Boolean(contacted), tone: "ink", icon: <PhoneCall className="size-4" /> },
    { key: "response", title: responseLabel ?? "Shipper response", detail: response ? undefined : "waiting for shipper…", at: response?.at, done: Boolean(response), tone: "ink", icon: <MessageSquare className="size-4" /> },
    {
      key: "upload",
      title: uploads.length > 1 ? `Corrected documents uploaded (${uploads.length}×)` : "Corrected documents uploaded",
      detail: rejected.length ? `${rejected.length} submission${rejected.length > 1 ? "s" : ""} rejected → asked to resubmit` : uploads.length ? undefined : "waiting for documents…",
      at: uploads.at(-1)?.at,
      done: uploads.length > 0,
      tone: rejected.length && !cleared ? "fail" : "ink",
      icon: <FileUp className="size-4" />,
    },
    {
      key: "cleared",
      title: "Re-screened → CLEARED",
      detail: cleared && finalR ? <span className="font-mono">HS {fmtHs(finalR.classification.hs.code6)} · ready for customs</span> : "pending",
      at: clearedAt,
      done: Boolean(cleared),
      tone: "clear",
      icon: <Check className="size-4" />,
    },
  ];
  const total = cleared && clearedAt ? clearedAt - ship.receivedAt : null;

  return (
    <section className="rounded-md border border-line bg-surface" aria-label="Shipment journey">
      <header className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Shipment journey</div>
          <div className="text-[15px] font-semibold">
            <span className="font-mono">AWB {fmtAwb(ship.awb)}</span> · {ship.declared}
          </div>
        </div>
        <div className="ml-auto flex items-center gap-2 text-[12px] font-semibold">
          <span className="rounded-sm bg-hold-soft px-2 py-1 text-hold">ON HOLD</span>
          <span className="text-faint">→</span>
          <span className={`rounded-sm px-2 py-1 ${cleared ? "bg-clear-soft text-clear" : "border border-dashed border-line-strong text-faint"}`}>CLEARED</span>
          {total != null && <span className="ml-2 font-mono text-[12px] font-normal text-muted">total {fmtMs(total)}</span>}
          <button onClick={onOpen} className="ml-2 rounded-sm border border-line-strong px-2.5 py-1 font-semibold text-ink hover:bg-sunken">
            Full details
          </button>
        </div>
      </header>
      <ol className="grid grid-cols-6 gap-0 px-2 py-4">
        {steps.map((st, i) => {
          const color = !st.done ? "text-faint" : st.tone === "clear" ? "text-clear" : st.tone === "hold" ? "text-hold" : st.tone === "fail" ? "text-escalate" : "text-ink";
          const dot = !st.done ? "border-line-strong bg-surface" : st.tone === "clear" ? "border-clear bg-clear-soft" : st.tone === "hold" ? "border-hold bg-hold-soft" : st.tone === "fail" ? "border-escalate bg-escalate-soft" : "border-ink bg-sunken";
          return (
            <li key={st.key} className="relative px-2">
              {i < steps.length - 1 && <span className={`absolute top-4 left-[calc(50%+18px)] right-[calc(-50%+18px)] h-px ${steps[i + 1].done ? "bg-ink/40" : "border-t border-dashed border-line-strong"}`} />}
              <div className="flex flex-col items-center text-center">
                <span className={`relative grid size-8 place-items-center rounded-full border-2 ${dot} ${color}`}>{st.done ? st.icon : <CircleDashed className="size-4" />}</span>
                <div className={`mt-2 text-[12.5px] font-semibold leading-tight ${st.done ? "text-ink" : "text-faint"}`}>{st.title}</div>
                {st.at && <div className="mt-0.5 font-mono text-[11px] text-muted">{hhmmss(st.at)}</div>}
                {st.detail && <div className={`mt-1 text-[11.5px] leading-snug ${st.done ? (st.tone === "fail" ? "text-escalate" : "text-ink-2") : "text-faint"}`}>{st.detail}</div>}
              </div>
            </li>
          );
        })}
      </ol>
      {!contacted && firstR && (
        <div className="flex items-center gap-2 border-t border-line px-4 py-2 text-[12px] text-muted">
          <X className="size-3.5" /> Shipper not contacted yet
        </div>
      )}
    </section>
  );
}
