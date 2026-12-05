# Parcel.exe: Team Knowledge Bank

> **Single source of truth for the team.** Everyone reads from this, everyone adds to it. If something is decided, it goes in [§15 Decision log](#15-decision-log). If something is missing, it goes in [§12 Gaps](#12-gaps-and-open-questions) with an owner.
>
> **Event:** Sea x OpenAI Regional Codex Hackathon, Malaysia · **Today: Sat 5 Dec 2026** · Kuala Lumpur (Mandarin Oriental)
> **Hard deadline: code freeze and submission 17:00 KL time.**

**Legend:** `[FACT]` sourced from a public page (see §14) · `[ASSUMPTION]` our working choice, change it if wrong · `[VERIFY]` must be checked before we state it to judges · `[OWNER: name]` who is on the hook.

> **Verified research handoff — 5 Dec 2026:** [02 — numbers, pitch evidence and calculations](Research/02-PROBLEM-EVIDENCE.md) is Yap's entry point; [03 — Malaysia/cross-border rules and S1–S13 conditions](Research/03-MALAYSIA-REGULATORY-CASE.md) is the developer/domain entry point. [Source index](Research/SOURCES.md) is optional. These references govern external research claims where older wording below conflicts; team scope and §6 contracts remain developer-owned. Published statistics, synthetic fixture facts, formula definitions and illustrative inputs are explicitly separated. The research does not validate existing runtime JSON, live performance or savings. `CLEAR_FAST` is an internal screening label, never official customs release.

---

## 0. Read this first (60-second version)

- **Input = the shipper's documents** `[DECISION 5 Dec 11:40]`: Parcel.exe sits between shipper and customs and reads what the shipper submits (commercial invoice, packing list, shipping label / AWB). No product photos (customs works from documentation). At volume, most data would arrive as structured EDI/API feeds; scanned documents go through vision.
- **What we're building:** an AI customs copilot for cross-border parcels. Senders get a *customs-ready goods description + correct HS code* **before** the parcel ships. Behind it, a team of autonomous agents screens each shipment and decides **CLEAR FAST / HOLD / ESCALATE**, with a visible reasoning trace.
- **Why it wins:** it hits two build directions at once (**Autonomous & Adaptive AI** + **Deep Domain AI**), the problem is real and measurable, and the demo is visual (agents thinking live, parcels moving through lanes).
- **How we're judged** `[FACT]`: problem framing · quality of build · depth of thinking · how effectively Codex was used. Every decision below is aimed at those four.
- **Hard rule** `[FACT]`: *all building happens on the day; pre-built code or existing projects may not be submitted.* Keep app code commits timestamped after 10:00 today. This `Documentation/` folder is planning material only.
- **Local-first:** no database. All data (tariff, rules, samples) lives as JSON files **in the repo**. The OpenAI API powers the intelligence, including OpenAI's **Decisions API** for the routing decision (§6.5). We deploy on **Vercel** straight from the repo (§6.1).
- **Three deliverables** (§10), submitted via **Google Form**: 1) write-up ≤1500 chars, 2) public repo (done), 3) deployed prototype link (**Vercel**; see the flag in §10).

---

## 1. Event facts and rules

| Item | Detail |
|---|---|
| Event | Sea x OpenAI Regional Codex Hackathon, Malaysia `[FACT]` |
| Venue / date | Mandarin Oriental, Kuala Lumpur · 5 Dec 2026 `[FACT]` |
| Team size | 3-4 members, in person all day (all members must be present or risk disqualification) `[FACT]` |
| Build window | Hacking 10:00 → code freeze 17:00 (**7 hours**) `[FACT]` |
| Judging | Round 1 at 17:15: teams present to judges **in rotation**. Round 2 at 19:30: **top five on stage**. Awards 20:40 `[FACT]` |
| Our pitch format | **6 min pitch + 2 min judge Q&A** `[OWNER: Yap to confirm with organizers]`. Luma page gives no time limits, so prepare a **2-minute table version** for Round 1 too |
| Judging criteria | Problem framing · Quality of build · Depth of thinking · Effective use of Codex `[FACT]` |
| Build directions | (1) Autonomous & Adaptive AI (2) AI-Native Products & Operations (3) Deep Domain AI. Projects may span several `[FACT]` |
| Prizes | API credits: 1st $30k, 2nd $15k, 3rd $5k. Top-5 team members get one year of ChatGPT Pro `[FACT]` |
| Resources | Codex access during the event; API credits are provided to us `[FACT: per team brief]` |
| Pre-built code | **Not allowed to be submitted** `[FACT]` |

**Today's schedule `[FACT]`:** 08:15 Codex activation · 10:00 hacking starts · 13:00 working lunch · **17:00 code freeze + submissions** · 17:15 Round 1 · 19:30 Round 2 (top 5) · 20:40 awards.

> Note on the judges: the event is co-hosted by **Sea** (Shopee, SPX Express logistics) and **OpenAI**. Cross-border e-commerce parcels into and within SEA is *their* world. Frame the problem in that language. `[ASSUMPTION: Yap to tune the pitch to this]`

---

## 2. Team and ownership

| Person | Role | Owns | Hands off to |
|---|---|---|---|
| **Youssef** | Developer (backend + agents + deploy) | API routes, agent pipeline, OpenAI integration (Responses + Decisions API), structured schemas, demo-mode cache, Vercel deploy, final integration | Yasith (API contract), Yap (screenshots, metrics) |
| **Yasith** | Developer (frontend + design system) | Design tokens, all screens, motion, components, responsive polish | Youssef (UI calling real API), Yap (clean screens for slides) |
| **Yap** | Pitch and presentation | Narrative, deck, demo script, rehearsals, final write-up, Q&A prep | Everyone (needs screenshots, numbers, stable demo path by 15:30) |
| **Hasan** | Research and facts | Domain data files (§5.4), sample shipments truth table (§8), sourced statistics, restricted-goods rules, price bands, Q&A fact-checks | Youssef (JSON files), Yap (verified stats) |

**Working agreements**
1. **Contract first.** Youssef publishes the API schemas (§6.4) in the first 30 minutes. Yasith builds against mock responses until the real ones land. Neither blocks the other.
2. **Hasan's data is on the critical path** for realism. Deliver the four JSON files (§5.4) in priority order; even 15 good rows beats 100 sloppy ones.
3. **Deploy early, deploy often.** Connect the repo to Vercel at the start so every push to `Prod` builds, and use preview URLs for review. First live deploy by ~12:00, even if it's a placeholder.
4. **Commit small and often, with clear messages.** Judges can see Codex-driven history. Never commit secrets (the API key lives in `.env` locally and as a Vercel environment variable in production). **The repo is public: no keys, key IDs, internal info, or personal data in any file.**
5. **Freeze features at 16:00.** After that: bugfixes, polish, rehearsal, submission.

---

## 3. The project

### 3.1 Name and one-liner
- **Name:** Parcel.exe `[ASSUMPTION: matches repo name]`
- **Tagline options:** "Every parcel, pre-cleared." · "Customs-ready before it ships." · "Stop shipping paperwork problems."
- **One-liner:** *Parcel.exe is an AI customs copilot that fixes goods descriptions and HS codes at the moment of shipping, and a team of agents that decides which parcels clear fast and which get held, and why.*

### 3.2 The problem
Missing or inaccurate information is one documented reason for customs holds, alongside inspections, compliance checks and unpaid taxes [FACT: DHL Malaysia guidance, §14]. No verified national share establishes paperwork as the dominant cause.
- Vague descriptions ("gift", "spare parts", "samples") require clarification; the research establishes a mechanism, not a national prevalence ranking.
- Classification affects applicable duties and controls. Use the sourced tariff distinctions in research 03; the earlier up-to-30% error statistic is excluded because no inspected population/method establishes Malaysian prevalence.
- **Target workflow [ASSUMPTION]:** when a document problem is found after dispatch, operations must obtain clarification/corrections and decide whether human review is needed. The research does not establish how often this happens or that senders usually learn only after a hold.
- Six-digit HS descriptions are the starting point; Malaysian treatment requires the applicable national tariff entry, agreement, date and goods attributes. Example: the current ordinary-duty schedule lists kettles at **8516.79.10 00** [FACT: research 03 / S118].

### 3.3 The solution (two surfaces, one brain)
1. **Declaration Copilot (customer-facing).** Sender types or speaks plain language, or uploads a product photo/invoice. Parcel.exe returns:
   - a **customs-ready goods description** (what it is, what it's made of, what it's used for, plus quantity, brand/model, origin)
   - the **HS code** (6-digit + Malaysian extension where we have it) with **confidence** and short rationale, plus alternates
   - **flags**: restricted/regulated goods, dangerous goods (lithium batteries), missing data, value that looks off
   - **only the follow-up questions that matter** (adaptive, max 2 rounds)
2. **Control Tower (internal operations).** A swarm of agents screens each shipment and outputs a decision:
   - **CLEAR FAST**: internal screening checks passed within supported scope; never an official customs release
   - **HOLD**: fixable by the sender (e.g. missing battery declaration, permit number). Agent drafts the exact request to send
   - **ESCALATE**: human officer needed (low confidence, valuation anomaly, IP/counterfeit risk, prohibited goods). Agent hands over a one-screen case file with the precise question to resolve
   Every decision carries an **explainable trace**: which agent said what, with what confidence.

### 3.4 Build-direction alignment
- **Autonomous & Adaptive AI (primary):** agents act without constant oversight, adapt when information is missing (ask targeted questions, re-plan), calibrate confidence, and **know when to stop and hand to a human**. That last point is the "trusted to operate" part. We should make it visible in the demo.
- **Deep Domain AI (primary):** customs classification and compliance is domain-heavy work. Value comes from understanding HS rules, Malaysian specifics, restricted-goods logic, and how declarations are actually read by officers.
- **AI-Native Products & Operations (secondary story):** the ops queue is *designed around* agents (humans handle exceptions), not a legacy queue with an AI button bolted on.

### 3.5 What we are NOT building (scope guard)
No real customs filing/integration · no real tariff duty calculator (show duty only as an illustrative band, if at all) · no auth · no database · no payments · no real carrier integration · no full HS tariff (we use a curated mini-tariff) · no claim that outputs are legally binding. Disclaimer in the UI: *"AI-assisted classification. Final classification is the declarant's responsibility."*

### 3.6 Users
- **Sender / seller** (e.g. a Shopee-style cross-border seller or an individual) who wants the parcel to clear first time.
- **Customs-ops analyst / officer** at a carrier or platform who triages holds. `[ASSUMPTION: generic logistics operator, not tied to any single company]`

> ⚠️ **Confidentiality guard:** Youssef and others may know internal systems from day jobs. **Do not use any employer data, internal tool names, screenshots, or branding** in the project, demo, or repo. All data is synthetic or from public sources. No third-party logos.

---

## 4. Product spec

### 4.1 Core flows

```mermaid
flowchart LR
  A[Sender input<br/>text / photo / invoice] --> B[Intake Agent<br/>extract + normalize]
  B --> C{Enough info?}
  C -- no --> Q[Ask 1-3 targeted questions]
  Q --> B
  C -- yes --> P1[Classifier Agent<br/>HS candidates + confidence]
  C -- yes --> P2[Compliance Agent<br/>restricted / DG / IPR]
  C -- yes --> P3[Valuation Agent<br/>value vs price band]
  P1 --> R[Router Agent<br/>decision]
  P2 --> R
  P3 --> R
  R --> D1[CLEAR FAST]
  R --> D2[HOLD<br/>request to sender]
  R --> D3[ESCALATE<br/>case file to officer]
  D1 --> E[Explainer<br/>trace + customer-ready text]
  D2 --> E
  D3 --> E
```

### 4.2 Agents

| Agent | Job | Tools (local data) | Output |
|---|---|---|---|
| **Intake** | Parse free text / image / invoice into structured shipment fields; detect language (EN/BM/ZH...); score description quality | none | `ShipmentDraft`, `descriptionScore`, `missingFields[]` |
| **Classifier** | Propose HS codes from curated mini-tariff; justify; give confidence; list alternates | `lookup_hs(query)` over `hs-tariff.json` | `hs { code6, nationalExt?, confidence, rationale, alternates[] }` |
| **Compliance** | Check restricted/regulated/dangerous/IP risk by HS chapter + keywords + destination | `check_restrictions(hs, dest)` over `restrictions.json` | `flags[]` with severity + required docs |
| **Valuation** | Compare declared unit value to expected band | `price_band(hs, qty)` over `price-bands.json` | `valuationFlag`, `ratio`, note |
| **Router** | Combine all signals into a decision using **deterministic guardrails first**, then **OpenAI's Decisions API** (closed-choice judgement: CLEAR_FAST / HOLD / ESCALATE) | none | `decision`, `confidence`, `reasons[]`, `requiredActions[]` |
| **Explainer** | Turn trace into plain language for sender and officer; draft HOLD message | none | `customerMessage`, `officerSummary` |

> **Design principle (depth of thinking):** the LLM proposes, **rules dispose**. Hard stops (prohibited goods, DG without declaration, value anomaly) are deterministic code paths the model cannot override. That's what makes "autonomous" trustworthy, and it's a strong pitch line.

### 4.3 Decision logic (starting point, tune with real samples)

```
CLEAR FAST  if descriptionScore >= 80
            AND hs.confidence >= 0.85
            AND no flags with severity >= medium
            AND valuationRatio within [0.5, 2.0] of band

HOLD        if the issue is fixable by the sender:
            missing field / battery watt-hours / permit or notification number /
            description too vague BUT classifiable once clarified

ESCALATE    if hs.confidence < 0.60 after clarification
            OR valuationRatio < 0.3 or > 3.0
            OR IPR/counterfeit signal
            OR prohibited / controlled goods signal
            OR conflicting evidence (e.g. weight vs "documents")
            OR 2 clarification rounds exhausted
```
Thresholds are `[ASSUMPTION]`. Hasan should sanity-check; Youssef keeps them in `lib/policy.ts` so they're one-line tweakable on stage.

### 4.4 Output object shown on the "customs form" (UI centrepiece)
Goods description · HS code (mono font, big) · confidence meter · country of origin · quantity · unit and total value · flags (chips) · decision stamp (animated) · "Why" (collapsible trace) · "Copy declaration" and "Download PDF" (P2).

### 4.5 Feature priority (we have 7 hours, be ruthless)

| P | Feature | Owner |
|---|---|---|
| **P0** | Declaration Copilot: text in → description + HS + confidence + flags + decision | Youssef + Yasith |
| **P0** | Control Tower queue with ~12 seeded shipments + statuses + decision drawer with trace | Both |
| **P0** | Streaming agent trace (live "thinking" steps) | Youssef |
| **P0** | Demo mode (cached responses) so the pitch can't die on Wi-Fi | Youssef |
| **P0** | Deployed ChatGPT Site + public link | Youssef |
| **P1** | Photo upload → vision extraction ("X-ray scan" animation) | Both |
| **P1** | Adaptive clarification loop (agent asks, user answers, re-decides) | Youssef |
| **P1** | KPI strip (cleared-without-touch %, avg hold time saved, escalations) | Yasith |
| **P2** | Globe with lanes (cobe) | Yasith |
| **P2** | Multilingual input (Bahasa Malaysia / Chinese) | Youssef |
| **P2** | PDF export of declaration | Yasith |
| **P2** | Command palette (cmdk) | Yasith |

---

## 5. Domain knowledge bank (for everyone, owned by Hasan)

### 5.1 HS basics `[FACT]`
- The Harmonized System (HS), maintained by the World Customs Organization, is used by 200+ countries and economies; over 98% of merchandise in international trade is classified under it.
- Structure: 21 sections → 97 chapters (2 digits) → 1,200+ headings (4 digits) → 5,000+ subheadings (6 digits). Countries extend beyond 6 digits for their own tariffs.
- The 6-digit level is universal. Duties and national rules attach at 8-10 digits.

### 5.2 Malaysia specifics `[FACT, VERIFY details with JKDM HS Explorer]`
- Use the exact national tariff entry in the applicable schedule; do not invent a Malaysian extension from a six-digit candidate. The current kettle entry is **8516.79.10 00** [FACT: research 03 / S118]. HS classification and preferential-origin eligibility are separate checks.
- **Current ordinary-duty reference:** Customs Duties Order 2025, effective 1 November 2025, revoked the 2022 order. Preferential schedules and product-specific conditions remain separate [FACT: P.U.(A)384/2025, paragraphs 1–6; research 03 / S118].
- Verified six-digit distinction: `0901.21` = roasted coffee, not decaffeinated; `0901.22` = decaffeinated. Do not invent a national extension; use the exact current schedule [FACT: research 03 / S95].
- Official lookup tools: **JKDM HS Explorer / tariff finder**. Customs HQ offers free classification help.
- The research does not establish an increase in Malaysian audit frequency or a measured increase in the cost of misclassification. Do not present either as a verified pitch claim.

### 5.3 What makes a good goods description
Description checklist for our workflow; required details depend on the goods, route and applicable rule:
1. **What is it?** (specific noun: "wireless earbuds", not "electronics")
2. **What is it made of?** (material/composition)
3. **What is it used for?**
4. Plus: **quantity, brand/model, country of origin, unit value, HS code**.

| ❌ Bad | ✅ Good |
|---|---|
| gift | Two pairs of Bluetooth wireless earbuds, plastic, with charging case, new, brand X model Y, made in China |
| spare parts | 5 pcs brake pads for passenger cars, ceramic composite, for retail sale, made in Germany |
| samples | 3 x 30ml facial serum sample bottles, glass with dropper, non-commercial, made in Korea |
| documents (8 kg) | Ask for contents; weight alone does not establish a contradiction or an offence. |

### 5.4 Data files Hasan must produce (JSON, committed to `/data`)
**Priority order.** Youssef consumes these as imported modules (see §6.1: no filesystem in production).

1. **`data/hs-tariff.json`**: ~50-80 rows covering the demo goods and their confusable neighbours.
   `{ code6, my8?, chapter, title, plainEnglishDescription, includes[], excludes[], keywords[], notes }`
   *Source of truth: WCO HS 2022 / JKDM HS Explorer. Hasan verifies every row we demo.*
2. **`data/samples.json`**: the shipments in §8 with the **ground-truth** HS code, expected decision and expected flags.
3. **`data/restrictions.json`**: rules by HS chapter/heading/keyword → `{ category, severity, requiredDocs[], authority, note }`. Cover: lithium batteries (dangerous goods), health supplements and medicines, cosmetics notification, food/labelling, counterfeit/IPR, controlled or prohibited goods, plus any Malaysian-specific permits.
4. **`data/price-bands.json`**: `{ hs, unit, lowUSD, typicalUSD, highUSD }` for demo goods. Approximations are fine; label them "illustrative".

### 5.5 Questions Hasan should answer (and add to §12 when answered)
- Which Malaysian authorities are involved for supplements, cosmetics, electronics (batteries), food? Cite names and what proof is typically needed `[VERIFY: e.g. NPRA for health supplements/cosmetics]`.
- What is the real-world typical impact of a hold (days)? Find a **sourced** number for the pitch.
- Parcel volume / cross-border e-commerce growth stats for SEA with sources.
- Any public stats on share of customs holds caused by documentation/classification.
- Malaysia de minimis / low-value consignment treatment (if we mention it at all).

---

## 6. Architecture and stack

### 6.1 Deployment: Vercel (decided)
`[DECISION 5 Dec 10:40: Youssef. Replaces the earlier ChatGPT Sites plan.]`
- **Framework:** standard **Next.js (App Router) + TypeScript**. Vercel is the native host, so no Workers/vinext quirks. API routes are normal route handlers (`app/api/<name>/route.ts`).
- **Data stays in the repo:** `data/*.json` imported as modules (works on Vercel and locally). No database, no external storage.
- **Secrets:** `OPENAI_API_KEY` is set in Vercel → Project → Settings → Environment Variables (never in code, chat, or the repo). Locally: `.env.local` (git-ignored) + `.env.example` with names only.
- **Repo → Vercel:** import the GitHub repo into Vercel; production branch = `Prod`. Every push builds automatically; PRs get preview URLs.
- **Streaming:** route handlers return `text/event-stream` (SSE) for the live agent trace. Set `export const maxDuration = 60` on the agent routes `[VERIFY plan limits]`.
- **Public access:** deployment protection can block judges. Check Vercel → Settings → Deployment Protection and make sure **production is publicly reachable**. Open the link in an incognito window before submitting.
- **Account:** deploy from Youssef's Vercel account (free Hobby tier is fine for a hackathon) `[ASSUMPTION]`.
- ⚠️ **Flag for submission:** the brief we were given lists "deployed prototype on OpenAI's ChatGPT Sites". Vercel was chosen instead. `[OWNER: Yap, when filling the Google Form, check whether the field accepts any URL. If it demands a ChatGPT Sites link, tell the team early; a fallback is a thin Sites page that links or embeds the Vercel app.]`

### 6.2 Stack (decided)

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js (App Router)**, React 19 | Native Vercel host, route handlers for API + SSE |
| Language | TypeScript (strict) | Codex is strong at it; schemas shared FE/BE |
| Styling | Tailwind CSS 4 + CSS variables (§7) | Matches starter |
| UI primitives | **shadcn/ui** (Radix) | Accessible, themeable, copy-in, no lock-in |
| Motion | **`motion`** (`motion/react`) | Best-in-class springs, layout animations |
| Effects | **Magic UI** and **Aceternity UI** snippets (Border Beam, Animated Beam, Number Ticker, Shimmer, Spotlight, Aurora) | Fast route to "glamorous" |
| Globe | **`cobe`** (tiny WebGL globe) `[P2]` | Gorgeous, ~5 kB, no Three.js bloat |
| Charts | **Recharts**, restyled to our tokens | Fast; looks premium when styled |
| Tables | `@tanstack/react-table` | Sorting/filtering for the queue |
| Icons | `lucide-react` | Consistent line icons |
| Toasts / drawers / palette | `sonner`, `vaul`, `cmdk` | Polished micro-interactions |
| State | `zustand` | Tiny, no boilerplate |
| Validation | `zod` | One schema → types, runtime checks, OpenAI structured outputs |
| Fonts | `@fontsource-variable/geist`, `@fontsource/instrument-serif`, `@fontsource-variable/geist-mono` | Bundled, no network dependency |
| AI | **OpenAI API**: Responses API (generation), **Structured Outputs**, **function calling**, **vision input**, **streaming**, plus **Decisions API** (`/v1/decisions`, closed-choice routing) | Core of the product |

**Models:** use whichever model(s) our hackathon key covers `[VERIFY: Youssef lists available models first thing]`. Press coverage names a GPT-6 family (e.g. Luna as the Decisions API model, Astra and Sol as larger ones) `[VERIFY: names/availability on our key]`. Plan: a **fast, cheaper model** for Intake/Classifier/Valuation/Compliance (parallel), the **Decisions API** for the routing choice, and the **strongest available** model for the Explainer. Keep model names in `lib/models.ts` so we can swap in one line.

**API key:** Youssef holds the key (an identifier was shared in chat; the secret value goes only in `.env.local` and Vercel env vars, **never in this repo**).

### 6.3 Repo structure (proposed)

```
/
├─ Documentation/
│  ├─ Context.md              ← this file
│  └─ Codex-Log.md            ← prompts + what Codex did (judging evidence)
├─ AGENTS.md                  ← instructions for Codex (stack, conventions, scope)
├─ .env.example
├─ .env.example               ← variable names only
├─ app/
│  ├─ page.tsx                ← landing / hero
│  ├─ copilot/page.tsx        ← Declaration Copilot
│  ├─ tower/page.tsx          ← Control Tower
│  └─ api/
│     ├─ classify/route.ts    ← streaming agent pipeline (SSE)
│     ├─ decide/route.ts      ← Decision API
│     ├─ clarify/route.ts     ← answers to follow-up questions → re-run
│     └─ shipments/route.ts   ← seeded queue
├─ lib/
│  ├─ agents/ (intake, classifier, compliance, valuation, router, explainer).ts
│  ├─ policy.ts               ← decision thresholds
│  ├─ schemas.ts              ← zod schemas (shared)
│  ├─ openai.ts               ← client + helpers
│  ├─ decide.ts               ← Decisions API call + Responses-API fallback
│  └─ demoCache.ts            ← recorded responses for demo mode
├─ data/                      ← Hasan's JSON (§5.4)
├─ components/ (ui/, copilot/, tower/, fx/)
└─ styles/globals.css         ← tokens (§7.3)
```

### 6.4 API contracts (the interface between Youssef and Yasith)

> ✅ **Implemented.** Source of truth is now [`lib/schemas.ts`](../lib/schemas.ts) and [`Documentation/Backend.md`](Backend.md) (endpoints, SSE events, trace + efficiency fields, UI suggestions). The block below is the original sketch. The live contract adds `trace[].kind/t/api/model/tokens/detail`, `metrics` and `llmCalls`.

```ts
// lib/schemas.ts (zod); shown as TS types for readability
type Decision = "CLEAR_FAST" | "HOLD" | "ESCALATE";

type ShipmentInput = {
  description: string;            // free text from sender
  imageDataUrl?: string;          // optional product photo / invoice (base64)
  originCountry: string;          // ISO-2
  destCountry: string;            // ISO-2, default "MY"
  quantity?: number;
  declaredValue?: number;
  currency?: string;              // default "USD"
  weightKg?: number;
  clarifications?: Record<string, string>; // answers to prior questions
};

type Flag = {
  code: "LITHIUM_BATTERY" | "HEALTH_PRODUCT" | "COSMETIC" | "IPR_RISK" |
        "CONTROLLED_GOODS" | "VALUATION_ANOMALY" | "VAGUE_DESCRIPTION" |
        "WEIGHT_MISMATCH" | "MISSING_FIELD" | string;
  severity: "low" | "medium" | "high";
  message: string;
  requiredDocs?: string[];
};

type Classification = {
  goodsDescription: string;       // customs-ready text
  descriptionScore: number;       // 0-100
  hs: { code6: string; nationalExt?: string; confidence: number; rationale: string;
        alternates: { code6: string; confidence: number; why: string }[] };
  flags: Flag[];
  questions: { id: string; text: string; why: string }[]; // adaptive follow-ups
};

type DecisionResult = {
  decision: Decision;
  confidence: number;             // 0-1
  reasons: string[];
  requiredActions: string[];
  customerMessage: string;        // plain-language, for sender
  officerSummary: string;         // one-screen case file
  trace: { agent: string; step: string; output: string; ms: number }[];
};
```

**Endpoints**
- `POST /api/classify` → **SSE stream**. Events: `agent_start {agent}` · `agent_step {agent, text}` · `agent_done {agent, ms}` · `result {classification, decision}` · `error`. Drives the live "thinking" UI.
- `POST /api/decide` → `DecisionResult` for an already classified shipment (used by the Control Tower to re-evaluate a queue item).
- `POST /api/clarify` → same as classify with `clarifications` merged in.
- `GET /api/shipments` → seeded queue from `data/samples.json` with current decision state.
- **`?demo=1`** (or a UI toggle): every route returns **cached, pre-recorded** results for the hero samples. This is our insurance policy. Record real runs once they look good.

**Two "decision" layers, don't confuse them:**
1. **OpenAI's Decisions API** (`POST /v1/decisions`, public beta per press coverage): a fast model call that returns a choice from answers *we* predefine (our `CLEAR_FAST | HOLD | ESCALATE`), or a score, instead of writing text. It also accepts images `[FACT: press/tutorials, §14]`. We use it inside the Router agent and for quick yes/no judgements (e.g. "is this description specific enough?"). Closed answer sets make outputs predictable and fast, which suits the "trusted agent" story.
2. **Our own `POST /api/decide`**: the endpoint our UI calls. It runs guardrails, then OpenAI's Decisions API, and returns the full `DecisionResult` with trace. Pitch line: "any platform can call this before a parcel ships."

`[VERIFY]` Documentation for the Decisions API is thin (one article found no reference page or pricing row). **First task for Youssef:** try it in the Playground/dashboard with our key, note the exact request shape in §15, and build `lib/decide.ts` with a **fallback** that does the same enum choice through the Responses API + Structured Outputs. Demo must never depend on one beta endpoint.

### 6.5 Orchestration notes
- Plain TypeScript pipeline; **Intake first, then Classifier + Compliance + Valuation in parallel (`Promise.all`), then Router (Decisions API), then Explainer**. No agent framework needed; fewer moving parts. (`@openai/agents` is optional.)
- Use **Structured Outputs** with the zod-derived JSON schema for every agent so the UI never parses prose.
- Ground the Classifier with **tool calls** to `lookup_hs` over our mini-tariff so codes come from a real list, not hallucination. If the model proposes a code not in the list → lower confidence + flag.
- Keep prompts short, with the policy thresholds in code, not in prompt text.
- Latency budget: aim for **< 6-8 s** total with streaming steps appearing within ~1 s. The Decisions API is described as returning in a few hundred milliseconds, which helps.

### 6.6 System diagram

```mermaid
flowchart TB
  subgraph Browser
    UI[React UI<br/>Copilot + Control Tower]
  end
  subgraph Site["Vercel (Next.js route handlers)"]
    API[/api routes<br/>classify · decide · clarify · shipments/]
    AG[Agent pipeline<br/>Intake → Classifier‖Compliance‖Valuation → Router → Explainer]
    POL[policy.ts<br/>deterministic guardrails]
    DATA[(Imported JSON<br/>tariff · restrictions · price bands · samples)]
    CACHE[(Demo cache)]
  end
  OAI[(OpenAI API<br/>Responses + Decisions)]
  UI -- SSE --> API
  API --> AG
  AG --> POL
  AG --> DATA
  AG --> OAI
  API --> CACHE
```

---

## 7. Design system: "Obsidian Control Tower"

**Goal:** make a judge say *"this looks like a funded product"* in the first 3 seconds. Dark, cinematic, restrained, with one warm champagne accent and a few precisely-timed moments of delight. **Restraint is what reads as luxury**: fewer colours, better spacing, perfect alignment.

### 7.1 Principles
1. **Dark-first** (near-black, warm). No light mode today.
2. **One hero accent** (champagne gold) for brand + primary actions. Status colours only for decisions.
3. **Big typography, generous space.** Serif display for emotion, sans for UI, mono for data.
4. **Depth through light, not borders:** soft glows, hairline gradient borders, subtle grain.
5. **Motion with meaning:** things move to explain (agents passing data, decision stamping), never decoratively all at once.
6. **Everything aligned to an 8-pt grid.** Consistency beats cleverness.

### 7.2 Colour tokens

| Token | Value | Use |
|---|---|---|
| `--bg` | `#07070A` | App background |
| `--surface` | `#0E0E13` | Cards |
| `--elevated` | `#15151C` | Popovers, drawers |
| `--border` | `rgba(255,255,255,0.08)` | Hairlines |
| `--text` | `#F5F2EA` | Primary text (warm white) |
| `--muted` | `#8B8B97` | Secondary text |
| `--gold-1` / `--gold-2` | `#F6E3B4` → `#C9973F` | Brand gradient, primary CTA, HS code glow |
| `--clear` | `#34D399` | CLEAR FAST |
| `--hold` | `#FB7185` | HOLD |
| `--escalate` | `#A78BFA` | ESCALATE |
| `--info` | `#7DD3FC` | Neutral info / agent activity |

Contrast: all text/background pairs must hit **WCAG AA**. Never put muted text on `--elevated` at small sizes.

### 7.3 Starter CSS (Tailwind 4)

```css
@import "tailwindcss";
@import "@fontsource-variable/geist";
@import "@fontsource-variable/geist-mono";
@import "@fontsource/instrument-serif";

@theme {
  --color-bg: #07070A;
  --color-surface: #0E0E13;
  --color-elevated: #15151C;
  --color-text: #F5F2EA;
  --color-muted: #8B8B97;
  --color-gold-1: #F6E3B4;
  --color-gold-2: #C9973F;
  --color-clear: #34D399;
  --color-hold: #FB7185;
  --color-escalate: #A78BFA;
  --color-info: #7DD3FC;
  --font-sans: "Geist Variable", system-ui, sans-serif;
  --font-mono: "Geist Mono Variable", ui-monospace, monospace;
  --font-display: "Instrument Serif", Georgia, serif;
  --radius-card: 20px;
}

body { background: var(--color-bg); color: var(--color-text); font-family: var(--font-sans); }
/* grain overlay: 3-4% opacity SVG noise, fixed, pointer-events none */
/* hero glow: radial-gradient(60% 50% at 50% 0%, rgba(201,151,63,.18), transparent 70%) */
```

### 7.4 Typography
- **Display:** Instrument Serif, large (64-96 px hero), *italic for one emphasised word* ("Every parcel, *pre-cleared.*").
- **UI:** Geist Variable: 14/16 px body, 600 weight for labels.
- **Data / HS codes:** Geist Mono, tabular numbers, slightly larger than surrounding text, gold glow on the active code.

### 7.5 Components and signature moments (the "wow" list)
1. **Hero:** dark gradient + soft gold halo, serif headline, **cobe globe** with glowing lane arcs (P2; fall back to an animated gradient orb).
2. **The Customs Form:** the Copilot output renders like a **premium paper declaration card** (slightly warm surface, hairline gold border, mono HS code). Fields **type in live** as agents finish. A **stamp** (CLEAR / HOLD / ESCALATE) slams in with a spring and subtle haptic-like screen shake.
3. **Agent Beam:** four agent nodes in a row; **Animated Beam** lines pulse between them as data flows; each node shows a spinner → check + latency (e.g. "Classifier · 1.4s").
4. **X-ray scan:** uploaded product photo gets a scanning line sweeping top → bottom, detected items boxed with gold corner brackets and labelled. Feels like real customs screening, and it photographs well for slides.
5. **Confidence meter:** thin arc/bar with animated number ticker; colour shifts through thresholds.
6. **Control Tower queue:** dense, clean table; row hover spotlight; status chips with glow; **live "arrival" animation** as parcels enter and get decided.
7. **Decision drawer (vaul):** slides from right; vertical **trace timeline** with agent avatars; "Why" in plain language; "Draft message to sender" with copy button.
7b. **Full trace + efficiency (required, P0)** `[DECISION 5 Dec 11:00: Youssef]`: we never show a decision without showing how the models worked. Data comes from `decision.trace`, `metrics` and `llmCalls` (see [Backend.md](Backend.md)). Build:
   - **Model chips** on each agent node during the live run (`llm_call` SSE event): `Decisions API · gpt-6-luna · 268 ms · 312 tok`.
   - **Trace tab:** every step with its kind (narration / tool / LLM / rule), expandable `detail`. The Router's **guardrail checklist** (✓/✗ per check with value vs threshold) and the **choice probabilities** with a "rules overruled model" badge are the hero visuals.
   - **Efficiency tab:** agent **Gantt timeline** (Compliance ‖ Valuation overlap), total time, # model calls, tokens (cached share), **time saved by parallel agents**, per-model table, `decidedBy`.
   - **Honesty badges:** "fallback" / "heuristic" / "offline" pills wherever no model was used.
8. **KPI strip:** number tickers with sparkline (cleared without touch, avg hold avoided, escalations). Numbers are **illustrative**, from our seeded set. Label them honestly.
9. **Command palette (⌘K)** and **toasts** for polish.

### 7.6 Layout and screens

| Screen | Layout |
|---|---|
| **/ (Landing)** | Full-bleed hero · two CTAs: **"Pre-clear a parcel"** → /copilot, **"Open the Control Tower"** → /tower · 3 value props · "how it works" beam diagram |
| **/copilot** | Split view. Left: input (textarea, drop zone, origin/dest, value) + sample chips ("Try: gift · power bank · laptop"). Right: live Customs Form + agent beam + questions card |
| **/tower** | Top: KPI strip. Main: queue table (left, ~65%) + selected-shipment panel or lanes view (right). Drawer for decision trace |

### 7.7 Quality bar (Yasith's checklist)
- [ ] Looks flawless at 1440×900 **and** projector-friendly (min body 16 px on demo screens)
- [ ] No layout shift, no placeholder text, no lorem
- [ ] Every interactive element has hover/focus/active states
- [ ] Loading states are *designed* (skeleton shimmer, agent beam), never blank
- [ ] Empty/error states are friendly and on-brand
- [ ] Animations ≤ 400 ms for UI, ≤ 900 ms for hero moments; respects `prefers-reduced-motion`
- [ ] Screenshot-ready: clean data, no console errors, no debug UI

### 7.8 Brand and legal hygiene
Original wordmark: `Parcel.exe` in Geist Mono with a gold dot. **No DHL, Shopee, SPX, FedEx or other brand logos or colours.** Use a neutral parcel/box glyph from Lucide.

---

## 8. Demo samples

> All synthetic. [Research 03](Research/03-MALAYSIA-REGULATORY-CASE.md) now supplies verified HS descriptions and regulatory conditions for S1–S13; this does not certify the expected decisions below or every runtime JSON row. Missing product/approval facts remain unresolved. Destination = Malaysia (`MY`) unless noted `[ASSUMPTION]`.
> **Photos:** take real photos on our phones of a few objects (earbuds, power bank, mug) for the vision demo. Also generate one **fake commercial invoice** image (clearly synthetic) with Codex.

| ID | Sender's raw input | Origin | Value | Expected HS (6) | What the agents do | Expected |
|---|---|---|---|---|---|---|
| **S1** ⭐ | "gift" · 1 box | CN | USD 120 | 8518.30 (earbuds) after clarification | Flags `VAGUE_DESCRIPTION`; asks "what's inside, quantity, brand?"; user answers "2 pairs Bluetooth earbuds" → rewrites description, classifies | **HOLD → CLEAR FAST** after answers |
| **S2** | "spare parts" | CN | USD 860 | n/a (multiple chapters possible) | Can't classify; low confidence; two rounds of questions don't resolve | **ESCALATE** |
| **S3** | "Men's cotton knitted T-shirts, 20 pcs" | VN | USD 140 | 6109.10 | Clean case, high confidence | **CLEAR FAST** |
| **S4** ⭐ | "Power bank 20000mAh" | CN | USD 35 | 8507.60 | HS fine, but `LITHIUM_BATTERY` flag (dangerous goods handling); needs Wh rating + DG declaration | **HOLD** (sender fixable) |
| **S5** | "Vitamin C gummies 120 pcs" | US | USD 45 | 2106.90 (ambiguous) | `HEALTH_PRODUCT` flag; registration/notification proof likely needed `[VERIFY]` | **ESCALATE** |
| **S6** | "Korean skincare serum 30ml x 12" | KR | USD 300 | 3304.99 | `COSMETIC` flag; notification number required `[VERIFY]` | **HOLD** |
| **S7** | "Roasted coffee beans 1kg x 10" | ET | USD 120 | 0901.21 (MY 09012110 per public example) | Clean; label reminder | **CLEAR FAST** |
| **S8** ⭐ | "Laptop 14 inch" · qty 1 | CN | **USD 20** | 8471.30 | `VALUATION_ANOMALY` (declared ≪ band) | **ESCALATE** |
| **S9** | "Leather handbag with luxury-brand logo" | CN | USD 40 | 4202.21 | `IPR_RISK` (value + logo signal) | **ESCALATE** |
| **S10** | "Running shoes, textile upper, rubber sole, 2 pairs" | VN | USD 160 | 6404.11 | Clean | **CLEAR FAST** |
| **S11** | "Ceramic mug set, 6 pcs" | JP | USD 60 | 6912.00 | Clean | **CLEAR FAST** |
| **S12** ⭐ | "Documents" · weight 8.2 kg | SG | USD 0 | n/a | `WEIGHT_MISMATCH`: "documents" vs 8 kg; agent asks what's inside | **ESCALATE** |
| **S13** | "Prescription medicines" (unspecified) | IN | USD 90 | 3004.90 | `CONTROLLED_GOODS`, hard stop, permit/authority approval required `[VERIFY]` | **HOLD** / hard-stop |

⭐ = **hero samples** for the live pitch (S1, S4, S8, S12 show: adaptive loop, dangerous goods, valuation anomaly, human hand-off).
Mix of outcomes in the queue should look realistic: roughly half CLEAR FAST, a third HOLD, the rest ESCALATE.

**Optional P2 wow:** one sample typed in **Bahasa Malaysia** or **Chinese** (e.g. "baju t-shirt kapas lelaki 20 helai") to show multilingual handling for a SEA audience.

### 8.1 Demo script (6 minutes, adjust with Yap)
| Time | Beat | On screen |
|---|---|---|
| 0:00-0:45 | **Problem.** A parcel stuck for days over the word "gift". Cost of that for seller, platform, buyer | Slide: 1 stat + 1 picture |
| 0:45-1:15 | **Solution** in one sentence + two surfaces | Slide |
| 1:15-3:15 | **Live demo A: Copilot.** Type "gift" → beam runs → asks question → answer → description + HS 8518.30 + CLEAR stamp. Then the power bank (battery flag) | /copilot |
| 3:15-4:30 | **Live demo B: Control Tower.** Queue, mix of decisions. Open S8 (laptop USD 20) → trace → "agents refused to auto-clear; here's why". Open S12 | /tower |
| 4:30-5:15 | **Why we trust it:** deterministic guardrails, confidence thresholds, human hand-off. How **Codex** built it (show commit history + Codex log) | Slide |
| 5:15-6:00 | **Impact + what's next:** real tariff data, carrier integration, officer feedback loop. Ask | Slide |

**Fallbacks:** if API/Wi-Fi fails → toggle **demo mode** (`?demo=1`) and continue unchanged. Keep a **60-second screen recording** of the happy path as a last resort.

---

## 9. Codex usage (it's 1 of 4 judging criteria)

Be able to show **evidence** that Codex did real work, not just autocomplete:
- Add **`AGENTS.md`** at the repo root early: stack, conventions, scope, "don't touch" rules. Codex reads it every session.
- Use Codex for: scaffolding, schemas, each agent module, UI components, tests for the policy rules, bug-fixing, refactors, and the Vercel deploy setup.
- Keep **`Documentation/Codex-Log.md`**: a running list of `time · prompt (short) · what Codex produced · what we changed`. 10 good entries beats 40 vague ones. **Yap owns collecting screenshots** of 3-4 great Codex moments for the deck.
- Mention **parallel work**: e.g. Codex building the API while another Codex session builds the UI against the mock contract.
- Be honest in the write-up. Say what Codex did, and what humans decided.

---

## 10. Submission checklist (due before 17:00)

| # | Item | Status | Owner |
|---|---|---|---|
| 1 | **Project write-up, max 1,500 characters** (problem, solution, build direction, how we used Codex) | Draft below | Yap finalizes at ~16:30 |
| 2 | **Public repo link** | ✅ Done: https://github.com/Youssef-T-Moustafa/SEA-OpenAi-Hackathon-2026-Parcel.exe (confirm it's **public**) | Youssef |
| 3 | **Deployed prototype** (public **Vercel** link; see the ChatGPT Sites flag in §6.1) | ⬜ | Youssef |
| 4 | Submission via **Google Form** | ✅ known; Yap to open it early and note every field | Yap |
| 5 | Pitch deck + demo rehearsed ×3 | ⬜ | Yap |

### 10.1 Write-up draft (limit 1,500 characters; current plain-text draft: 1,312 characters including paragraph breaks; recount after every edit)

> **Problem.** Missing or inaccurate shipment information can trigger customs holds and clarification. Parcel.exe targets document preparation and correction before filing; no national majority-cause or avoided-delay claim is established by the research.
>
> **Solution.** Parcel.exe is an AI customs copilot with two sides. For senders, it turns plain language or a product photo into a customs-ready description, an HS code with a confidence score, and flags for restricted goods or missing data, asking only the follow-ups that matter. Behind it, a team of autonomous agents (Classifier, Compliance, Valuation, Router) screens every shipment and decides CLEAR FAST, HOLD or ESCALATE, with an explainable trace. Deterministic guardrails stop the model from auto-clearing risky parcels, and low-confidence cases go to an officer with the exact question to resolve.
>
> **Build direction.** Autonomous & Adaptive AI (agents that act, adapt to missing information and know when to hand off) and Deep Domain AI (customs classification and compliance).
>
> **How we used Codex.** Codex built the app during the event: project scaffold, typed API routes, the agent pipeline, UI components, policy tests, and the deployment setup. Product reasoning runs on the OpenAI API, using structured outputs, tool calls and the Decisions API for routing.

*(Update the Codex paragraph with specifics at the end of the day. Keep it truthful.)*

---

## 11. Pitch kit (Yap)

**Narrative guidance:** show a concrete document conflict, the evidence, the requested correction and the resulting recheck. Documentation is one cause of holds; regulated goods, inspections and taxes also matter. Use research 02 for sourced scale and research 03 for rule conditions.

**Judging-criteria map**

| Criterion | Our proof |
|---|---|
| **Problem framing** | Concrete, sourced pain: vague descriptions + wrong HS codes → holds, wrong duty, rejection. SEA cross-border e-commerce context |
| **Quality of build** | Polished UI, live streaming agents, real API, deployed link, demo-mode resilience |
| **Depth of thinking** | LLM proposes / rules dispose; confidence calibration; escalation design; grounding against a tariff list; adaptive clarification; honest scope limits |
| **Use of Codex** | AGENTS.md, commit history, Codex-Log, parallel sessions, deploy setup by Codex |

**Likely judge questions (Hasan + Yap to prepare answers)**
1. *How accurate is the HS classification?* → Be honest: curated mini-tariff for the demo; confidence + escalation exist **because** accuracy isn't 100%. Show a sample where it refuses.
2. *What if the model is wrong and a parcel clears wrongly?* → Hard-stop rules, thresholds, audit trace, human-in-the-loop for anything uncertain.
3. *Why would carriers/platforms adopt this?* → Fewer holds, fewer support tickets, faster delivery, a decision API they can call at label-creation time.
4. *Data privacy / compliance?* → Declarations contain business data; in production, PII minimization, regional hosting, audit logs. (Vercel region and data handling would be configured per customer.)
5. *How is this different from an HS-code lookup?* → Lookup finds a code. We fix the description, check restrictions and value, decide routing, and explain it, end to end.
6. *What would you build next?* → Real tariff + duty data, rulings database, officer feedback loop, carrier/platform integration, multilingual declarations.
7. *How did you use Codex?* → §9.

**Stats to source (Hasan):** share of holds due to documentation; avg hold duration; SEA cross-border parcel volumes; cost per held parcel. **Only quote numbers with a source on the slide.**

---

## 12. Gaps and open questions

| ID | Gap | Why it matters | Owner | Status |
|---|---|---|---|---|
| **G1** | Secret API key (only an identifier was shared) and which models the key covers | Blocks all real agent calls | Youssef | ⬜ list models + test Decisions API first |
| **G2** | ~~Which account deploys~~ → **Vercel**, Youssef's account. Does the submission form require a ChatGPT Sites link? | Deliverable #3 | Yap | ⚠️ check the form |
| **G3** | ~~Submission mechanism~~ → **Google Form** | n/a | Yap | ✅ closed (open the form early, list fields) |
| **G4** | 6+2 pitch format and Round 1 rotation | Pitch | Yap | ➡️ Yap owns |
| **G5** | ~~Destination = Malaysia~~ General logistics and customs, Malaysia as the worked example | Scope | Team | ✅ closed |
| **G6** | HS rows, restrictions, price bands: validated data | Credibility | Hasan / Youssef integration | Research 03 delivered: sourced descriptions and conditions for S1–S13. Runtime rows/expected decisions still require case-level review; price bands remain illustrative. |
| **G7** | Decisions API exact request shape, availability, limits on our key | Router agent | Youssef | ⬜ test first, log in §15 |
| **G8** | Vision input payload size on Vercel functions (body size limit) | P1 feature | Youssef | ⬜ test early; downscale images client-side |
| **G9** | Sourced hold-impact stats | Pitch credibility | Hasan | Research 02 now gives reported monthly e-Declare K1/K2 for 2024–2025 and Jan–Oct 2026, annual/YTD totals and averages; MCMC physical-parcel quarters through Q2 2026. Keep monthly-service and annual-report series separate. Parcel monthly observations/directional split and national avoidable hold-cost/error-rate claims remain unverified. |
| **G10** | Vercel deployment protection off for production | Judges must open the link | Youssef | ⬜ |
| **G11** | Do we show duty/tax at all? | Scope + risk of wrong numbers | Team | Proposed: **no**, only an illustrative band if time |
| **G12** | Final names/logos (no third-party brands) | Legal hygiene | Yasith | ⬜ |
| **G13** | ~~Showcase material~~ → synthetic, watermarked document bundles for S1–S13 in `public/samples/` (invoice, packing list, label). Photos dropped: not part of a customs submission | Demo input | Youssef | ✅ |
| **G15** | Unit economics: carrier-specific avoidable charges versus recorded token cost | Pitch: "is it worth it at 1M/month?" | Hasan | Research 02 delivered: OpenAI rates; DHL/FedEx/Westports numeric fee examples; UPS/SPX/Ninja Van applicability and missing contract amounts. Includes recorded clarifications, cache-write sensitivity, volume examples and offline reproduction. At 10k cases: token scenarios RM59.35 / RM68.88; two qualifying DHL5kg charged storage-days cover tokens only. Customer savings, human time and full billing remain unmeasured. |
| **G14** | Record `data/demo-cache.json` with real model runs once the key works (`npm run record-demo`) | Demo insurance | Youssef | ⬜ needs key |

---

## 13. Timeline for today (KL time)

| Time | Milestone |
|---|---|
| **10:00-10:45** | Hacking started at 10:00. Lock scope (this doc), create `AGENTS.md`, scaffold Next.js with Codex, connect repo to Vercel. Hasan starts data. Yasith starts tokens. |
| **10:45-11:30** | Youssef: schemas + `/api/shipments` + mock `/api/classify` (contract published). Yasith: design system + app shell + landing. |
| **11:30-12:30** | Youssef: first real agent (Classifier) + OpenAI wiring. Yasith: Copilot screen on mock data. **Hasan: `hs-tariff.json` + `samples.json` v1.** **First Vercel production deploy (any version).** |
| **12:30-13:00** | Integrate. Fix deploy surprises. |
| **13:00-14:00** | *Working lunch while coding.* Compliance + Valuation + Router + policy. Control Tower queue UI. Hasan: restrictions + price bands. |
| **14:00-15:00** | Streaming trace UI, decision drawer, adaptive questions. Demo cache recording. |
| **15:00-16:00** | Polish pass, X-ray photo scan (P1), KPI strip, globe if time. **Yap: deck v1 with real screenshots by 15:30.** |
| **16:00** | **Feature freeze.** Bugfixes + rehearsal only. |
| **16:00-16:45** | Rehearse ×3. Final deploy, check public link in an incognito window. Finalize write-up + recount characters. Record the 60-s fallback video. |
| **16:45** | **Submit.** (Don't wait for 17:00.) |
| **17:15** | Round 1 judging. |

---

## 14. Sources (public, `[FACT]` items above)

- Published research and inspected locations: [Research/SOURCES.md](Research/SOURCES.md).
- Impact rates: https://developers.openai.com/api/docs/models/gpt-6-luna ; https://developers.openai.com/api/docs/guides/decisions ; https://developers.openai.com/api/docs/guides/prompt-caching
- Carrier fee benchmark (2026, pp13/22): https://mydhl.express.dhl/content/dam/downloads/my/en/rate-guide/service_and_rate_guide_my_en_2026.pdf.coredownload.pdf ; reference FX: https://data.bnm.gov.my/dashboards/exchange-rates
- RMCD monthly-service tables, 2024: https://www.customs.gov.my/images/01-utama/statistik/sspo24-new.pdf ; 2025: https://www.customs.gov.my/images/01-utama/statistik/Statistik-PO-2025-Disember-2025.pdf ; Jan–Oct 2026: https://www.customs.gov.my/images/01-utama/statistik/2026/Oktober_2026_Statistik.pdf
- MCMC quarterly parcel releases (current linked edition Q2 2026): https://www.mcmc.gov.my/en/resources/statistics/postal-courier-pocket-book-of-statistics ; 2024 annual parcel table, printed p 269: https://www.mcmc.gov.my/skmmgovmy/media/General/pdf2/MCMC-IPR-2024_V-241025-2.pdf#page=271
- RMCD Annual Report 2025, electronic K1/K2 p 224: https://www.customs.gov.my/images/penerbitan/laporan-tahunan-JKDM-2025.pdf#page=226
- Current ordinary-duty order, P.U.(A)384/2025: https://www.customs.gov.my/images/06-prosedur/perintah-kastam/perintah/PUA_384.pdf
- DHL Malaysia hold causes: https://www.dhl.com/my-en/home/express/shipping-and-tracking/customs/customs-clearance.html

- Sea x OpenAI Regional Codex Hackathon (Malaysia): https://luma.com/rugks7th
- Hackathon rules/prizes/judging (Vietnam edition, same format): https://codexhackathon.sea.com/
- WCO, What is the Harmonized System: https://www.wcoomd.org/en/topics/nomenclature/overview/what-is-the-harmonized-system
- EU Access2Markets, HS structure: https://trade.ec.europa.eu/access-to-markets/pl/content/harmonised-system-0
- trade.gov, HS codes overview: https://www.trade.gov/feature-article/overview-harmonized-system-codes
- DHL Malaysia, HS code basics / RMCD: https://www.dhl.com/discover/en-my/logistics-advice/import-export-advice/understanding-hs-codes-clearance
- DHL Malaysia FAQ (8-digit): https://dhl.com/discover/en-my/faq/customs/hs-code
- DHL Malaysia HS code (10-digit, AHTN): https://www.dhl.com/discover/en-my/business/getting-to-market/unanswered-questions-about-hs-code-for-malaysia
- Thomson Reuters, Malaysia tariff schedules (HS 2022 adoption): https://www.thomsonreuters.com/en-us/help/onesource-global-trade/content/world-customs-organization-tariff-updates/wco-changes-of-malaysia.html
- MATRADE tariff code references (HS vs AHTN, JKDM HS Explorer): https://www.matrade.gov.my/export-to-the-world/getting-started-page/tariff-code-references
- ClearTax, Malaysia HS structure and coffee example: https://www.cleartax.com/my/en/hs-code-malaysia
- FedEx, why customs hold shipments: https://www.fedex.com/en-ch/shipping-channel/customs-clearance/why-can-customs-hold-shipments.html
- ShipStation, customs delays (descriptions, HS codes): https://www.shipstation.com/blog/customs-delays-holiday-shipping/
- DHL, customs clearance delays: https://www.dhl.com/discover/en-ro/ship-with-dhl/import-with-dhl/customs-clearance-and-restrictions
- DHL LOT glossary (HS error-rate claim, VERIFY): https://lot.dhl.com/glossary/hs-code/
- OpenAI Decisions API, overview/tutorial (public beta, `/v1/decisions`, choices/score, image input): https://www.analyticsvidhya.com/blog/2026/10/openai-decisions-api/
- OpenAI Decisions API tutorial: https://www.datacamp.com/tutorial/open-ai-decisions-api-tutorial
- Decisions API caveats (thin docs, VERIFY): https://www.eesel.ai/blog/openai-decisions-api
- OpenAI, ChatGPT Sites help (not used; kept for the submission flag): https://help.openai.com/en/articles/20001339-creating-and-managing-chatgpt-sites

---

## 15. Decision log

Add one line per decision: `date time · decision · by whom · why`.

| When | Decision | By | Why |
|---|---|---|---|
| 5 Dec, monthly volume expansion | Publish reported months, annual/YTD totals and calculated averages in Research 02; preserve source-series differences and revisions; no invented parcel months or full-year 2026 | Hasan request; Codex primary-source verification | 34 monthly K1/K2 pairs verified; parcel coverage extended to H1 2026; team can use source-labelled figures directly |
| 5 Dec, research handoff | Publish verified research directly to Prod: two working references plus source index; retain conditions and exclude raw reports/unsupported forecasts | Hasan request; Codex research audit | Usable app/pitch evidence; 2025 customs-volume access gap resolved; build scope and runtime contracts unchanged |
| 5 Dec, 10:30 | Domain = logistics customs compliance; Copilot + Control Tower; directions = Autonomous & Adaptive + Deep Domain | Team (prior) | Real pain, demo-able, hits two directions |
| 5 Dec, 10:40 | **Host on Vercel** (Next.js), not ChatGPT Sites; all data stays in the repo as JSON; no database | Youssef | Simpler, native host; local-only data |
| 5 Dec, 10:40 | Router uses **OpenAI's Decisions API** (closed choices) with a Responses-API fallback | Youssef | Fast, predictable routing; beta risk covered by fallback |
| 5 Dec, 10:40 | Scope = general logistics and customs; Malaysia as the worked example; Hasan's data verified before demo | Team | Keeps the story broad, the demo concrete |
| 5 Dec, 10:40 | Submission via Google Form; pitch handled by Yap | Team | Ownership clear |
| 5 Dec, 10:30 | LLM proposes / rules dispose; thresholds in `policy.ts` | Youssef | Trust story for "autonomous" |
| 5 Dec, 11:00 | Backend v1 done (TS route handlers on Vercel). Decisions API shape confirmed from the official `openai` SDK types (`client.decisions.create`, `gpt-6-luna`, choice/predicate questions); Responses-API fallback in place. Model only makes decisions **stricter**, never laxer | Youssef | SDK is authoritative over blog posts; trust story |
| 5 Dec, 11:40 | Input is the shipper's **documents** (`/api/ingest`, Documents agent: one vision call + deterministic cross-document checks + shipper-HS vs our-HS check). No product photos | Youssef | That's what actually flows between shipper and customs |
| 5 Dec, 11:50 | Cost guard: Explainer on Luna (not Sol), no model call for CLEAR_FAST; per-run cost in metrics. Earlier ~$0.0013 document / ~$0.0005 structured figures are superseded for research claims by Research 02's dated token-cost audit: document + recorded follow-ups **$0.00141618 ordinary-input scenario / $0.00164384 all-30m-cache-write sensitivity per initial case**. Not reconciled billed spend. | Youssef; research accounting clarification 5 Dec | Include follow-ups and disclose missing billing metadata; freight is not an avoidable saving |
| 5 Dec, 11:00 | **Full trace + efficiency metrics are mandatory in the UI** (model, API, latency, tokens per call; guardrail checklist; parallel-time saved) | Youssef | Judges must see how the models worked, not just the answer |
| 5 Dec, 12:15 | ~~UI v1 "Paper" workbench~~ (superseded below) | Youssef | |
| 5 Dec, 13:00 | **UI v2 = operations console** (replaces v1 and the dark §7 palette). The engine runs on its own: shipments arrive **by AWB**, documents are ingested and screened in parallel, and the console monitors the flow: KPIs, pipeline stages, shipment table, live agent activity, event stream, stuck/error detection. Shipment detail opens in a side panel; trace, messages and documents are collapsed by default. **Work log** tab = measured work only (per-shipment collapsible traces, consumption by model, cost × volume projection), **no savings assumptions**. IBM Plex Sans/Mono, neutral light, dark top bar, no carrier branding. Replay mode (recorded real runs) vs Live models toggle. AWBs are printed on the synthetic documents and extracted by the Documents agent | Youssef | Demo is minutes long: show the engine working and what's stuck, not paperwork |
|  |  |  |  |

**5 Dec, impact research:** Hasan authorized verified public fees and conditional savings. Research 02 now supplies the worked economics and pitch wording; `node Documentation/Research/impact-analysis.mjs` reproduces them offline. Known meter gaps are in SOURCES. National volume is scale context, not eligible customer volume. `savedMs` is agent-span overlap, not staff hours or measured serial speedup. Work log remains measured work only; these assumptions belong in explicitly labelled research scenarios. This clarifies research claims without changing §6 contracts or team scope.

**5 Dec, carrier expansion:** Research 02 now compares DHL, FedEx, UPS, SPX, Ninja Van and Westports, with source entries S145–S152. FedEx document handling and a specific Westports OOG storage band provide additional dated numeric examples. SPX/Ninja contract-based fees and unverified Malaysia storage rates stay N/A until a quote/invoice is supplied. No generic DHL-rate substitution, invented provider shares, carrier integration claim or new build scope. Use per-carrier/service/charge evidence and subtract operating costs once across the portfolio.

## 16. How to contribute to this doc
- Edit directly; keep sections intact. Use the legend tags honestly.
- Resolved a gap? Update §12 **and** log the decision in §15.
- New data or stats? Add the source URL to §14 the moment you add the number.
- Don't paste secrets, API keys, or any employer-internal information here. Ever.
