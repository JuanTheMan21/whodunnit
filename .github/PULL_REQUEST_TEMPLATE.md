<!-- Branch name should carry the task ID, e.g. t3-pytest-conversion -->

## Task

Closes **T__** in `TASKS.md`.

<!-- One sentence: what this changes. Not how. -->

## Why

<!-- The reason the task exists. Copy the card's "Why" if it still holds. -->

## Verification

<!-- Paste the real output of the card's "Done when" command. Not a description
     of it, the actual output. -->

```
```

## Checklist

- [ ] The task card's **Done when** criteria are met, with evidence above
- [ ] `ruff check` and `pytest -m "not integration"` pass locally
- [ ] No Python file crossed 200 lines (or the split is in this PR)
- [ ] No server-only field (`killer_id`, `true_timeline`, `alibi`,
      `alibi_witness_id`, `cover_story_hole`) reaches a response payload
- [ ] `phase_3_5_test/` still does not import from `backend/`
- [ ] If a decision was made, it is in `DECISION_LOG.md` with a **Rejected** line
- [ ] If `docs/SPEC.md` changed, it went through `/amend-spec`

## Noticed, not doing

<!-- Adjacent problems spotted but deliberately left alone. Propose them as new
     task cards rather than widening this PR. Write "nothing" if nothing. -->
