# Decision-log entry template

Append to `DECISION_LOG.md`. Match the existing file's format exactly — it
already has entries dated 2026-06-12; read the tail before writing.

```markdown
---

## <YYYY-MM-DD> — <short theme for the whole session>

### <Topic>
- **Decision:** <what was chosen, concrete enough to act on>
- **Why:** <the reasoning — not a restatement of the decision>
- **Rejected:** <what was genuinely considered and turned down, and why>

### <Next topic>
- **Decision:** ...
- **Why:** ...
- **Rejected:** ...

### KPIs / data produced this session
- <numbers you actually measured, or "None yet — <why>">
```

## Rules

- **Append only.** Never edit, reorder, or "tidy" an existing entry. The value of
  this log is that it was written contemporaneously; retrofitting destroys that.
- One dated section per session. If today already has a section, add `###` topic
  blocks under it rather than creating a second dated heading.
- **The Rejected field is the load-bearing one.** A decision with no rejected
  alternative is a task outcome. Leave it out.
- **Why** must add information. "Because it is better" is not a reason;
  "because the 429 wipeout meant the pass rate measured quota, not quality" is.
- Do not log implementation details. "Split main.py into routers" belongs in the
  handoff. "Chose routers over a single module because main.py crosses the
  200-line rule as soon as /play-card lands" belongs here.
- KPIs must be measured, not estimated. "None yet" is a real and honest answer —
  the file already uses it.

## Worked example, from this repo

```markdown
### Session length & budgets
- **Decision:** Target ~8–10 min; 4 suspects; ~10–12 question budget; 3 clues;
  3 card types (ALIBI / CONFRONT / PRESSURE).
- **Why:** Must be a daily habit measured against Wordle; every variable small
  enough to hold in the head removes opening-move paralysis; a hard question
  budget creates daily tension.
- **Rejected:** 5 suspects, 5 card types, 25-min sessions, 20 questions.
```

Note what makes it good: the decision is numeric and actionable, the why names a
mechanism rather than a preference, and the rejected line is specific enough that
you can later ask "was that the right call?"
