import OpenAI from "openai";

let client: OpenAI | null = null;

export function hasApiKey(): boolean {
  return Boolean(process.env.OPENAI_API_KEY);
}

/** Returns a shared client, or null when no key is configured (agents then use offline heuristics). */
export function getOpenAI(): OpenAI | null {
  if (!hasApiKey()) return null;
  if (!client) client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: 25_000, maxRetries: 1 });
  return client;
}

export function errMsg(e: unknown): string {
  if (e instanceof Error) return e.message.slice(0, 200);
  return String(e).slice(0, 200);
}
