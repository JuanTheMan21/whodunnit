# WHODUNIT — Task Board

> **Iteration 2 (2026-10-26):** automate the mechanic proof, then build the product.
> **Loop:** `/prime` → `/build-task T2` → `/checkpoint` → `/clear`
>
> One task per session. Never start a task whose dependencies are not 🟢.
> Every **Done when** is a command that passes or fails. Nothing is "checked by reading".

## Board

| ID | Task | Group | Status | Depends | Size |
|:---|:-----|:------|:-------|:--------|:-----|
| T1 | Repo cleanup, snapshot branch, scaffolding v2 | G0 Foundation | 🟢 DONE | — | M |
| T2 | One LLM client + migrate off dead Groq model | G0 Foundation | 🟢 DONE | — | M |
| T3 | Dependency manifest + tests to pytest | G0 Foundation | 🟢 DONE | T2 | S |
| T4 | Clear the ruff lint backlog | G0 Foundation | 🟢 DONE | T3 | S |
| T5 | Case-as-facts schema | G1 Case engine | 🔴 TODO | T3 | M |
| T6 | Solver validator (moves the sandbox into `backend/engine/`) | G1 Case engine | 🔴 TODO | T5 | L |
| T7 | Nightly generation pipeline (LangGraph loop) | G1 Case engine | 🔴 TODO | T2, T6 | L |
| T8 | Playtest panel — random, exploit, smart | G1 Case engine | 🔴 TODO | T6 | M |
| T9 | Experiment harness — variants, paired seeds, KPI report | G1 Case engine | 🔴 TODO | T7, T8 | M |
| T10 | **DECIDE from data:** suspects, budget, card types (OD-1/2/3) | G2 Decide | 🔴 TODO | T9 | M |
| T11 | **DECIDE:** F3 and F4 definitions (OD-4) | G2 Decide | 🔴 TODO | T6 | M |
| T12 | **DECIDE from data:** generation model + corpus RAG keep/drop | G2 Decide | 🔴 TODO | T9 | S |
| T13 | **FREEZE** `docs/SPEC.md` v1.0 | G2 Decide | 🔴 TODO | T10, T11, T12, T22 | S |
| T14 | Supabase schema, RLS, spoiler-safe accuse | G3 Platform | 🔴 TODO | T13 | M |
| T15 | Nightly publish job with eval gate (GitHub Actions) | G3 Platform | 🔴 TODO | T7, T14 | M |
| T16 | Game API v2 on precomputed cases + scoring | G3 Platform | 🔴 TODO | T14 | M |
| T17 | Design system — `/impeccable init` → `DESIGN.md` | G4 Product | 🔴 TODO | T13 | M |
| T18 | Character art pipeline + Rive stress states | G4 Product | 🔴 TODO | T17 | L |
| T19 | Frontend vertical slice — cards, suspects, clue board | G4 Product | 🔴 TODO | T16, T17 | L |
| T20 | Capacitor iOS + Android builds | G4 Product | 🔴 TODO | T19 | M |
| T21 | Landing page — "AI agents playtest a murder mystery" | G4 Product | 🔴 TODO | T18 | S |
| T22 | **DECIDE from data:** interaction mechanics (OD-5) | G2 Decide | 🔴 TODO | T8, T9 | M |
| T23 | Prototype case 2 (space) + logic redesign from playtest | G2 Decide | 🟢 DONE | — | M |
| T24 | LLM timeouts vs ~119 s Nemotron generation | G0 Foundation | 🔴 TODO | T2 | S |
| T25 | Setting-kit + storyboard schema (Nemotron fills kit IDs) | G1 Case engine | 🔴 TODO | T5 | M |
| T26 | Rebuild Halcyon to daily format v1 + checker v2 + voices | G2 Decide | 🟢 DONE | T27 | L |
| T27 | Spike: one HyperFrames intro screen (MP4 + live text) | G4 Product | 🟢 DONE | — | S |
| T28 | Art pipeline pick (portrait/room pool) from research | G4 Product | 🔴 TODO | T27 | M |
| T29 | Sync DRAFT SPEC.md with daily format v1 + architecture v2 | G2 Decide | 🔴 TODO | — | S |
| T30 | Fix t11_formula_proposals.md checker-coverage overclaim vs checker v2 | G2 Decide | 🔴 TODO | T26 | S |
| T31 | Port checker v2 fairness rules into the Python validator | G1 Case engine | 🔴 TODO | T26 | M |
| T32 | Spike: game feel — engine cinematic, torch search, objection juice | G4 Product | 🟢 DONE | T26 | S |
| T33 | Spike 2: case board, text-fit layout, iPhone hardening, QA harness | G4 Product | 🟢 DONE | T32 | M |
| T34 | Full game, new case "Murder on Masala Masters", in the Pixi kit (kit/ + case/ + stage.js split) | G4 Product | 🟢 DONE | T33 | L |

**Legend** — 🔴 TODO · 🟡 IN PROGRESS · 🟢 DONE · ⚪ BLOCKED
**Size** — S ≈ one session · M ≈ one to two · L ≈ split into sub-tasks when you get there

## KPIs this board exists to move

| KPI | Target | Produced by |
|---|---|---|
| Case validity (exactly one provable killer) | ≥ 90% after repair loop (spec gate ≥ 60% raw) | T7, T9 |
| Skill gap | smart ≥ 80% solve, random ≤ 25% | T8, T9 |
| Exploit resistance | exploit ≈ random | T8, T9 |
| Session length | smart questions-to-solve × 40 s ∈ 10–20 min | T9 |
| Cost | ≤ free-tier daily request limits per nightly run | T2, T7 |

---

# G0 — Foundation

## T1 · Repo cleanup, snapshot branch, scaffolding v2 — 🟢 DONE

Done 2026-10-26. Everything removed is on `wip/phase-3.5-snapshot` (942d4ee).
Removed: the PRD, both landing pages, `/search-room`, `rag/pipeline.py`,
`mcp_server/`, dead tests, the labeler and issue templates, and the generic
skills. Added: builder, reviewer and eval agents, eight curated skills,
impeccable and graphify.

## T2 · One LLM client + migrate off the dead Groq model — 🟢 DONE

> **Shipped scope differs (2026-11-09):** the client is OpenRouter-only. The NVIDIA and Groq
> fallback below was cut on Juan's call; see DECISION_LOG 2026-11-09.

**Why.** Groq decommissioned `llama-3.3-70b-versatile` on 2026-08-16, so every
generation call fails today. There are four call sites, each building its own
`ChatGroq` with `verify=False`.

**Scope.** Create `backend/llm/client.py`, one OpenAI-compatible client:
- Provider chain: OpenRouter (`nvidia/nemotron-3-ultra-550b-a55b:free`) → NVIDIA
  build → Groq (`openai/gpt-oss-120b`). Each provider's base URL, key and model
  come from env, and a provider is skipped when its key is unset.
- Named tiers `heavy` / `light`, so callers never name a model.
- Timeout, exponential backoff on 429, then fall through to the next provider.
- Per-run accounting of requests and tokens, and a `BudgetExceeded` raised at a
  configurable daily request cap.
- `INSECURE_TLS=1` is the only way to get `verify=False`. The default is secure.

Migrate `generator.py`, `agents/nodes.py`, `tests/groq_test.py` and
`phase_3_5_test/generator.py`. Drop `langchain-groq` from requirements.
Document the new keys in `.env.example`.

**Done when.**
- `pytest -m "not integration"` passes, including mocked-transport tests for
  fallback, backoff, budget stop and the TLS flag.
- `grep -rn "llama-3.3\|verify=False\|ChatGroq" backend phase_3_5_test` finds
  nothing outside `llm/client.py`.
- `pytest -m integration -k llm` gets one real completion (needs one key).

## T3 · Dependency manifest + tests to pytest — 🟢 DONE

**Done when.** `pip install -r backend/requirements.txt` into a **fresh** venv
succeeds, `uvicorn main:fastapi_app` starts, and `smoke_test.py` is a pytest test
marked `integration`. Pins match what actually runs.

## T4 · Clear the ruff lint backlog — 🟢 DONE

**Done when.** `ruff check . && ruff format --check .` passes on the whole tree,
and CI's `python-lint` job is switched from changed-files to full-tree.

## T24 · LLM timeouts vs ~119 s Nemotron generation

Case generation on Nemotron takes ~119 s (Juan: acceptable). `LLM_TIMEOUT_S`
defaults to 120 and `smoke_test.py` waits 60 s, so both sit on or under the
real latency. **Done when** both are configurable, the defaults have headroom
over a measured p95, and `pytest -m integration` passes twice in a row.

---

# G1 — Case engine

## T5 · Case-as-facts schema

**Why.** Contradictions can't be checked fairly in free text. A case becomes data:
each suspect makes **claims** (who, where, when, with whom), clues **support or
refute** claims, and the LLM only writes prose for claims. Clashes then fall out
of the data: two claims that cannot both be true, or a claim refuted by a clue.

**Scope.** Pydantic models in `backend/engine/`. The suspect count and the card
set are **parameters**, not constants (OD-1 and OD-3 are still open). Also a
`player_view(case)` projection that structurally cannot contain server-only fields.

The schema must already carry what the OD-5 Tier 1 mechanics need
(`docs/MECHANICS.md`), even before they're decided, so they can be tested
without a rewrite:
- every claim has `room` + `time_window`, which The Board plots and checks for reachability;
- the house floor plan as a room adjacency graph with walk times;
- `objection(claim_a, claim_b | clue)` → `conflict | no_conflict`, the exact verb;
- a per-line `tell` flag, plus each suspect's non-murder `secret`, so tells have innocent causes;
- optional unlockable reveals (forensics / wiretap / polygraph) tagged as non-required.

**Done when.** Unit tests prove: clash detection on hand-built fixtures; the
objection verb on every claim pair of a fixture; an impossible-route detection;
and that `player_view` output never contains a server-only key for any fixture
(property test).

## T6 · Solver validator

**Why.** "Exactly one provable killer" should be *proven* by enumeration, not
pattern-matched. This replaces `phase_3_5_test/f1_validator.py`'s check groups
and retires the 430 duplicated sandbox lines.

**Scope.** For each suspect, can a player holding only `player_view` information
derive guilt via a clash plus a clue? Include formula conformance (F1, F2),
red-herring fairness, and "more than one route" (≥2 distinct winning pairings).
Port the validator and harness into `backend/engine/` and delete the
`phase_3_5_test/` copies (log the decision).

**Done when.** The self-test fixtures pass: valid, two-killers, zero-killers,
unfair herring, single-route. `python -m engine.validator --selftest` prints
`TRUSTWORTHY`. Update the `case-formulas` skill to match.

## T7 · Nightly generation pipeline

**Scope.** A LangGraph graph with real conditional edges:
`generate → validate → (pass) prewrite_dialogue → publish | (fail) repair → validate`,
capped at N repairs and then a fresh generate. Dialogue is pre-written per
card × suspect × stress band. The CLI is `python -m engine.daily --date YYYY-MM-DD --out cases/`.

**Done when.** A recorded-fixture test runs the full graph offline. One live run
produces a validated case file and reports its request count, which must sit
under the daily cap.

## T8 · Playtest panel

**Scope.** Three players, all consuming only `player_view`:
- **random**: taps random cards and accuses at random. No LLM.
- **exploit**: hammers PRESSURE on one suspect, then accuses the most stressed one. No LLM.
- **smart**: an LLM (`light` tier) reasoning over the clue board.
- **tells-only**: accuses whoever showed the most tells. No LLM. This proves tells can't convict alone.

**Done when.** On fixture cases: random solves ≈ 1/N over 1,000 seeds, exploit is
deterministic, and smart solves a hand-built easy case.

## T9 · Experiment harness

**Scope.** `python -m engine.experiment --variant suspects=4,5 --n 30 --seed 1`.
It uses paired seeds across variants, separates API, quota and logic failures,
and writes JSON plus the `eval-runner` report block. It resumes after a quota stop.

**Done when.** A tiny live run (n=3 per arm) produces a complete report, and a
forced-quota run reports "generated k of n, stopped on quota".

---

## T25 · Setting-kit + storyboard schema

Per-case variety comes from setting kits (building, 6 rooms with icons,
weather, palette, death floor, sealed-scene animation) combined with object and
portrait-part libraries. Nemotron fills a storyboard JSON with kit IDs plus
text and never draws; the validator rejects unknown IDs. **Done when** the
schema validates Greyhallow and the T23 space case, and an unknown kit ID is a
failing unit test.

---

# G2 — Decide, then freeze

## T10 · DECIDE from data: OD-1, OD-2, OD-3

`eval-runner` runs 4 vs 5 suspects, budget levels, and 3 card types vs the
legacy set. Juan picks from the report. **Done when** each OD is folded into spec
text with a `DECISION_LOG.md` entry that quotes the numbers and has a real
Rejected line.

## T11 · DECIDE: F3 and F4

Claude drafts machine-checkable definitions and Juan approves them, or drops
them from V1. **Done when** the validator encodes them and the self-test has a
fixture for each.

## T12 · DECIDE from data: model + corpus

Nemotron 3 Ultra vs gpt-oss-120b on validity rate, repair count and requests per
valid case. Corpus RAG on vs off: if validity and variety don't drop without it,
delete ChromaDB and sentence-transformers (and PyTorch with them).

## T22 · DECIDE from data: interaction mechanics (OD-5)

`eval-runner` runs the game with and without each Tier 1 mechanic in
`docs/MECHANICS.md`, scored by that file's "how each idea gets tested" table.
Juan picks which ship in V1. **Done when** OD-5 is folded into spec text with the
numbers quoted, every adopted mechanic has a validator rule and a playtest metric,
and the session length still lands in 10–20 min.

## T23 · Prototype case 2 (space) + logic redesign from playtest — 🟢 DONE 2026-11-19 (closed by T26)

Juan's playtest of the Greyhallow artifact (v3.1) found: not cinematic enough;
confronting one suspect three times gives the killer away; the player isn't told
how many people lie or how the mechanic works; the reconstruction answers were
obvious (clock stopped at 10:31, body found in place) and the weapon list held
items the case never mentioned. Build a **new, separate artifact** with a
space-themed case and its own setting kit that fixes all four: innocents with
provable secret lies (a proven lie cracks them but reveals an innocent secret),
the killer found by combining facts rather than by crack count, an up-front rules
card ("one killer, N people lie"), reconstruction that needs deduction with
choices drawn only from introduced items, and CSS/SVG cinematics (no video).
Any new formula shapes are written up as *proposals* for T11, not settled.
**Done when** the artifact is published, a browser run plays it to the end with
no console errors, and every reconstruction choice appears earlier in the case.

**Status 2026-11-18:** The Halcyon Relay artifact is published (v4) and plays to the end with no
console errors. `check_case.mjs` passes 10/10. The adversarial review says **FIX FIRST**: B1, a
non-unique killer, because the D-7 → Nadia link rests on a confession. Juan then chose daily
format v1 (`docs/proposals/daily_format_v1.md`), so the fix lands in T26 rather than as a patch here.
T23 closes when T26 ships.

## T26 · Rebuild Halcyon to daily format v1 + checker v2 — 🟢 DONE 2026-11-19

Cut Halcyon to the fixed format: 4 suspects, 4 rooms (a 2×2 map), 1 lie each, 6 exhibits, one
moment, no clock times, and a reconstruction of Where / With what / The mark. Add the 5-screen
intro, the first-play guided move and the case sheet strip.

Checker v2 adds the fairness rules from the format doc: deciding facts come from exhibits,
innocents' proofs alone don't name the killer, rules are checked for integrity, and the fixed
counts are enforced. It also resolves the T23 review findings B1, M1–M5, m1–m8.

**Voices (Juan, 2026-11-19: "do both in task 26"):**
- **Kokoro audition:** about 8 voices reading the same 4 suspect lines on one page. Juan picks the
  4 suspect voices and the narrator by ear.
- **Voice the case:** the narrator on the 5 intro screens, each suspect's answer when a card is
  turned, each proven-lie reaction, and the confession. That's about 22 clips.
- Sound stays off until the player taps it, and every line is also shown as text.

**Done when** `node check_case.mjs` passes on the new case and fails on a broken case for every new
rule, a browser run plays it to the result with 0 console errors and the voice lines playing, and
`code-reviewer` reports no BLOCKER.

## T27 · Spike: one HyperFrames intro screen — 🟢 DONE 2026-11-18 (numbers in DECISION_LOG.md)

Render intro screen 1 (the title shot) as a 3–5 s MP4 with HyperFrames, settling on its last
frame, with the words as live HTML over it and a Next button. Measure file size, render time,
quality on a phone, and whether rendering is free and local. **Done when** the clip plays inside
the artifact with live text and a working Next button, and those numbers are logged in
DECISION_LOG.md.

## T28 · Voice + art pipeline pick

Use `docs/research/toolkit_2026-11.md` to choose the TTS engine (Kokoro is the candidate) for 4
suspect voices plus a narrator, and the image model and consistency method for portraits and
rooms. Licences must allow commercial use. **Done when** one suspect line is voiced and one
portrait is generated at $0, both embedded in the prototype, with licences recorded.

## T29 · Sync DRAFT SPEC.md with daily format v1 + architecture v2

The spec-auditor (2026-11-19) found SPEC.md stale against several of Juan's choices. These are:
- `docs/proposals/daily_format_v1.md`: 4 suspects, 4 rooms, 1 lie each, 6 exhibits, no clock times,
  and the Where / With what / Mark reconstruction.
- `architecture_v2.md`: LangGraph runs the nightly pipeline (judge, bot panel and media stages), and
  confront and accuse are edge functions.
- The 5-screen MP4 intro.

The stale parts are the OD-1/2/3/5 text, §3 (the `4→3→2→1` readout), §5 ("3 clues"), §9 (the
pipeline stages and the "stress band" dialogue), and §8/§10 (intro and art). Record the
prototype format against each open OD without closing them (T10/T22 still decide). Add the
exhibit-only fairness rule. **Done when** spec-auditor reports no drift against the three proposal
docs, and every OD still reads as open.

## T30 · Fix the checker-coverage overclaim in `t11_formula_proposals.md`

That doc claims checker coverage of P2–P5 that the prototype checker never had. Rewrite each claim
against checker v2's actual check ids (`web/prototypes/halcyon_v1/check_case.mjs`), or mark it as
not yet checked. **Done when** every coverage claim in the doc names an existing check id that
fails on a mutation in `test_checker.mjs`, or is explicitly marked "unchecked".

## T31 · Port checker v2's fairness rules into the Python validator

The case generator (`phase_3_5_test/`) should be held to the same rules as the prototype:
- exhibit-grade facts;
- innocents-only ≠ killer;
- integrity;
- every axis necessary;
- crime-in-exhibit;
- the fixed counts;
- no clock times.

**Done when** `pytest` runs a Python port of each rule against the Halcyon v1 case (passes) and
against one mutation per rule (fails), mirroring `test_checker.mjs`.

## T32 · Spike: game feel

Juan, 2026-11-19: v1's HyperFrames clips and flat art "look like absolute shit". Greyhallow's motion and
cut-paper intro were better. The test is one small slice in a real 2D renderer (PixiJS), using
Halcyon v1 data and keeping Greyhallow's grammar ("paper is laid down"):
- an in-engine cinematic intro;
- a torch-beam search of one dark room;
- one interrogation with expression states and voice;
- an Objection-style confront with full juice and synthesized sound.

**Done when** the spike is published as an artifact, plays end to end with 0 console errors at
375×667 and 1440×800, and Juan has judged it by feel next to v4 and Greyhallow. That verdict
decides whether T25 and T28 build on this template.
Verdict, 2026-11-20: Juan loves the feel and the music. Two gaps: text overlaps its card, and there is no case board yet. Continued in T33.

## T33 · Spike 2: case board + QA harness

The spike gains a cork Case Board: pinned statements and exhibits, red string drawn when a lie breaks, and the reconstruction strip (Where / With what / The mark / Who). Cards size themselves to their text. The spike is hardened for iPhone Safari: audio unlock, safe areas, touch, a DPR cap. A reusable QA harness lives at web/prototypes/qa/.

**Done when** web/prototypes/qa/qa_run.py passes on the spike with 0 console errors, 0 overlap or overflow findings, 0 stale objects and 0 stuck fades, on WebKit iPhone SE, iPhone 15 portrait and landscape, and on Chromium 1440×800 and reduced motion.

## T34 · Full game in the Pixi kit: Murder on Masala Masters

Juan, 2026-11-20, asked for a new theme and new characters: Feba John, Juan Antony, Bob and Emran Hashmi, with Emran as the killer. The case is masala/case/case.js, which passes check_case v2 19/19, mirrors Halcyon structure for the same difficulty, and has 22 Kokoro clips. The game gets: cinematic, map hub, 4 rooms to search, 4 suspects × 3 cards, objections, board, accuse, result and confession. Code splits into kit/ (generic, reused per case) and case/ (data). Difficulty is identical to v1: the same format and checker, rules, needs, 3 strikes and early hint, and the visuals give no answer away.

**Done when** check_case.mjs passes on the copied case, a node logic test solves the case through kit/rules.js, qa_run.py passes on all T33 devices with a full scripted solve plus a 3-strike loss, and code-reviewer reports no BLOCKER.

## T13 · FREEZE `docs/SPEC.md` v1.0

**Done when** the status line reads FROZEN, an edit is blocked by the hook,
`/amend-spec` works on a trivial change, and `spec-auditor` reports no drift.

---

# G3 — Platform

## T14 · Supabase schema, RLS, spoiler-safe accuse

Tables `daily_cases` (with the player-view and server-only parts split),
`player_results` and `streaks`. RLS keeps the server-only part unreadable by
`anon` and `authenticated`. Accusation is checked in a server function.
**Done when** an automated test with the anon key cannot read `killer_id` before
a successful accuse.

## T15 · Nightly publish job with eval gate

A GitHub Actions cron runs T7 and publishes only a validated case. On failure it
publishes from a banked queue and opens an issue. **Done when** a dry-run workflow
passes and a forced failure publishes the fallback.

## T16 · Game API v2 + scoring

Interrogation becomes a lookup into pre-written dialogue. The question budget,
the clue board and real scoring replace the hardcoded 1000. The one-shot
WebSocket is retired. **Done when** the API tests cover a full game and
`code-reviewer` finds no spoiler leak.

---

# G4 — Product

## T17 · Design system

`/impeccable init`, then `DESIGN.md`: brand, tokens, type, motion, card anatomy,
suspect portrait anatomy, and an `apple-hig-expert` audit. **Done when**
`DESIGN.md` exists and `npx impeccable detect` runs clean on a token showcase page.

## T18 · Character art pipeline + Rive

About 25 characters in one locked style, each with calm / nervous / cracking
expressions, plus Rive state machines driven by stress. Image-model choice is
part of the task (free tier first). **Done when** a script regenerates the set
from a style file and `impeccable-finish-reviewer` passes it.

## T19 · Frontend vertical slice

React + TypeScript + Tailwind v4 + Motion. One full daily game on the web: case
intro → interrogate → clue board → accuse → result. **Done when**
`npm run lint && npm run build` pass, `impeccable detect` is clean, Playwright
plays a full game, and `impeccable-finish-reviewer` approves it.

## T20 · Capacitor iOS + Android

**Done when** the Android debug APK builds in CI, an iOS build passes
(this needs a Mac or a cloud runner, a decision for later), and haptics fire on
card play.

## T21 · Landing page

The "AI agents playtest a murder mystery" angle, with the real KPI numbers from
T9 and T10. **Done when** `impeccable detect` is clean and it's deployed.
