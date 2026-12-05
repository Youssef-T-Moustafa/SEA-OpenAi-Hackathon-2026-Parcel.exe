// GET /api/voice/events → SSE stream of contact-case updates for the operations console.
import { allCases, publicView, subscribe } from "@/lib/voice/store";
import { ensurePolling } from "@/lib/notify/telegram";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(req: Request) {
  ensurePolling(); // the dashboard is open → make sure the bot answers /start and phone-number opt-ins
  const enc = new TextEncoder();
  let unsub = () => {};
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (data: unknown) => {
        try {
          controller.enqueue(enc.encode(`event: contact\ndata: ${JSON.stringify(data)}\n\n`));
        } catch {}
      };
      for (const c of allCases()) send(publicView(c));
      unsub = subscribe((c) => send(publicView(c)));
      const ping = setInterval(() => {
        try {
          controller.enqueue(enc.encode(`: ping\n\n`));
        } catch {}
      }, 15000);
      req.signal.addEventListener("abort", () => {
        clearInterval(ping);
        unsub();
        try {
          controller.close();
        } catch {}
      });
    },
    cancel() {
      unsub();
    },
  });
  return new Response(stream, { headers: { "content-type": "text/event-stream", "cache-control": "no-cache, no-transform", "x-accel-buffering": "no" } });
}
