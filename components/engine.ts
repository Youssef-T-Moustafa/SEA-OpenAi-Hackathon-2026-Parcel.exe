"use client";
// The demo "engine": shipments arrive (by AWB) on a clock, documents are ingested and screened with
// limited concurrency, and every agent event updates the shipment's live state. The console only monitors.
import { useCallback, useEffect, useRef, useState } from "react";
import type { AgentName, Decision, PipelineResult } from "@/lib/schemas";
import { initialRun, reduce, streamRun, type RunState } from "./run-state";

export type Stage = "inbound" | "documents" | "classify" | "screen" | "route" | "done" | "error";

export const STAGES: { key: Exclude<Stage, "done" | "error">; label: string; agents: AgentName[] }[] = [
  { key: "inbound", label: "Received", agents: [] },
  { key: "documents", label: "Document read", agents: ["Documents"] },
  { key: "classify", label: "Classification", agents: ["Intake", "Classifier"] },
  { key: "screen", label: "Compliance & value", agents: ["Compliance", "Valuation"] },
  { key: "route", label: "Routing", agents: ["Router", "Explainer"] },
];

export type Ship = {
  awb: string;
  sampleId?: string;
  /** Demo hero shipment: eligible for automatic voice outreach. */
  hero?: boolean;
  upload?: { name: string; kind: string; dataUrl: string }[];
  declared: string;
  lane: string;
  value?: string;
  shipper?: string;
  docs: { kind: string; src: string }[];
  /** Corrected bundle for the outreach demo; shown once the shipper re-submits documents. */
  correctedDocs?: { kind: string; src: string }[];
  /** When the shipper re-submitted corrected documents (via the call / talk link). */
  docsResubmittedAt?: number;
  demoAnswer?: Record<string, string> | null;
  receivedAt: number;
  startedAt?: number;
  finishedAt?: number;
  lastProgressAt?: number;
  run: RunState;
  /** The first screening result (kept after a re-upload replaces run.result) and when it arrived. */
  firstResult?: PipelineResult;
  firstResultAt?: number;
  /** Request mode captured per run; the toolbar can change between shipments. */
  executionMode?: "live" | "replay";
  history: Decision[];
  /** What the engine did with the decision, without a human. */
  comms?: Comms;
  /** Voice / Telegram outreach to the shipper (server-side contact case). */
  contact?: Contact;
};

/** A shipper-outreach case as streamed by /api/voice/events (dashboard view; includes test interactions). */
export type ContactView = Contact & {
  awb: string;
  brief: { decision: string; reasons: string[]; actions: string[]; questions: { id: string; text: string }[]; goods: string; lane: string; shipperName?: string; confidence?: number; decidedBy?: string };
  shipper: string | null;
  docs: { kind: string; path: string }[];
  originalDecision: string;
  test: boolean;
  phoneLast4: string;
  noticeSentAt: number | null;
  nextReminderAt: number | null;
  remindersSent: number;
  createdAt: number;
  result: PipelineResult | null;
};

export const DEMO_PHONE_KEY = "parcel.demoPhone";

export type Contact = {
  token: string;
  status: string;
  channel?: string;
  note?: string;
  transcript: { role: "agent" | "shipper" | "system"; text: string; at: number }[];
};

/**
 * sent_auto: request sent to the shipper automatically (confident HOLD)
 * review:    HOLD below the auto-send threshold, a person checks the request first
 * officer:   case file routed to the officer queue (ESCALATE)
 * replied:   shipper replied (simulated in the demo), engine re-screened
 */
/**
 * contacted: shipper told exactly which documents to correct (simulated = shown as contacted, no message sent in the demo)
 * received:  corrected documents re-uploaded, screened and passed
 * manual:    the agents couldn't determine what the shipper must correct → manual validation
 */
export type Comms = { status: "contacted" | "received" | "manual" | "sent_auto" | "sent_manual" | "review" | "officer" | "replied"; at: number; confidence: number; simulated?: boolean };

/** The demo shipment whose shipper is actually contacted on the demo phone (power bank, AWB 44 3947 5861). */
export const LIVE_OUTREACH_SAMPLE = "S4";

/** The agents know exactly what the shipper must correct (confident hold with specific documents/questions). */
export function knowsWhatToRequest(r: PipelineResult): boolean {
  const d = r.decision;
  return d.decision === "HOLD" && d.confidence >= AUTO_SEND_MIN_CONF && (d.requiredActions.length > 0 || r.classification.questions.length > 0);
}

/** A HOLD request goes to the shipper without human review at or above this decision confidence. */
export const AUTO_SEND_MIN_CONF = 0.85;
/** Demo: at most this many automatic voice calls per session (hero shipments, one at a time). */
const MAX_AUTO_CALLS = 2;
/** Demo only: delay before the scripted (simulated) shipper reply arrives. */
const SIMULATED_REPLY_MS = 4000;

export type ActivityEvent = { at: number; awb: string; agent: string; text: string; kind: string };

export type Source = Omit<Ship, "receivedAt" | "run" | "history">;

const STUCK_MS = 20_000;

export function stageOf(s: Ship): Stage {
  if (s.run.status === "error") return "error";
  if (s.run.status === "done") return "done";
  if (s.run.status === "idle") return "inbound";
  const running = (Object.entries(s.run.agents) as [AgentName, RunState["agents"][AgentName]][]).filter(([, a]) => a.state === "running").map(([n]) => n);
  for (const st of [...STAGES].reverse()) if (st.agents.some((a) => running.includes(a))) return st.key;
  // between stages: last completed agent decides
  const done = STAGES.filter((st) => st.agents.some((a) => s.run.agents[a].state === "done"));
  return done.at(-1)?.key ?? "documents";
}

/**
 * auto:   no human touched it (cleared, or HOLD request sent automatically, incl. the re-screen after the reply)
 * manual: needs a person: officer review (ESCALATE) or operator approval of a low-confidence HOLD
 */
export type Handling = { kind: "auto" | "manual"; label: string };
export function handlingOf(s: Ship): Handling | null {
  const r = s.run.result;
  if (!r) return s.comms?.status === "received" ? { kind: "auto", label: "Re-screening re-upload" } : null;
  if (r.decision.decision === "CLEAR_FAST") return { kind: "auto", label: s.history.length > 1 ? "Cleared after re-upload" : "Cleared, no touch" };
  if (s.comms?.status === "manual" || !knowsWhatToRequest(r)) return { kind: "manual", label: "Needs manual validation" };
  return { kind: "auto", label: "Shipper contacted · awaiting documents" };
}

/** Run state for a finished result (or empty). Used to show outreach cases that aren't in the session. */
export function initialRunFor(result: PipelineResult | null): RunState {
  const base = initialRun();
  return result ? { ...base, status: "done", result } : base;
}

export function isStuck(s: Ship, now: number) {
  const st = stageOf(s);
  if (st === "error") return true;
  if (st === "done" || st === "inbound") return false;
  return now - (s.lastProgressAt ?? s.startedAt ?? now) > STUCK_MS;
}

export function useEngine(sources: Source[]) {
  const [ships, setShips] = useState<Ship[]>([]);
  const [running, setRunning] = useState(false);
  const [live, setLive] = useState(true); // always live: every shipment is screened by the models now
  const [voice, setVoice] = useState(false); // auto voice outreach on confident HOLDs
  const [contacts, setContacts] = useState<Record<string, ContactView>>({});
  const voiceRef = useRef(false);
  voiceRef.current = voice;
  // Voice outreach queue: one call at a time, hero shipments only, capped per session.
  const callQueue = useRef<{ awb: string; r: PipelineResult }[]>([]);
  const activeCall = useRef<string | null>(null);
  const callsStarted = useRef(0);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const cursor = useRef(0);
  const inflight = useRef(0);
  const dispatched = useRef(new Set<string>());
  const shipsRef = useRef<Ship[]>([]);
  const generation = useRef(0);
  const controllers = useRef(new Set<AbortController>());
  shipsRef.current = ships;

  const concurrency = live ? 3 : 4;
  const arrivalMs = live ? 3500 : 1800;

  const update = (awb: string, f: (s: Ship) => Ship) => setShips((xs) => xs.map((s) => (s.awb === awb ? f(s) : s)));
  const log = (awb: string, agent: string, text: string, kind: string) =>
    setActivity((a) => [{ at: Date.now(), awb, agent, text, kind }, ...a].slice(0, 80));
  const runRef = useRef<((s: Ship, url: string, body: unknown, keepHistory: boolean) => Promise<void>) | null>(null);

  /** Autonomous follow-up after a decision: send the shipper request, route to an officer, or hold for review. */
  /**
   * After a decision, with no human:
   * - CLEARED → done.
   * - ON HOLD and the agents know exactly what the shipper must correct → contact the shipper (fully automated).
   *   Only the live-outreach shipment (power bank) actually messages the demo phone; others are marked contacted.
   * - ON HOLD but the agents can't determine what to request → manual validation.
   */
  const afterDecision = (awb: string, r: PipelineResult) => {
    const d = r.decision;
    const at = Date.now();
    if (d.decision === "CLEAR_FAST") {
      if ((r.input?.round ?? 0) > 0) update(awb, (x) => ({ ...x, comms: { status: "received", at, confidence: d.confidence } }));
      return;
    }
    if (!knowsWhatToRequest(r)) {
      update(awb, (x) => ({ ...x, comms: { status: "manual", at, confidence: d.confidence } }));
      log(awb, "Dispatch", "Needs manual validation: the agents couldn't determine what the shipper must correct", "stuck");
      return;
    }
    if ((r.input?.round ?? 0) > 0) return; // re-screen of re-uploaded documents: no new outreach
    const ship = shipsRef.current.find((x) => x.awb === awb);
    const real = ship?.sampleId === LIVE_OUTREACH_SAMPLE;
    update(awb, (x) => ({ ...x, comms: { status: "contacted", at, confidence: d.confidence, simulated: !real } }));
    if (real) {
      log(awb, "Outreach", "Contacting shipper on Telegram (call invite with reason and required documents)…", "dispatch");
      contactShipper(awb, r, "call");
    } else {
      log(awb, "Outreach", "Shipper contacted automatically · awaiting corrected documents", "dispatch");
    }
  };

  const runShip = useCallback(
    async (s: Ship, url: string, body: unknown, keepHistory: boolean) => {
      const session = generation.current;
      const controller = new AbortController();
      controllers.current.add(controller);
      inflight.current++;
      const t = Date.now();
      update(s.awb, (x) => ({ ...x, executionMode: live ? "live" : "replay", startedAt: x.startedAt ?? t, lastProgressAt: t, finishedAt: undefined, run: { ...initialRun(), status: "running" }, history: keepHistory ? x.history : [] }));
      try {
        await streamRun(url + (live ? "" : "?demo=1"), body, (e) => {
          if (session !== generation.current) return;
          update(s.awb, (x) => {
            const run = reduce(x.run, e);
            const done = e.event === "result";
            return {
              ...x,
              run,
              lastProgressAt: Date.now(),
              finishedAt: done ? Date.now() : x.finishedAt,
              ...(done && !x.firstResult ? { firstResult: e.data, firstResultAt: Date.now() } : {}),
              history: done ? [...x.history, e.data.decision.decision] : x.history,
            };
          });
          if (e.event === "agent_step" && e.data.kind !== "done")
            setActivity((a) => [{ at: Date.now(), awb: s.awb, agent: e.data.agent, text: e.data.text, kind: e.data.kind }, ...a].slice(0, 60));
          if (e.event === "decision")
            setActivity((a) => [{ at: Date.now(), awb: s.awb, agent: "Router", text: `Decision: ${e.data.decision === "CLEAR_FAST" ? "CLEARED" : "ON HOLD"}`, kind: "decision" }, ...a].slice(0, 80));
          if (e.event === "result") afterDecision(s.awb, e.data);
          if (e.event === "result") log(s.awb, "Engine", `Screening complete · ${e.data.decision.decision === "CLEAR_FAST" ? "CLEARED" : "ON HOLD"}`, "complete");
          if (e.event === "error") log(s.awb, "Engine", e.data.message, "error");
        }, controller.signal);
      } catch (err) {
        if (session !== generation.current) return;
        update(s.awb, (x) => ({ ...x, run: { ...x.run, status: "error", error: err instanceof Error ? err.message : String(err) } }));
        log(s.awb, "Engine", "Stream interrupted · inspect shipment", "error");
      } finally {
        controllers.current.delete(controller);
        if (session === generation.current) {
          inflight.current--;
          setShips((xs) => [...xs]); // wake the dispatcher for any waiting shipment
        }
      }
    },
    [live],
  );
  runRef.current = runShip;

  const process = useCallback(
    (s: Ship) => runShip(s, "/api/ingest", s.upload ? { documents: s.upload } : { sampleId: s.sampleId }, false),
    [runShip],
  );

  // Clock: arrivals + dispatch + stuck detection.
  useEffect(() => {
    const id = setInterval(() => {
      setNow(Date.now());
    }, 500);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!running) return;
    const arrive = () => {
      if (cursor.current >= sources.length) return;
      const src = sources[cursor.current++];
      setShips((xs) => [{ ...src, receivedAt: Date.now(), run: initialRun(), history: [] }, ...xs]);
      setActivity((a) => [{ at: Date.now(), awb: src.awb, agent: "Gateway", text: `Documents received (${src.docs.length})`, kind: "inbound" }, ...a].slice(0, 60));
    };
    arrive();
    const id = setInterval(arrive, arrivalMs);
    return () => clearInterval(id);
  }, [running, sources, arrivalMs]);

  // Dispatcher: oldest waiting first, bounded concurrency.
  useEffect(() => {
    if (!running) return;
    const waiting = shipsRef.current.filter((s) => s.run.status === "idle" && !dispatched.current.has(s.awb)).sort((a, b) => a.receivedAt - b.receivedAt);
    for (const s of waiting.slice(0, Math.max(0, concurrency - inflight.current))) {
      dispatched.current.add(s.awb);
      process(s);
    }
  }, [ships, running, concurrency, process]);

  const reset = () => {
    generation.current++;
    controllers.current.forEach((c) => c.abort());
    controllers.current.clear();
    inflight.current = 0;
    setRunning(false);
    callQueue.current = [];
    activeCall.current = null;
    callsStarted.current = 0;
    cursor.current = 0;
    dispatched.current.clear();
    setShips([]);
    setActivity([]);
  };

  const addUpload = (src: Source) => {
    setShips((xs) => [{ ...src, receivedAt: Date.now(), run: initialRun(), history: [] }, ...xs]);
    setRunning(true);
  };

  const clarify = (s: Ship, text: string) => {
    const input = s.run.result?.input;
    if (!input) return;
    const demoC = s.demoAnswer;
    const clarifications = demoC && Object.values(demoC)[0] === text ? demoC : { [s.run.result?.classification.questions[0]?.id ?? "answer"]: text };
    runShip(s, "/api/clarify", { ...input, clarifications }, true);
  };

  function pumpCalls() {
    if (activeCall.current) return;
    const next = callQueue.current.shift();
    if (!next) return;
    activeCall.current = next.awb;
    callsStarted.current++;
    contactShipper(next.awb, next.r, "call");
  }

  /** Start voice/Telegram outreach for a shipment (server places the call or sends the message). */
  function contactShipper(awb: string, r: PipelineResult, prefer: "call" | "message") {
    log(awb, "Outreach", prefer === "call" ? "Calling shipper (voice agent)…" : "Messaging shipper on Telegram…", "dispatch");
    // No phone in the request: the server uses the demo shipper's number (linked / DEMO_SHIPPER_PHONE).
    fetch("/api/voice/contact", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ awb, result: r, prefer }) })
      .then((x) => x.json())
      .then((v) => {
        if (v.error) log(awb, "Outreach", `Failed: ${v.error}`, "stuck");
      })
      .catch((e) => log(awb, "Outreach", `Failed: ${e}`, "stuck"));
  }

  // Live updates from contact cases (call status, transcript, re-screened result).
  useEffect(() => {
    const es = new EventSource("/api/voice/events");
    const seen = new Map<string, { status: string; lines: number }>();
    es.addEventListener("contact", (m) => {
      const c = JSON.parse((m as MessageEvent).data) as ContactView;
      setContacts((all) => ({ ...all, [c.token]: c }));
      const prev = seen.get(c.token);
      if (activeCall.current === c.awb && ["resolved", "failed", "messaged", "awaiting_documents"].includes(c.status)) {
        activeCall.current = null;
        setTimeout(pumpCalls, 3000); // short pause between calls
      }
      seen.set(c.token, { status: c.status, lines: c.transcript.length });
      if (prev && prev.status !== c.status) log(c.awb, "Outreach", `Status: ${c.status.replace(/_/g, " ")}`, c.status === "resolved" ? "decision" : "dispatch");
      if (c.test) return; // test interactions only feed the outreach panel
      for (const line of c.transcript.slice(prev?.lines ?? 0).filter((l) => l.role !== "system")) log(c.awb, line.role === "agent" ? "Voice agent" : "Shipper", line.text, "inbound");
      update(c.awb, (x) => {
        const next: Ship = { ...x, contact: { token: c.token, status: c.status, channel: c.channel, note: c.note, transcript: c.transcript } };
        if (!x.docsResubmittedAt && c.transcript.some((l) => l.role === "system" && l.text.startsWith("Corrected documents received"))) next.docsResubmittedAt = Date.now();
        if (c.status === "resolved" && c.result) {
          const already = x.run.result?.input?.round === c.result.input?.round && x.run.result?.decision.decision === c.result.decision.decision;
          if (!already) {
            next.run = { ...x.run, status: "done", result: c.result };
            next.history = [...x.history, c.result.decision.decision];
            next.comms = { status: c.result.decision.decision === "CLEAR_FAST" ? "received" : "contacted", at: Date.now(), confidence: c.result.decision.confidence, simulated: false };
            next.finishedAt = Date.now();
          }
        }
        return next;
      });
    });
    return () => es.close();
  }, []);

  /** The only manual step: approve a low-confidence shipper request. */
  const approve = (awb: string) => {
    update(awb, (x) => (x.comms ? { ...x, comms: { ...x.comms, status: "sent_manual", at: Date.now() } } : x));
    log(awb, "Dispatch", "Request approved by operator and sent to shipper", "dispatch");
  };

  return { contacts, contactShipper, voice, setVoice, approve, ships, running, setRunning, live, setLive, activity, now, reset, addUpload, clarify, remaining: sources.length - cursor.current };
}
