// Shared API contract between backend (Youssef) and frontend (Yasith).
// Matches Documentation/Context.md §6.4. Additive changes only; tell the team before renaming.
import { z } from "zod";

export const DecisionEnum = z.enum(["CLEAR_FAST", "HOLD", "ESCALATE"]);
export type Decision = z.infer<typeof DecisionEnum>;

export const ShipmentInputSchema = z.object({
  description: z.string().min(1).max(2000),
  imageDataUrl: z.string().startsWith("data:image/").optional(),
  originCountry: z.string().length(2).toUpperCase(),
  destCountry: z.string().length(2).toUpperCase().default("MY"),
  quantity: z.number().positive().optional(),
  declaredValue: z.number().nonnegative().optional(),
  currency: z.string().length(3).default("USD"),
  weightKg: z.number().nonnegative().optional(),
  clarifications: z.record(z.string(), z.string()).optional(),
  /** Number of clarification rounds already completed (0 on first submit). */
  round: z.number().int().min(0).max(5).default(0),
  /** Optional link back to a seeded sample (S1..S13). */
  sampleId: z.string().optional(),
  /** Air waybill number: the shipment's identity in operations. */
  awb: z.string().max(20).optional(),
  /** HS code the shipper wrote on the invoice (checked against ours → HS_MISMATCH). */
  declaredHsCode: z.string().max(20).optional(),
  /** Document types present in the shipper's bundle (set by /api/ingest). Satisfies rules' required documents. */
  providedDocs: z.array(z.string()).optional(),
  /** Extra facts from the shipper's documents (photo observations, materials…), set by /api/ingest. */
  evidence: z.string().max(2000).optional(),
});
export type ShipmentInput = z.infer<typeof ShipmentInputSchema>;
export type ShipmentInputRaw = z.input<typeof ShipmentInputSchema>;

export const FlagSchema = z.object({
  code: z.string(), // LITHIUM_BATTERY | HEALTH_PRODUCT | COSMETIC | IPR_RISK | CONTROLLED_GOODS | VALUATION_ANOMALY | VAGUE_DESCRIPTION | WEIGHT_MISMATCH | MISSING_FIELD | ...
  severity: z.enum(["low", "medium", "high"]),
  message: z.string(),
  requiredDocs: z.array(z.string()).optional(),
  /** true = sender can fix it (→ HOLD); false = needs an officer (→ ESCALATE). */
  senderFixable: z.boolean().optional(),
  /** true = deterministic hard stop; the model cannot override it. */
  hardStop: z.boolean().optional(),
});
export type Flag = z.infer<typeof FlagSchema>;

export const QuestionSchema = z.object({ id: z.string(), text: z.string(), why: z.string() });
export type Question = z.infer<typeof QuestionSchema>;

export const ClassificationSchema = z.object({
  goodsDescription: z.string(),
  descriptionScore: z.number().min(0).max(100),
  hs: z.object({
    code6: z.string(), // "" when unclassifiable
    nationalExt: z.string().optional(),
    title: z.string().optional(),
    confidence: z.number().min(0).max(1),
    rationale: z.string(),
    alternates: z.array(z.object({ code6: z.string(), confidence: z.number(), why: z.string() })),
  }),
  flags: z.array(FlagSchema),
  questions: z.array(QuestionSchema),
  valuation: z
    .object({
      declaredUnitUSD: z.number().nullable(),
      band: z.object({ lowUSD: z.number(), typicalUSD: z.number(), highUSD: z.number(), unit: z.string() }).nullable(),
      ratio: z.number().nullable(),
      note: z.string(),
    })
    .optional(),
});
export type Classification = z.infer<typeof ClassificationSchema>;

export const TokenUsageSchema = z.object({
  input: z.number(),
  output: z.number(),
  reasoning: z.number(),
  cached: z.number(),
});
export type TokenUsage = z.infer<typeof TokenUsageSchema>;

/**
 * One entry in the explainable trace.
 * kind: step = narration · tool = local tool call (lookup_hs, check_restrictions, price_band)
 *       llm = one OpenAI call · rule = deterministic guardrail evaluation · done = agent finished
 */
export const TraceStepSchema = z.object({
  agent: z.string(),
  step: z.string(),
  output: z.string(),
  /** ms since this agent started */
  ms: z.number(),
  kind: z.enum(["step", "tool", "llm", "rule", "done"]).optional(),
  /** ms since the whole run started (for a timeline / Gantt view) */
  t: z.number().optional(),
  /** llm only */
  api: z.enum(["responses", "decisions"]).optional(),
  model: z.string().optional(),
  latencyMs: z.number().optional(),
  tokens: TokenUsageSchema.optional(),
  /** ok · fallback (model failed, heuristic/rules used) · error */
  status: z.enum(["ok", "fallback", "error"]).optional(),
  /** Structured payload: tool args/results, rule checks, choice probabilities… */
  detail: z.unknown().optional(),
});
export type TraceStep = z.infer<typeof TraceStepSchema>;

export const LlmCallSchema = z.object({
  agent: z.string(),
  purpose: z.string(),
  api: z.enum(["responses", "decisions"]),
  model: z.string(),
  latencyMs: z.number(),
  ok: z.boolean(),
  tokens: TokenUsageSchema.optional(),
  error: z.string().optional(),
  /** short summary of what came back (choice + probabilities, parsed fields…) */
  output: z.unknown().optional(),
});
export type LlmCall = z.infer<typeof LlmCallSchema>;

export const RunMetricsSchema = z.object({
  totalMs: z.number(),
  /** true when no OpenAI calls were made (demo mode / no key) */
  offline: z.boolean(),
  agents: z.array(z.object({ agent: z.string(), startMs: z.number(), ms: z.number(), llmCalls: z.number(), via: z.string().optional() })),
  llm: z.object({
    calls: z.number(),
    failed: z.number(),
    latencyMs: z.number(),
    tokens: TokenUsageSchema,
    byModel: z.record(z.string(), z.object({ api: z.string(), calls: z.number(), latencyMs: z.number(), tokens: TokenUsageSchema, estCostUSD: z.number().nullable() })),
    /** Estimated USD for this run at list prices (lib/models.ts PRICES, [VERIFY]). null if a model has no price. */
    estCostUSD: z.number().nullable(),
  }),
  /** Classifier ‖ Compliance ‖ Valuation overlap: savedMs = sum of their durations − wall time */
  parallel: z.object({ agents: z.array(z.string()), wallMs: z.number(), sumMs: z.number(), savedMs: z.number() }),
});
export type RunMetrics = z.infer<typeof RunMetricsSchema>;

export const DecisionResultSchema = z.object({
  decision: DecisionEnum,
  confidence: z.number().min(0).max(1),
  reasons: z.array(z.string()),
  requiredActions: z.array(z.string()),
  customerMessage: z.string(),
  officerSummary: z.string(),
  trace: z.array(TraceStepSchema),
  /** Where the routing decision came from: hard rule, Decisions API, Responses fallback, or rules only. */
  decidedBy: z.enum(["guardrail", "decisions_api", "responses_fallback", "rules_only"]).optional(),
});
export type DecisionResult = z.infer<typeof DecisionResultSchema>;

export const DocKindEnum = z.enum([
  "commercial_invoice",
  "packing_list",
  "shipping_label",
  "dangerous_goods_declaration",
  "permit_or_certificate",
  "product_photo",
  "other",
]);
export type DocKind = z.infer<typeof DocKindEnum>;

/** What the Documents agent read from the shipper's paperwork (returned by /api/ingest). */
export const DocumentExtractionSchema = z.object({
  documents: z.array(z.object({ index: z.number(), name: z.string(), kind: DocKindEnum, summary: z.string() })),
  /** Air waybill / tracking number, digits only (null if not found). */
  awbNumber: z.string().nullable(),
  shipper: z.object({ name: z.string().nullable(), country: z.string().nullable() }),
  consignee: z.object({ name: z.string().nullable(), country: z.string().nullable() }),
  originCountry: z.string().nullable(),
  destCountry: z.string().nullable(),
  lineItems: z.array(
    z.object({
      description: z.string(),
      declaredHsCode: z.string().nullable(),
      quantity: z.number().nullable(),
      unit: z.string().nullable(),
      unitValue: z.number().nullable(),
      totalValue: z.number().nullable(),
    }),
  ),
  currency: z.string().nullable(),
  invoiceTotal: z.number().nullable(),
  grossWeightKg: z.number().nullable(),
  labelContents: z.string().nullable(),
  labelDeclaredValue: z.number().nullable(),
  labelWeightKg: z.number().nullable(),
  reasonForExport: z.string().nullable(),
  photoObservations: z.string().nullable(),
  /** Photo shows the same KIND of goods as the paperwork (null = no photo). */
  photoMatchesDeclaration: z.boolean().nullable(),
  /** Visible unit count in the photo, if countable (null otherwise). */
  photoVisibleCount: z.number().nullable(),
  discrepancies: z.array(z.object({ field: z.string(), detail: z.string() })),
});
export type DocumentExtraction = z.infer<typeof DocumentExtractionSchema>;

export type PipelineResult = {
  /** The ShipmentInput the agents ran on (for /api/ingest: derived from the documents). Send it back to /api/clarify. */
  input?: ShipmentInput;
  /** /api/ingest only: what was read from the documents. */
  documents?: DocumentExtraction;
  classification: Classification;
  decision: DecisionResult;
  /** Efficiency + model usage for the whole run (also embedded per-call in decision.trace). */
  metrics: RunMetrics;
  /** Every OpenAI call made in this run, in order. */
  llmCalls: LlmCall[];
};

// SSE events emitted by /api/classify and /api/clarify
export type AgentName = "Documents" | "Intake" | "Classifier" | "Compliance" | "Valuation" | "Router" | "Explainer";
export type StreamEvent =
  | { event: "agent_start"; data: { agent: AgentName; t: number } }
  | { event: "agent_step"; data: { agent: AgentName; text: string; kind: NonNullable<TraceStep["kind"]>; t: number; detail?: unknown } }
  | { event: "llm_call"; data: LlmCall & { t: number } }
  | { event: "agent_done"; data: { agent: AgentName; ms: number; t: number; output: string } }
  /** Sent as soon as the Router decides (before the Explainer writes text): stamp the decision early. */
  | { event: "decision"; data: { decision: Decision; confidence: number; decidedBy: DecisionResult["decidedBy"]; reasons: string[]; requiredActions: string[]; t: number } }
  | { event: "result"; data: PipelineResult }
  | { event: "error"; data: { message: string } };
