# Handoff template

Overwrite `HANDOFF.md` with this shape. Keep it under ~60 lines — it is a warm
start, not an archive. The archive is `DECISION_LOG.md`.

```markdown
# HANDOFF — <YYYY-MM-DD>

> Rewritten every `/checkpoint`. This is the next session's only warm start.
> Start with `/prime`.

## Last session
Worked on: <one line>
Closed: <task IDs, or "none">

## Where the project stands
<3-5 sentences. Concrete. What works, what does not, what phase this is.>

## Working tree
```
<literal git status --short output>
```
Committed: <yes / no / partially — and what is outstanding>

## Next up
**<task ID> — <title>**
<Why this one is next. Any prep the next session should know about.>

## Open questions
- <things the user has not decided; empty is fine, say "none">

## Known broken / drifting
- <failing tests, spec drift from spec-auditor, dead code, API quota limits>

## How to resume
```
/prime
/build-task <ID>
```
<Plus any literal setup command needed, e.g. activating the venv.>
```

## Rules

- **Overwrite, never append.** A handoff that accretes stops being scannable.
- Every claim must be verifiable from the repo or from a command you ran.
- Name task IDs, file paths, and commands literally. No "the RAG stuff".
- If something is broken, say so here. A handoff that hides breakage costs the
  next session an hour of rediscovery.
- Carry forward unresolved items from the previous handoff — do not drop an open
  question just because this session did not touch it.
