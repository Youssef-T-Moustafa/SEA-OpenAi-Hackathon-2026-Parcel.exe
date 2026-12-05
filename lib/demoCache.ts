// Demo mode: replay recorded real runs so the pitch never depends on Wi-Fi or a beta endpoint.
// Record locally with `npm run record-demo` (or POST /api/classify?record=1 in dev), commit data/demo-cache.json.
import cacheJson from "@/data/demo-cache.json";
import type { PipelineResult, ShipmentInput, StreamEvent } from "./schemas";

export type CachedRun = { result: PipelineResult; events: { e: StreamEvent; t: number }[]; recordedAt: string };
const CACHE = cacheJson as unknown as Record<string, CachedRun>;

export function cacheKey(input: Pick<ShipmentInput, "description" | "clarifications">): string {
  const clar = input.clarifications
    ? Object.entries(input.clarifications)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => `${k}=${v.trim().toLowerCase()}`)
        .join("&")
    : "";
  return `${input.description.trim().toLowerCase().replace(/\s+/g, " ")}|${clar}`;
}

export function getCached(input: ShipmentInput): CachedRun | undefined {
  return CACHE[cacheKey(input)];
}

export function getCachedByKey(key: string): CachedRun | undefined {
  return CACHE[key];
}

export async function saveToCache(input: ShipmentInput, run: Omit<CachedRun, "recordedAt">): Promise<void> {
  return saveByKey(cacheKey(input), run);
}

export async function saveByKey(key: string, run: Omit<CachedRun, "recordedAt">): Promise<void> {
  if (process.env.NODE_ENV === "production") return; // read-only on Vercel
  const fs = await import("node:fs/promises");
  const path = await import("node:path");
  const file = path.join(process.cwd(), "data", "demo-cache.json");
  const current = JSON.parse(await fs.readFile(file, "utf8").catch(() => "{}")) as Record<string, CachedRun>;
  current[key] = { ...run, recordedAt: new Date().toISOString() };
  await fs.writeFile(file, JSON.stringify(current, null, 1) + "\n");
}

export function cachedResultFor(input: ShipmentInput): PipelineResult | undefined {
  return getCached(input)?.result;
}
