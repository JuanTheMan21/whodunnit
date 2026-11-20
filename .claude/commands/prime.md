---
description: Load session context cheaply — handoff, tasks, spec, code graph
allowed-tools: Read, Glob, Bash(git status:*), Bash(git log:*), Bash(graphify:*)
---

# Prime this session

Load just enough context to start work. **Do not read source files.** The code
graph and the handoff doc exist so that you never re-read the codebase each session.

## Steps

1. Read `HANDOFF.md`, which records where the last session left off.
2. Read `TASKS.md`. Read the **Board table only**, not every task card.
3. Read the `docs/SPEC.md` status line and its `## Open Decisions` block, if present.
4. Run `git status --short` and `git log --oneline -5`.
5. Read `graphify-out/GRAPH_REPORT.md` for the architecture map. If it is missing
   or older than the last commit, run `graphify update .` first (local AST, no
   LLM cost). If graphify is not installed, say so and skip this step. Do **not**
   fall back to reading files one by one.

## Then report, in under 20 lines

- **State:** one sentence on where the project is.
- **Spec status:** DRAFT or FROZEN vN, plus any open decisions still outstanding.
- **Working tree:** clean, or exactly what is uncommitted.
- **Next up:** the lowest-numbered TODO task whose dependencies are all DONE.
- **Blockers:** anything the handoff marks open or broken.

Do not start work. End by suggesting the `/build-task <ID>` to run next.
