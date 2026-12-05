// In-memory store of shipper-contact cases (one per HOLD shipment we reach out about).
// Lives in the Node process (fine for the demo running locally behind a tunnel); listeners feed /api/voice/events.
import { randomBytes } from "node:crypto";
import type { PipelineResult, ShipmentInput } from "../schemas";

export type ContactStatus =
  | "created"
  | "calling" // Twilio dialling
  | "in_call" // agent talking to shipper on the phone
  | "call_unanswered" // no answer / busy / failed
  | "call_ended" // hung up before giving the info
  | "messaged" // Telegram fallback sent
  | "link_opened" // shipper opened the talk link
  | "talking" // agent talking to shipper in the browser
  | "rescreening"
  | "resolved" // answer received and re-screened
  | "failed";

export type TranscriptLine = { role: "agent" | "shipper" | "system"; text: string; at: number };

export type ContactCase = {
  token: string;
  awb: string;
  input: ShipmentInput;
  brief: {
    decision: string;
    reasons: string[];
    actions: string[];
    questions: { id: string; text: string }[];
    goods: string;
    shipperName?: string;
    lane: string;
    /** The Explainer's drafted message to the shipper. */
    customerMessage: string;
  };
  status: ContactStatus;
  channel?: "phone" | "telegram" | "link";
  transcript: TranscriptLine[];
  result?: PipelineResult;
  answered: boolean;
  twilioCallSid?: string;
  openaiCallId?: string;
  createdAt: number;
  updatedAt: number;
  note?: string;
};

type Listener = (c: ContactCase) => void;

const g = globalThis as unknown as { __parcelVoice?: { cases: Map<string, ContactCase>; listeners: Set<Listener> } };
const S = (g.__parcelVoice ??= { cases: new Map(), listeners: new Set() });

export function createCase(awb: string, r: Pick<PipelineResult, "input" | "decision" | "classification" | "documents">): ContactCase {
  if (!r.input) throw new Error("result.input is required");
  const token = randomBytes(9).toString("base64url");
  const c: ContactCase = {
    token,
    awb,
    input: r.input,
    brief: {
      decision: r.decision.decision,
      reasons: r.decision.reasons.slice(0, 4),
      actions: r.decision.requiredActions.filter((a) => !a.startsWith("Answer:")).map((a) => a.replace(/^Provide: /, "")),
      questions: r.classification.questions.map((q) => ({ id: q.id, text: q.text })),
      goods: r.input.description,
      shipperName: r.documents?.shipper.name ?? undefined,
      lane: `${r.input.originCountry} → ${r.input.destCountry}`,
      customerMessage: r.decision.customerMessage,
    },
    status: "created",
    transcript: [],
    answered: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  S.cases.set(token, c);
  emit(c);
  return c;
}

export const getCase = (token: string) => S.cases.get(token);
export const findByCallSid = (sid: string) => [...S.cases.values()].find((c) => c.twilioCallSid === sid);
export const allCases = () => [...S.cases.values()];

export function updateCase(token: string, patch: Partial<ContactCase>): ContactCase | undefined {
  const c = S.cases.get(token);
  if (!c) return;
  Object.assign(c, patch, { updatedAt: Date.now() });
  emit(c);
  return c;
}

export function addTranscript(token: string, role: TranscriptLine["role"], text: string) {
  const c = S.cases.get(token);
  if (!c || !text.trim()) return;
  c.transcript.push({ role, text: text.trim(), at: Date.now() });
  c.updatedAt = Date.now();
  emit(c);
}

export function subscribe(l: Listener) {
  S.listeners.add(l);
  return () => S.listeners.delete(l);
}

function emit(c: ContactCase) {
  for (const l of S.listeners) {
    try {
      l(c);
    } catch {}
  }
}

/** Public-facing view (no full input/documents). */
export function publicView(c: ContactCase) {
  return {
    token: c.token,
    awb: c.awb,
    status: c.status,
    channel: c.channel,
    brief: c.brief,
    transcript: c.transcript,
    answered: c.answered,
    note: c.note,
    result: c.result ?? null,
    updatedAt: c.updatedAt,
  };
}
