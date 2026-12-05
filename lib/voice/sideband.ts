// Phone calls: after we accept the SIP call, attach to it over WebSocket to handle the agent's tool calls
// and capture the transcript. If the call ends without an answer → Telegram fallback.
import OpenAI from "openai";
import { OpenAIRealtimeWS } from "openai/realtime/ws";
import { submitAnswer } from "./agent";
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
          if (ev.name !== "submit_shipper_answer") break;
          let args: { answer?: string; identity_confirmed?: boolean } = {};
          try {
            args = JSON.parse(String(ev.arguments ?? "{}"));
          } catch {}
          const out = await submitAnswer(token, args.answer ?? "", Boolean(args.identity_confirmed));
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
  if (!c || c.status === "messaged") return;
  if (c.answered) return;
  updateCase(token, { status: c.status === "in_call" ? "call_ended" : "call_unanswered" });
  await fallbackToMessage(token, true);
}
