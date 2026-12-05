// POST /api/classify → SSE stream of agent events, ending with `result`.
// Query: ?demo=1 (replay/offline) · ?stream=0 (plain JSON) · ?record=1 (dev: save to demo cache)
import { handlePipeline, parseInput } from "@/lib/handlers";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const parsed = await parseInput(req);
  if ("error" in parsed) return parsed.error;
  return handlePipeline(req, parsed.input);
}
