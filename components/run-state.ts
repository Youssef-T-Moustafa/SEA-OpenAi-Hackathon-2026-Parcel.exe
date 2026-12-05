"use client";
// Client-side run state: POST → SSE stream of agent events → reducer.
import type { AgentName, Decision, DecisionResult, LlmCall, PipelineResult, StreamEvent } from "@/lib/schemas";

export const AGENTS: AgentName[] = ["Documents", "Intake", "Classifier", "Compliance", "Valuation", "Router", "Explainer"];

export const AGENT_ROLE: Record<AgentName, string> = {
  Documents: "Reads invoice, packing list, label",
  Intake: "Structures the goods, scores the description",
  Classifier: "Grounded HS code + confidence",
  Compliance: "Restricted, dangerous, IP risk",
  Valuation: "Declared value vs price band",
  Router: "Guardrails → Decisions API",
  Explainer: "Request to shipper, case file",
};

export type AgentState = {
  state: "idle" | "running" | "done";
  ms?: number;
  steps: { text: string; kind: string; t: number }[];
  calls: (LlmCall & { t: number })[];
};

export type EarlyDecision = { decision: Decision; confidence: number; decidedBy: DecisionResult["decidedBy"]; reasons: string[]; requiredActions: string[] };

export type RunState = {
  status: "idle" | "running" | "done" | "error";
  agents: Record<AgentName, AgentState>;
  early?: EarlyDecision;
  result?: PipelineResult;
  error?: string;
  startedAt?: number;
};

const emptyAgents = () =>
  Object.fromEntries(AGENTS.map((a) => [a, { state: "idle", steps: [], calls: [] } as AgentState])) as Record<AgentName, AgentState>;

export const initialRun = (): RunState => ({ status: "idle", agents: emptyAgents() });

export function reduce(s: RunState, e: StreamEvent): RunState {
  const agents = { ...s.agents };
  const patch = (a: AgentName, p: Partial<AgentState>) => (agents[a] = { ...agents[a], ...p });
  switch (e.event) {
    case "agent_start":
      patch(e.data.agent, { state: "running" });
      return { ...s, agents };
    case "agent_step":
      patch(e.data.agent, { steps: [...agents[e.data.agent].steps, { text: e.data.text, kind: e.data.kind, t: e.data.t }] });
      return { ...s, agents };
    case "llm_call": {
      const a = e.data.agent as AgentName;
      patch(a, { calls: [...agents[a].calls, e.data] });
      return { ...s, agents };
    }
    case "agent_done":
      patch(e.data.agent, { state: "done", ms: e.data.ms });
      return { ...s, agents };
    case "decision":
      return { ...s, early: e.data };
    case "result":
      return { ...s, status: "done", result: e.data };
    case "error":
      return { ...s, status: "error", error: e.data.message };
  }
}

/** POSTs JSON and parses the text/event-stream response. */
export async function streamRun(url: string, body: unknown, onEvent: (e: StreamEvent) => void, signal?: AbortSignal) {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal });
  if (!res.ok || !res.body) {
    const text = await res.text().catch(() => "");
    let msg = `Request failed (${res.status})`;
    try {
      msg = JSON.parse(text).error ?? msg;
    } catch {}
    throw new Error(msg);
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  let terminal = false;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i: number;
    while ((i = buf.indexOf("\n\n")) >= 0) {
      const chunk = buf.slice(0, i);
      buf = buf.slice(i + 2);
      const ev = /^event: (.*)$/m.exec(chunk)?.[1];
      const data = /^data: (.*)$/m.exec(chunk)?.[1];
      if (ev && data) {
        if (ev === "result" || ev === "error") terminal = true;
        onEvent({ event: ev, data: JSON.parse(data) } as StreamEvent);
      }
    }
  }
  if (!terminal) throw new Error("The event stream ended before a result. Reset the session to retry.");
}

/** Downscale an image file to ≤maxPx on the long side, JPEG, as a data URL (keeps requests under Vercel's limit). */
export async function fileToDataUrl(file: File, maxPx = 1600): Promise<string> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, maxPx / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}

export function guessKind(name: string): "commercial_invoice" | "packing_list" | "shipping_label" | "other" {
  const n = name.toLowerCase();
  if (/invoice|inv[-_ ]/.test(n)) return "commercial_invoice";
  if (/packing|pack[-_ ]?list/.test(n)) return "packing_list";
  if (/label|awb|waybill|airway/.test(n)) return "shipping_label";
  return "other";
}

export const fmtHs = (c: string) => (c && c.length === 6 ? `${c.slice(0, 4)}.${c.slice(4)}` : c || "—");
export const fmtMs = (ms?: number) => (ms == null ? "" : ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`);
export const fmtUsd = (n?: number | null) => (n == null ? "n/a" : n < 0.01 ? `$${n.toFixed(5)}` : `$${n.toFixed(4)}`);
export const fmtTok = (n: number) =>
  n >= 1e9 ? `${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(Math.round(n));
