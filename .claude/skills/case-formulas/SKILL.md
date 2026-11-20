---
name: case-formulas
description: The WHODUNIT case formulas (F1-F4) and the static validator contract. Use when writing or changing the case generator, the logic_skeleton, the validator, or the validation harness in phase_3_5_test/.
---

# Case formulas

Every WHODUNIT case is generated **toward a named solution shape**, not freely.
Constrained generation is checkable; unconstrained generation is not. This is the
whole basis of the validation-first approach (`DECISION_LOG.md`, 2026-06-12).

## When to use

Writing or changing anything in `phase_3_5_test/` — `generator.py`,
`f1_validator.py`, `run_validation.py` — or the eventual merge back into
`backend/generator.py`.

## The four formulas

| ID | Name | Shape | Status |
|---|---|---|---|
| **F1** | `TWO_SUSPECT_CLASH` | Two *different* suspects contradict each other on the same topic. A clue breaks the tie. | Implemented |
| **F2** | `SELF_CONTRADICTION` | *One* suspect contradicts themselves across two statements. A clue confirms deliberate lie, not mistake. | Implemented |
| **F3** | `CLUE_LOCK` | — | **Not defined, not implemented** |
| **F4** | `QUIET_CULPRIT` | — | **Not defined, not implemented** |

The decision log says "start with F1 + F4", but F4 has never been specified.
Defining F3/F4 requires a decision, not an implementation guess — do not invent
their semantics. Propose a task card instead.

## The contract

Generation returns `(case, logic_skeleton, context)`. The skeleton is the part
the validator checks — it must be derivable from the prose, and the prose must
not contradict it.

```python
{
  "formula": "F1_TWO_SUSPECT_CLASH",
  "statements": [{"suspect_id": int, "topic": str, "claim_key": str}],
  "clues":      [{"id": int, "points_to_suspect_id": int|None,
                  "is_red_herring": bool, "resolves_topic": str|None}],
  "solution_chain": {"clash": [a, b], "topic": str,
                     "tiebreaker_clue": int, "convicts": int}
}
```

**The formula is inferred from the data, not trusted from the label.**
`clash == [a, a]` means F2; `clash == [a, b]` with `a != b` means F1. A
`formula` field that disagrees with the clash shape is itself a failure.

## The five validator checks

`validate(case) -> list[str]` returns `[]` for a valid case. See
`references/validator-checks.md` for the exact failure strings and the
convictability algorithm.

1. **Formula conformance** — the claimed clash must actually exist in the
   statements. Not "was requested"; exists.
2. **Tiebreaker present** — the clue exists, is not a red herring, resolves the
   clash topic, and points at a suspect involved in the clash.
3. **Solvability** — `solution_chain.convicts == killer_id`.
4. **Uniqueness** — recompute convictable suspects from scratch; there must be
   **exactly one**, and it must be the killer. This is the check that catches
   two-solution cases, and it is the one that matters most.
5. **Red-herring fairness** — no red herring may resolve a real clash topic
   toward a suspect. A herring that can convict is a trap, not a herring.

## Red flags

- **Trusting `formula` over the statements.** Check 1 exists because the LLM
  labels cases it did not actually build.
- **Validating only the requested clash.** Uniqueness must enumerate *all*
  convictable suspects, including ones the generator did not intend.
- **Reading a pass rate without checking the failure histogram.** The 2026-06-12
  run reported 30%, but 14 of 20 "failures" were Groq 429s — the free 100k
  tokens/day cap. The real signal was 6/6. **Always separate generation errors
  from validation failures before quoting a rate.**
- **Hardcoding the suspect count.** `phase_3_5_test/README.md` says "exactly 5
  statement entries, one per suspect id 1-5"; the decision log says 4 suspects.
  This is an **Open Decision** in `docs/SPEC.md` (T9) — do not settle it in code.
- **Letting the validator import from `backend/`.** The sandbox is isolated on
  purpose.

## Verification

- `python phase_3_5_test/f1_validator.py` — the validator's own self-test. It
  prints `TRUSTWORTHY` or `BUG — DO NOT TRUST PASS RATES`. **If it prints the
  latter, every pass rate you have is meaningless.** Run this after any validator
  change, before any batch run.
- A batch run is only citable if the failure histogram is reported alongside the
  rate, with API errors counted separately from logic failures.
- Gate: **≥60% pass** to consider a formula validated.
