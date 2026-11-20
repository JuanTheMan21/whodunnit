# CLAUDE.md

WHODUNIT is a daily murder-mystery game for web (then iOS and Android). Every player
gets the same case each day: four suspects, each lies once; the player asks question
cards, searches rooms for exhibits, breaks lies by confronting a statement with an
exhibit, reconstructs where / with what / the mark, and names the killer.
**Current gate:** an LLM (Nemotron) writes cases that pass the fairness checker,
measured automatically; the game shell around the case (detective, streaks, accounts)
comes next. See `TASKS.md`.

## The document contract

| File | Role | Write mode |
|---|---|---|
| `docs/SPEC.md` | The design: what the game *is* | `DRAFT` = open decisions stay open. `FROZEN vN` = hook-locked; change only via `/amend-spec` |
| `DECISION_LOG.md` | Why choices were made, and what was rejected | **Append only** |
| `HANDOFF.md` | Session baton: state, next step, breakage | Overwritten by each `/checkpoint` |
| `TASKS.md` | Backlog as task cards with machine-checkable "Done when" | Status updates as work lands |

If code and a FROZEN spec disagree, **the code is wrong**. While the spec is DRAFT,
never let code silently settle an `## Open Decisions` entry. That is its own task.
Volatile facts (what is broken, what is next) belong in `HANDOFF.md`, never here.

## The session loop

```
/prime              # handoff + task board + spec status + code graph — no source reads
/build-task T3      # plan → approval → builder agents → code-reviewer → verify
/checkpoint         # gates, rewrite HANDOFF.md, append DECISION_LOG.md, propose a commit
/clear
```

**Never commit without asking. Never push.**

## Automation, not manual checks

Nothing is "verified by Juan reading it". Every task's Done-when is a command
that passes or fails. Mechanic questions (suspect count, question budget, card
types) are answered by `eval-runner` running each variant through the validator
and the agent playtest panel. Juan picks from the numbers.

## Agents and skills

| Agent | Model | Use for |
|---|---|---|
| `backend-builder` | sonnet | Python under `backend/`, with tests |
| `frontend-builder` | sonnet | The game under `web/game/` (Pixi kit; `web/game` is the design system until `DESIGN.md` exists), with `web/qa` runs |
| `code-reviewer` | opus | Read-only adversarial review of the diff |
| `eval-runner` | sonnet | Validation batch + playtest KPIs |
| `spec-auditor` | sonnet | Code vs `docs/SPEC.md` drift |
| `impeccable-*` | inherit | Design finish review, DESIGN.md, assets |

Project skills: `session-capture`,
`impeccable` (anti-slop UI; its hooks are in `settings.local.json`),
`apple-hig-expert`, `senior-frontend`, `senior-backend`, `senior-prompt-engineer`,
`agent-regression-evals`, `adversarial-reviewer`, `red-green-proof`,
`llm-cost-optimizer`.

**Token discipline:** locate code with `graphify query "…"` / `graphify explain X`
before opening files. Refresh the graph with `graphify update .` (local, free).
Delegate bulky reads to agents; keep a few-line edit inline.

## Architecture (as built)

```
web/game/      the game: static HTML + PixiJS 7 + GSAP from cdnjs, no build step
  kit/         generic engine (no case strings): rules.js (pure logic), scenes/, props/, qa.js
  case/        case.js (all words + logic, the CASE block) + stage.js (declarative staging)
  voices/clips the recorded lines, one mp3 per key
web/checker/   fairness checker: check_case.mjs (23 rules) + mutation tests
web/qa/        Playwright visual audit on 5 devices + planted-bug mutations
web/voices/    TTS tooling (Kokoro, Chatterbox) and the audition page; venvs untracked
backend/llm/   the one LLM client (OpenRouter / Nemotron), for case generation
```

- **A case is data.** `case.js` + `stage.js` are everything that changes per day; the
  kit never names a case. An LLM is meant to write both; the checker gates them.
- **No LLM at play time.** Lines are pre-written and pre-voiced; the game is static.
- **Fair = the checker passes.** Exhibit-sourced facts solve to one killer; every card
  carries a lie; no question names an answer. Each rule has a mutation test.
- The kit uses an `F` global and IIFE files, which graphify cannot see (45 files
  yield no symbols). Read those files directly until they become ES modules.

## Hard rules

- **Spoilers:** the prototype ships the whole case to the browser (accepted for
  prototypes only). At launch, `killer`, `ANS.*.lie/real`, `RULES`, `PROVEN`,
  `CRIME` and `RECON.a` are server-only and checked server-side.
- **LLM calls** need a timeout, 429 backoff and token accounting. In any pass rate,
  report API failures separately from logic failures. Never merge them.
- TLS verification in `backend/llm/client.py` is gated behind `INSECURE_TLS`
  (a corporate-proxy workaround). Do not change it ad hoc.
- Python 3.11, PEP 604/585 types, files under 200 lines, `lower_snake_case.py`,
  no loose `.py` at the repo root. Hooks enforce or warn on all of these.
- Destructive shell commands are hook-blocked. Secrets live in `backend/.env`
  (reading it is denied). See `.env.example` for the shape.
- The GitHub remote is `JuanTheMan21/whodunnit` (two n's).

## Commands

```bash
npx http-server web/game -p 8080                 # play the game locally (any static server)
node web/checker/check_case.mjs                  # fairness checks on web/game/case/case.js
node web/checker/test_checker.mjs && node web/checker/test_balance.mjs   # checker mutation tests
node web/game/test/rules.test.mjs                # game rules (pure logic)
cd web && python qa/qa_run.py game/index.html --flow v3_win --parallel   # visual audit, 5 devices
cd web && python qa/qa_mutations.py              # planted bugs must turn the audit red
cd web/voices && node dump_lines.mjs && .venv_kokoro/Scripts/python gen_clips.py   # re-voice the case
pytest -m "not integration"                      # backend unit tests (what CI runs)
ruff check . && ruff format --check .
graphify update .                                # refresh the code graph
npx impeccable detect web/game                   # UI anti-pattern scan
```

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
