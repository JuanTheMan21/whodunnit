# HANDOFF — 2026-11-19

> Rewritten every `/checkpoint`. This is the next session's only warm start.
> Start with `/prime`.

## Last session (2026-11-09 → 11-19, one long session)
Worked on: T23 (Halcyon Relay, the space case), then a redesign driven by Juan's playtest, then the
HyperFrames spike, toolkit research, architecture v2 and a build map.
Closed: **T27**. Still in progress: **T23**, which closes when T26 ships. New cards: **T26, T27, T28, T29**.

## Where the project stands
- **Prototypes.** Halcyon Relay (prototype case 2) is live at https://claude.ai/artifact/91eYznrf3zivqN4QqPKBTx (v4) and plays to the end with 0 console errors.
- **The checker isn't enough.** `check_case.mjs` passes 10/10, but the adversarial review says **FIX FIRST**. B1: Dex can still be argued as the killer, because the D-7 → Nadia link rests on a confession.
- **The format.** Juan then fixed the daily format in `docs/proposals/daily_format_v1.md`:
  - 4 suspects, 4 rooms (a 2×2 map), 1 lie each, 6 exhibits;
  - **no clock times**: one moment plus a "mark" trace;
  - a reconstruction of Where / With what / The mark, then Who;
  - a 5-screen HyperFrames MP4 intro with live text, a first-play tutorial and a case sheet strip.
- **The intro is viable.** The T27 spike rendered a title clip locally for free (395 KB, 4 s, 28 s to render). It plays in an artifact with live text and a Next button: https://claude.ai/artifact/642SNSucTz42WuFVbWVLrM
- **Architecture v2.** `docs/proposals/architecture_v2.md`: LangGraph orchestrates the nightly pipeline (Juan's choice), and confront and accuse are server-checked Supabase edge functions.
- **Research.** `docs/research/toolkit_2026-11.md`: Kokoro TTS, promptfoo judges (they can only reject), CPMpy/CP-SAT for uniqueness, Instructor, FLUX.2 klein 4B.
- **Build map.** Progress plus the infrastructure diagram: https://claude.ai/artifact/A8cTKrRxy6bSpQ52h5PQx2 (5/28 tasks done, about 38 sessions left).
- **The backend is untouched this session.** Gates are green: `ruff check .` is clean and 50/50 unit tests pass.

## Working tree
Everything since `984304a` is **uncommitted**: all of T1–T4, plus this session's docs (`docs/proposals/*`,
`docs/research/`), DECISION_LOG.md, TASKS.md, this file, and the new `web/prototypes/`. The prototypes are:
- `halcyon/halcyon.html` and `halcyon/check_case.mjs`. Run `node check_case.mjs halcyon.html` from that dir.
- `hyperframes_title/`, the composition. Run `npx hyperframes@0.9.67 render --quality looks -o title.mp4`.
- `intro_spike/index.html`.

A commit was proposed at this checkpoint.
**Lost to temp cleanup:** the Greyhallow source and `halcyon_case.js`. Greyhallow can be recovered with
`Artifact read` on https://claude.ai/artifact/RViF3BbkNu8CEZBCNr2frE. The CASE block lives inside `halcyon.html`.

## Next up
**T26: rebuild Halcyon to daily format v1, plus checker v2, plus voices.** Juan asked for both in one task.
- **Cut the case down.** Go from 7 rooms to 4, 9 exhibits to 6, and 2 lies each to 1. Drop the 21:xx timeline for one moment ("when the lights went out") and a mark (e.g. pollen on a sleeve).
- **Exhibit-grade facts.** Every deciding fact must come from an exhibit. Fix B1 by tying the code or mark to the killer through an exhibit.
- **New intro.** 5 screens as HyperFrames MP4s with live text and a Next button, using `web/prototypes/hyperframes_title` as the template. Add the first-play guided move and the case sheet strip.
- **Checker v2.** Fixed counts, exhibit-only deciding facts, innocents-only proofs ≠ killer, rule integrity (`s`/`e`/`needs` exist, no cycles), word-boundary matching. Address the review findings M1–M5 and m1–m8 as well. The M5 engine guards are `#app.inert` while a modal is open, and early returns on rules/accuse.
- **Voices.**
  - First a Kokoro audition page: about 8 voices reading the same 4 suspect lines. Juan picks 4 suspect voices and a narrator.
  - Then voice the narrator on the intro screens, suspect answers when a card is turned, proven-lie reactions and the confession. That's about 22 clips, off by default, with text always shown.
  - Installing needs pip `kokoro` plus about 330 MB of weights from Hugging Face. **Ask Juan before installing.**
- **Publish** as a new artifact version (or a new URL; keep v4 for comparison). Run a browser pass with 0 console errors and run `code-reviewer`.

## Open questions
- **Voice placement.** Proposed (intro narrator, answers, reactions, confession; none on UI chrome). Juan didn't object, but it isn't confirmed.
- **Retiring the play-time backend.** I *assumed* the LangGraph interrogation graph, `WS /interrogate` and the FastAPI in-memory sessions retire, because no LLM runs at play time. Juan only confirmed LangGraph for *generation*. Ask.
- **Web hosting** is undecided. Cloudflare Pages is proposed.
- **iOS runner** (T20). Repo rename `whodunnit` → `whodunit`?
- **F3/F4 semantics** (OD-4). Candidate shapes are in `docs/proposals/t11_formula_proposals.md`, but that doc overclaims checker coverage of P2–P5. Fix the wording in T26 or T11.
- **OpenRouter budget.** Juan added $10, so the `:free` cap should now be 1,000 requests a day at 20 a minute. That comes from OpenRouter's published policy and hasn't been verified on the dashboard.

## Known broken / drifting
- **SPEC.md drift** (spec-auditor, 2026-11-19), now card **T29**. OD-1/2/3/5 don't record the chosen prototype format, and §3 (`4→3→2→1`), §5 ("3 clues"), §9 (pipeline stages, stress bands) and §8/§10 (intro, art) are stale against the three proposal docs.
- **The backend still encodes the retired design.** That means 5 suspects (`session.py:11-17`, "1"–"5"), `cards_remaining=20`, the stress and credibility machinery (`main.py:57-58,110`, `nodes.py`), the WS graph and a hardcoded `score: 1000`. `/accuse` allows unlimited guesses. Leave it until T14–T16, but don't build on it.
- **Halcyon spoilers.** The prototype ships RULES/PROVEN to the client, so the `lent` proof names the killer. Accepted for a prototype only. The architecture says edge functions.
- **Stale Groq references:** `CLAUDE.md:63,88`, `pyproject.toml:47`, `.github/workflows/claude-review.yml:58`, `docs/GITHUB.md`, `.claude/skills/case-formulas/*`. CLAUDE.md's "Architecture (as built)" is also partly stale. A doc pass needs Juan's OK for CLAUDE.md.
- **Timeouts.** `LLM_TIMEOUT_S`=120 against roughly 119 s generation (T24).
- **`.impeccable/` path_guard** blocks the impeccable finish review and DESIGN.md. Juan can run `! npx impeccable update`.
- **Path guard roots.** The guard only allows `.claude/ .github/ backend/ docs/ frontend/ phase_3_5_test/ scripts/ supabase/ web/`, which is why the prototypes live in `web/prototypes/`.
- **Temp scratchpad files don't survive sessions.** Put anything worth keeping under `web/prototypes/` or `docs/`.
- **Groq key.** Rotate the previously exposed Groq key (Juan).

## How to resume
```
/prime
/build-task T26
```
Rules: never read `backend/.env`, never commit without asking, never push. Shell `>` redirection
and `rm -f` are hook-blocked: write files with Write, or with Node/Python `fs`. Append to DECISION_LOG.md with Edit.
Verify artifacts in Brave via Claude in Chrome (`browser_batch`). Python Playwright is available for headless audits.
