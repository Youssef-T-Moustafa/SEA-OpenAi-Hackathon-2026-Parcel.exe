import type { StreamEvent } from "./schemas";

/** Builds a text/event-stream Response. `run` receives an emit fn; the stream closes when it resolves. */
export function sseResponse(run: (emit: (e: StreamEvent) => void) => Promise<void>): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const emit = (e: StreamEvent) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`event: ${e.event}\ndata: ${JSON.stringify(e.data)}\n\n`));
        } catch {
          closed = true; // client went away
        }
      };
      try {
        await run(emit);
      } catch (err) {
        emit({ event: "error", data: { message: err instanceof Error ? err.message : "Unknown error" } });
      } finally {
        closed = true;
        try {
          controller.close();
        } catch {}
      }
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
