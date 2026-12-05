"use client";
// Shipper outreach on the dashboard: who was contacted, who sent corrected documents, who is still pending
// (with the 4-hour reminder), plus the "Test customer interaction" dialog.
import { useEffect, useState } from "react";
import { PhoneCall, X } from "lucide-react";
import { DEMO_PHONE_KEY, type ContactView, type Ship } from "./engine";
import { Panel, fmtAwb } from "./ui";

const PENDING = new Set(["calling", "in_call", "talking", "call_unanswered", "call_ended", "messaged", "awaiting_documents", "rescreening"]);

const STATUS: Record<string, { label: string; cls: string }> = {
  created: { label: "Preparing", cls: "text-muted" },
  calling: { label: "Calling…", cls: "text-accent" },
  in_call: { label: "On call", cls: "text-accent" },
  talking: { label: "On call", cls: "text-accent" },
  call_unanswered: { label: "No answer", cls: "text-hold" },
  call_ended: { label: "Call ended", cls: "text-hold" },
  messaged: { label: "Notice sent · awaiting documents", cls: "text-hold" },
  awaiting_documents: { label: "Spoke to shipper · awaiting documents", cls: "text-hold" },
  rescreening: { label: "Screening corrected documents…", cls: "text-accent" },
  resolved: { label: "Corrected documents received", cls: "text-clear" },
  failed: { label: "Failed", cls: "text-escalate" },
};

const hhmm = (t: number) => new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });

type Row = { key: string; awb: string; label: string; cls: string; pending: boolean; received: boolean; channel: string; test: boolean; next?: number | null; open: () => void };

/**
 * Shipper outreach: every ON HOLD shipment whose corrections the agents could determine is contacted automatically
 * (only the power bank actually messages the demo phone). Plus dashboard test calls.
 */
export function OutreachPanel({ ships, contacts, onOpenShip, onOpenCase }: { ships: Ship[]; contacts: ContactView[]; onOpenShip: (awb: string) => void; onOpenCase: (c: ContactView) => void }) {
  const rows: Row[] = [];
  for (const sh of ships) {
    const st = sh.comms?.status;
    if (st !== "contacted" && st !== "received" && !(sh.contact && sh.history.length)) continue;
    const live = sh.contact;
    const received = st === "received" || live?.status === "resolved";
    const liveLabel = live && !received ? STATUS[live.status] : undefined;
    rows.push({
      key: sh.awb,
      awb: sh.awb,
      label: received ? "Corrected documents received · cleared" : liveLabel?.label ?? "Contacted · awaiting corrected documents",
      cls: received ? "text-clear" : liveLabel?.cls ?? "text-hold",
      pending: !received,
      received,
      channel: live ? "Telegram" : "auto",
      test: false,
      next: sh.comms ? sh.comms.at + 4 * 3600_000 : null,
      open: () => onOpenShip(sh.awb),
    });
  }
  for (const c of contacts.filter((x) => x.test)) {
    const s = STATUS[c.status] ?? { label: c.status, cls: "text-muted" };
    rows.push({ key: c.token, awb: c.awb, label: s.label, cls: s.cls, pending: PENDING.has(c.status), received: c.status === "resolved", channel: "Telegram", test: true, next: c.nextReminderAt, open: () => onOpenCase(c) });
  }
  const pending = rows.filter((r) => r.pending);
  const nextReminder = pending.map((r) => r.next).filter((x): x is number => Boolean(x)).sort()[0];
  return (
    <Panel title="Shipper outreach" right={<span className="text-[11px] text-muted">docs screened before submission</span>}>
      <div className="grid grid-cols-3 divide-x divide-line border-b border-line">
        <Tile k="Customers contacted" v={rows.length} />
        <Tile k="Corrected docs received" v={rows.filter((r) => r.received).length} cls="text-clear" />
        <Tile k="Pending" v={pending.length} cls={pending.length ? "text-hold" : ""} sub={nextReminder ? `next reminder ${hhmm(nextReminder)} (every 4 h)` : undefined} />
      </div>
      {rows.length === 0 ? (
        <div className="px-3 py-3 text-[12px] text-muted">No shippers contacted yet. ON HOLD shipments are contacted automatically during intake.</div>
      ) : (
        <ul className="max-h-[220px] divide-y divide-line overflow-y-auto">
          {rows.map((r) => (
            <li key={r.key} className="flex cursor-pointer items-center gap-2 px-3 py-1.5 text-[12px] hover:bg-sunken" onClick={r.open}>
              <span className="shrink-0 whitespace-nowrap font-mono font-medium">{fmtAwb(r.awb)}</span>
              {r.test && <span className="rounded-sm bg-sunken px-1 text-[10px] font-semibold text-muted">TEST</span>}
              {r.channel === "Telegram" && !r.test && <span className="rounded-sm bg-accent-soft px-1 text-[10px] font-semibold text-accent">TELEGRAM</span>}
              <span className={`ml-auto truncate ${r.cls}`}>{r.label}</span>
              {r.pending && r.next && <span className="shrink-0 font-mono text-[10.5px] text-muted">⟳ {hhmm(r.next)}</span>}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function Tile({ k, v, cls = "", sub }: { k: string; v: number; cls?: string; sub?: string }) {
  return (
    <div className="px-3 py-2">
      <div className="text-[10.5px] font-semibold uppercase tracking-[0.05em] text-muted">{k}</div>
      <div className={`tabular font-mono text-[20px] font-semibold ${cls}`}>{v}</div>
      {sub && <div className="text-[10.5px] text-muted">{sub}</div>}
    </div>
  );
}

/* ---------- Test customer interaction ---------- */
export function TestInteractionButton({ contacts }: { contacts: ContactView[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className="flex items-center gap-1.5 rounded-sm bg-bar-2 px-2 py-1 font-medium text-white/80 hover:text-white">
        <PhoneCall className="size-3.5" /> Test customer interaction
      </button>
      {open && <TestDialog onClose={() => setOpen(false)} contacts={contacts} />}
    </>
  );
}

export function TestDialog({ onClose, contacts }: { onClose: () => void; contacts: ContactView[] }) {
  const [phone, setPhone] = useState("");
  const [sample, setSample] = useState("S4");
  const [step, setStep] = useState<"form" | "link" | "sent" | "error">("form");
  const [bot, setBot] = useState("");
  const [code, setCode] = useState<string | null>(null);
  const [deepLink, setDeepLink] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => setPhone(window.localStorage.getItem(DEMO_PHONE_KEY) ?? "+60"), []);

  async function send() {
    window.localStorage.setItem(DEMO_PHONE_KEY, phone);
    const ls = await fetch(`/api/voice/link-status?phone=${encodeURIComponent(phone)}`).then((r) => r.json());
    if (!ls.configured) {
      setErr("Telegram is not configured on the server (TELEGRAM_BOT_TOKEN).");
      return setStep("error");
    }
    if (!ls.linked) {
      setBot(ls.bot);
      setCode(ls.code);
      setDeepLink(ls.deepLink);
      return setStep("link");
    }
    const r = await fetch("/api/voice/test", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ phone, sampleId: sample }) }).then((x) => x.json());
    if (r.error) {
      setErr(r.error);
      return setStep("error");
    }
    setToken(r.token);
    setStep("sent");
  }

  // While waiting for the opt-in, re-check every 2 s and continue automatically.
  useEffect(() => {
    if (step !== "link") return;
    const id = setInterval(async () => {
      const ls = await fetch(`/api/voice/link-status?phone=${encodeURIComponent(phone)}`).then((r) => r.json());
      if (ls.linked) {
        clearInterval(id);
        send();
      }
    }, 2000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const live = token ? contacts.find((c) => c.token === token) : undefined;
  const s = live ? STATUS[live.status] : undefined;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40" onClick={onClose}>
      <div className="w-[440px] rounded-md bg-surface text-ink shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center border-b border-line px-4 py-3">
          <div className="text-[14px] font-semibold">Test customer interaction</div>
          <button onClick={onClose} className="ml-auto text-muted hover:text-ink" aria-label="Close">
            <X className="size-4" />
          </button>
        </div>
        <div className="space-y-3 p-4 text-[13px]">
          {step === "form" && (
            <>
              <p className="text-muted">Simulates the shipper journey on a demo shipment: an incoming call (answer to talk to the agent, decline to get the hold notice), then the message with the call link.</p>
              <label className="block">
                <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">Phone number</span>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+60 12 345 6789" className="mt-1 w-full rounded-sm border border-line-strong px-2.5 py-2 font-mono outline-none focus:border-accent" />
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">Demo shipment</span>
                <select value={sample} onChange={(e) => setSample(e.target.value)} className="mt-1 w-full rounded-sm border border-line-strong px-2 py-2">
                  <option value="S4">AWB 44 3947 5861 · Power bank (wrong HS code + lithium battery)</option>
                  <option value="S1">AWB 44 1730 2150 · &quot;Gift&quot; (vague description)</option>
                </select>
              </label>
              <button onClick={send} className="w-full rounded-sm bg-accent py-2 font-semibold text-white hover:brightness-110">
                Send test call
              </button>
            </>
          )}
          {step === "link" && (
            <>
              <p>This number hasn&apos;t opted in to notifications yet. On that phone, in the Telegram app, either:</p>
              <ul className="list-disc space-y-1 pl-5">
                <li>
                  send this code to <b>@{bot.split("/").pop()}</b>: <span className="rounded-sm bg-sunken px-1.5 py-0.5 font-mono text-[15px] font-semibold tracking-widest">{code}</span>
                </li>
                <li>
                  or open <span className="break-all font-mono text-[12px] text-accent">{deepLink?.replace("https://", "")}</span>
                </li>
                <li>or tap Start in the bot, then <b>Share my phone number</b></li>
              </ul>
              <p className="blink text-[12px] text-muted">Waiting for opt-in… the test is sent automatically once linked.</p>
            </>
          )}
          {step === "sent" && (
            <>
              <p>
                Call invite sent to <span className="font-mono">{phone}</span>. Answer it to talk to the agent, or decline (or wait 30 s) to receive the hold notice.
              </p>
              <div className="rounded-sm bg-sunken px-3 py-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">Live status · </span>
                <span className={`font-medium ${s?.cls ?? ""}`}>{s?.label ?? "…"}</span>
              </div>
              {live && live.transcript.length > 0 && (
                <ul className="max-h-40 space-y-0.5 overflow-y-auto text-[12px]">
                  {live.transcript.slice(-8).map((l, i) => (
                    <li key={i}>
                      <span className="font-semibold">{l.role === "agent" ? "Agent" : l.role === "shipper" ? "Shipper" : "·"}</span> <span className={l.role === "system" ? "text-muted" : ""}>{l.text}</span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
          {step === "error" && (
            <>
              <p className="text-escalate">{err}</p>
              <button onClick={() => setStep("form")} className="rounded-sm border border-line-strong px-3 py-1.5">
                Back
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
