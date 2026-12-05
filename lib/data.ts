// Local "tools" over the repo's JSON data (Context.md §5.4). Imported as modules: works on Vercel, no fs.
import tariffJson from "@/data/hs-tariff.json";
import restrictionsJson from "@/data/restrictions.json";
import priceBandsJson from "@/data/price-bands.json";
import samplesJson from "@/data/samples.json";
import type { Flag, ShipmentInputRaw } from "./schemas";

export type TariffRow = {
  code6: string;
  my8?: string;
  chapter: string;
  title: string;
  plainEnglishDescription: string;
  includes: string[];
  excludes: string[];
  keywords: string[];
  notes?: string;
};

export type RestrictionRule = {
  id: string;
  flagCode: string;
  category: string;
  severity: "low" | "medium" | "high";
  senderFixable: boolean;
  hardStop: boolean;
  requiredDocs: string[];
  authority: string;
  note: string;
  match: { codes6?: string[]; headings?: string[]; chapters?: string[]; keywords?: string[] };
  /** Rule only fires when keywords match AND declared value is below the band's low end (or HS heading matches + keywords). */
  requiresLowValue?: boolean;
  /** Document kinds that, when present in the shipper's bundle, satisfy this rule's required documents. */
  satisfiedBy?: string[];
};

export type PriceBand = { hs: string; unit: string; lowUSD: number; typicalUSD: number; highUSD: number; note?: string };

export type Sample = {
  id: string;
  awb: string;
  hero: boolean;
  input: ShipmentInputRaw;
  demoClarifications?: Record<string, string>;
  /** Synthetic shipper paperwork under public/ (served at the same path). */
  documents?: { kind: string; path: string }[];
  /** Demo: corrected bundle the shipper re-submits after being contacted. */
  correctedDocuments?: { kind: string; path: string }[];
  expected: { code6: string; decision: string; decisionAfterClarification?: string; flags: string[] };
};

export const TARIFF = tariffJson as TariffRow[];
export const RESTRICTIONS = restrictionsJson as RestrictionRule[];
export const PRICE_BANDS = priceBandsJson as PriceBand[];
export const SAMPLES = samplesJson as Sample[];

const tokenize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1);

export type HsCandidate = { row: TariffRow; score: number };

/** Tool: lookup_hs(query) – keyword retrieval over the curated mini-tariff. */
export function lookupHs(query: string, limit = 6): HsCandidate[] {
  const q = query.toLowerCase();
  const tokens = new Set(tokenize(query));
  const scored = TARIFF.map((row) => {
    let score = 0;
    for (const kw of row.keywords) {
      const k = kw.toLowerCase();
      if (k.includes(" ")) {
        if (q.includes(k)) score += 3; // phrase hit
      } else if (tokens.has(k) || tokens.has(k + "s") || (k.endsWith("s") && tokens.has(k.slice(0, -1)))) {
        score += 2;
      }
    }
    for (const t of tokenize(row.title + " " + row.plainEnglishDescription)) if (tokens.has(t) && t.length > 3) score += 0.5;
    return { row, score };
  });
  return scored
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function tariffByCode(code6: string): TariffRow | undefined {
  return TARIFF.find((r) => r.code6 === code6);
}

/** Tool: check_restrictions(hs, dest, text) – deterministic rules → flags. */
export function checkRestrictions(
  code6: string,
  text: string,
  opts: { unitValueUSD: number | null; bandLowUSD: number | null; providedDocs?: string[] },
): { flags: Flag[]; matched: RestrictionRule[] } {
  const t = text.toLowerCase();
  const heading = code6.slice(0, 4);
  const chapter = code6.slice(0, 2);
  const matched: RestrictionRule[] = [];
  for (const r of RESTRICTIONS) {
    const m = r.match;
    const codeHit =
      Boolean(code6) &&
      ((m.codes6?.includes(code6) ?? false) || (m.headings?.includes(heading) ?? false) || (m.chapters?.includes(chapter) ?? false));
    const kwHit = m.keywords?.some((k) => new RegExp(`\\b${escapeRe(k)}`, "i").test(t)) ?? false;
    let hit: boolean;
    if (r.requiresLowValue) {
      // e.g. IPR: brand/logo signal is required; a suspiciously low value strengthens it.
      const lowValue = opts.unitValueUSD !== null && opts.bandLowUSD !== null && opts.unitValueUSD < opts.bandLowUSD * 1.5;
      hit = kwHit && (codeHit || lowValue);
    } else {
      hit = codeHit || kwHit;
    }
    if (hit) matched.push(r);
  }
  const provided = new Set(opts.providedDocs ?? []);
  const flags: Flag[] = matched.map((r) => {
    const satisfied = r.satisfiedBy?.some((k) => provided.has(k));
    return satisfied
      ? { code: r.flagCode, severity: "low", message: `${r.category}: required document provided (${r.satisfiedBy!.filter((k) => provided.has(k)).join(", ").replace(/_/g, " ")})`, senderFixable: true, hardStop: false }
      : { code: r.flagCode, severity: r.severity, message: `${r.category}: ${r.note}`, requiredDocs: r.requiredDocs, senderFixable: r.senderFixable, hardStop: r.hardStop };
  });
  return { flags, matched };
}

export function priceBand(code6: string): PriceBand | undefined {
  return PRICE_BANDS.find((b) => b.hs === code6);
}

// Illustrative FX to USD (not live rates).
const FX_TO_USD: Record<string, number> = { USD: 1, MYR: 0.22, SGD: 0.75, EUR: 1.08, GBP: 1.27, CNY: 0.14, JPY: 0.0067, KRW: 0.00073, VND: 0.00004, INR: 0.012, THB: 0.028, IDR: 0.000063, PHP: 0.017 };
export function toUSD(amount: number, currency: string): number | null {
  const r = FX_TO_USD[currency.toUpperCase()];
  return r === undefined ? null : amount * r;
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
