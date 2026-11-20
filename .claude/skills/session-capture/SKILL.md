---
name: session-capture
description: Writes the two WHODUNIT session documents - a rewritten HANDOFF.md and an appended DECISION_LOG.md entry. Use when running /checkpoint, when the user says "log this chat", or when closing out a work session.
---

# Session capture

Two documents, two different jobs, one trigger. Getting them confused is the
failure mode this skill exists to prevent.

| | `HANDOFF.md` | `DECISION_LOG.md` |
|---|---|---|
| Job | Warm-start the next session | Preserve rationale for the portfolio |
| Write mode | **Full overwrite** | **Append only** |
| Audience | A Claude with zero memory | You, six months from now |
| Contains | State, next step, breakage | Choices and the roads not taken |
| Written when | Every checkpoint | Only when a real decision was made |

## When to use

- `/checkpoint` — writes both.
- `/log-decision` — writes only the decision-log entry.
- The user says "log this chat" — the original trigger phrase; treat it as
  `/checkpoint`.

## Process

1. **Establish the facts before writing.** Run `git status --short` and
   `git log --oneline -5`. Read the current `HANDOFF.md` and `TASKS.md` board.
   Never describe state you have not verified this session.
2. **Test the decisions.** For each candidate decision, try to name what was
   rejected. If you cannot, it is a task outcome, not a decision — leave it out
   of the log and put it in the handoff instead. This is the single most common
   error.
3. **Write `HANDOFF.md`** using `references/handoff-template.md`. Overwrite it
   completely.
4. **Append to `DECISION_LOG.md`** using `references/decision-entry-template.md`.
   Match the file's existing heading style exactly. Never touch prior entries.
5. **Read back the handoff** and ask: could a session that read only this file
   pick up the work? If not, it is too vague.

## Red flags

- An entry with a **Decision** and **Why** but no **Rejected** — you are logging
  an outcome, not a decision.
- A handoff that says "continue where we left off" — name the task ID.
- Reordering, editing, or "cleaning up" an existing decision-log entry.
- Inventing an entry because the section looks empty. "No decisions this
  session" is a legitimate and useful thing to write.
- Reporting a KPI you did not measure this session.

## Verification

- `git diff DECISION_LOG.md` shows **only additions**, never modified lines.
- `HANDOFF.md` names at least one concrete task ID and one literal command.
- Every number in either document traces to something you actually ran.
