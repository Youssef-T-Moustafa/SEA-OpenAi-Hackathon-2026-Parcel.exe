// POST /api/voice/record { token, summary, will_resubmit_documents, identity_confirmed } ← tool call relayed by the talk page.
// Records what the shipper said. Does not re-screen: only corrected official documents can change the decision.
import { recordResponse } from "@/lib/voice/agent";
import { getCase } from "@/lib/voice/store";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { token?: string; summary?: string; will_resubmit_documents?: boolean; identity_confirmed?: boolean };
  if (!b.token || !getCase(b.token)) return Response.json({ error: "unknown case" }, { status: 404 });
  return Response.json({ output: recordResponse(b.token, b.summary ?? "", Boolean(b.will_resubmit_documents), Boolean(b.identity_confirmed)) });
}
