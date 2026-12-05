// Shared request handling: streaming, demo replay and recording for /api/classify, /api/clarify, /api/ingest.
import { runPipeline } from "./pipeline";
import { cacheKey, getCachedByKey, saveByKey, type CachedRun } from "./demoCache";
import { ShipmentInputSchema, type PipelineResult, type ShipmentInput, type StreamEvent } from "./schemas";
import { sleep, sseResponse } from "./sse";

export function isDemo(req: Request): boolean {
  const url = new URL(req.url);
  return url.searchParams.get("demo") === "1" || req.headers.get("x-demo") === "1";
}

export async function parseInput(req: Request, transform?: (body: Record<string, unknown>) => Record<string, unknown>) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return { error: Response.json({ error: "Body must be JSON" }, { status: 400 }) } as const;
  }
  const raw = transform && body && typeof body === "object" ? transform(body as Record<string, unknown>) : body;
  const parsed = ShipmentInputSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: Response.json({ error: "Invalid ShipmentInput", issues: parsed.error.issues }, { status: 400 }) } as const;
  }
  return { input: parsed.data } as const;
}

type Runner = (opts: { offline: boolean; emit: (e: StreamEvent) => void }) => Promise<PipelineResult>;

/**
 * Runs `run` with SSE streaming (default) or plain JSON (?stream=0).
 * ?demo=1 replays the recorded run for `key` (or runs offline); ?record=1 (dev) saves the run under `key`.
 */
export async function handleRun(req: Request, key: string, run: Runner): Promise<Response> {
  const url = new URL(req.url);
  const demo = isDemo(req);
  const stream = url.searchParams.get("stream") !== "0";
  const record = url.searchParams.get("record") === "1" && process.env.NODE_ENV !== "production";

  if (demo) {
    const cached = getCachedByKey(key);
    const recorded = cached ?? (await collect(run, true));
    if (!stream) return Response.json({ ...recorded.result, demo: true, cached: Boolean(cached) });
    return sseResponse(async (emit) => replay(recorded.events, emit));
  }

  if (!stream) {
    const recorded = await collect(run, false);
    if (record) await saveByKey(key, recorded);
    return Response.json(recorded.result);
  }

  return sseResponse(async (emit) => {
    const events: { e: StreamEvent; t: number }[] = [];
    const t0 = Date.now();
    const result = await run({
      offline: false,
      emit: (e) => {
        events.push({ e, t: Date.now() - t0 });
        emit(e);
      },
    });
    if (record) await saveByKey(key, { result, events });
  });
}

/** classify / clarify */
export function handlePipeline(req: Request, input: ShipmentInput): Promise<Response> {
  return handleRun(req, cacheKey(input), ({ offline, emit }) => runPipeline(input, { offline, emit }));
}

async function collect(run: Runner, offline: boolean): Promise<Omit<CachedRun, "recordedAt">> {
  const events: { e: StreamEvent; t: number }[] = [];
  const t0 = Date.now();
  const result = await run({ offline, emit: (e) => events.push({ e, t: Date.now() - t0 }) });
  return { result, events };
}

/** Replays events with realistic pacing: real gaps (capped), or a minimum beat for instant offline runs. */
async function replay(events: { e: StreamEvent; t: number }[], emit: (e: StreamEvent) => void) {
  let prev = 0;
  for (const { e, t } of events) {
    const gap = t - prev;
    prev = t;
    const minBeat = e.event === "agent_start" ? 250 : e.event === "agent_step" ? 180 : e.event === "result" ? 200 : 60;
    await sleep(Math.min(900, Math.max(minBeat, gap)));
    emit(e);
  }
}
