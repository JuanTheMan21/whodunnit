---
description: The sanctioned way to change a frozen docs/SPEC.md
argument-hint: [what needs to change]
---

# Amend the frozen spec

`docs/SPEC.md` is protected by the `spec_freeze` hook once its status line reads
`FROZEN`. This command is the only legitimate way through, and it is deliberately
more work than editing the file.

Proposed change: **$ARGUMENTS**

## 0. First, challenge the premise

Most requests to amend a spec are actually bug reports. Ask yourself:

- Is the **code** wrong and the spec right? Then this is a code fix. Stop here.
- Is this a detail the spec never covered? Then it is a clarification, not an
  amendment — still needs the ceremony, but say which it is.
- Has the **design genuinely changed**? Only then proceed.

Say out loud which of the three this is before continuing. If it is the first,
refuse the amendment and describe the code fix instead.

## 1. Read the current state

- `docs/SPEC.md` — the status line and the section being changed.
- The `DECISION_LOG.md` entry that originally established this rule, if there is
  one. Amending a decision means engaging with why it was made.

## 2. Record the decision first

Append to `DECISION_LOG.md` under today's date, using the session-capture
decision-entry template:

- **Decision** — the new rule, stated as it will appear in the spec.
- **Why** — what changed since the freeze. "We changed our minds" is not a
  reason; new evidence, a failed validation run, or a discovered constraint is.
- **Rejected** — including the option of leaving the spec as-is.

## 3. Bump and apply

Set the environment variable `CLAUDE_SPEC_AMEND=1` for the edit so the hook
stands down, then in a single pass:

- Bump the status line: `FROZEN v1.0` → `FROZEN v1.1` with today's date.
- Add a line to the spec's `## Amendments` table: version, date, what changed,
  and a pointer to the decision-log date.
- Apply the actual change.

## 4. Check for fallout

Launch `spec-auditor`. An amendment usually means code now disagrees with the
spec. Report what it finds and propose new task cards for the gaps — do not fix
them in this command.
