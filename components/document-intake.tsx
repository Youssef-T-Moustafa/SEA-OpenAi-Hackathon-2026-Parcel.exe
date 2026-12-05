"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, FileText, Upload, X } from "lucide-react";
import { fileToDataUrl, guessKind } from "./run-state";

type UploadDocument = { name: string; kind: string; dataUrl: string };
const KINDS = [["commercial_invoice", "Commercial invoice"], ["packing_list", "Packing list"], ["shipping_label", "Shipping label / AWB"], ["other", "Other document"]];

export function DocumentIntake({ live, onClose, onAdd }: { live: boolean; onClose: () => void; onAdd: (docs: UploadDocument[]) => void }) {
  const [docs, setDocs] = useState<UploadDocument[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const closed = useRef(false);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    closed.current = false;
    const previous = document.activeElement as HTMLElement | null;
    panel.current?.querySelector<HTMLButtonElement>('button[aria-label="Close document intake"]')?.focus();
    const keys = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); close.current(); }
      if (e.key !== "Tab") return;
      const elements = [...panel.current!.querySelectorAll<HTMLElement>('button:not(:disabled), select, input:not([hidden]), [tabindex="0"]')];
      const first = elements[0], last = elements.at(-1);
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    };
    document.addEventListener("keydown", keys);
    return () => { closed.current = true; document.removeEventListener("keydown", keys); previous?.focus(); };
  }, []);
  const prepare = async (list: FileList | null) => {
    if (!list?.length || busy) return;
    setError(null); setBusy(true);
    try {
      if (list.length + docs.length > 6) throw new Error("A shipment can contain up to six document images. Remove a file before adding more.");
      const added = await Promise.all([...list].map(async (f) => {
        if (!["image/png", "image/jpeg", "image/webp"].includes(f.type)) throw new Error("Choose PNG, JPEG or WebP images. Convert PDF pages to images before adding them.");
        if (f.name.length > 200) throw new Error("Shorten file names to 200 characters or fewer.");
        return { name: f.name, kind: guessKind(f.name), dataUrl: await fileToDataUrl(f) };
      }));
      if ([...docs, ...added].reduce((sum, d) => sum + d.dataUrl.length, 0) > 4_000_000) throw new Error("This bundle is too large. Remove a file or choose smaller images.");
      if (!closed.current) setDocs((current) => [...current, ...added]);
    } catch (e) { if (!closed.current) setError(e instanceof Error ? e.message : "Could not read this image. Try a different file."); }
    finally { if (!closed.current) setBusy(false); if (input.current) input.current.value = ""; }
  };
  return <div className="intake-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
    <div ref={panel} className="intake-dialog" role="dialog" aria-modal="true" aria-labelledby="intake-title">
      <header><span className="intake-icon"><FileText size={23} strokeWidth={1.5} /></span><div><h2 id="intake-title">Start with the documents.</h2><p>One shipment, one bundle of evidence.</p></div><button aria-label="Close document intake" onClick={onClose}><X size={19} /></button></header>
      <div className="intake-body">
        <button disabled={busy} className={`intake-drop ${dragging ? "is-dragging" : ""}`} onClick={() => input.current?.click()} onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(e) => { e.preventDefault(); setDragging(false); prepare(e.dataTransfer.files); }}><Upload size={25} strokeWidth={1.4} /><strong>{busy ? "Preparing your images…" : "Drop documents here, or browse"}</strong><span>Invoice, packing list, and shipping label</span><small>PNG, JPEG or WebP · Up to 6 files · Images resized automatically</small></button>
        <input ref={input} type="file" hidden accept="image/png,image/jpeg,image/webp" multiple onChange={(e) => prepare(e.target.files)} />
        {error && <p className="intake-error" role="alert">{error}</p>}
        {docs.length > 0 && <div className="intake-files">{docs.map((doc, i) => <div className="intake-file" key={`${doc.name}-${i}`}><img src={doc.dataUrl} alt={`Preview of ${doc.name}`} /><div><strong title={doc.name}>{doc.name}</strong><select aria-label={`Document type for ${doc.name}`} value={doc.kind} onChange={(e) => setDocs((current) => current.map((d, j) => i === j ? { ...d, kind: e.target.value } : d))}>{KINDS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div><button disabled={busy} aria-label={`Remove ${doc.name}`} onClick={() => setDocs((current) => current.filter((_, j) => j !== i))}><X size={16} /></button></div>)}</div>}
        <div className="intake-mode"><span>{live ? "LIVE MODE" : "REPLAY / DEMO"}</span><p>{live ? "Starting intake sends these documents to the configured models for extraction and screening." : "New uploads have no recorded run. Demo mode uses offline rules; switch to Live models for image extraction."}</p></div>
      </div>
      <footer><span>{docs.length} of 6 documents</span><button className="enhanced-button enhanced-secondary" onClick={onClose}>Cancel</button><button className="enhanced-button enhanced-primary" disabled={busy || !docs.length} onClick={() => onAdd(docs)}>Start document intake <ArrowRight size={15} /></button></footer>
    </div>
  </div>;
}
