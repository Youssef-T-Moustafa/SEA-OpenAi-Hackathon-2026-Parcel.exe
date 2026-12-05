// Thin wrappers around the OpenAI SDK so agents never parse prose.
// Every call is metered (model, API, latency, tokens, outcome) for the explainable trace.
import type { z } from "zod";
import { zodTextFormat } from "openai/helpers/zod";
import type { ResponseInputItem } from "openai/resources/responses/responses";
import { getOpenAI } from "./openai";
import { FAST_REASONING, MODELS, USE_DECISIONS_API } from "./models";
import type { LlmCall, TokenUsage } from "./schemas";

export type LlmContext = {
  /** When true, never call OpenAI (demo mode / no key): agents use heuristics. */
  offline: boolean;
};

/** Receives one record per OpenAI call (success or failure). */
export type Meter = (call: Omit<LlmCall, "agent">) => void;

type RawUsage =
  | {
      input_tokens?: number;
      output_tokens?: number;
      input_tokens_details?: { cached_tokens?: number } | null;
      output_tokens_details?: { reasoning_tokens?: number } | null;
    }
  | null
  | undefined;

export function toTokens(u: RawUsage): TokenUsage | undefined {
  if (!u) return undefined;
  return {
    input: u.input_tokens ?? 0,
    output: u.output_tokens ?? 0,
    reasoning: u.output_tokens_details?.reasoning_tokens ?? 0,
    cached: u.input_tokens_details?.cached_tokens ?? 0,
  };
}

const errText = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 200);

/** Structured Outputs via the Responses API. Throws on failure; callers fall back to heuristics. */
export async function structured<S extends z.ZodType>(opts: {
  schema: S;
  name: string;
  purpose: string;
  meter: Meter;
  model?: string;
  /** Defaults to FAST_REASONING for the fast model; provider default otherwise. */
  reasoningEffort?: "none" | "minimal" | "low" | "medium" | "high";
  instructions: string;
  input: string;
  imageDataUrl?: string;
  /** Several labelled images (e.g. a document bundle). */
  images?: { label: string; dataUrl: string }[];
}): Promise<z.infer<S>> {
  const model = opts.model ?? MODELS.fast;
  const client = getOpenAI();
  if (!client) throw new Error("OPENAI_API_KEY not set");
  const content: Array<{ type: "input_text"; text: string } | { type: "input_image"; image_url: string; detail: "auto" }> = [
    { type: "input_text", text: opts.input },
  ];
  if (opts.imageDataUrl) content.push({ type: "input_image", image_url: opts.imageDataUrl, detail: "auto" });
  for (const img of opts.images ?? []) {
    content.push({ type: "input_text", text: img.label });
    content.push({ type: "input_image", image_url: img.dataUrl, detail: "auto" });
  }
  const input: ResponseInputItem[] = [{ role: "user", content }];
  const t0 = Date.now();
  try {
    const effort = opts.reasoningEffort ?? (model === MODELS.fast ? FAST_REASONING : undefined);
    const res = await client.responses.parse({
      model,
      ...(effort ? { reasoning: { effort } } : {}),
      instructions: opts.instructions,
      input,
      text: { format: zodTextFormat(opts.schema, opts.name) },
    });
    if (!res.output_parsed) throw new Error(`No parsed output for ${opts.name}`);
    opts.meter({ purpose: opts.purpose, api: "responses", model: res.model ?? model, latencyMs: Date.now() - t0, ok: true, tokens: toTokens(res.usage), output: res.output_parsed });
    return res.output_parsed as z.infer<S>;
  } catch (e) {
    opts.meter({ purpose: opts.purpose, api: "responses", model, latencyMs: Date.now() - t0, ok: false, error: errText(e) });
    throw e;
  }
}

export type ChoiceResult<T extends string> = {
  choice: T;
  confidence: number;
  probabilities: Record<string, number>;
  latencyMs: number;
};

/** OpenAI Decisions API (closed choice). Never throws: returns { error } so callers can fall back. */
export async function decideChoice<T extends string>(opts: {
  name: string;
  purpose: string;
  meter: Meter;
  instructions: string;
  input: string;
  choices: { value: T; description: string }[];
}): Promise<ChoiceResult<T> | { error: string }> {
  const client = getOpenAI();
  if (!client) return { error: "no API key" };
  if (!USE_DECISIONS_API) return { error: "Decisions API disabled (USE_DECISIONS_API=0)" };
  const t0 = Date.now();
  try {
    const res = await client.decisions.create({
      model: MODELS.decisions,
      input: opts.input,
      questions: [{ type: "choice", name: opts.name, instructions: opts.instructions, choices: opts.choices }],
    });
    const latencyMs = Date.now() - t0;
    const a = res.answers[0];
    if (!a || a.type !== "choice") {
      const error = `Decisions API returned ${a?.type ?? "nothing"}`;
      opts.meter({ purpose: opts.purpose, api: "decisions", model: res.model, latencyMs, ok: false, tokens: toTokens(res.usage), error });
      return { error };
    }
    const probabilities: Record<string, number> = {};
    for (const p of a.probabilities) probabilities[String(p.value)] = round3(p.probability);
    opts.meter({
      purpose: opts.purpose,
      api: "decisions",
      model: res.model,
      latencyMs,
      ok: true,
      tokens: toTokens(res.usage),
      output: { choice: a.choice, confidence: round3(a.confidence), probabilities },
    });
    return { choice: String(a.choice) as T, confidence: a.confidence, probabilities, latencyMs };
  } catch (e) {
    opts.meter({ purpose: opts.purpose, api: "decisions", model: MODELS.decisions, latencyMs: Date.now() - t0, ok: false, error: errText(e) });
    return { error: errText(e).slice(0, 160) };
  }
}

/** Decisions API predicates (yes/no probabilities), several in one call. Returns null on failure. */
export async function decidePredicates(opts: {
  purpose: string;
  meter: Meter;
  input: string;
  predicates: { name: string; instructions: string }[];
}): Promise<Record<string, number> | null> {
  const client = getOpenAI();
  if (!client || !USE_DECISIONS_API) return null;
  const t0 = Date.now();
  try {
    const res = await client.decisions.create({
      model: MODELS.decisions,
      input: opts.input,
      questions: opts.predicates.map((p) => ({ type: "predicate" as const, name: p.name, instructions: p.instructions })),
    });
    const out: Record<string, number> = {};
    for (const a of res.answers) if (a.type === "predicate" && a.name) out[a.name] = round3(a.probability);
    opts.meter({ purpose: opts.purpose, api: "decisions", model: res.model, latencyMs: Date.now() - t0, ok: true, tokens: toTokens(res.usage), output: out });
    return out;
  } catch (e) {
    opts.meter({ purpose: opts.purpose, api: "decisions", model: MODELS.decisions, latencyMs: Date.now() - t0, ok: false, error: errText(e) });
    return null;
  }
}

const round3 = (n: number) => Math.round(n * 1000) / 1000;
