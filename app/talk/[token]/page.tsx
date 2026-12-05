"use client";
// Shipper-facing talk link (opened from the Telegram message): browser microphone ↔ OpenAI realtime voice agent
// over WebRTC. The agent's tool call is relayed to /api/voice/answer, which re-screens the shipment.
import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";

type CaseView = {
  awb: string;
  status: string;
  brief: { reasons: string[]; actions: string[]; questions: { text: string }[]; goods: string; lane: string };
  result: { decision: string; hs: string } | null;
  error?: string;
};

type Line = { role: "agent" | "shipper"; text: string };

const fmtAwb = (a: string) => (a?.length === 10 ? `${a.slice(0, 2)} ${a.slice(2, 6)} ${a.slice(6)}` : a);

export default function TalkPage() {
  const { token } = useParams<{ token: string }>();
  const [c, setC] = useState<CaseView | null>(null);
  const [state, setState] = useState<"idle" | "connecting" | "live" | "ended" | "error">("idle");
  const [err, setErr] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [outcome, setOutcome] = useState<string | null>(null);
  const pc = useRef<RTCPeerConnection | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    fetch(`/api/voice/case?token=${token}`)
      .then((r) => r.json())
      .then(setC)
      .catch(() => setErr("Could not load this link."));
  }, [token]);

  const log = (role: Line["role"], text: string) => {
    if (!text.trim()) return;
    setLines((l) => [...l, { role, text }]);
    fetch("/api/voice/transcript", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, role, text }) }).catch(() => {});
  };

  async function start() {
    setState("connecting");
    try {
      const s = await fetch("/api/voice/session", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token }) }).then((r) => r.json());
      if (!s.clientSecret) throw new Error(s.error ?? "Session failed");
      const peer = new RTCPeerConnection();
      pc.current = peer;
      peer.ontrack = (e) => {
        if (audio.current) audio.current.srcObject = e.streams[0];
      };
      const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
      mic.getTracks().forEach((t) => peer.addTrack(t, mic));
      const dc = peer.createDataChannel("oai-events");
      dc.onopen = () => {
        setState("live");
        dc.send(JSON.stringify({ type: "response.create" })); // agent greets first
      };
      dc.onmessage = async (m) => {
        const ev = JSON.parse(m.data);
        if (ev.type === "conversation.item.input_audio_transcription.completed") log("shipper", ev.transcript ?? "");
        if (ev.type === "response.output_audio_transcript.done") log("agent", ev.transcript ?? "");
        if (ev.type === "response.function_call_arguments.done" && ev.name === "submit_shipper_answer") {
          let args: { answer?: string; identity_confirmed?: boolean } = {};
          try {
            args = JSON.parse(ev.arguments ?? "{}");
          } catch {}
          setOutcome("Re-screening your shipment…");
          const r = await fetch("/api/voice/answer", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ token, answer: args.answer ?? "", identity_confirmed: Boolean(args.identity_confirmed) }),
          }).then((x) => x.json());
          setOutcome(r.output ?? "Submitted.");
          dc.send(JSON.stringify({ type: "conversation.item.create", item: { type: "function_call_output", call_id: ev.call_id, output: r.output ?? "Submitted." } }));
          dc.send(JSON.stringify({ type: "response.create" }));
        }
      };
      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);
      const ans = await fetch("https://api.openai.com/v1/realtime/calls", {
        method: "POST",
        body: offer.sdp,
        headers: { authorization: `Bearer ${s.clientSecret}`, "content-type": "application/sdp" },
      });
      if (!ans.ok) throw new Error(`Voice connection failed (${ans.status})`);
      await peer.setRemoteDescription({ type: "answer", sdp: await ans.text() });
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
      setState("error");
    }
  }

  function end() {
    pc.current?.getSenders().forEach((s) => s.track?.stop());
    pc.current?.close();
    setState("ended");
  }

  const asks = c ? [...c.brief.actions, ...c.brief.questions.map((q) => q.text)] : [];
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col bg-surface">
      <header className="flex items-center gap-2 bg-bar px-4 py-3 text-white">
        <div className="grid size-7 place-items-center rounded-sm bg-accent font-mono text-[12px] font-bold">PX</div>
        <div className="leading-tight">
          <div className="text-[13px] font-semibold">Customs pre-clearance desk</div>
          <div className="text-[11px] text-white/60">Parcel.exe · secure link</div>
        </div>
      </header>

      {!c ? (
        <div className="p-6 text-[14px] text-muted">{err || "Loading…"}</div>
      ) : c.error ? (
        <div className="p-6 text-[14px] text-escalate">{c.error}</div>
      ) : (
        <div className="flex flex-1 flex-col gap-4 p-4">
          <div className="rounded-md border border-line p-3">
            <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">Shipment</div>
            <div className="font-mono text-[18px] font-semibold">AWB {fmtAwb(c.awb)}</div>
            <div className="text-[13px] text-ink-2">
              {c.brief.goods} · <span className="font-mono">{c.brief.lane}</span>
            </div>
            <div className="mt-2 inline-block rounded-sm bg-hold-soft px-1.5 py-0.5 text-[11px] font-semibold text-hold">ON HOLD · information needed</div>
          </div>

          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">What we need</div>
            <ul className="mt-1 space-y-1 text-[14px]">
              {asks.map((a, i) => (
                <li key={i}>– {a}</li>
              ))}
            </ul>
          </div>

          {state === "idle" && (
            <button onClick={start} className="mt-auto rounded-md bg-accent py-4 text-[16px] font-semibold text-white">
              🎙 Talk to our agent
            </button>
          )}
          {state === "connecting" && <div className="mt-auto py-4 text-center text-[14px] text-muted">Connecting…</div>}
          {(state === "live" || state === "ended") && (
            <div className="flex min-h-0 flex-1 flex-col gap-2">
              <div className="flex items-center gap-2 text-[12px] font-semibold">
                <span className={`size-2 rounded-full ${state === "live" ? "blink bg-clear" : "bg-faint"}`} />
                {state === "live" ? "Connected: speak naturally" : "Conversation ended"}
              </div>
              <div className="flex-1 space-y-2 overflow-y-auto rounded-md bg-sunken p-3">
                {lines.map((l, i) => (
                  <div key={i} className={`max-w-[85%] rounded-md px-2.5 py-1.5 text-[13.5px] ${l.role === "agent" ? "bg-surface" : "ml-auto bg-accent text-white"}`}>
                    {l.text}
                  </div>
                ))}
              </div>
              {outcome && <div className="rounded-md border border-line p-2.5 text-[13px]">{outcome}</div>}
              {state === "live" && (
                <button onClick={end} className="rounded-md bg-escalate py-3 text-[15px] font-semibold text-white">
                  End conversation
                </button>
              )}
            </div>
          )}
          {state === "error" && <div className="text-[13px] text-escalate">{err}</div>}
          <audio ref={audio} autoPlay />
          <p className="text-[11px] text-faint">AI agent. We will never ask for payment or passwords. Demo with synthetic shipments.</p>
        </div>
      )}
    </main>
  );
}
