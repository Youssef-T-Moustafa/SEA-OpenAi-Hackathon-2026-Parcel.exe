# Parcel.exe

### Shipment paperwork, checked and corrected.

A carrier-neutral shipment compliance copilot for freight forwarders and their shippers. Built for the **Sea × OpenAI Regional Codex Hackathon 2026**.

[Project write-up](Documentation/PROJECT-WRITE-UP.md) · [Use of Codex](Documentation/USE-OF-CODEX.md) · [Pitch deck](Pitching%20Deck/parcel-exe-pitch.pdf) · [Impact analysis](Documentation/Research/IMPACT-ANALYSIS.md)

## From a document problem to a clear next step

Missing or conflicting shipment information creates work for both the coordinator and the shipper. Parcel.exe brings document screening, correction requests and rechecking into one workflow.

The copilot reads invoices, packing lists and shipping labels, checks discrepancies, and screens classification, restrictions and value. Coordinators can inspect findings and agent activity. Shippers get a link to clarify an issue and upload corrected documents, which trigger another screening run.

```mermaid
flowchart LR
    A[Shipment documents] --> B[Extract and cross-check]
    B --> C[Screen classification, restrictions and value]
    C --> D{Policy-constrained decision}
    D -->|Correction needed| E[Shipper clarification and upload]
    E --> B
    D -->|Human judgment needed| F[Coordinator review]
    D -->|Checks passed| G[Internal screening complete]
```

## Two views, one case

| For coordinators | For shippers |
|---|---|
| Shipment queue and visible agent activity | A focused correction page |
| Findings, document details and decision trace | Clarification requests and document upload |
| Holds, escalations and explicit failure states | Rechecking after corrected documents arrive |

Model outputs operate within deterministic routing constraints. **Internal screening is not official customs clearance.** The prototype uses curated local reference data and synthetic demo cases; external integrations and measured customer savings are outside the demonstrated scope.

## Built with Codex

Codex supported architecture, parallel backend and UI implementation, review, debugging, regression tests and integration. Shared contracts and separate worktrees coordinated development; humans owned scope and acceptance.

The [engineering evidence](Documentation/USE-OF-CODEX.md) links concrete changes and tests, including model-rule disagreement and interrupted execution. The recorded local check passed **45 tests and TypeScript validation** on application revision `09ab194`.

## Run locally

Use **Node.js 24** and npm.

```bash
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). For live model calls, create a git-ignored `.env.local` containing `OPENAI_API_KEY` and restart the server. Without a key, use the bundled sample cases for the offline workflow; arbitrary document extraction requires model access.

```bash
npm test
npm run typecheck
```

**Stack:** Next.js · React · TypeScript · OpenAI API · Zod · Vitest

## Explore the repository

| Resource | What it covers |
|---|---|
| [Project write-up](Documentation/PROJECT-WRITE-UP.md) | Submission overview: problem, solution, build directions and Codex |
| [Use of Codex](Documentation/USE-OF-CODEX.md) | Engineering workflow, implementation evidence and verification scope |
| [Impact analysis](Documentation/Research/IMPACT-ANALYSIS.md) | Recorded model usage, published fees and conditional economics |
| [Volume and problem evidence](Documentation/Research/02-PROBLEM-EVIDENCE.md) | Reported customs transactions, parcel volumes and calculation conditions |
| [Malaysia and cross-border rules](Documentation/Research/03-MALAYSIA-REGULATORY-CASE.md) | Regulatory conditions and shipment scenario guidance |
| [Backend contract](Documentation/Backend.md) | API routes, shared types and execution events |
| [Team context](Documentation/Context.md) | Decisions, ownership and integration context |
| [Research sources](Documentation/Research/SOURCES.md) | Source references and audit detail |

Research distinguishes published facts, conditional calculations and illustrative inputs. It does not certify every runtime rule or establish live accuracy or customer savings.
