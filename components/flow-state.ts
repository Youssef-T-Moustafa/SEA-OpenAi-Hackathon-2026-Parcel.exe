import type { Ship } from "./engine";
import { stageOf } from "./engine";
import { AGENTS } from "./run-state";

// Presentation only: keep concurrent checks together rather than implying serial work.
export const FLOW_LANES = [
  { key: "inbound", label: "Received", hint: "Waiting for a worker", tone: "neutral" },
  { key: "documents", label: "Read documents", hint: "Invoice · packing list · AWB", tone: "active" },
  { key: "screen", label: "Screen in parallel", hint: "Intake → HS · compliance · value", tone: "active" },
  { key: "route", label: "Decide & explain", hint: "Guardrails → decision → summary", tone: "active" },
  { key: "CLEAR_FAST", label: "Screening passed", hint: "Internal checks complete", tone: "clear" },
  { key: "HOLD", label: "On hold", hint: "Shipper information needed", tone: "hold" },
  { key: "ESCALATE", label: "Officer review", hint: "Human decision needed", tone: "escalate" },
] as const;

export function activeAgents(s: Ship) {
  return s.run.status === "running" ? AGENTS.filter((a) => s.run.agents[a].state === "running") : [];
}

export function flowLane(s: Ship): string {
  const stage = stageOf(s);
  if (stage === "error") return "error";
  // A decision is not completion: leave the parcel in routing until result arrives.
  if (s.run.status === "done") return s.run.result?.decision.decision ?? "route";
  if (s.run.early) return "route";
  return stage === "classify" ? "screen" : stage;
}

export function executionLabel(s: Ship): string {
  if (!s.executionMode) return "Queued";
  const offline = s.run.result?.metrics.offline;
  if (offline) return s.executionMode === "replay" ? "Offline demo" : "Offline fallback";
  if (s.executionMode === "replay") return s.run.result ? "Recorded replay" : "Replay / demo";
  return s.run.result ? "Live execution" : "Live request";
}

export function flowDetail(s: Ship, stuck: boolean): string {
  if (s.run.status === "error") return "Run failed · inspect error";
  if (stuck) return "No recent events · inspect";
  if (s.run.status === "done") {
    const d = s.run.result?.decision.decision;
    if (d === "HOLD") return s.comms?.status === "review" ? "Operator approval needed" : "Awaiting shipper information";
    if (d === "ESCALATE") return "Review case file";
    return s.history.length > 1 ? "Completed after reply" : "Screening complete";
  }
  if (s.run.early) return "Decision received · finalizing";
  const active = activeAgents(s);
  if (active.length > 1) return `${active.length} agents working together`;
  if (active.length) return `${active[0]} working`;
  return s.run.status === "idle" ? "Queued for screening" : "Waiting for next event";
}
