"use client";
// Shipper-facing talk link (opened from the Telegram message): browser microphone ↔ OpenAI realtime voice agent
// over WebRTC. The agent's tool call is relayed to /api/voice/answer, which re-screens the shipment.
import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { CheckCircle2, Loader2, Mic, MicOff, Package, PhoneOff, ShieldCheck, AlertCircle } from "lucide-react";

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
  const micStream = useRef<MediaStream | null>(null);
  const scroller = useRef<HTMLDivElement | null>(null);
  const [speaker, setSpeaker] = useState<"agent" | "shipper" | null>(null);
  const [muted, setMuted] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (state !== "live") return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [state]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [lines, outcome]);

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
      micStream.current = mic;
      mic.getTracks().forEach((t) => peer.addTrack(t, mic));
      const dc = peer.createDataChannel("oai-events");
      dc.onopen = () => {
        setState("live");
        setStartedAt(Date.now());
        dc.send(JSON.stringify({ type: "response.create" })); // agent greets first
      };
      dc.onmessage = async (m) => {
        const ev = JSON.parse(m.data);
        // Who is talking (drives the orb animation).
        if (ev.type === "input_audio_buffer.speech_started") setSpeaker("shipper");
        if (ev.type === "input_audio_buffer.speech_stopped") setSpeaker((s) => (s === "shipper" ? null : s));
        if (ev.type === "output_audio_buffer.started") setSpeaker("agent");
        if (ev.type === "output_audio_buffer.stopped" || ev.type === "output_audio_buffer.cleared") setSpeaker((s) => (s === "agent" ? null : s));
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
    setSpeaker(null);
    setState("ended");
  }

  function toggleMute() {
    const next = !muted;
    micStream.current?.getAudioTracks().forEach((t) => (t.enabled = !next));
    setMuted(next);
  }

  const asks = c ? [...c.brief.actions, ...c.brief.questions.map((q) => q.text)] : [];
  const elapsed = startedAt ? Math.max(0, Math.floor((now - startedAt) / 1000)) : 0;
  const clock = `${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, "0")}`;
  const resolved = Boolean(outcome && !outcome.startsWith("Re-screening"));
  const statusText =
    state === "connecting" ? "Connecting to the agent…" :
    state === "live" ? (muted ? "You are muted" : speaker === "agent" ? "Agent is speaking" : speaker === "shipper" ? "Listening to you…" : "Speak naturally, the agent is listening") :
    state === "ended" ? "Conversation ended" : "Tap to start a voice conversation";

  return (
    <main className="min-h-screen bg-gradient-to-b from-bar via-bar-2 to-bg">
      <div className="mx-auto flex min-h-screen max-w-md flex-col">
        {/* Header */}
        <header className="flex items-center gap-3 px-5 pt-5 pb-4 text-white">
          <div className="grid size-9 place-items-center rounded-lg bg-accent font-mono text-[13px] font-bold shadow-lg shadow-accent/30">PX</div>
          <div className="flex-1 leading-tight">
            <div className="text-[15px] font-semibold">Customs pre-clearance desk</div>
            <div className="flex items-center gap-1 text-[12px] text-white/60">
              <ShieldCheck className="size-3.5" /> Parcel.exe · secure link
            </div>
          </div>
          {state === "live" && <div className="rounded-full bg-white/10 px-2.5 py-1 font-mono text-[12px] tabular text-white/80">{clock}</div>}
        </header>

        {!c ? (
          <div className="m-4 flex items-center gap-2 rounded-2xl bg-surface p-6 text-[14px] text-muted shadow-xl">
            {err ? <AlertCircle className="size-4 text-escalate" /> : <Loader2 className="size-4 animate-spin" />}
            {err || "Loading your shipment…"}
          </div>
        ) : c.error ? (
          <div className="m-4 flex items-center gap-2 rounded-2xl bg-surface p-6 text-[14px] text-escalate shadow-xl">
            <AlertCircle className="size-4" /> {c.error}
          </div>
        ) : (
          <div className="flex flex-1 flex-col gap-3 px-4 pb-5">
            {/* Shipment card */}
            <section className="rounded-2xl bg-surface p-4 shadow-xl shadow-black/10">
              <div className="flex items-start gap-3">
                <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                  <Package className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Shipment</div>
                  <div className="font-mono text-[17px] font-semibold tabular">AWB {fmtAwb(c.awb)}</div>
                  <div className="truncate text-[13px] text-ink-2">{c.brief.goods}</div>
                </div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${resolved ? "bg-clear-soft text-clear" : "bg-hold-soft text-hold"}`}>
                  {resolved ? "Updated" : "On hold"}
                </span>
              </div>
              <div className="mt-3 flex items-center gap-2 border-t border-line pt-3 font-mono text-[12px] text-muted">
                <span>{c.brief.lane}</span>
              </div>
              {asks.length > 0 && (
                <div className="mt-3 rounded-xl bg-sunken p-3">
                  <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">What we need from you</div>
                  <ul className="space-y-1.5">
                    {asks.map((a, i) => (
                      <li key={i} className="flex gap-2 text-[13.5px] leading-snug text-ink">
                        <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-hold-soft font-mono text-[10px] font-bold text-hold">{i + 1}</span>
                        {a}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            {/* Voice panel */}
            <section className="flex flex-1 flex-col rounded-2xl bg-surface shadow-xl shadow-black/10">
              <div className="flex flex-col items-center gap-3 px-4 pt-6 pb-4">
                <button
                  onClick={state === "idle" || state === "error" ? start : undefined}
                  disabled={state === "connecting" || state === "ended"}
                  aria-label={state === "idle" ? "Start talking to the agent" : statusText}
                  className={`orb relative grid size-24 place-items-center rounded-full text-white transition-all duration-300 ${
                    state === "live" ? (speaker === "agent" ? "orb-agent bg-accent scale-105" : speaker === "shipper" ? "orb-user bg-clear scale-105" : "bg-accent") :
                    state === "ended" ? "bg-faint" : state === "connecting" ? "bg-accent/70" : "orb-idle cursor-pointer bg-accent hover:scale-105"
                  }`}
                >
                  {state === "connecting" ? <Loader2 className="size-9 animate-spin" /> : state === "ended" ? <CheckCircle2 className="size-9" /> : muted ? <MicOff className="size-9" /> : <Mic className="size-9" />}
                </button>
                <div className="text-center">
                  <div className="text-[15px] font-semibold">{state === "idle" ? "Talk to our agent" : statusText}</div>
                  {state === "idle" && <div className="mt-0.5 text-[12.5px] text-muted">Takes about a minute. Your browser will ask for the microphone.</div>}
                </div>
                {state === "error" && (
                  <div className="flex w-full items-start gap-2 rounded-xl bg-escalate-soft p-3 text-[13px] text-escalate">
                    <AlertCircle className="mt-0.5 size-4 shrink-0" /> <span>{err} · tap the mic to retry</span>
                  </div>
                )}
              </div>

              {(state === "live" || state === "ended") && (
                <>
                  <div ref={scroller} className="mx-3 flex max-h-[42vh] min-h-32 flex-1 flex-col gap-2 overflow-y-auto rounded-xl bg-sunken p-3">
                    {lines.length === 0 && <div className="m-auto text-[12.5px] text-faint">The transcript will appear here</div>}
                    {lines.map((l, i) => (
                      <div key={i} className={`slide-up flex max-w-[85%] flex-col ${l.role === "agent" ? "items-start" : "ml-auto items-end"}`}>
                        <span className="mb-0.5 px-1 text-[10.5px] font-semibold uppercase tracking-[0.05em] text-faint">{l.role === "agent" ? "Agent" : "You"}</span>
                        <div className={`rounded-2xl px-3 py-2 text-[14px] leading-snug ${l.role === "agent" ? "rounded-tl-sm bg-surface text-ink shadow-sm" : "rounded-tr-sm bg-accent text-white"}`}>
                          {l.text}
                        </div>
                      </div>
                    ))}
                    {outcome && (
                      <div className={`slide-up mt-1 flex items-start gap-2 rounded-xl border p-2.5 text-[13px] ${resolved ? "border-clear/30 bg-clear-soft text-clear" : "border-line bg-surface text-ink-2"}`}>
                        {resolved ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" /> : <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin" />}
                        <span>{outcome}</span>
                      </div>
                    )}
                  </div>

                  {state === "live" ? (
                    <div className="flex gap-2 p-3">
                      <button onClick={toggleMute} className={`flex flex-1 items-center justify-center gap-2 rounded-xl border py-3 text-[14px] font-semibold transition-colors ${muted ? "border-hold/30 bg-hold-soft text-hold" : "border-line bg-surface text-ink hover:bg-sunken"}`}>
                        {muted ? <MicOff className="size-4" /> : <Mic className="size-4" />} {muted ? "Unmute" : "Mute"}
                      </button>
                      <button onClick={end} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-escalate py-3 text-[14px] font-semibold text-white hover:opacity-90">
                        <PhoneOff className="size-4" /> End
                      </button>
                    </div>
                  ) : (
                    <div className="p-3 text-center text-[12.5px] text-muted">Thanks, you can close this page.</div>
                  )}
                </>
              )}
            </section>

            <audio ref={audio} autoPlay />
            <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-muted">
              <ShieldCheck className="size-3.5" /> AI agent. We will never ask for payment or passwords.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
