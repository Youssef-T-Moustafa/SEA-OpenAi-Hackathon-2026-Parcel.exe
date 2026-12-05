// The shipper-outreach voice agent: one brief for both the phone call (Twilio → SIP) and the talk link (WebRTC).
import { runPipeline } from "../pipeline";
import { ShipmentInputSchema } from "../schemas";
import { addTranscript, getCase, updateCase, type ContactCase } from "./store";

export const VOICE_MODEL = process.env.MODEL_VOICE || "gpt-realtime";
export const VOICE = process.env.VOICE_NAME || "marin";
/** Max time the agent waits for the re-screen before confirming receipt instead. */
const VOICE_WAIT_MS = 12_000;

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
3. Ask for the missing or corrected information, one item at a time.
4. As soon as you have the answers, say "One moment, I'm updating your shipment now." and then call submit_shipper_answer with everything they told you, verbatim where possible.
5. Read back the outcome the tool returns, in one sentence. If documents must still be re-sent (e.g. a corrected invoice), tell them how: reply to our message or upload in their portal.
6. Never promise clearance yourself. Never ask for payment, passwords or card details. If they ask something you cannot answer, say a specialist will follow up.
7. Keep the whole conversation under two minutes, then thank them and say goodbye.`;
}

export const TOOLS = [
  {
    type: "function" as const,
    name: "submit_shipper_answer",
    description: "Submit the shipper's answers (missing/corrected information) so the shipment is re-screened. Returns the new outcome to read back.",
    parameters: {
      type: "object",
      properties: {
        answer: { type: "string", description: "Everything the shipper said that answers our questions, verbatim where possible." },
        identity_confirmed: { type: "boolean", description: "Whether the person confirmed they represent the shipper." },
      },
      required: ["answer", "identity_confirmed"],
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

/** Tool handler shared by phone (server sideband) and link (browser posts here). Re-screens with the real pipeline. */
export async function submitAnswer(token: string, answer: string, identityConfirmed: boolean): Promise<string> {
  const c = getCase(token);
  if (!c) return "Error: case not found.";
  addTranscript(token, "system", `Answer submitted${identityConfirmed ? "" : " (identity NOT confirmed)"}: ${answer}`);
  if (!identityConfirmed) {
    updateCase(token, { note: "Identity not confirmed; answer not applied" });
    return "Do not apply: identity was not confirmed. Politely say a specialist will follow up by message.";
  }
  updateCase(token, { status: "rescreening", answered: true });
  const qid = c.brief.questions[0]?.id ?? "shipper_answer";
  const input = ShipmentInputSchema.parse({ ...c.input, round: (c.input.round ?? 0) + 1, clarifications: { ...(c.input.clarifications ?? {}), [qid]: answer } });
  const rescreen = runPipeline(input).then((result) => {
    updateCase(token, { status: "resolved", result, input });
    addTranscript(token, "system", `Re-screened → ${result.decision.decision}`);
    return result;
  });
  // Don't keep the shipper waiting in silence: read back the outcome if it's ready quickly, otherwise confirm receipt.
  const result = await Promise.race([rescreen, new Promise<null>((r) => setTimeout(() => r(null), VOICE_WAIT_MS))]);
  if (!result) {
    rescreen.catch((e) => updateCase(token, { status: "failed", note: `Re-screen failed: ${e instanceof Error ? e.message : e}` }));
    return "Answer recorded. Re-screening is still running: tell the shipper their information has been received and they will get a confirmation message shortly.";
  }
  const d = result.decision;
  const outcome =
    d.decision === "CLEAR_FAST"
      ? "CLEARED: the shipment can now clear customs without further action."
      : d.decision === "HOLD"
        ? `STILL ON HOLD. Still needed: ${d.requiredActions.map((a) => a.replace(/^(Provide|Answer): /, "")).join("; ") || "corrected documents"}.`
        : "REFERRED to a customs officer for review; they will contact the shipper if needed.";
  return `Re-screen result: ${outcome} HS code ${result.classification.hs.code6 || "not yet determined"}.`;
}
