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
  demoAnswer?: Record<string, string> | null;
  receivedAt: number;
  startedAt?: number;
  finishedAt?: number;
  lastProgressAt?: number;
  run: RunState;
  /** Request mode captured per run; the toolbar can change between shipments. */
  executionMode?: "live" | "replay";
  history: Decision[];
  /** What the engine did with the decision, without a human. */
  comms?: Comms;
  /** Voice / Telegram outreach to the shipper (server-side contact case). */
  contact?: Contact;
};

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
export type Comms = { status: "sent_auto" | "sent_manual" | "review" | "officer" | "replied"; at: number; confidence: number; simulated?: boolean };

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
  const d = s.run.result?.decision.decision ?? (s.comms?.status === "replied" ? "HOLD" : undefined);
  if (!d) return null;
  if (d === "ESCALATE") return { kind: "manual", label: "Officer review" };
  if (d === "HOLD" && (s.comms?.status === "review" || s.comms?.status === "sent_manual")) return { kind: "manual", label: "Operator approval" };
  if (d === "HOLD") return { kind: "auto", label: s.comms?.status === "replied" ? "Shipper loop" : "Request auto-sent" };
  return { kind: "auto", label: s.history.length > 1 ? "Cleared after reply" : "Cleared, no touch" };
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
  const [live, setLive] = useState(false);
  const [voice, setVoice] = useState(false); // auto voice outreach on confident HOLDs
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
  const afterDecision = (awb: string, r: PipelineResult) => {
    const d = r.decision;
    const at = Date.now();
    if (d.decision === "ESCALATE") {
      update(awb, (x) => ({ ...x, comms: { status: "officer", at, confidence: d.confidence } }));
      log(awb, "Dispatch", "Case file routed to officer queue", "dispatch");
      return;
    }
    if (d.decision !== "HOLD") return;
    if (d.confidence < AUTO_SEND_MIN_CONF) {
      update(awb, (x) => ({ ...x, comms: { status: "review", at, confidence: d.confidence } }));
      log(awb, "Dispatch", `Request held for review (confidence ${Math.round(d.confidence * 100)}% < ${AUTO_SEND_MIN_CONF * 100}%)`, "stuck");
      return;
    }
    update(awb, (x) => ({ ...x, comms: { status: "sent_auto", at, confidence: d.confidence } }));
    log(awb, "Dispatch", `Request sent to shipper automatically (${d.requiredActions.length || 1} item${d.requiredActions.length === 1 ? "" : "s"})`, "dispatch");
    const ship = shipsRef.current.find((x) => x.awb === awb);
    if (voiceRef.current && ship?.hero && (r.input?.round ?? 0) === 0 && callsStarted.current + callQueue.current.length < MAX_AUTO_CALLS) {
      callQueue.current.push({ awb, r });
      log(awb, "Outreach", activeCall.current ? "Queued for a call (line busy)" : "Calling shipper…", "dispatch");
      pumpCalls();
      return;
    }
    // Demo: shipments with a scripted answer get a simulated shipper reply, then the engine re-screens on its own.
    const answer = ship?.demoAnswer;
    if (answer && r.input && (r.input.round ?? 0) === 0) {
      const session = generation.current;
      setTimeout(() => {
        if (session !== generation.current) return;
        const cur = shipsRef.current.find((x) => x.awb === awb);
        if (!cur || !runRef.current) return;
        log(awb, "Shipper", `Reply received (simulated): "${Object.values(answer)[0]}"`, "inbound");
        update(awb, (x) => ({ ...x, comms: { status: "replied", at: Date.now(), confidence: d.confidence, simulated: true } }));
        runRef.current(cur, "/api/clarify", { ...r.input, clarifications: answer }, true);
      }, SIMULATED_REPLY_MS);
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
              history: done ? [...x.history, e.data.decision.decision] : x.history,
            };
          });
          if (e.event === "agent_step" && e.data.kind !== "done")
            setActivity((a) => [{ at: Date.now(), awb: s.awb, agent: e.data.agent, text: e.data.text, kind: e.data.kind }, ...a].slice(0, 60));
          if (e.event === "decision")
            setActivity((a) => [{ at: Date.now(), awb: s.awb, agent: "Router", text: `Decision: ${e.data.decision.replace("_", " ")}`, kind: "decision" }, ...a].slice(0, 80));
          if (e.event === "result") afterDecision(s.awb, e.data);
          if (e.event === "result") log(s.awb, "Engine", `Screening complete · ${e.data.decision.decision.replace("_", " ")}`, "complete");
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
      const c = JSON.parse((m as MessageEvent).data) as Contact & { awb: string; result: PipelineResult | null };
      const prev = seen.get(c.token);
      if (activeCall.current === c.awb && ["resolved", "failed", "messaged"].includes(c.status)) {
        activeCall.current = null;
        setTimeout(pumpCalls, 3000); // short pause between calls
      }
      seen.set(c.token, { status: c.status, lines: c.transcript.length });
      if (prev && prev.status !== c.status) log(c.awb, "Outreach", `Status: ${c.status.replace(/_/g, " ")}`, c.status === "resolved" ? "decision" : "dispatch");
      for (const line of c.transcript.slice(prev?.lines ?? 0).filter((l) => l.role !== "system")) log(c.awb, line.role === "agent" ? "Voice agent" : "Shipper", line.text, "inbound");
      update(c.awb, (x) => {
        const next: Ship = { ...x, contact: { token: c.token, status: c.status, channel: c.channel, note: c.note, transcript: c.transcript } };
        if (c.status === "resolved" && c.result) {
          const already = x.run.result?.input?.round === c.result.input?.round && x.run.result?.decision.decision === c.result.decision.decision;
          if (!already) {
            next.run = { ...x.run, status: "done", result: c.result };
            next.history = [...x.history, c.result.decision.decision];
            next.comms = { status: "replied", at: Date.now(), confidence: c.result.decision.confidence, simulated: false };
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

  return { contactShipper, voice, setVoice, approve, ships, running, setRunning, live, setLive, activity, now, reset, addUpload, clarify, remaining: sources.length - cursor.current };
}
