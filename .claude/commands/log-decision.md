---
description: Append a single decision to DECISION_LOG.md without a full checkpoint
argument-hint: [what was decided]
---

# Log a decision

Capture one decision now, mid-session, while the reasoning is fresh. Use this
when something is settled but the session is not over.

Subject: **$ARGUMENTS**

## Steps

1. Use `.claude/skills/session-capture/references/decision-entry-template.md`
   for the entry shape.
2. Read the tail of `DECISION_LOG.md` to match its format and check whether
   today already has a dated section.
3. Interrogate the decision before writing it. A log entry is only worth having
   if you can fill all three fields honestly:
   - **Decision** — what was chosen, stated concretely enough to act on.
   - **Why** — the reasoning, not a restatement of the decision.
   - **Rejected** — what was genuinely considered and turned down, and why.

   If you cannot name a rejected alternative, this is probably not a decision —
   it is a task outcome. Say so and do not write an entry.
4. Append under today's dated section (create it if absent). **Never edit or
   reorder existing entries** — this log is append-only.

## Then

Confirm in one line what was appended. Do not touch `HANDOFF.md` or `TASKS.md`;
`/checkpoint` owns those.
