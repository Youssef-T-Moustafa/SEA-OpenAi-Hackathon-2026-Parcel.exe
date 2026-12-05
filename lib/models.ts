// One place to swap models. Override with env vars without touching code.
// [VERIFY] which of these our hackathon key actually covers (Context.md G1).
export const MODELS = {
  /** Intake + Classifier: fast, cheap, structured output. */
  fast: process.env.MODEL_FAST || "gpt-6-luna",
  /** Strongest model (optional; ~20x Luna's price). Not used on the hot path by default. */
  strong: process.env.MODEL_STRONG || "gpt-6.2-sol",
  /** Explainer: two short messages; Luna is enough and keeps cost per shipment low. */
  explainer: process.env.MODEL_EXPLAINER || process.env.MODEL_FAST || "gpt-6-luna",
  /** OpenAI Decisions API: per SDK docs only gpt-6-luna is supported. */
  decisions: process.env.MODEL_DECISIONS || "gpt-6-luna",
} as const;

/** Reasoning effort for the fast extraction/classification calls (latency vs depth). */
export const FAST_REASONING = (process.env.FAST_REASONING_EFFORT || "low") as "none" | "minimal" | "low" | "medium" | "high";

/** The routing model may only make a decision stricter when it is at least this sure of its choice. */
export const MODEL_OVERRIDE_MIN_P = 0.6;

/**
 * USD per 1M tokens, standard tier. [VERIFY on https://openai.com/api/pricing]: from public coverage, 5 Dec 2026.
 * Reasoning tokens are billed as output. Decisions API: input only, no output charge.
 */
export const PRICES: Record<string, { input: number; cachedInput: number; output: number }> = {
  "responses:gpt-6-luna": { input: 0.1, cachedInput: 0.01, output: 0.5 },
  "responses:gpt-6.2-sol": { input: 2.0, cachedInput: 0.1, output: 10.0 },
  "decisions:gpt-6-luna": { input: 0.1, cachedInput: 0.01, output: 0 },
};

export function estimateCostUSD(key: string, t: { input: number; output: number; cached: number }): number | null {
  const p = PRICES[key] ?? PRICES[key.replace(/-\d{4}-\d{2}-\d{2}$/, "")];
  if (!p) return null;
  return ((t.input - t.cached) * p.input + t.cached * p.cachedInput + t.output * p.output) / 1e6;
}

export const USE_DECISIONS_API = process.env.USE_DECISIONS_API !== "0";
