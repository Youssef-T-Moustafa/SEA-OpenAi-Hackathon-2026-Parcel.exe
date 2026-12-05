"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { MonitorPlay, Pause, Play, RotateCcw, Search, Upload } from "lucide-react";
import type { AgentName, Decision } from "@/lib/schemas";
import { handlingOf, initialRunFor, isStuck, stageOf, useEngine, type ContactView, type Ship, type Source, type Stage } from "./engine";
import { AGENTS, fileToDataUrl, fmtHs, fmtMs, fmtUsd, guessKind } from "./run-state";
import { ShipmentDrawer } from "./shipment-drawer";
import { WorkLog } from "./worklog";
import { OutreachPanel, TestInteractionButton } from "./outreach";
import { ShipmentJourney } from "./journey";
import { OUTCOME, Panel, StatusBadge, fmtAwb } from "./ui";
import { FlowBoard, ShipmentProgress } from "./flow-board";
import { activeAgents, executionLabel } from "./flow-state";
import { EnhancedHeader } from "./enhanced-header";
import { DocumentIntake } from "./document-intake";
import { ShipmentList } from "./shipment-list";
import { SessionOverview } from "./session-overview";

type ApiShipment = {
  id: string;
  hero: boolean;
  awb: string;
  input: { description: string; declaredValue?: number; currency?: string };
  lane: string;
  documents: { kind: string; path: string }[];
  correctedDocuments?: { kind: string; path: string }[];
  demoClarifications: Record<string, string> | null;
};

const SHIPPERS: Record<string, string> = { CN: "Lumen Harbor Trading", VN: "Song Mai Garments", US: "Northfield Wellness", KR: "Haneul Beauty Lab", ET: "Sidama Highlands", JP: "Kiln & Clay Studio", SG: "Meridian Advisory", IN: "Ganga Pharma Exports" };

export function Console({ appearance = "classic" }: { appearance?: "classic" | "enhanced" }) {
  const enhanced = appearance === "enhanced";
  const [sources, setSources] = useState<Source[]>([]);
  const [sourceError, setSourceError] = useState<string | null>(null);
  const [loadingSources, setLoadingSources] = useState(true);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [view, setView] = useState<"ops" | "log">("ops");
  const [sel, setSel] = useState<string | null>(null);
  const [intakeOpen, setIntakeOpen] = useState(false);
  const [selCase, setSelCase] = useState<string | null>(null);
  // Focus view (presenting): the story only. Show details for the full operations console.
  const [focus, setFocus] = useState(true);
  useEffect(() => setFocus(window.localStorage.getItem("parcel.focus") !== "0"), []);
  const toggleFocus = () => setFocus((f) => (window.localStorage.setItem("parcel.focus", f ? "0" : "1"), !f));
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoadingSources(true);
    setSourceError(null);
    fetch("/api/shipments", { signal: controller.signal })
      .then((r) => { if (!r.ok) throw new Error("Could not load sample shipments."); return r.json(); })
      .then((d: { shipments: ApiShipment[] }) =>
        setSources(
          d.shipments.map((s) => ({
            awb: s.awb,
            sampleId: s.id,
            hero: s.hero,
            declared: s.input.description,
            lane: s.lane.replace("→", " → "),
            value: s.input.declaredValue != null ? `${s.input.currency ?? "USD"} ${s.input.declaredValue}` : undefined,
            shipper: SHIPPERS[s.lane.slice(0, 2)],
            docs: s.documents.map((x) => ({ kind: x.kind, src: x.path })),
            correctedDocs: s.correctedDocuments?.map((x) => ({ kind: x.kind, src: x.path })),
            demoAnswer: s.demoClarifications,
          })),
        ),
      )
      .catch(() => { if (!controller.signal.aborted) setSourceError("Could not load sample shipments. Check the local server and retry."); })
      .finally(() => { if (!controller.signal.aborted) setLoadingSources(false); });
    return () => controller.abort();
  }, [loadAttempt]);

  const eng = useEngine(sources);
  const selected = eng.ships.find((s) => s.awb === sel) ?? null;

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = await Promise.all([...files].slice(0, 6).map(async (f) => ({ name: f.name, kind: guessKind(f.name), dataUrl: await fileToDataUrl(f) })));
    const awb = `UPL${String(Date.now()).slice(-7)}`;
    eng.addUpload({ awb, declared: "(reading documents)", lane: "— → MY", docs: list.map((f) => ({ kind: f.kind, src: f.dataUrl })), upload: list });
  };

  return (
    <div className={`flex min-h-screen flex-col ${enhanced ? "enhanced-console" : ""}`}>
      {/* Top bar */}
      {enhanced ? <EnhancedHeader eng={eng} view={view} onView={setView} onUpload={() => setIntakeOpen(true)} loading={loadingSources} actions={<div className="flex items-center gap-2 rounded-md bg-bar p-1 text-[12px]"><TestInteractionButton contacts={Object.values(eng.contacts)} /><PresentationButton /><button onClick={toggleFocus} aria-pressed={focus} title="Focus view hides operational detail for presenting" className={`rounded-sm px-2 py-1 font-semibold ${focus ? "bg-white text-ink" : "bg-bar-2 text-white/80 hover:text-white"}`}>{focus ? "Focus view" : "Show details"}</button></div>} /> :
      <header className="console-header sticky top-0 z-30 flex min-h-12 flex-wrap items-center gap-x-5 gap-y-2 bg-bar px-4 py-2 text-white">
        <div className="flex items-center gap-2.5">
          <div className="grid size-7 place-items-center rounded-sm bg-accent font-mono text-[12px] font-bold">PX</div>
          <div className="leading-tight">
            <div className="text-[13px] font-semibold">Parcel.exe</div>
            <div className="text-[10.5px] text-white/55">Customs pre-clearance · MY import</div>
          </div>
        </div>
        <nav className="flex h-full items-stretch text-[12.5px] font-medium">
          {(
            [
              ["ops", "Operations"],
              ["log", "Work log"],
            ] as const
          ).map(([k, l]) => (
            <button key={k} onClick={() => setView(k)} aria-pressed={view === k} className={`border-b-2 px-3 ${view === k ? "border-accent text-white" : "border-transparent text-white/60 hover:text-white"}`}>
              {l}
            </button>
          ))}
        </nav>
        <div className="console-controls ml-auto flex flex-wrap items-center gap-2 text-[12px]">
          <span className="flex items-center gap-1.5 rounded-sm bg-bar-2 px-2 py-1 font-mono text-[11px]">
            <span className={`size-1.5 rounded-full ${eng.ships.some((s) => s.run.status === "running") ? "blink bg-accent" : "bg-white/40"}`} />
            {!eng.running ? "INTAKE PAUSED" : eng.remaining > 0 || eng.ships.some((s) => s.run.status !== "done" && s.run.status !== "error") ? "ENGINE RUNNING" : "IDLE · NO INBOUND"}
          </span>
          <TestInteractionButton contacts={Object.values(eng.contacts)} />
          <PresentationButton />
          <span className="flex items-center gap-1.5 rounded-sm bg-bar-2 px-2 py-1 font-mono text-[11px] text-white/80" title="Every shipment is screened by the OpenAI models in real time">
            <span className="blink size-1.5 rounded-full bg-escalate" /> LIVE MODELS
          </span>
          <button
            onClick={() => eng.setRunning(!eng.running)}
            disabled={!sources.length}
            className="flex items-center gap-1.5 rounded-sm bg-accent px-3 py-1.5 font-semibold hover:brightness-110 disabled:opacity-40"
          >
            {eng.running ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
            {eng.running ? "Pause intake" : eng.ships.length ? "Resume intake" : "Start intake"}
          </button>
          <button onClick={eng.reset} title="Reset session" className="rounded-sm p-1.5 text-white/60 hover:bg-bar-2 hover:text-white">
            <RotateCcw className="size-4" />
          </button>
          <button onClick={() => fileInput.current?.click()} title="Ingest your own documents" className="rounded-sm p-1.5 text-white/60 hover:bg-bar-2 hover:text-white">
            <Upload className="size-4" />
          </button>
          <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp" multiple hidden onChange={(e) => onFiles(e.target.files)} />
        </div>
      </header>}

      {view === "log" ? (
        <div className={enhanced ? "enhanced-worklog" : ""}>
          <div className="border-b border-line bg-surface px-4 py-2 text-[12px] text-muted">Run provenance: {eng.ships.filter((s) => s.run.result && s.executionMode === "replay" && !s.run.result.metrics.offline).length} recorded replays · {eng.ships.filter((s) => s.run.result && s.executionMode === "live" && !s.run.result.metrics.offline).length} live executions · {eng.ships.filter((s) => s.run.result?.metrics.offline).length} offline runs. Replay usage and cost belong to the original recorded runs.</div>
          <WorkLog ships={eng.ships} onOpen={(awb) => setSel(awb)} />
        </div>
      ) : (
        <main className="flex-1 space-y-3 p-3">
          {loadingSources && <div role="status" className="rounded-md border border-line bg-surface px-3 py-3 text-muted">Loading sample shipments…</div>}
          {sourceError && <div role="alert" className="flex flex-wrap items-center gap-3 rounded-md border border-escalate/30 bg-escalate-soft px-3 py-3 text-escalate">{sourceError}<button onClick={() => setLoadAttempt((a) => a + 1)} className="rounded border border-escalate px-3 py-1 font-semibold">Retry</button></div>}
          {!focus && <div className="execution-banner flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface px-3 py-2 text-[12px]">
            <div className="flex items-center gap-2"><span className={`shrink-0 rounded-sm px-2 py-1 font-semibold ${eng.live ? "bg-accent-soft text-accent" : "bg-sunken text-ink-2"}`}>{eng.live ? "LIVE REQUESTS" : "REPLAY / DEMO"}</span><span className="text-muted">{eng.live ? "New runs request models now; offline fallbacks are labelled." : "Recorded events, paced for review. Missing recordings use offline rules."}</span></div>
            <span className="text-[11px] text-muted">Synthetic sample shipments · per-shipment source shown below</span>
          </div>}
          {enhanced ? <SessionOverview ships={eng.ships} now={eng.now} queued={eng.remaining} compact={focus} /> : <Kpis ships={eng.ships} now={eng.now} queued={eng.remaining} />}
          <FlowBoard ships={eng.ships} now={eng.now} queued={eng.remaining} onOpen={setSel} selected={sel} enhanced={enhanced} />
          {focus && (() => {
            // Spotlight: the live-outreach shipment (power bank) once it's in the session.
            const spot = eng.ships.find((x) => x.sampleId === "S4");
            return spot ? <ShipmentJourney ship={spot} onOpen={() => { setSelCase(null); setSel(spot.awb); }} /> : null;
          })()}
          {focus ? (
            <OutreachPanel
              ships={eng.ships}
              contacts={Object.values(eng.contacts)}
              onOpenShip={(awb) => {
                setSelCase(null);
                setSel(awb);
              }}
              onOpenCase={(c) => {
                setSel(null);
                setSelCase(c.token);
              }}
            />
          ) : (
          <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_380px]">
            <ShipmentTable ships={eng.ships} now={eng.now} sel={sel} onOpen={setSel} enhanced={enhanced} />
            <div className="space-y-3">
              <OutreachPanel
                ships={eng.ships}
                contacts={Object.values(eng.contacts)}
                onOpenShip={(awb) => {
                  setSelCase(null);
                  setSel(awb);
                }}
                onOpenCase={(c) => {
                  setSel(null);
                  setSelCase(c.token);
                }}
              />
              <AgentActivity ships={eng.ships} onOpen={setSel} enhanced={enhanced} now={eng.now} />
              <Feed events={eng.activity} onOpen={setSel} />
            </div>
          </div>
          )}
        </main>
      )}

      {enhanced && <footer className="enhanced-footer"><span>Parcel.exe <span> / </span> Operations workspace</span><span>Event-driven screening · Human review when it matters</span></footer>}
      {intakeOpen && <DocumentIntake live={eng.live} onClose={() => setIntakeOpen(false)} onAdd={(docs) => {
        const awb = `UPL${String(Date.now()).slice(-7)}`;
        eng.addUpload({ awb, declared: "Reading uploaded documents", lane: "— → MY", docs: docs.map((d) => ({ kind: d.kind, src: d.dataUrl })), upload: docs });
        setIntakeOpen(false);
      }} />}

      {selCase && eng.contacts[selCase] && !selected && (
        <ShipmentDrawer
          key={selCase}
          readOnly
          s={shipFromCase(eng.contacts[selCase])}
          onClose={() => setSelCase(null)}
          onAnswer={() => {}}
          onApprove={() => {}}
          onContact={() => {}}
        />
      )}
      {selected && (
        <ShipmentDrawer key={selected.awb} s={selected} onClose={() => setSel(null)} onAnswer={(t) => eng.clarify(selected, t)} onApprove={() => eng.approve(selected.awb)}
          onContact={(prefer) => selected.run.result && eng.contactShipper(selected.awb, selected.run.result, prefer)}
        />
      )}
    </div>
  );
}

/** A read-only shipment view for an outreach case (e.g. a test call) that isn't in the intake session. */
function shipFromCase(c: ContactView): Ship {
  const resolved = c.status === "resolved" && c.result;
  const outcome = c.result?.decision.decision;
  return {
    awb: c.awb,
    declared: c.brief.goods,
    lane: c.brief.lane,
    shipper: c.shipper ?? undefined,
    docs: c.docs.map((d) => ({ kind: d.kind, src: d.path })),
    receivedAt: c.createdAt,
    run: resolved
      ? initialRunFor(c.result)
      : {
          ...initialRunFor(null),
          status: "done",
          // Not re-screened yet: show the original hold decision.
          early: {
            decision: c.originalDecision as Decision,
            confidence: c.brief.confidence ?? 0.9,
            decidedBy: (c.brief.decidedBy ?? "guardrail") as NonNullable<import("@/lib/schemas").DecisionResult["decidedBy"]>,
            reasons: c.brief.reasons,
            requiredActions: c.brief.actions,
          },
        },
    history: resolved && outcome ? [c.originalDecision as Decision, outcome] : [c.originalDecision as Decision],
    contact: { token: c.token, status: c.status, channel: c.channel, note: c.note, transcript: c.transcript },
  };
}

/* ---------- Presentation demo: one click → test call to the demo shipper's phone ---------- */
function PresentationButton() {
  const [phone, setPhone] = useState<{ available: boolean; last4: string | null; name?: string | null; bot?: string | null }>({ available: false, last4: null });
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [err, setErr] = useState("");
  useEffect(() => {
    const load = () => fetch("/api/voice/demo-phone").then((r) => r.json()).then(setPhone).catch(() => {});
    load();
    const id = setInterval(load, 5000); // picks up a number linked via Test customer interaction
    return () => clearInterval(id);
  }, []);
  async function send() {
    setState("sending");
    const r = await fetch("/api/voice/test", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sampleId: "S4" }) })
      .then((x) => x.json())
      .catch((e) => ({ error: String(e) }));
    if (r.error) {
      setErr(/NO_CHAT/.test(r.error) ? `Send "hi" to @${phone.bot ?? "the bot"} once` : r.error.slice(0, 60));
      setState("error");
    } else setState("sent");
    setTimeout(() => setState("idle"), 6000);
  }
  return (
    <button
      onClick={send}
      disabled={state === "sending"}
      title={
        phone.available
          ? `Sends the test call (AWB 44 3947 5861, power bank) to ••${phone.last4}: answer to talk to the agent, decline for the hold notice`
          : `Sends the live test call to your Telegram (@${phone.bot ?? "bot"})`
      }
      className={`flex items-center gap-1.5 rounded-sm px-2.5 py-1 font-semibold ${state === "error" ? "bg-escalate text-white" : state === "sent" ? "bg-white text-ink" : "bg-clear text-white hover:brightness-110"} disabled:opacity-60`}
    >
      <MonitorPlay className="size-3.5" />
      {state === "sending" ? "Sending…" : state === "sent" ? "Test call sent" : state === "error" ? err : "Presentation demo"}
      {phone.available && <span className="demo-target font-mono text-[10.5px] font-normal opacity-75">→ {phone.last4 ? `••${phone.last4}` : "Telegram"}</span>}
    </button>
  );
}

/* ---------- KPIs ---------- */
function Kpis({ ships, now, queued }: { ships: Ship[]; now: number; queued: number }) {
  const done = ships.filter((s) => s.run.result);
  const count = (d: Decision) => done.filter((s) => s.run.result!.decision.decision === d).length;
  const inFlight = ships.filter((s) => !["done", "inbound", "error"].includes(stageOf(s))).length;
  const stuck = ships.filter((s) => isStuck(s, now)).length;
  const handled = ships.map(handlingOf).filter(Boolean);
  const autoN = handled.filter((h) => h!.kind === "auto").length;
  const manual = ships.filter((s) => handlingOf(s)?.kind === "manual");
  const pct = (n: number) => (handled.length ? `${Math.round((n / handled.length) * 100)}%` : "");
  const decTimes = done.map((s) => s.run.result!.decision.trace.find((t) => t.agent === "Router" && t.kind === "done")?.t ?? 0);
  const avg = decTimes.length ? decTimes.reduce((a, b) => a + b, 0) / decTimes.length : 0;
  const spend = done.reduce((a, s) => a + (s.run.result!.metrics.llm.estCostUSD ?? 0), 0);
  const tiles: [string, string, string?][] = [
    ["Received", String(ships.length), queued ? `${queued} inbound` : undefined],
    ["Screening now", String(inFlight)],
    ["Cleared", String(count("CLEAR_FAST")), "text-clear"],
    ["On hold", String(count("HOLD") + count("ESCALATE")), "text-hold"],
    ["Stuck / errors", String(stuck), stuck ? "text-escalate" : undefined],
    ["Fully automated", handled.length ? `${autoN} · ${pct(autoN)}` : "—", "text-clear"],
    ["Manual validation", handled.length ? `${manual.length} · ${pct(manual.length)}` : "—", manual.length ? "text-hold" : undefined],
    ["Avg time to decision", avg ? fmtMs(Math.round(avg)) : "—"],
    ["Model cost (est.)", done.length ? fmtUsd(spend) : "—"],
  ];
  return (
    <div className="enhanced-kpis grid grid-cols-2 sm:grid-cols-5 divide-x divide-line rounded-md border border-line bg-surface lg:grid-cols-9" tabIndex={0} aria-label="Session metrics; scroll horizontally on small screens">
      {tiles.map(([k, v, extra]) => (
        <div key={k} className="px-3 py-2">
          <div className="text-[10.5px] font-semibold uppercase tracking-[0.05em] text-muted">{k}</div>
          <div className={`tabular font-mono text-[22px] font-semibold leading-tight ${extra?.startsWith("text-") ? extra : "text-ink"}`}>{v}</div>
          {extra && !extra.startsWith("text-") && <div className="text-[10.5px] text-muted">{extra}</div>}
          {k === "Fully automated" && autoN > 0 && <div className="text-[10.5px] text-muted">cleared or shipper contacted</div>}
          {k === "Manual validation" && manual.length > 0 && <div className="text-[10.5px] text-muted">corrections not determinable</div>}
        </div>
      ))}
    </div>
  );
}

/* ---------- Shipments table ---------- */
const STAGE_ORDER: Stage[] = ["inbound", "documents", "classify", "screen", "route", "done"];

function ShipmentTable({ ships: all, now, sel, onOpen, enhanced }: { ships: Ship[]; now: number; sel: string | null; onOpen: (awb: string) => void; enhanced: boolean }) {
  const [filter, setFilter] = useState<"all" | "auto" | "manual">("all");
  const [query, setQuery] = useState("");
  const [outcome, setOutcome] = useState("all");
  const ships = all.filter((s) => (filter === "all" || handlingOf(s)?.kind === filter) && (!enhanced || (
    (!query || `${s.awb} ${s.declared} ${s.lane}`.toLowerCase().includes(query.toLowerCase().replace(/(?<=\d)\s+(?=\d)/g, ""))) &&
    (outcome === "all" || outcome === "working" && s.run.status === "running" || outcome === "error" && isStuck(s, now) || (outcome === "HOLD" ? (s.run.result != null && s.run.result.decision.decision !== "CLEAR_FAST") : s.run.result?.decision.decision === outcome))
  )));
  const n = (k: "auto" | "manual") => all.filter((s) => handlingOf(s)?.kind === k).length;
  return (
    <Panel className="shipment-panel min-w-0"
      title="Shipments"
      right={
        <div className="flex items-center gap-0.5 text-[11.5px]">
          {(
            [
              ["all", `All ${all.length}`],
              ["auto", `Fully automated ${n("auto")}`],
              ["manual", `Manual validation ${n("manual")}`],
            ] as const
          ).map(([k, l]) => (
            <button key={k} onClick={() => setFilter(k)} aria-pressed={filter === k} className={`rounded-sm px-2 py-0.5 font-medium ${filter === k ? "bg-ink text-white" : "text-muted hover:bg-sunken"}`}>
              {l}
            </button>
          ))}
        </div>
      }
    >
      {enhanced && <div className="enhanced-table-tools"><label><Search size={15} aria-hidden /><span>Find a shipment</span><input type="search" aria-label="Find a shipment" placeholder="Search AWB, goods or route…" value={query} onChange={(e) => setQuery(e.target.value)} /></label><select aria-label="Filter by outcome" value={outcome} onChange={(e) => setOutcome(e.target.value)}><option value="all">All outcomes</option><option value="working">Processing</option><option value="CLEAR_FAST">Cleared</option><option value="HOLD">On hold</option><option value="error">Stuck / errors</option></select><span>{ships.length} of {all.length}</span></div>}
      {ships.length === 0 ? (
        <div className="px-4 py-10 text-center text-[13px] text-muted">
          {enhanced && all.length > 0 ? <>No shipments match these filters. <button className="font-semibold text-accent underline" onClick={() => { setFilter("all"); setQuery(""); setOutcome("all"); }}>Clear filters</button></> : filter === "all" ? <>No shipments yet. Press <span className="font-semibold text-ink">Start intake</span> to stream shipper documents into the engine.</> : <>No shipments in this handling group. Select <button onClick={() => setFilter("all")} className="font-semibold text-accent underline">All shipments</button> to see the pipeline.</>}
        </div>
      ) : (
        <div className="overflow-x-auto" tabIndex={0} aria-label="Shipment table; scroll horizontally">{enhanced ? <ShipmentList ships={ships} now={now} selected={sel} onOpen={onOpen} /> : <table className="w-full min-w-[900px] text-[12.5px]">
          <thead>
            <tr className="border-b border-line bg-sunken text-left text-[10.5px] uppercase tracking-[0.05em] text-muted">
              <th className="px-3 py-1.5 font-semibold">AWB</th>
              <th className="px-2 py-1.5 font-semibold">Received</th>
              <th className="px-2 py-1.5 font-semibold">Lane</th>
              <th className="px-2 py-1.5 font-semibold">Declared goods</th>
              <th className="px-2 py-1.5 font-semibold">Progress</th>
              <th className="px-2 py-1.5 font-semibold">Status</th>
              <th className="px-2 py-1.5 font-semibold">Handling</th>
              <th className="px-2 py-1.5 font-semibold">HS</th>
              <th className="px-3 py-1.5 text-right font-semibold">Time</th>
            </tr>
          </thead>
          <tbody>
            {ships.map((s) => {
              const st = stageOf(s);
              const stuck = isStuck(s, now);
              const r = s.run.result;
              const idx = STAGE_ORDER.indexOf(st === "error" ? "inbound" : st);
              const elapsed = s.startedAt ? Math.max(0, (s.finishedAt ?? now) - s.startedAt) : 0;
              return (
                <tr
                  key={s.awb}
                  onClick={() => onOpen(s.awb)}
                  className={`row-in cursor-pointer border-b border-line last:border-0 hover:bg-sunken ${sel === s.awb ? "bg-accent-soft/60" : ""}`}
                >
                  <td className="px-3 py-2"><button onClick={(e) => { e.stopPropagation(); onOpen(s.awb); }} className="font-mono font-medium hover:text-accent" aria-label={`Open shipment ${s.awb}`}>{fmtAwb(s.awb)}</button><div className="mt-0.5 text-[10px] text-muted">{executionLabel(s)}</div></td>
                  <td className="tabular px-2 py-1.5 font-mono text-muted">{new Date(s.receivedAt).toLocaleTimeString([], { hour12: false })}</td>
                  <td className="px-2 py-1.5 font-mono text-ink-2">{s.lane}</td>
                  <td className="max-w-[220px] truncate px-2 py-1.5">{s.declared}</td>
                  <td className="px-2 py-1.5">
                    <div className="flex gap-0.5" aria-label={st === "error" ? "Run failed" : `Current stage: ${st}`} title={st}>
                      {STAGE_ORDER.slice(1).map((k, i) => (
                        <span
                          key={k}
                          className={`h-1.5 w-5 ${
                            st === "error" ? "bg-escalate" : st === "done" && r ? OUTCOME[r.decision.decision].dot : i + 1 < idx ? "bg-ink/70" : i + 1 === idx ? (stuck ? "bg-escalate" : "progress-stripes bg-accent") : "bg-line"
                          }`}
                        />
                      ))}
                    </div>
                  </td>
                  <td className="px-2 py-1.5">
                    <ShipmentProgress s={s} now={now} />
                  </td>
                  <td className="px-2 py-1.5">
                    {(() => {
                      const h = handlingOf(s);
                      if (!h) return null;
                      return (
                        <span className={`text-[11px] font-medium ${h.kind === "auto" ? "text-clear" : "text-hold"}`}>
                          {h.kind === "auto" ? "● Automated" : "● Manual"} <span className="font-normal text-muted">· {h.label}</span>
                        </span>
                      );
                    })()}
                  </td>
                  <td className={`px-2 py-1.5 font-mono ${r && r.classification.hs.confidence < 0.6 ? "text-faint" : ""}`} title={r ? `confidence ${Math.round(r.classification.hs.confidence * 100)}%` : undefined}>
                    {r?.classification.hs.code6 ? fmtHs(r.classification.hs.code6) : "—"}
                  </td>
                  <td className="tabular px-3 py-1.5 text-right font-mono text-muted">{elapsed ? fmtMs(Math.round(elapsed / 100) * 100) : ""}</td>
                </tr>
              );
            })}
          </tbody>
        </table>}</div>
      )}
    </Panel>
  );
}

/* ---------- Agents ---------- */
function AgentActivity({ ships, onOpen, enhanced, now }: { ships: Ship[]; onOpen: (awb: string) => void; enhanced: boolean; now: number }) {
  const rows = useMemo(
    () =>
      AGENTS.map((a: AgentName) => {
        const active = ships.filter((s) => activeAgents(s).includes(a) && (!enhanced || !isStuck(s, now)));
        const calls = ships.flatMap((s) => s.run.agents[a].calls);
        const avg = calls.length ? calls.reduce((x, c) => x + c.latencyMs, 0) / calls.length : 0;
        const last = active[0]?.run.agents[a].steps.at(-1)?.text;
        const finished = ships.filter((s) => s.run.agents[a].state === "done").length;
        const stalled = ships.some((s) => isStuck(s, now) && s.run.agents[a].state === "running");
        return { a, active, calls: calls.length, avg, last, awb: active[0]?.awb, finished, stalled };
      }),
    [ships, enhanced, now],
  );
  return (
    <Panel className="agent-panel" title="Agent activity" right={<span className="font-mono text-[11px] text-muted">{rows.reduce((n, x) => n + x.active.length, 0)} active tasks</span>}>
      <div className="agent-body divide-y divide-line" tabIndex={enhanced ? 0 : undefined} aria-label={enhanced ? "Agent activity; scroll to see all agents" : undefined}>
        {rows.map((x) => (
          <div key={x.a} className={`px-3 py-2 agent-row ${x.active.length ? "bg-accent-soft/40" : ""}`}>
            <div className="flex items-center gap-2">
              <span className={`size-1.5 rounded-full ${x.active.length ? "blink bg-accent" : "bg-line-strong"}`} />
              <span className="w-24 text-[12.5px] font-semibold">{x.a}</span>
              <span className={`text-[11px] ${enhanced && x.stalled ? "text-escalate" : "text-muted"}`}>{x.active.length ? `${x.active.length} active` : enhanced ? x.stalled ? "needs attention" : x.finished ? `${x.finished} finished` : "waiting" : "idle"}</span>
              <span className="ml-auto font-mono text-[10.5px] text-muted">
                {x.calls ? `${x.calls} calls · ${fmtMs(Math.round(x.avg))}` : ""}
              </span>
            </div>
            {x.active.length > 0 && <div className="mt-1 flex flex-wrap gap-1 pl-3.5">{x.active.map((s) => <button key={s.awb} onClick={() => onOpen(s.awb)} className="rounded border border-accent/20 bg-accent-soft px-1.5 py-0.5 font-mono text-[10px] text-accent" title={`${s.awb} · ${executionLabel(s)}`}>{s.awb.slice(-6)}{activeAgents(s).length > 1 ? ` · ${activeAgents(s).length} parallel` : ""}</button>)}</div>}
            {x.last && (
              <div className="mt-0.5 truncate pl-3.5 text-[11.5px] text-ink-2">
                <span className="font-mono text-muted">{x.awb?.slice(-6)}</span> {x.last}
              </div>
            )}
          </div>
        ))}
      </div>
    </Panel>
  );
}

function Feed({ events, onOpen }: { events: { at: number; awb: string; agent: string; text: string; kind: string }[]; onOpen: (awb: string) => void }) {
  return (
    <Panel title="Event stream" bodyClass="max-h-[320px] overflow-y-auto">
      {events.length === 0 ? (
        <div className="px-3 py-4 text-[12px] text-muted">Waiting for events.</div>
      ) : (
        <ul className="divide-y divide-line">
          {events.map((e) => (
            <li key={`${e.at}-${e.awb}-${e.agent}-${e.text}`} className="event-arrival"><button className="flex w-full flex-wrap gap-x-2 gap-y-0.5 px-3 py-2 text-left text-[11px] hover:bg-sunken" onClick={() => onOpen(e.awb)}>
              <span className="tabular shrink-0 font-mono text-faint">{new Date(e.at).toLocaleTimeString([], { hour12: false })}</span>
              <span className="shrink-0 font-mono text-ink-2">{e.awb.slice(-6)}</span>
              <span className={`w-20 shrink-0 font-medium ${e.kind === "decision" ? "text-accent" : "text-muted"}`}>{e.agent}</span>
              <span className={`w-full pl-0 text-[12px] ${e.kind === "error" ? "text-escalate" : e.kind === "complete" ? "text-clear" : "text-ink"}`}>{e.text}</span>
            </button></li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
