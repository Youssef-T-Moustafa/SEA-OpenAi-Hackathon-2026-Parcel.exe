"use client";
// Shipper-facing link (opened from Telegram): browser microphone ↔ OpenAI realtime voice agent over WebRTC.
// The agent only records what the shipper says (/api/voice/record); the shipment is re-screened ONLY from the
// corrected official documents uploaded here (/api/voice/documents). ?answer=1 = opened from the call invite.
// UI: Yasith (voice orb, transcript bubbles, mute/timer). Logic: record tool, call mode, document upload.
import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { CheckCircle2, FileUp, Loader2, Mic, MicOff, Package, Phone, PhoneOff, ShieldCheck, AlertCircle } from "lucide-react";

type CaseView = {
  awb: string;
  status: string;
  brief: { reasons: string[]; actions: string[]; questions: { text: string }[]; goods: string; lane: string };
  result: { decision: string; hs: string } | null;
  hasDemoDocs?: boolean;
  error?: string;
};

type Line = { role: "agent" | "shipper"; text: string };
type Rescreen = { decision: string; hs: string; reasons: string[]; requiredActions: string[] };

const fmtAwb = (a: string) => (a?.length === 10 ? `${a.slice(0, 2)} ${a.slice(2, 6)} ${a.slice(6)}` : a);

const KIND_GUESS = (n: string) =>
  /invoice/i.test(n) ? "commercial_invoice" : /pack/i.test(n) ? "packing_list" : /label|awb|waybill/i.test(n) ? "shipping_label" : /danger|dg|un3480|msds/i.test(n) ? "dangerous_goods_declaration" : /permit|cert|notif/i.test(n) ? "permit_or_certificate" : undefined;

async function toDataUrl(f: File, max = 1600): Promise<string> {
  const bmp = await createImageBitmap(f);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const cv = document.createElement("canvas");
  cv.width = Math.round(bmp.width * k);
  cv.height = Math.round(bmp.height * k);
  const ctx = cv.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.drawImage(bmp, 0, 0, cv.width, cv.height);
  return cv.toDataURL("image/jpeg", 0.85);
}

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
  const [isCall, setIsCall] = useState(false);
  const [upload, setUpload] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [uploadErr, setUploadErr] = useState("");
  const [rescreen, setRescreen] = useState<Rescreen | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);
  const hangupAfterSpeech = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  /** Tell the live agent something (e.g. the document result) and have it respond. */
  function tellAgent(text: string) {
    const dc = dcRef.current;
    if (!dc || dc.readyState !== "open") return false;
    dc.send(JSON.stringify({ type: "conversation.item.create", item: { type: "message", role: "system", content: [{ type: "input_text", text }] } }));
    dc.send(JSON.stringify({ type: "response.create" }));
    return true;
  }

  const [uploadFirst, setUploadFirst] = useState(false);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setIsCall(q.get("answer") === "1");
    if (q.get("upload") === "1") {
      setUploadFirst(true);
      fetch("/api/voice/opened", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, mode: "upload" }) }).catch(() => {});
    }
  }, [token]);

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
      dcRef.current = dc;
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
        if (ev.type === "output_audio_buffer.stopped" || ev.type === "output_audio_buffer.cleared") {
          setSpeaker((s) => (s === "agent" ? null : s));
          // Correct documents were confirmed and the agent said goodbye: hang up.
          if (hangupAfterSpeech.current) {
            hangupAfterSpeech.current = false;
            setTimeout(end, 600);
          }
        }
        if (ev.type === "conversation.item.input_audio_transcription.completed") log("shipper", ev.transcript ?? "");
        if (ev.type === "response.output_audio_transcript.done") log("agent", ev.transcript ?? "");
        // The agent records what the shipper said. It does NOT re-screen: only corrected documents can.
        if (ev.type === "response.function_call_arguments.done" && ev.name === "record_shipper_response") {
          let args: { summary?: string; will_resubmit_documents?: boolean; identity_confirmed?: boolean } = {};
          try {
            args = JSON.parse(ev.arguments ?? "{}");
          } catch {}
          const r = await fetch("/api/voice/record", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, ...args }) }).then((x) => x.json());
          setOutcome("Noted. Please upload the corrected documents below. We screen them before submission to customs.");
          dc.send(JSON.stringify({ type: "conversation.item.create", item: { type: "function_call_output", call_id: ev.call_id, output: r.output ?? "Recorded." } }));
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
    // Call over: the hold notice with this link follows by message (as the agent said).
    fetch("/api/voice/transcript", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, ended: true }) }).catch(() => {});
  }

  function toggleMute() {
    const next = !muted;
    micStream.current?.getAudioTracks().forEach((t) => (t.enabled = !next));
    setMuted(next);
  }

  async function submitDocs(body: Record<string, unknown>) {
    setUpload("sending");
    try {
      const r = await fetch("/api/voice/documents", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, ...body }) }).then((x) => x.json());
      if (r.error) throw new Error(r.error);
      setRescreen(r);
      const ok = r.decision === "CLEAR_FAST";
      // Correct documents → done. Incorrect → show what's still missing and allow another submission.
      setUpload(ok ? "done" : "idle");
      if (stateRef.current === "live") {
        if (ok) {
          hangupAfterSpeech.current = true;
          tellAgent(
            `The corrected documents were received and screened: CLEARED${r.hs ? `, HS ${r.hs}` : ""}. Tell the shipper in one short sentence that the shipment is cleared and ready for submission to customs, thank them, and say goodbye.`,
          );
          setTimeout(() => stateRef.current === "live" && end(), 15000); // fallback hang-up
        } else {
          const still = (r.requiredActions ?? []).join("; ") || "the documents are still incomplete";
          tellAgent(`The uploaded documents were screened but are NOT acceptable yet. Still needed: ${still}. Tell the shipper briefly what is still missing and ask them to upload the correct documents again on this page.`);
        }
      }
    } catch (e) {
      setUploadErr(e instanceof Error ? e.message : String(e));
      setUpload("error");
    }
  }

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    const documents = await Promise.all([...files].slice(0, 6).map(async (f) => ({ name: f.name, kind: KIND_GUESS(f.name), dataUrl: await toDataUrl(f) })));
    submitDocs({ documents });
  }

  const asks = c ? [...c.brief.actions, ...c.brief.questions.map((q) => q.text)] : [];
  const elapsed = startedAt ? Math.max(0, Math.floor((now - startedAt) / 1000)) : 0;
  const clock = `${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, "0")}`;
  const cleared = rescreen?.decision === "CLEAR_FAST";
  const statusText =
    state === "connecting" ? "Connecting to the agent…" :
    state === "live" ? (muted ? "You are muted" : speaker === "agent" ? "Agent is speaking" : speaker === "shipper" ? "Listening to you…" : "Speak naturally, the agent is listening") :
    state === "ended" ? "Conversation ended" : isCall ? "Incoming call · tap to answer" : "Tap to start a voice conversation";

  const uploadCard = c && !c.error ? (
    <>
      {/* Corrected documents → re-screen (official documents only) */}
            <section className="rounded-2xl bg-surface p-4 shadow-xl shadow-black/10">
              <div className="flex items-center gap-2">
                <FileUp className="size-4 text-accent" />
                <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Upload corrected documents</div>
              </div>
              <p className="mt-1.5 text-[12.5px] leading-snug text-ink-2">
                Official documents only. We screen them first for any remaining issues <b>before submission to customs</b>, so your shipment isn&apos;t held again.
              </p>
              {upload === "done" && rescreen ? (
                <div className={`slide-up mt-3 rounded-xl p-3 text-[13.5px] ${cleared ? "bg-clear-soft text-clear" : rescreen.decision === "HOLD" ? "bg-hold-soft text-hold" : "bg-escalate-soft text-escalate"}`}>
                  <div className="flex items-center gap-2 font-semibold">
                    {cleared ? <CheckCircle2 className="size-4" /> : <AlertCircle className="size-4" />}
                    {cleared ? "Cleared: ready for submission to customs" : rescreen.decision === "HOLD" ? "Still on hold" : "Referred to a customs officer"}
                  </div>
                  {rescreen.decision === "HOLD" && rescreen.requiredActions.length > 0 && <div className="mt-1 text-ink">Still needed: {rescreen.requiredActions.join("; ")}</div>}
                  {rescreen.hs && <div className="mt-1 font-mono text-[11.5px] text-ink-2">HS {rescreen.hs.slice(0, 4)}.{rescreen.hs.slice(4)}</div>}
                </div>
              ) : upload === "sending" ? (
                <div className="mt-3 flex items-center gap-2 text-[13px] text-accent">
                  <Loader2 className="size-4 animate-spin" /> Reading your documents and screening them…
                </div>
              ) : (
                <div className="mt-3 flex flex-col gap-2">
                  {rescreen && rescreen.decision !== "CLEAR_FAST" && (
                    <div className="slide-up rounded-xl bg-hold-soft p-3 text-[13px] text-hold">
                      <div className="flex items-center gap-2 font-semibold">
                        <AlertCircle className="size-4" /> Documents not accepted yet. Please submit again.
                      </div>
                      {rescreen.requiredActions.length > 0 && <div className="mt-1 text-ink">Still needed: {rescreen.requiredActions.join("; ")}</div>}
                    </div>
                  )}
                  <label className="cursor-pointer rounded-xl border border-dashed border-line-strong py-3 text-center text-[14px] font-semibold text-ink hover:bg-sunken">
                    {rescreen && rescreen.decision !== "CLEAR_FAST" ? "Upload corrected documents again" : "Choose photos or scans"}
                    <input type="file" accept="image/png,image/jpeg,image/webp" multiple hidden onChange={(e) => onFiles(e.target.files)} />
                  </label>
                  {c.hasDemoDocs && (
                    <button onClick={() => submitDocs({ demo: true })} className="rounded-xl bg-ink py-2.5 text-[13px] font-semibold text-white">
                      Use demo corrected documents
                    </button>
                  )}
                  <p className="text-[11.5px] text-muted">If documents are still pending, we&apos;ll remind you again in 4 hours.</p>
                </div>
              )}
              {upload === "error" && <div className="mt-2 text-[12px] text-escalate">{uploadErr}</div>}
            </section>
    </>
  ) : null;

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
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${cleared ? "bg-clear-soft text-clear" : "bg-hold-soft text-hold"}`}>
                  {cleared ? "Cleared" : "On hold"}
                </span>
              </div>
              <div className="mt-3 flex items-center gap-2 border-t border-line pt-3 font-mono text-[12px] text-muted">
                <span>{c.brief.lane}</span>
              </div>
              {asks.length > 0 && !cleared && (
                <div className="mt-3 rounded-xl bg-sunken p-3">
                  <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Required documents</div>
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

            {uploadFirst && uploadCard}

            {/* Voice panel */}
            <section className="flex flex-col rounded-2xl bg-surface shadow-xl shadow-black/10">
              <div className="flex flex-col items-center gap-3 px-4 pt-6 pb-4">
                <button
                  onClick={state === "idle" || state === "error" ? start : undefined}
                  disabled={state === "connecting" || state === "ended"}
                  aria-label={state === "idle" ? (isCall ? "Answer the call" : "Start talking to the agent") : statusText}
                  className={`orb relative grid size-24 place-items-center rounded-full text-white transition-all duration-300 ${
                    state === "live" ? (speaker === "agent" ? "orb-agent bg-accent scale-105" : speaker === "shipper" ? "orb-user bg-clear scale-105" : "bg-accent") :
                    state === "ended" ? "bg-faint" : state === "connecting" ? "bg-accent/70" : isCall ? "orb-user cursor-pointer bg-clear hover:scale-105" : "orb-idle cursor-pointer bg-accent hover:scale-105"
                  }`}
                >
                  {state === "connecting" ? <Loader2 className="size-9 animate-spin" /> : state === "ended" ? <CheckCircle2 className="size-9" /> : muted ? <MicOff className="size-9" /> : isCall && state === "idle" ? <Phone className="size-9" /> : <Mic className="size-9" />}
                </button>
                <div className="text-center">
                  <div className="text-[15px] font-semibold">{state === "idle" ? (isCall ? "Incoming call · Customs desk" : "Call us") : statusText}</div>
                  {state === "idle" && <div className="mt-0.5 text-[12.5px] text-muted">{isCall ? "Tap to answer. Your browser will ask for the microphone." : "Takes about a minute. Your browser will ask for the microphone."}</div>}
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
                      <div className="slide-up mt-1 flex items-start gap-2 rounded-xl border border-line bg-surface p-2.5 text-[13px] text-ink-2">
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-accent" />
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
                    <div className="p-3 text-center text-[12.5px] text-muted">Call ended. Upload the corrected documents below.</div>
                  )}
                </>
              )}
            </section>

            {!uploadFirst && uploadCard}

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
