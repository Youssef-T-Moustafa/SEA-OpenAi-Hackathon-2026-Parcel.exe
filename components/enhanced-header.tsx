"use client";
import { ArrowUpRight, Box, Pause, Phone, Play, Radio, RotateCcw, Upload } from "lucide-react";
import type { useEngine } from "./engine";

export function EnhancedHeader({ eng, view, onView, onUpload, loading }: {
  eng: ReturnType<typeof useEngine>; view: "ops" | "log"; onView: (view: "ops" | "log") => void; onUpload: () => void; loading: boolean;
}) {
  const working = eng.ships.filter((s) => s.run.status === "running").length;
  const complete = eng.ships.length > 0 && eng.remaining === 0 && eng.ships.every((s) => s.run.status === "done" || s.run.status === "error");
  const state = working ? `${working} screening` : complete ? "Intake complete" : eng.running ? "Receiving shipments" : eng.ships.length ? "Intake paused" : "Ready for intake";
  return <>
    <header className="enhanced-topbar">
      <div className="enhanced-brand"><span><Box size={22} strokeWidth={1.6} /></span><strong>parcel<span>.exe</span></strong></div>
      <nav aria-label="Workspace"><button aria-pressed={view === "ops"} onClick={() => onView("ops")}>Operations</button><button aria-pressed={view === "log"} onClick={() => onView("log")}>Work log</button></nav>
      <div className="enhanced-workspace"><span>MY <span>/ Import operations</span></span><a href="/classic" target="_blank" rel="noreferrer">Classic view <ArrowUpRight size={13} /></a></div>
    </header>
    <div className="enhanced-commandbar">
      <div className="enhanced-heading"><h1>{view === "ops" ? "Operations" : "Work log"}</h1><span className={`enhanced-engine-state ${working ? "is-working" : ""}`}><i />{state}</span><p>{view === "ops" ? "Your shipments, from paperwork to decision." : "The evidence, model usage, and timing behind each decision."}</p></div>
      <div className="enhanced-controls">
        <button className="enhanced-voice" aria-label={`Voice outreach ${eng.voice ? "on" : "off"}`} aria-pressed={eng.voice} onClick={() => eng.setVoice(!eng.voice)} title="Enable automatic shipper calls on a confident hold"><Phone size={14} /><span>Voice outreach</span><b>{eng.voice ? "On" : "Off"}</b></button>
        <div className="enhanced-mode" role="group" aria-label="Execution mode"><button aria-pressed={!eng.live} onClick={() => eng.setLive(false)}><RotateCcw size={13} />Replay</button><button aria-pressed={eng.live} onClick={() => eng.setLive(true)}><Radio size={13} />Live models</button></div>
        <button className="enhanced-button enhanced-secondary" onClick={onUpload}><Upload size={14} />Documents</button>
        <button className="enhanced-button enhanced-primary" disabled={loading || !eng.ships.length && !eng.remaining} onClick={() => complete ? eng.reset() : eng.setRunning(!eng.running)}>{complete ? <RotateCcw size={14} /> : eng.running ? <Pause size={14} /> : <Play size={14} />}{complete ? "Reset session" : eng.running ? "Pause intake" : eng.ships.length ? "Resume intake" : "Start intake"}</button>
        {!complete && <button className="enhanced-reset" aria-label="Reset session" title="Reset session" onClick={eng.reset}><RotateCcw size={16} /></button>}
      </div>
    </div>
  </>;
}
