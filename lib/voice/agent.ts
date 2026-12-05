// The shipper-outreach voice agent: one brief for both the phone call (Twilio → SIP) and the talk link (WebRTC).
import { runIngest } from "../ingest";
import type { IncomingDoc } from "../agents/documents";
import type { PipelineResult } from "../schemas";
import { addTranscript, getCase, updateCase, type ContactCase } from "./store";

export const VOICE_MODEL = process.env.MODEL_VOICE || "gpt-realtime";
export const VOICE = process.env.VOICE_NAME || "marin";

const fmtAwb = (a: string) => (a.length === 10 ? `${a.slice(0, 2)} ${a.slice(2, 6)} ${a.slice(6)}` : a);

export function instructions(c: ContactCase, channel: "phone" | "link"): string {
  const b = c.brief;
  const asks = [...b.actions, ...b.questions.map((q) => q.text)];
  return `You are the customs pre-clearance desk of Parcel.exe, calling a shipper about a parcel to Malaysia.
Speak clearly, warmly and briefly, like a professional logistics agent. English by default; switch to Malay or Mandarin if the shipper does.
${channel === "phone" ? "This is an outbound phone call. Start by saying who you are and why you are calling." : "The shipper opened a link from our message. Greet them and explain why we need them."}

SHIPMENT
- Air waybill: ${fmtAwb(c.awb)} (say it as "ending ${c.awb.slice(-4)}")
- Shipper on the documents: ${b.shipperName ?? "unknown"}
- Lane: ${b.lane}
- Goods as declared by the shipper: "${b.goods}"
- Status: ON HOLD at pre-clearance. Why:
${b.reasons.map((r) => `  • ${r}`).join("\n")}

WHAT WE NEED FROM THE SHIPPER
${asks.map((a) => `  • ${a}`).join("\n") || "  • A specific description of the goods"}

RULES
1. First confirm you are speaking with someone from ${b.shipperName ?? "the shipping company"} (ask for the company name). Do not discuss details with anyone else.
2. Explain the problem in one or two plain sentences. No jargon beyond the HS code number.
3. Customs only accepts OFFICIAL DOCUMENTS. You cannot fix or clear the shipment over the phone. Tell the shipper exactly which documents to correct or add (e.g. a corrected commercial invoice, a dangerous goods declaration).
4. Ask whether they will send the corrected documents and roughly when; note anything useful they say. Then call record_shipper_response.
5. Tell them how to submit: ${channel === "phone" ? "we are sending them a secure link by message right after this call" : "use the Upload corrected documents section on this page"}. We screen the corrected documents first, before anything is submitted to customs, so the shipment is not held again. If documents are still pending we send a reminder in 4 hours.
6. Never promise clearance. Never ask for payment, passwords or card details. If they ask something you cannot answer, say a specialist will follow up.
7. Keep the whole conversation under two minutes, then thank them and say goodbye.`;
}

export const TOOLS = [
  {
    type: "function" as const,
    name: "record_shipper_response",
    description:
      "Record what the shipper said and whether they will submit corrected official documents. Does NOT re-screen: only new documents can change the decision.",
    parameters: {
      type: "object",
      properties: {
        summary: { type: "string", description: "What the shipper told us (facts, commitments), verbatim where possible." },
        will_resubmit_documents: { type: "boolean", description: "Whether the shipper agreed to send corrected/additional documents." },
        identity_confirmed: { type: "boolean", description: "Whether the person confirmed they represent the shipper." },
      },
      required: ["summary", "will_resubmit_documents", "identity_confirmed"],
      additionalProperties: false,
    },
  },
];

export function sessionConfig(c: ContactCase, channel: "phone" | "link") {
  return {
    type: "realtime" as const,
    model: VOICE_MODEL,
    instructions: instructions(c, channel),
    tools: TOOLS,
    tool_choice: "auto" as const,
    audio: {
      input: { transcription: { model: "gpt-4o-mini-transcribe" }, turn_detection: { type: "server_vad" as const } },
      output: { voice: VOICE },
    },
  };
}

/**
 * Tool handler shared by phone (server sideband) and link (browser posts here).
 * A conversation is not evidence: we only record it and wait for official documents.
 */
export function recordResponse(token: string, summary: string, willResubmit: boolean, identityConfirmed: boolean): string {
  const c = getCase(token);
  if (!c) return "Error: case not found.";
  addTranscript(token, "system", `Shipper response recorded${identityConfirmed ? "" : " (identity NOT confirmed)"}: ${summary}`);
  if (!identityConfirmed) {
    updateCase(token, { note: "Identity not confirmed" });
    return "Identity was not confirmed. Do not discuss further; say a specialist will follow up by message.";
  }
  updateCase(token, { status: "awaiting_documents", answered: true, note: willResubmit ? "Shipper will resubmit documents" : "Shipper did not commit to resubmitting" });
  const docs = c.brief.actions.length ? c.brief.actions.join("; ") : "a corrected commercial invoice with a specific goods description";
  return `Recorded. Tell the shipper: please submit ${docs}. ${
    c.channel === "phone" ? "We are sending a secure upload link by message now." : "They can upload them on this page."
  } The shipment is re-screened automatically when the documents arrive. Do not say it is cleared.`;
}

/** Corrected documents arrived: run the full document pipeline on them and record the new decision. */
export async function rescreenWithDocuments(token: string, docs: IncomingDoc[]): Promise<PipelineResult> {
  const c = getCase(token);
  if (!c) throw new Error("case not found");
  updateCase(token, { status: "rescreening", answered: true });
  addTranscript(token, "system", `Corrected documents received (${docs.map((d) => d.kind ?? d.name).join(", ")}): re-screening`);
  const result = await runIngest(docs, {
    fallback: { input: { ...c.input, round: (c.input.round ?? 0) + 1, clarifications: undefined }, sampleId: c.input.sampleId },
  });
  // keep the shipment's identity and round on the re-screened result
  if (result.input) result.input = { ...result.input, awb: c.awb, round: (c.input.round ?? 0) + 1 };
  if (result.decision.decision === "HOLD") {
    // Still not acceptable: the shipper must submit again; reminders keep running.
    const still = result.decision.requiredActions.map((x) => x.replace(/^(Provide|Answer): /, "")).join("; ") || result.decision.reasons[0];
    updateCase(token, { status: "awaiting_documents", note: `Submitted documents still incomplete: ${still}` });
    addTranscript(token, "system", `Documents screened → still on hold (${still}). Asked for another submission.`);
  } else {
    updateCase(token, { status: "resolved", result, input: result.input ?? c.input, note: undefined });
    addTranscript(token, "system", `Documents screened → ${result.decision.decision}`);
  }
  return result;
}
