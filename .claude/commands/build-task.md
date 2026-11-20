---
description: Plan and build a single task from TASKS.md (usage: /build-task T3)
argument-hint: <task-id>
---

# Build task $1

Plan and implement exactly one task from `TASKS.md`, in this session, in that order.

## 1. Resolve the task — refuse if it does not check out

Read `TASKS.md` and find the card with ID `$1`.

**Stop and report, without doing any work, if:**
- No card has ID `$1`. List the available TODO IDs instead.
- Its **Depends on** field names tasks that are not 🟢 DONE. Say which are unmet
  and suggest the correct next task.
- Its status is already 🟢 DONE. Ask whether the user wants to redo it.

## 2. Gather only what the task names

Read `HANDOFF.md` and the `docs/SPEC.md` header (status + `## Open Decisions`).

For code, use the card's **Touches** field as your scope. Prefer
`graphify query` / `graphify explain` over reading whole files or grepping broadly.
Read a full file only when you are about to change it.

If the card is a **DECIDE** task, do not argue it on paper. Have `eval-runner`
run each option through the harness, then present the numbers and let Juan choose.

If the task would touch something governed by an `## Open Decisions` entry that
is still unresolved, stop and say so. That decision comes first.

## 3. Plan

Call `EnterPlanMode`, then write a plan scoped to **this card's acceptance
criteria only**. Name which agent builds each step: `backend-builder` for Python
and `frontend-builder` for UI. Keep a step inline when it is a few lines and
delegating would cost more context than it saves.

Do not expand scope. If you spot adjacent problems, list them under a
"Noticed, not doing" heading and propose them as new task cards — never fold
them into this one silently.

## 4. Build — only after the user approves the plan

- Implement it, via the builder agents named in the plan.
- Respect the 200-line-per-file rule. The hook only warns, so raise a split yourself
  if one is warranted.
- Run the card's **Done when** verification. Paste the real output. If it fails,
  say so plainly. Never report a task as done on unverified work.
- Run the `code-reviewer` agent on the diff. Fix every `BLOCKER` before closing.

## 5. Close out

- Flip the card's status to 🟢 DONE in both the Board table and the task card.
- Note anything learned that belongs in `HANDOFF.md` (do not write it yet —
  `/checkpoint` does that).
- Tell the user to run `/checkpoint`.

Do not commit. `/checkpoint` handles that, with the user's approval.
