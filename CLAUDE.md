# CLAUDE.md

WHODUNIT is a daily murder-mystery game for web, iOS and Android. Every player
gets the same case each day. The player interrogates AI suspects by playing
question cards, catches a contradiction, pairs it with a clue, and accuses.
**Current gate:** prove that the generator produces fair, uniquely solvable cases,
measured automatically before any real UI is built.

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
| `frontend-builder` | sonnet | UI under `frontend/`, to `DESIGN.md` |
| `code-reviewer` | opus | Read-only adversarial review of the diff |
| `eval-runner` | sonnet | Validation batch + playtest KPIs |
| `spec-auditor` | sonnet | Code vs `docs/SPEC.md` drift |
| `impeccable-*` | inherit | Design finish review, DESIGN.md, assets |

Project skills: `case-formulas` (validator contract), `session-capture`,
`impeccable` (anti-slop UI; its hooks are in `settings.local.json`),
`apple-hig-expert`, `senior-frontend`, `senior-backend`, `senior-prompt-engineer`,
`agent-regression-evals`, `adversarial-reviewer`, `red-green-proof`,
`llm-cost-optimizer`.

**Token discipline:** locate code with `graphify query "…"` / `graphify explain X`
before opening files. Refresh the graph with `graphify update .` (local, free).
Delegate bulky reads to agents; keep a few-line edit inline.

## Architecture (as built)

- `POST /new-game` → `generate_case()` (Groq `llama-3.3-70b`, prompt flavoured by
  3 chunks from the mystery corpus) → `Case` pydantic validation → in-memory session.
- `WS /interrogate/{session_id}/{suspect_id}` is **one-shot**: it receives one
  `{card_type, clue_id?}`, runs the LangGraph graph, mutates `session.stress` /
  `session.history` in place, sends one frame and closes. Nothing streams.
- The graph is strictly linear: `receive_card → calculate_stress_delta →
  decide_response_strategy → generate_response → stream_response`. Stress bands
  pick a response strategy that feeds the prompt.
- `POST /accuse` checks `killer_id`. The score is a hardcoded 1000.
- **Grounded generation ≠ RAG.** Suspect answers grounded in `true_timeline` /
  `cover_story` is grounded generation. The `mystery_corpus` Chroma collection
  (`chroma_db/`, built from `corpus/*.txt`) is the only RAG, it only flavours
  generation, and it is never player-facing.
- Sessions are a module-level dict: they are dropped on restart, expire after 2 h, and are single-process.
  Session dicts key suspects by **string** `"1"`–`"5"`, while `Suspect.id` is `int`.
- `phase_3_5_test/` is the validation sandbox: generator, `f1_validator.py` and
  `run_validation.py`. It must not import from `backend/`.

## Hard rules

- **Spoilers:** `killer_id`, `true_timeline`, `alibi`, `alibi_witness_id` and
  `cover_story_hole` are server-only and never in any payload before `/accuse`
  succeeds. `/new-game` returns a reduced suspect projection, so keep that shape.
- **LLM calls** need a timeout, 429 backoff and token accounting. In any pass rate,
  report API failures separately from logic failures. Never merge them.
- `verify=False` on the Groq httpx clients is an intentional corporate-proxy
  workaround. Do not "fix" it ad hoc. It gets gated behind `INSECURE_TLS`.
- Python 3.11, PEP 604/585 types, files under 200 lines, `lower_snake_case.py`,
  no loose `.py` at the repo root. Hooks enforce or warn on all of these.
- Destructive shell commands are hook-blocked. Secrets live in `backend/.env`
  (reading it is denied). See `.env.example` for the shape.
- The GitHub remote is `JuanTheMan21/whodunnit` (two n's).

## Commands

```bash
cd backend && venv/Scripts/activate && uvicorn main:fastapi_app --reload   # :8000
cd frontend && npm run dev                                                 # :5173 (CORS hardcoded)
pytest -m "not integration"          # unit only — what CI runs
ruff check . && ruff format --check .
cd phase_3_5_test && python f1_validator.py      # validator self-test — run first
python run_validation.py F1                      # n=20 hardcoded, flags not parsed yet
graphify update .                                # refresh the code graph
npx impeccable detect frontend/src               # UI anti-pattern scan
```

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
