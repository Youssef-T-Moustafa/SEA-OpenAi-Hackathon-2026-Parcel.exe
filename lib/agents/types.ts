import type { AgentName, Flag, Question, ShipmentInput, TraceStep } from "../schemas";
import type { LlmContext, Meter } from "../llm";

export type StepOpts = { kind?: NonNullable<TraceStep["kind"]>; detail?: unknown; status?: TraceStep["status"] };

export type AgentCtx = LlmContext & {
  /** Emit a live "thinking" step for the UI trace (kind defaults to "step"). */
  step: (agent: AgentName, text: string, opts?: StepOpts) => void;
  /** Meter for OpenAI calls made on behalf of this agent. */
  meter: (agent: AgentName) => Meter;
};

export type IntakeResult = {
  itemName: string;
  material: string | null;
  use: string | null;
  brand: string | null;
  model: string | null;
  condition: string | null;
  quantity: number | null;
  language: string;
  /** English, normalised text used downstream (original + clarifications merged). */
  normalizedText: string;
  descriptionScore: number;
  missingFields: string[];
  questions: Question[];
  flags: Flag[];
  imageObservations: string | null;
  via: "llm" | "heuristic";
};

export type ClassifierResult = {
  code6: string;
  nationalExt?: string;
  title?: string;
  confidence: number;
  rationale: string;
  alternates: { code6: string; confidence: number; why: string }[];
  goodsDescription: string;
  flags: Flag[];
  /** Asked when two headings are close and one fact would decide it. */
  question?: Question;
  via: "llm" | "heuristic";
};

export function fullText(input: ShipmentInput): string {
  const c = input.clarifications ? Object.values(input.clarifications).join(". ") : "";
  return [input.description, c].filter(Boolean).join(". ");
}
