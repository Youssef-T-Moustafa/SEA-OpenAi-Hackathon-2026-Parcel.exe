// Orchestration: Intake → Classifier → (Compliance ‖ Valuation) → Router → Explainer.
// Plain TypeScript, no agent framework. Every step, tool call, rule and OpenAI call is streamed to the UI
// and kept in the trace; run-level efficiency metrics are computed at the end.
import { runIntake } from "./agents/intake";
import { runClassifier } from "./agents/classifier";
import { runCompliance } from "./agents/compliance";
import { runValuation } from "./agents/valuation";
import { runExplainer } from "./agents/explainer";
import { route, type RouterResult } from "./decide";
import { hasApiKey } from "./openai";
import { estimateCostUSD } from "./models";
import type { Meter } from "./llm";
import type {
  AgentName,
  Classification,
  DecisionResult,
  Flag,
  LlmCall,
  PipelineResult,
  RunMetrics,
  ShipmentInput,
  StreamEvent,
  TokenUsage,
  TraceStep,
} from "./schemas";
import type { AgentCtx, StepOpts } from "./agents/types";

export type RunOptions = {
  /** Skip all OpenAI calls (demo mode, tests, or no key). */
  offline?: boolean;
  emit?: (e: StreamEvent) => void;
  /** Continue an existing trace (e.g. after the Documents agent). */
  tracer?: Tracer;
  /** Flags raised before the pipeline (e.g. cross-document checks). */
  extraFlags?: Flag[];
  /** Attached to the result (e.g. document extraction). */
  documents?: PipelineResult["documents"];
};

const PARALLEL: AgentName[] = ["Classifier", "Compliance", "Valuation"];
const HS_MISMATCH_MIN_CONF = 0.85;
const MIN_CONF_FOR_CODE_RULES = 0.6;

export class Tracer {
  readonly t0 = Date.now();
  trace: TraceStep[] = [];
  llmCalls: LlmCall[] = [];
  private agents = new Map<AgentName, { startMs: number; ms: number; via?: string }>();
  constructor(readonly emit: (e: StreamEvent) => void) {}

  now = () => Date.now() - this.t0;
  private since = (agent: AgentName) => this.now() - (this.agents.get(agent)?.startMs ?? this.now());

  start(agent: AgentName) {
    const t = this.now();
    this.agents.set(agent, { startMs: t, ms: 0 });
    this.emit({ event: "agent_start", data: { agent, t } });
  }

  step = (agent: AgentName, text: string, opts: StepOpts = {}) => {
    const kind = opts.kind ?? "step";
    const t = this.now();
    this.trace.push({ agent, step: text, output: "", ms: this.since(agent), t, kind, status: opts.status, detail: opts.detail });
    this.emit({ event: "agent_step", data: { agent, text, kind, t, detail: opts.detail } });
    if (opts.status === "fallback") this.agentInfo(agent, { via: "fallback" });
  };

  meter = (agent: AgentName): Meter => (call) => {
    const t = this.now();
    const full: LlmCall = { agent, ...call };
    this.llmCalls.push(full);
    this.trace.push({
      agent,
      step: `${call.api === "decisions" ? "Decisions API" : "Responses API"} · ${call.model} · ${call.purpose}`,
      output: call.ok ? summarize(call.output) : `error: ${call.error ?? "unknown"}`,
      ms: this.since(agent),
      t,
      kind: "llm",
      api: call.api,
      model: call.model,
      latencyMs: call.latencyMs,
      tokens: call.tokens,
      status: call.ok ? "ok" : "error",
      detail: call.output,
    });
    this.emit({ event: "llm_call", data: { ...full, t } });
  };

  private agentInfo(agent: AgentName, patch: { via?: string }) {
    const a = this.agents.get(agent);
    if (a) Object.assign(a, patch);
  }

  done(agent: AgentName, output: string) {
    const a = this.agents.get(agent);
    const ms = this.since(agent);
    if (a) a.ms = ms;
    const t = this.now();
    this.trace.push({ agent, step: "done", output, ms, t, kind: "done" });
    this.emit({ event: "agent_done", data: { agent, ms, t, output } });
  }

  async run<T>(agent: AgentName, fn: () => Promise<T> | T, summarizeOut: (t: T) => string, via?: (t: T) => string): Promise<T> {
    this.start(agent);
    const out = await fn();
    if (via && this.agents.get(agent)?.via !== "fallback") this.agentInfo(agent, { via: via(out) });
    this.done(agent, summarizeOut(out));
    return out;
  }

  metrics(offline: boolean): RunMetrics {
    const zero = (): TokenUsage => ({ input: 0, output: 0, reasoning: 0, cached: 0 });
    const add = (a: TokenUsage, b?: TokenUsage) => {
      if (!b) return;
      a.input += b.input;
      a.output += b.output;
      a.reasoning += b.reasoning;
      a.cached += b.cached;
    };
    const tokens = zero();
    const byModel: RunMetrics["llm"]["byModel"] = {};
    for (const c of this.llmCalls) {
      add(tokens, c.tokens);
      const key = `${c.api}:${c.model}`;
      byModel[key] ??= { api: c.api, calls: 0, latencyMs: 0, tokens: zero(), estCostUSD: null };
      byModel[key].calls++;
      byModel[key].latencyMs += c.latencyMs;
      add(byModel[key].tokens, c.tokens);
    }
    let estCostUSD: number | null = 0;
    for (const [key, m] of Object.entries(byModel)) {
      m.estCostUSD = estimateCostUSD(key, m.tokens);
      estCostUSD = estCostUSD === null || m.estCostUSD === null ? null : estCostUSD + m.estCostUSD;
    }
    const agents = [...this.agents.entries()].map(([agent, a]) => ({
      agent,
      startMs: a.startMs,
      ms: a.ms,
      llmCalls: this.llmCalls.filter((c) => c.agent === agent).length,
      via: a.via,
    }));
    const par = agents.filter((a) => PARALLEL.includes(a.agent as AgentName));
    const wallMs = par.length ? Math.max(...par.map((a) => a.startMs + a.ms)) - Math.min(...par.map((a) => a.startMs)) : 0;
    const sumMs = par.reduce((s, a) => s + a.ms, 0);
    return {
      totalMs: this.now(),
      offline,
      agents,
      llm: {
        calls: this.llmCalls.length,
        failed: this.llmCalls.filter((c) => !c.ok).length,
        latencyMs: this.llmCalls.reduce((s, c) => s + c.latencyMs, 0),
        tokens,
        byModel,
        estCostUSD: estCostUSD === null ? null : Math.round(estCostUSD * 1e6) / 1e6,
      },
      parallel: { agents: PARALLEL, wallMs, sumMs, savedMs: Math.max(0, sumMs - wallMs) },
    };
  }
}

function makeCtx(tracer: Tracer, offline: boolean): AgentCtx {
  return { offline, step: tracer.step, meter: tracer.meter };
}

export async function runPipeline(input: ShipmentInput, opts: RunOptions = {}): Promise<PipelineResult> {
  const tracer = opts.tracer ?? new Tracer(opts.emit ?? (() => {}));
  const emit = tracer.emit;
  const offline = Boolean(opts.offline) || !hasApiKey();
  const ctx = makeCtx(tracer, offline);

  const intake = await tracer.run(
    "Intake",
    () => runIntake(input, ctx),
    (r) => `score ${r.descriptionScore}, ${r.questions.length} question(s)`,
    (r) => r.via,
  );
  // Classifier and Compliance start together: Compliance's Decisions API screen only needs Intake,
  // its code-based rules await the (trusted) HS code. Valuation starts as soon as the code is known.
  const clsP = tracer.run(
    "Classifier",
    () => runClassifier(input, intake, ctx),
    (r) => (r.code6 ? `${r.code6} @ ${r.confidence.toFixed(2)}` : "unclassified"),
    (r) => r.via,
  );
  // Only trust the code for code-based rules / price bands when the classifier is reasonably sure.
  const trustedP = clsP.then((cls) => {
    const trusted = cls.confidence >= MIN_CONF_FOR_CODE_RULES ? cls.code6 : "";
    if (cls.code6 && !trusted)
      tracer.step("Router", `HS confidence ${cls.confidence.toFixed(2)} < ${MIN_CONF_FOR_CODE_RULES}: code-based rules and price bands skipped`, { kind: "rule" });
    return trusted;
  });
  const [cls, complianceFlags, valuation] = await Promise.all([
    clsP,
    tracer.run("Compliance", () => runCompliance(input, intake, trustedP, ctx), (f) => (f.length ? f.map((x) => x.code).join(", ") : "no flags"), () => (offline ? "rules" : "rules+decisions_api")),
    trustedP.then((code) => tracer.run("Valuation", () => runValuation(input, code, intake.quantity, ctx), (v) => v.note, () => "rules")),
  ]);

  const { flags: valuationFlags, ...valuationOut } = valuation;
  const classification: Classification = {
    goodsDescription: cls.goodsDescription,
    descriptionScore: intake.descriptionScore,
    hs: {
      code6: cls.code6,
      nationalExt: cls.nationalExt,
      title: cls.title,
      confidence: round2(cls.confidence),
      rationale: cls.rationale,
      alternates: cls.alternates,
    },
    flags: dedupeFlags([...(opts.extraFlags ?? []), ...intake.flags, ...cls.flags, ...hsMismatch(input, cls, tracer), ...complianceFlags, ...valuationFlags]),
    // Don't re-ask once the sender already answered this round's disambiguation.
    questions: [...intake.questions, ...(cls.question && !input.clarifications?.[cls.question.id] ? [cls.question] : [])],
    valuation: valuationOut,
  };

  const decision = await decideFor(classification, input.round, tracer, ctx);
  const result: PipelineResult = { input, documents: opts.documents, classification, decision, metrics: tracer.metrics(offline), llmCalls: tracer.llmCalls };
  emit({ event: "result", data: result });
  return result;
}

/** Router + Explainer for an already-classified shipment (used by /api/decide). */
export async function decideOnly(classification: Classification, round: number, opts: RunOptions = {}) {
  const tracer = new Tracer(opts.emit ?? (() => {}));
  const offline = Boolean(opts.offline) || !hasApiKey();
  const decision = await decideFor(classification, round, tracer, makeCtx(tracer, offline));
  return { decision, metrics: tracer.metrics(offline), llmCalls: tracer.llmCalls };
}

async function decideFor(c: Classification, round: number, tracer: Tracer, ctx: AgentCtx): Promise<DecisionResult> {
  const r: RouterResult = await tracer.run(
    "Router",
    () => route(c, round, ctx),
    (x) => `${x.decision} @ ${x.confidence.toFixed(2)} via ${x.decidedBy}`,
    (x) => x.decidedBy,
  );
  tracer.emit({ event: "decision", data: { decision: r.decision, confidence: round2(r.confidence), decidedBy: r.decidedBy, reasons: r.reasons, requiredActions: r.requiredActions, t: tracer.now() } });
  const ex = await tracer.run("Explainer", () => runExplainer(c, r, ctx), () => "messages drafted", () => (ctx.offline ? "template" : "llm"));
  return {
    decision: r.decision,
    confidence: round2(r.confidence),
    reasons: r.reasons,
    requiredActions: r.requiredActions,
    customerMessage: ex.customerMessage,
    officerSummary: ex.officerSummary,
    trace: tracer.trace,
    decidedBy: r.decidedBy,
  };
}

/** Shipper-declared HS code vs ours (only when we're confident). */
function hsMismatch(input: ShipmentInput, cls: { code6: string; confidence: number }, tracer: Tracer): Flag[] {
  const declared = (input.declaredHsCode ?? "").replace(/\D/g, "");
  if (declared.length < 6 || !cls.code6) return [];
  const d6 = declared.slice(0, 6);
  const fmt = (c: string) => `${c.slice(0, 4)}.${c.slice(4, 6)}`;
  if (d6 === cls.code6) {
    tracer.step("Classifier", `Shipper's declared HS ${fmt(d6)} confirmed`, { kind: "rule", detail: { declared: d6, ours: cls.code6, match: true } });
    return [];
  }
  if (cls.confidence < HS_MISMATCH_MIN_CONF) {
    tracer.step("Classifier", `Shipper declared HS ${fmt(d6)}; ours ${fmt(cls.code6)} but confidence ${cls.confidence.toFixed(2)} < ${HS_MISMATCH_MIN_CONF}, not flagged`, { kind: "rule", detail: { declared: d6, ours: cls.code6, match: false } });
    return [];
  }
  tracer.step("Classifier", `Shipper declared HS ${fmt(d6)} ≠ our ${fmt(cls.code6)} → HS_MISMATCH`, { kind: "rule", detail: { declared: d6, ours: cls.code6, match: false, sameHeading: d6.slice(0, 4) === cls.code6.slice(0, 4) } });
  return [
    {
      code: "HS_MISMATCH",
      severity: "medium",
      message: `Invoice declares HS ${fmt(d6)}, but the goods classify as HS ${fmt(cls.code6)}. Wrong codes mean wrong duty or rejection.`,
      requiredDocs: [`Corrected commercial invoice with HS ${fmt(cls.code6)}`],
      senderFixable: true,
    },
  ];
}

function dedupeFlags(flags: Flag[]): Flag[] {
  const seen = new Map<string, Flag>();
  const rank = { low: 0, medium: 1, high: 2 };
  for (const f of flags) {
    const prev = seen.get(f.code);
    if (!prev || rank[f.severity] > rank[prev.severity]) seen.set(f.code, f);
  }
  return [...seen.values()];
}

function summarize(output: unknown): string {
  if (output === undefined) return "ok";
  const s = JSON.stringify(output);
  return s.length > 160 ? s.slice(0, 159) + "…" : s;
}

const round2 = (n: number) => Math.round(n * 100) / 100;
