# Architecture v2 (proposal, 2026-11-19)

**Status: PROPOSAL.** Juan confirms or edits the four decisions at the end. This doc is
prescriptive: it describes where the system should end up. `docs/architecture/` describes the
code as it stands today. Inputs: `docs/SPEC.md` §9 (cases are generated overnight, nothing calls
an LLM at play time), `docs/proposals/daily_format_v1.md`, and `docs/research/toolkit_2026-11.md`.

## The shape in one line
An overnight Python pipeline makes, proves, voices and films one case. The game is a static
React client that reads that case from Supabase. Nothing calls an LLM while anyone is playing.

```mermaid
flowchart LR
  subgraph Nightly["Nightly job · GitHub Actions cron · Python 3.11"]
    P[1 Plan<br/>kit + formula + seed] --> G[2 Generate<br/>Nemotron via OpenRouter<br/>+ Instructor → Case JSON]
    G --> V{3 Validate<br/>deterministic}
    V -- fail + reason --> R[4 Repair<br/>≤3 retries] --> G
    V -- pass --> J{5 Judge<br/>promptfoo rubric<br/>can only reject}
    J -- pass --> B{6 Bot panel<br/>random · exploit · smart}
    B -- pass --> M[7 Media<br/>Kokoro voices<br/>HyperFrames 5 clips]
    M --> PUB[8 Publish]
    J -- fail --> BANK[(Banked case)]
    B -- fail --> BANK
    BANK --> PUB
  end
  subgraph Supabase
    PV[(daily_cases.player_view)]
    SO[(daily_cases.server_only<br/>RLS: no client read)]
    ST[(Storage: clips, voice lines)]
    EF[Edge functions<br/>confront · accuse]
  end
  PUB --> PV & SO & ST
  subgraph Client["Client · React + TS · web + Capacitor iOS/Android"]
    UI[Intro · board · accuse · result]
  end
  PV --> UI
  ST --> UI
  UI -- statement + exhibit --> EF
  EF -- proof text or strike --> UI
  EF -. reads .-> SO
```

## Stages
| # | Stage | Tool | Output | Fails how |
|---|---|---|---|---|
| 1 | Plan | Plain Python | Setting kit ID, formula, RNG seed. Same date, same seed. | — |
| 2 | Generate | `backend/llm/client.py` (OpenRouter, timeouts, 429 backoff, usage accounting) + **Instructor** | A `Case` matching the T5 facts schema, a T25 storyboard of kit IDs, and every line of dialogue written in advance | API errors are counted separately from logic errors (CLAUDE.md rule) |
| 3 | Validate | Deterministic Python: schema, format v1 counts, **CPMpy/CP-SAT** uniqueness, fairness rules, spoiler scan | Pass, or the first failing rule plus a reason | This is the ground truth. Nothing can override it. |
| 4 | Repair | Plain loop: send the failing rule's reason back to the LLM | A revised case | After 3 failed retries the night falls back to a banked case |
| 5 | Judge | **promptfoo** `llm-rubric` via OpenRouter | Readability, tone, safety, whether it feels like it plays fairly | It can only reject. It is calibrated on a golden set of good cases and deliberately broken ones |
| 6 | Bot panel | T8 bots | Smart solve ≥80%, random ≤25%, exploit ≈ random | A miss on the KPI gate means a banked case |
| 7 | Media | **Kokoro-82M** (CPU) for 4 suspect voices plus a narrator. **HyperFrames** `render --batch` for the 5 intro clips, using case variables | Opus audio per line, 5 MP4s (about 2 MB) | Missing media goes out as text-only, never as a broken page |
| 8 | Publish | Supabase client | Player view, the server-only half, storage | A failure opens a GitHub issue and publishes the bank |

Art isn't made nightly. FLUX.2 klein 4B creates a **reusable pool** of portraits and rooms for
each setting kit, generated offline once and reviewed by eye. The pipeline only picks IDs from
that pool.

## At play time
- **Client:** React + TypeScript, shipped to web and to iOS/Android through Capacitor. It renders
  the intro (clip plus live text), the board, the accusation and the result. Its only state is
  the player's progress.
- **Spoiler rule:** the client never receives `killer`, `PROVEN` text or the lie flags. Confront
  and accuse are **edge functions** that read the server-only half. If the rule table shipped to
  the client, the Halcyon data shows it would leak the killer: the `lent` proof names Nadia.
- **Telemetry:** PostHog (free tier) records funnels and A/B tests of format variants. Sentry
  (free tier) records crashes.

## What happens to today's code
| Today | Becomes |
|---|---|
| `backend/llm/` client | Kept. Stage 2 and stage 5 call it. |
| `backend/generator.py` + `rag/` | Folded into stage 2. Corpus RAG stays only if T12 data says it improves cases. |
| `backend/agents/` LangGraph interrogation graph, `WS /interrogate` | **Retired.** Dialogue is written in advance (§9), so no live agent remains. |
| FastAPI + in-memory sessions | **Retired**, replaced by Supabase tables and edge functions (T14 and T16). |
| `phase_3_5_test/` validator | Moves to `backend/engine/` (T6) and becomes stage 3. |
| Prototype `check_case.mjs` | Ported into stage 3 as Python rules. |

## Why not LangGraph (or another agent framework)
The nightly job is a fixed sequence with one repair loop. It has no branching agent, no tool
choice and no human in the loop. Plain functions plus a small state object are easier to test with
pytest, easier to rerun from any stage, and have no framework to upgrade. GitHub Actions is the
scheduler, so Prefect, Dagster and Temporal aren't needed. If the generate-and-repair step grows
into real tool use, **Pydantic AI** is the next step up. It is typed, it supports OpenRouter, and
it already fits our Pydantic `Case`.

## Harnesses (CLIs we drive)
- **pytest:** unit tests and the validator self-tests. CI runs `-m "not integration"`.
- **promptfoo CLI:** the judge suite and prompt regression evals. `promptfoo eval` runs in CI.
- **hyperframes CLI:** `check`, then `render --batch`, for the clips.
- **Claude Code:** the build loop (`/prime`, `/build-task`, `/checkpoint`), with the
  `eval-runner` agent for experiment numbers.

## Biggest risk
The OpenRouter free tier is reported at 20 requests a minute and about 50 a day (UNVERIFIED). One
night costs about 1 + 3 generations, 3 judge calls and 1 safety call, roughly 8. A few nights of
backlog or an experiment batch could hit the cap. Count the calls in T7 before relying on it.

## Decisions (Juan, 2026-11-19)
1. **LangGraph orchestrates the nightly pipeline.** Stages 1–8 are graph nodes, and the repair loop
   is a conditional edge back to Generate. The play-time interrogation graph and `WS /interrogate`
   still retire, because no LLM runs at play time. That last part is assumed from SPEC §9 and
   needs Juan's confirmation. This overrides the "Why not LangGraph" recommendation above.
2. **Confront and accuse are server-checked** edge functions. The rule table and the killer never
   ship to the client.
3. Art is generated as a reusable pool per kit, not per case. This is the default, and Juan
   raised no objection.
4. Voices are pending. Juan asked where voices should be used, and the audition comes after that is
   settled.
