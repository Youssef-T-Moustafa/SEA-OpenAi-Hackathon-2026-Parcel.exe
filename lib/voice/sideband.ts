// Phone calls: after we accept the SIP call, attach to it over WebSocket to handle the agent's tool calls
// and capture the transcript. If the call ends without an answer → Telegram fallback.
import OpenAI from "openai";
import { OpenAIRealtimeWS } from "openai/realtime/ws";
import { recordResponse } from "./agent";
import { addTranscript, getCase, updateCase } from "./store";
import { fallbackToMessage } from "./outreach";

export function attachSideband(token: string, callId: string) {
  const client = new OpenAI();
  const rt = OpenAIRealtimeWS.create(client, { callID: callId });
  void rt.then((ws) => {
    ws.on("event", async (event) => {
      const ev = event as unknown as { type: string; [k: string]: unknown };
      switch (ev.type) {
        case "conversation.item.input_audio_transcription.completed":
          addTranscript(token, "shipper", String(ev.transcript ?? ""));
          break;
        case "response.output_audio_transcript.done":
          addTranscript(token, "agent", String(ev.transcript ?? ""));
          break;
        case "response.function_call_arguments.done": {
          if (ev.name !== "record_shipper_response") break;
          let args: { summary?: string; will_resubmit_documents?: boolean; identity_confirmed?: boolean } = {};
          try {
            args = JSON.parse(String(ev.arguments ?? "{}"));
          } catch {}
          const out = recordResponse(token, args.summary ?? "", Boolean(args.will_resubmit_documents), Boolean(args.identity_confirmed));
          ws.send({ type: "conversation.item.create", item: { type: "function_call_output", call_id: String(ev.call_id), output: out } });
          ws.send({ type: "response.create" });
          break;
        }
      }
    });
    ws.socket.on("close", () => onCallEnded(token));
    // The agent opens the conversation.
    if (ws.socket.readyState === ws.socket.OPEN) ws.send({ type: "response.create" });
    else ws.socket.once("open", () => ws.send({ type: "response.create" }));
  }).catch((e) => addTranscript(token, "system", `Sideband error: ${e instanceof Error ? e.message : String(e)}`));
}

export async function onCallEnded(token: string) {
  const c = getCase(token);
  if (!c || c.status === "messaged" || c.status === "resolved") return;
  if (c.status === "awaiting_documents") {
    // Shipper talked to the agent: send the upload link we promised on the call.
    await fallbackToMessage(token, "discussed");
    return;
  }
  updateCase(token, { status: c.status === "in_call" ? "call_ended" : "call_unanswered" });
  await fallbackToMessage(token, "unanswered");
}
