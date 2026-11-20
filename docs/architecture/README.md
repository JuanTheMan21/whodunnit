# Architecture notes

One document per module cluster, written by the G1 comprehension tasks in
`TASKS.md`. The goal is that a future session — human or Claude — can understand
any part of this codebase without re-reading it end to end.

These are **descriptive**, not prescriptive. What the code *should* do lives in
`docs/SPEC.md`. What it *actually* does lives here.

## Planned documents

| File | Covers | Written by |
|---|---|---|
| `interrogation-loop.md` | `backend/agents/`, `backend/game/` — the LangGraph graph, stress model, session store | T6 |
| `generation-and-rag.md` | `backend/generator.py`, `backend/rag/`, `backend/mcp_server/` — both Chroma collections, corpus fetching, the orphaned MCP server | T7 |
| `validation-sandbox.md` | `phase_3_5_test/`, `frontend/` — the validator's actual logic and the React stub | T8 |

## What each document must contain

1. **What it does** — in plain language, three sentences.
2. **Data flow** — what comes in, what transforms it, what comes out. Name the
   functions and the files.
3. **Dead or unreachable code** — anything with no callers, and why it exists.
4. **What surprised us** — the things that are not obvious from the file names.
   This section is the reason these documents are worth writing.
5. **Open Decisions encoded here** — where this code has hardcoded something that
   `docs/SPEC.md` lists as undecided. Cite the OD number.
6. **Load-bearing constants** — magic numbers and their origin, so a later change
   knows what it is breaking.

Keep each under ~150 lines. If a cluster needs more, it needs splitting.
