---
description: Close the session — rewrite HANDOFF.md, append DECISION_LOG.md, offer a commit
---

# Checkpoint

End-of-session ritual. Runs the gates, writes the two documents, offers a commit.
The `session-capture` skill holds the exact templates — load it.

## 1. Run the gates

```
ruff check .
pytest -m "not integration"
```

Report real output. If either fails, say so and ask whether to fix now or record
it as broken in the handoff. **Do not paper over a failure.**

## 2. Audit for drift

Launch the `spec-auditor` agent. Fold anything it confirms into the handoff's
"Known broken / drifting" section. If it finds nothing, say so in one line.

## 3. Rewrite `HANDOFF.md` — full overwrite, not an append

This file is the next session's only warm start. Write it for a Claude with zero
memory of this conversation. Sections:

- **Last session** — date, what was worked on, which task IDs closed.
- **Where the project stands** — 3–5 sentences.
- **Working tree** — output of `git status --short`, and whether it is committed.
- **Next up** — the next task ID and why it is next.
- **Open questions** — anything the user has not decided yet.
- **Known broken / drifting** — failing tests, spec drift, dead code, quota limits.
- **How to resume** — the literal commands, starting with `/prime`.

Be specific. "Continue the RAG work" is useless; "T7 next: document `backend/rag/`,
noting that `mcp_server/` has zero callers" is useful.

## 4. Append to `DECISION_LOG.md` — append only, never rewrite

Only if real decisions were made this session. A decision means an option was
chosen and another was rejected — not "we implemented what was planned."

Match the file's existing format exactly: `## YYYY-MM-DD — <theme>`, then
`### <topic>` blocks with **Decision** / **Why** / **Rejected** bullets, and a
closing `### KPIs / data produced this session`.

**If no real decisions were made, write nothing and say "no decisions this
session."** An invented entry is worse than no entry — this log is the evidence
base for the portfolio story.

## 5. Update `TASKS.md`

Sync the Board table with the task cards. Add any new cards proposed during the
session under the right group, numbered sequentially.

## 6. Offer a commit — do not just make one

Show the user:
- `git status --short`
- a proposed commit message (conventional-commits style, body explaining *why*)

Then **ask** whether to commit. Never push. Never commit without an explicit yes.

## 7. Sign off

Print the next command (`/build-task <ID>`) and tell the user to run `/clear`
before starting it.
