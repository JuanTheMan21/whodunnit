# WHODUNIT — Specification

**Status:** DRAFT
**Supersedes:** `WHODUNIT_PRD.md` v2.0 (deleted 2026-10-26; on branch `wip/phase-3.5-snapshot`)
**Source of record:** every claim below traces to a `DECISION_LOG.md` entry or to
a surviving section of the PRD. Where the two disagree, the decision log wins.

> This is the **design**, not the rationale and not the plan. Rationale lives in
> `DECISION_LOG.md`; work lives in `TASKS.md`.
>
> While this document is `DRAFT`, the `## Open Decisions` section is authoritative
> about what is *undecided*. Code must not silently settle an open decision.
>
> Once frozen, the `spec_freeze` hook blocks edits and `/amend-spec` is the only
> way through.

---

## 1. The game

A daily murder mystery. One case per day, shared by all players, Wordle-style.
The player interrogates a small cast of AI-driven suspects by playing question
cards, watches for contradictions, pairs a contradiction with physical evidence,
and accuses.

**Target session: 10–20 minutes.** This is the constraint that drives every other
number. It must still feel like a daily habit, not an evening commitment.
Measured, not estimated: smart-agent questions-to-solve × ~40 s per question
must land inside the window (see §6). *Revised from 8–10 min on 2026-10-26.*

The player never free-types. Questions are cards. This keeps the LLM's input
space bounded, which is what makes suspect consistency achievable.

## 2. The core mechanic — contradiction tiers

Three tiers, and **only cross-source clashes can convict**:

| Tier | What it is | What it proves |
|---|---|---|
| **Rattled** | A suspect contradicts *themselves* | Nothing. Stress makes innocents slip too. |
| **Inconsistent** | A suspect's claim clashes with *a clue* | Someone is wrong about something. |
| **Caught** | Two suspects' claims clash *with each other* | Someone is lying — but not yet who. |

A clash says *someone* lies. A clue says *which one*. Conviction requires both.

This exists because the previous design — single-source contradictions convicting
— was winnable by hammering one suspect until stress manufactured a slip. That
rewarded luck and tunnel vision, not deduction.

## 3. The elimination readout

The game shows a `4 → 3 → 2 → 1` narrowing indicator. It is a **readout of
deduction state, not a mechanic**.

- The game announces that a clash exists. It does **not** resolve it.
- The game does **not** auto-tick the meter.
- The player advances the meter by correctly pairing a clash with a clue.

There is no "eliminate suspect" button. A number that drops because of something
clever the player did is a reward; a button is a chore.

## 4. Case structure

**Exactly one convictable suspect per case, reachable by several question orders
and clue pairings.** Two provably-guilty suspects is unfair; zero is unsolvable;
one rigid winning sequence is formulaic. This uniqueness property is machine-
checked — see §6.

Every case is generated toward a **named solution shape** rather than freely.
Constrained generation is checkable; unconstrained generation is not.

| ID | Name | Shape | Status |
|---|---|---|---|
| **F1** | `TWO_SUSPECT_CLASH` | Two different suspects contradict each other on one topic; a clue breaks the tie. | Specified, implemented |
| **F2** | `SELF_CONTRADICTION` | One suspect contradicts themselves across two statements; a clue confirms deliberate lie. | Specified, implemented |
| **F3** | `CLUE_LOCK` | — | **Named only. Not specified.** |
| **F4** | `QUIET_CULPRIT` | — | **Named only. Not specified.** |

The decision log says "start with F1 + F4", but F4's semantics were never
written down. Specifying F3 and F4 is a decision, not an implementation detail.

## 5. Crime scene and evidence

**3 clues, presented on one crime-scene screen as tappable items** that file to
the deduction board.

**There is no room search and no in-world document reading in V1.** Searching is
friction between dopamine hits, and five generated documents per game is
information overload. The document-RAG, `/search-room` and MCP code was removed
on 2026-10-26 and survives on branch `wip/phase-3.5-snapshot`.

Red herrings must be **fair**: a red herring may never resolve a real clash topic
toward a suspect. A herring that can convict is a trap.

## 6. Validation gate — mechanic before UI

No UI work begins until the mechanic is proven with data. Failures here are
emergent, not detectable on paper.

**Static validator** — pure logic, no LLM, no network. Checks formula
conformance, tiebreaker validity, solvability, **uniqueness** (recomputed
independently of the generator's claimed solution), and red-herring fairness.

**Agent panel** — dumb / smart / exploit agents measure the solve-rate spread.
The dumb agent is the control group that makes the smart agent's score mean
something. **Golden rule: agents receive only player-visible information.**

**Gate: ≥60% of generated cases must pass the static validator** before a formula
is considered validated.

A pass rate is only citable when API errors are counted separately from logic
failures. The 2026-06-12 run reported 30%, but 14 of 20 "failures" were Groq
rate-limit errors — the real figure was 6 of 6.

## 7. Terminology

- **Grounded generation** — a suspect's answers constrained by their
  `true_timeline` and `cover_story`. This is *not* RAG.
- **RAG** — the mystery corpus (`corpus/`, 38 texts), used only to flavor
  generation. **Never player-facing.**

They fail differently and are validated separately. Keep them distinct in code,
comments, and docs.

## 8. Platform

**Web, iOS and Android from one codebase:** React + TypeScript + Vite, wrapped with
Capacitor for the native apps. Native push matters for a daily-habit game. For a
card-and-dialogue game a webview is plenty fast. The UI bar is a native-feeling
Apple-quality app (see `DESIGN.md` once written).

**Backend:** Supabase (Postgres, auth, storage) holds daily cases, player results
and streaks. Server-only case fields are never readable by a client before that
player's accusation succeeds. This is enforced by row-level security or a server
function, never by the client hiding them.

*Rejected: Flutter, React Native/Expo, standalone PWA, in-memory sessions.*

## 9. The daily case pipeline

**Cases are generated overnight, not when a player starts a game.** Every player
gets the same case, so one nightly job does the expensive work once:

`generate → validate → repair → retry → pre-write dialogue → publish`

- A case is published only if it passes the static validator (§6). A failed
  night falls back to a banked, already-validated case. A player never sees an
  unvalidated case.
- Suspect answers are **pre-written** for every card × suspect × stress band, so
  the runtime needs no LLM: there is zero latency, zero per-player cost, and the
  validator checks the actual lines the player will read.
- Contradictions are therefore **properties of the case data**, decided at
  generation time and checked by the validator. They are not detected live from
  free text.
- LLM providers are free tiers behind one client with fallback. The pipeline
  must stay inside free-tier daily request limits.

## 10. Art

~20–30 complete pre-generated characters in one consistent flat-cartoon style,
assigned per case. The victim is a one-off full-body illustration with a prop.

*Rejected: modular mix-and-match outfits, live per-game face generation,
photorealism.*

---

## Open Decisions

**These are unresolved. Code must not settle them.** Each has a task in
`TASKS.md`. The spec cannot be frozen until all are closed.

### OD-1 · Suspect count — 5 or 4?
- **PRD v2.0 / current code:** 5 suspects. `backend/game/session.py` pre-seeds
  ids `"1"`–`"5"`; `phase_3_5_test/README.md` requires exactly 5 statements.
- **Decision log 2026-06-12:** 4 suspects.
- **What hangs on it:** session length, generator difficulty, the `4→3→2→1`
  readout's starting number, and the validator's statement-count check.
- **Resolved by:** T10, from paired 4-vs-5 experiment data.

### OD-2 · Question budget — 20-card deck or ~10–12 questions?
- **PRD v2.0 / current code:** 20-card deck, 3 credibility strikes,
  `cards_remaining = 20`.
- **Decision log 2026-06-12:** ~10–12 question budget.
- **What hangs on it:** whether the 10–20 minute target is hit, and
  whether a hard budget creates the intended daily tension.
- **Resolved by:** T10, from playtest-panel data.

### OD-3 · Card types — 5 + 2 specials, or 3?
- **PRD v2.0:** ALIBI, RELATIONSHIP, WHEREABOUTS, CONFRONT, SEARCH, plus
  PRESSURE and BLUFF specials.
- **Current code:** only ALIBI, RELATIONSHIP, WHEREABOUTS and CONFRONT have stress
  deltas (`backend/agents/nodes.py`). Any other card scores 0. This matches
  neither option.
- **Decision log 2026-06-12:** ALIBI, CONFRONT, PRESSURE only. SEARCH is already
  dead given §5.
- **What hangs on it:** the stress table, the card deck, the UI, and how much
  variety a 10-minute session can carry.
- **Resolved by:** T10.

### OD-4 · F3 and F4 semantics
- `CLUE_LOCK` and `QUIET_CULPRIT` are names without definitions. The decision log
  says to start with F1 + F4, but F4 has never been specified.
- **Resolved by:** T11. Claude may draft candidate definitions, but Juan approves
  them, and each must be machine-checkable by the validator.

### OD-5 · Interaction mechanics
- **Problem:** the June loop (tap a card → read → accuse) is mostly reading.
  It needs a verb, risk, and visible payoff.
- **Candidates:** `docs/MECHANICS.md`. Tier 1 is Objection!, The Board
  (timeline × floor plan), Tells, The Squeeze, Breakthrough streaks,
  Reconstruction, and Par + share grid.
- **Fixed constraint (decided 2026-10-26):** the player has at most three verbs:
  Ask, Object, Accuse. Every mechanic must be pre-writable (§9), validator-safe
  (§6) and measurable by the playtest panel.
- **Resolved by:** T22, from playtest data.

---

## Amendments

| Version | Date | Change | Decision log |
|---|---|---|---|
| — | — | *No amendments; not yet frozen.* | — |
