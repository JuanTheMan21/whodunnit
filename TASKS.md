# WHODUNIT — Task Board

> **Iteration 3 (2026-11-20):** the game exists (`web/game`, Masala Masters). Now make cases
> without a human, wrap the case in a game people return to, and launch for ₹0.
> **Loop:** `/prime` → `/build-task T35` → `/checkpoint` → `/clear`
>
> One task per session. Never start a task whose dependencies are not 🟢.
> Every **Done when** is a command that passes or fails. Nothing is "checked by reading".
> Builders get a time box (90 min) and run QA on 2 devices while iterating, 5 at the end.

## Board

| ID | Task | Milestone | Status | Depends | Size |
|:---|:-----|:----------|:-------|:--------|:-----|
| T35 | Ship Masala v3 (clean 5-device run, publish, Chatterbox re-voice) | M1 Ship v3 | 🟡 PARTIAL (QA + publish done; re-voice left) | — | S |
| T36 | Kit to ES modules (graphify can see it; real-app structure) | M0 Hygiene | 🔴 TODO | T35 | M |
| T37 | QA harness: one mutation set, fast/full modes, run budget | M0 Hygiene | 🔴 TODO | T35 | S |
| T38 | Split `backend/llm/client.py` under 200 lines + Nemotron timeouts | M0 Hygiene | 🔴 TODO | — | S |
| T39 | Agents, skills and SPEC.md describe the current game | M0 Hygiene | 🔴 TODO | — | S |
| T40 | Case + stage as JSON with a schema (the generator's contract) | M2 Content engine | 🔴 TODO | T36 | M |
| T41 | Stage checker: prop ids exist, exhibits reachable, no art tells | M2 Content engine | 🔴 TODO | T40 | S |
| T42 | Checker callable from Python (one implementation, JSON out) | M2 Content engine | 🔴 TODO | T40 | S |
| T43 | Generation loop: Nemotron writes a case, checker grades, retry | M2 Content engine | 🔴 TODO | T38, T41, T42 | L |
| T44 | AI play-test panel: random / greedy / smart bots on `rules.js` | M2 Content engine | 🔴 TODO | T40 | M |
| T45 | Voice pipeline per case (Chatterbox on GPU, cast from stage) | M2 Content engine | 🔴 TODO | T35, T40 | M |
| T46 | Theme pack 2: a new setting from the prop/room/face library | M2 Content engine | 🔴 TODO | T36, T40 | L |
| T47 | **DECIDE from data:** difficulty knobs (strikes, hints, card count) | M2 Content engine | 🔴 TODO | T44, T57 | S |
| T48 | Lead detective: design note → art, voice, coaching lines | M3 Game shell | 🔴 TODO | T35 | M |
| T49 | Teaching feedback on strikes (mistake type, never the answer) | M3 Game shell | 🔴 TODO | T48 | S |
| T50 | Streaks, rank and cosmetic unlocks (local first) | M3 Game shell | 🔴 TODO | T48 | M |
| T51 | Home screen, daily rotation, countdown, archive | M3 Game shell | 🔴 TODO | T36 | M |
| T52 | Share card: text grid + image, with streak and rank | M3 Game shell | 🔴 TODO | T50 | S |
| T53 | Supabase: cases table + server-side confront/accuse (spoiler-safe) | M4 Platform | 🔴 TODO | T40 | M |
| T54 | Accounts: anonymous by default, optional Google/email, streak sync | M4 Platform | 🔴 TODO | T50, T53 | M |
| T55 | Nightly publish job: generate → check → play-test → 7-day buffer | M4 Platform | 🔴 TODO | T43, T44, T45, T53 | M |
| T56 | Hosting: Cloudflare Pages, domain, installable PWA | M4 Platform | 🔴 TODO | T51 | S |
| T57 | Human play-test, 10–20 people, instrumented | M5 Launch | 🔴 TODO | T35, T58 | S |
| T58 | Analytics funnel (PostHog) + error monitoring (Sentry) | M5 Launch | 🔴 TODO | T56 | S |
| T59 | Privacy policy + terms | M5 Launch | 🔴 TODO | T54, T58 | S |
| T60 | Landing page + 90-second clip | M5 Launch | 🔴 TODO | T56 | S |
| T61 | Portfolio case study (eval story + funnel numbers) | M5 Launch | 🔴 TODO | T43, T57 | S |
| T62 | Capacitor iOS + Android builds | Later | ⚪ PARKED | T56 | M |

**Legend** — 🔴 TODO · 🟡 IN PROGRESS · 🟢 DONE · ⚪ BLOCKED / PARKED
**Size** — S ≈ one session · M ≈ one to two · L ≈ split into sub-tasks when you get there

## KPIs this board exists to move

| KPI | Target | Produced by |
|---|---|---|
| Generator pass rate (checker, first try) | measured; ≥ 95% within 5 retries | T43 |
| Bot skill gap | smart solves ≥ 90%, random ≤ 10% | T44 |
| Human solve rate | 40–70% (hard but fair) | T57 |
| Time to solve | median 8–15 min | T57, T58 |
| Day-1 return | ≥ 25% of finishers | T58 |
| Share rate | ≥ 15% of finishers | T52, T58 |
| Cost | ₹0 beyond the Claude plan and a domain | T43, T55, T56 |

---

# M1 — Ship Masala v3

## T35 · Ship Masala v3

The balanced-cards case, tap → tap → CONFRONT, and the coach card are built in `web/game`.
The last full run left 4 "nudge runs off the screen" findings, and a later fix-run was
contended and unreadable. Then re-voice with Juan's picks (memory: voice-cast-picks).

**Scope.** Fix the nudge overflow; one clean full QA run; publish a new artifact; install
the CUDA build of PyTorch into `web/voices/.venv_cb` (ask first, ~2.5 GB) and re-render the
22 clips with Chatterbox (narrator stock; Feba, Emran, Bob Indian clone; Juan Kokoro hm_omega).

**Done when.**
- `cd web && python qa/qa_run.py game/index.html --flow v3_win --parallel` and `--flow v3_lose`: 0 findings, 5 devices.
- `cd web && python qa/qa_mutations.py`: every mutation RED on its own finding, baseline green.
- `node web/checker/check_case.mjs` all pass; `node web/game/test/rules.test.mjs` all pass.
- `web/voices/.venv_cb/Scripts/python -c "import torch; assert torch.cuda.is_available()"` passes, and 22 clips exist in `web/game/voices/clips/`.

**Status (2026-11-20).** ✅ QA: v3_win and v3_lose 0 findings on 5 devices; mutations 7/7 RED; checker
and rules pass. ✅ Published (Kokoro voices): https://claude.ai/artifact/S2n45eoexynsVWXmzcamsh.
❌ Left: the CUDA torch wheel (2.5 GB) downloads at ~1 MB/s. A plain `pip install torch==2.6.0 --index-url …/cu124`
is a no-op because the CPU 2.6.0 already satisfies it. Use `torch==2.6.0+cu124 --force-reinstall --no-deps`,
plus a matching torchaudio `+cu124`. Then `node web/voices/dump_lines.mjs`,
`.venv_cb/Scripts/python gen_clips_cb.py cb`, `.venv_kokoro/Scripts/python gen_clips_cb.py kokoro`
(the script is written but has never run), update the `stage.js` voice durations, and re-run QA with `--sound` on iphone_se and desktop_1440.

---

# M0 — Hygiene

## T36 · Kit to ES modules

**Why.** The kit's IIFE + `F` global pattern is invisible to graphify (45 files, no symbols)
and is not how the real app should be structured. No build step: native `<script type="module">`.

**Done when.**
- `grep -rL "^export\|^import" web/game/kit --include=*.js` lists nothing.
- `graphify update . && graphify explain "objection"` returns the objection module with its callers.
- T35's QA commands still give 0 findings and every mutation RED.

## T37 · QA harness: one mutation set, fast/full modes

**Why.** Mutations live in five chained files (spike → data → v2 → v3); runs took hours.

**Done when.**
- `web/qa/qa_mutations*.py` is one data file plus the runner, each under 200 lines.
- `python qa/qa_run.py … --fast` runs 2 devices; the default runs 5. A run aborts any device after 10 min with an `error` finding.
- `python qa/qa_mutations.py` finishes in under 20 min on this laptop.

## T38 · Split the LLM client + Nemotron timeouts (was T24)

**Done when.**
- Every file in `backend/llm/` is under 200 lines; `pytest -m "not integration"` passes.
- `LLM_TIMEOUT_S` defaults above a measured p95 for a full case generation, and `pytest -m integration -k llm` passes twice in a row.

## T39 · Agents, skills and SPEC.md describe the current game (was T29, T30)

**Done when.**
- `grep -rln "frontend/\|phase_3_5_test\|LangGraph\|run_validation\|stress band" .claude docs/SPEC.md CLAUDE.md` finds nothing outside `docs/proposals/` and `DECISION_LOG.md`.
- `spec-auditor` reports no drift between `docs/SPEC.md` and `web/`.

---

# M2 — Content engine

## T40 · Case + stage as JSON with a schema (was T5, T25)

**Why.** An LLM should emit data, not JavaScript. `case.js` / `stage.js` become `case.json` /
`stage.json`, loaded by the kit; a JSON Schema states every field the generator must fill.

**Done when.**
- `web/game/case/case.json` and `stage.json` validate against `web/checker/schema/*.json` (`node web/checker/validate_schema.mjs`).
- The checker, `rules.test.mjs` and T35's QA run pass on the JSON case.

## T41 · Stage checker

**Done when.** `node web/checker/check_stage.mjs` fails, each on its own rule, for mutated stages
with: an unknown prop id, an exhibit in a room that does not exist, an exhibit off-frame, and
one suspect's rig or weapon prop drawn differently (a tell). The shipped stage passes.

## T42 · Checker callable from Python (was T31)

One implementation (JS). Python calls it; it is never ported.

**Done when.** `node web/checker/check_case.mjs --json case.json` prints `{ok, checks:[…]}`, and
`pytest backend/tests/test_checker_bridge.py` passes for one good and one broken case.

## T43 · Generation loop (was T7, T9, T12)

Nemotron (OpenRouter, free tier) writes `case.json` + `stage.json` from a theme pack; the checker
grades; failures go back with the failing check messages; up to 5 tries.

**Done when.** `python backend/generate.py --n 20 --theme kitchen` writes a report with: first-try
pass rate, pass rate within 5 tries, the top failing checks, tokens and wall time per case, and
API failures counted separately from logic failures.

## T44 · AI play-test panel (was T8)

Bots play a case through `kit/rules.js` (no UI): random, greedy (confronts whatever is
reachable), smart (reasons from proven facts).

**Done when.** `node web/checker/playtest.mjs web/game/case/case.json --runs 200` reports solve
rate and mean strikes per bot, and the Masala case meets the bot skill-gap KPI.

## T45 · Voice pipeline per case

**Done when.** `stage.json` declares a cast (voice id + engine per speaker), and
`web/voices/voice_case.py case.json` renders every line, writes the clip durations into the
stage, and finishes a full case in under 10 min on the GPU.

## T46 · Theme pack 2 (was T28)

A new setting (e.g. a country house or a cruise ship): 4 rooms, ~15 props, face settings, a
palette. **Done when** a second hand-made case on it passes the checker, the stage checker and
T35's QA flows with 0 findings, without any edit to `web/game/kit/` outside `props/`.

## T47 · DECIDE from data: difficulty knobs (was T10, T22)

**Done when** a `DECISION_LOG.md` entry picks strikes, hint policy and card count, citing T44's
bot numbers and T57's human numbers.

---

# M3 — Game shell

## T48 · Lead detective

One recurring detective (not per case): narrates the intro and case file, coaches after strikes,
ranks up with the player. Juan approves a design note first.

**Done when.** `docs/proposals/detective.md` is approved in `DECISION_LOG.md`; the detective rig
renders in the intro and on the talk screen; QA flows pass with 0 findings.

## T49 · Teaching feedback on strikes

**Done when.** A wrong confront shows a mistake-type line (e.g. "that exhibit is about where,
not what"), and a checker rule fails any hint text that contains a RECON answer or a suspect name
tied to a lie. A mutation test proves the rule.

## T50 · Streaks, rank, cosmetics

**Done when.** `node web/game/test/progress.test.mjs` covers streak increment, break, same-day
replay and rank thresholds; the result screen shows streak and rank (QA 0 findings).

## T51 · Home, daily rotation, countdown, archive

**Done when.** With `?date=YYYY-MM-DD` the game loads that day's case; QA flows cover home →
today's case → result → archive with 0 findings.

## T52 · Share card

**Done when.** The share text contains no RECON answer or suspect name (a test asserts it), and
the share image renders at 1080×1350 in the QA run.

---

# M4 — Platform

## T53 · Supabase cases + server-side checks (was T14, T16)

**Done when.** The browser payload for a day's case contains none of `killer`, `lie`, `real`,
`RULES`, `PROVEN`, `CRIME`, `RECON.a` (a test greps the response); confront and accuse are edge
functions; RLS tests pass.

## T54 · Accounts

**Done when.** An anonymous player's streak survives a reload; after Google sign-in it appears on
a second browser (Playwright test).

## T55 · Nightly publish job (was T15)

**Done when.** A GitHub Actions workflow generates, checks, play-tests and voices one case,
stores it only if every gate passes, and keeps ≥ 7 days queued; a dry run on a fork succeeds.

## T56 · Hosting

**Done when.** The game is served from Cloudflare Pages on the domain, installs as a PWA
(Lighthouse PWA pass), and loads in under 3 s on a throttled 4G profile.

---

# M5 — Launch

## T57 · Human play-test

**Done when.** 10+ sessions are recorded with solve rate, time to solve, strikes and the
quit point, and summarised in `DECISION_LOG.md`.

## T58 · Analytics + errors

**Done when.** PostHog shows the funnel (open → intro done → first lie broken → accuse → share
→ return next day) from a test session, and a thrown test error appears in Sentry.

## T59 · Privacy policy + terms

**Done when** both pages are linked from home and sign-in and name every data processor used.

## T60 · Landing page + clip

**Done when** the page is live on the domain with the clip, and Lighthouse scores ≥ 90.

## T61 · Portfolio case study

**Done when** a public write-up includes the checker's rule list with mutation proof, T43's
pass-rate chart, T44's bot numbers and T57/T58's funnel.

## T62 · Capacitor builds (was T20) — ⚪ PARKED until the web game retains players.

---

# Archive

**Done:** T1 repo scaffolding · T2 LLM client (OpenRouter) · T3 deps + pytest · T4 ruff ·
T23 Halcyon case 2 + T23 findings · T26 daily format v1 + checker v2 + Kokoro voices ·
T27 HyperFrames intro spike (dropped for the Pixi kit) · T32 game-feel spike · T33 case board +
QA harness · T34 Masala Masters in the Pixi kit. Details: `DECISION_LOG.md` and git history.

**Dropped 2026-11-20** (design moved on; superseded by the tasks named):
T6 Python solver validator (→ T42) · T7 LangGraph generation pipeline (→ T43) · T8/T9 playtest +
experiment harness (→ T44, T47) · T10/T22 decide mechanics (→ T47) · T11 F3/F4 formulas (checker
replaced formulas) · T12 corpus RAG (corpus removed) · T13 SPEC freeze (→ T39) · T17 design
system (`web/game` is the system) · T18 Rive art pipeline (Pixi cut-paper kit) · T19 React
frontend (→ `web/game`) · T21 old landing page (→ T60) · T24 (→ T38) · T25 (→ T40) ·
T28 (→ T46) · T29/T30 (→ T39) · T31 (→ T42).
