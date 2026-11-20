# Validator checks — exact contract

Source of truth: `phase_3_5_test/f1_validator.py`. This file documents what is
actually implemented, so changes to one must update the other.

> **Note on the "9 checks".** `phase_3_5_test/README.md` lists nine named checks
> (`statements_count`, `claim_keys_unique`, `topics_consistent`, `clash_valid`,
> `clash_suspects_exist`, `tiebreaker_exists`, `tiebreaker_is_real`,
> `convicts_is_killer`, `at_least_2_red_herrings`). **Those names do not exist in
> the code.** The implementation has five check groups producing the failure
> strings below. The README is stale — reconcile it before trusting either.

## Detection primitives

```python
find_f1_clashes(case) -> [(suspect_a, suspect_b, topic)]
    # all statement PAIRS with: same topic, different suspect_id, different claim_key

find_f2_contradictions(case) -> [(suspect_id, topic)]
    # group statements by (suspect_id, topic); flag any group with >=2 distinct claim_keys
```

## Convictability — the uniqueness engine

```python
f1_convictions(case) -> set[int]
    # for every clash (a, b, topic):
    #   for every NON-red-herring clue:
    #     if clue.resolves_topic == topic and clue.points_to_suspect_id in (a, b):
    #       that suspect is convictable

f2_convictions(case) -> set[int]
    # for every self-contradiction (sid, topic):
    #   for every NON-red-herring clue:
    #     if clue.resolves_topic == topic and clue.points_to_suspect_id == sid:
    #       sid is convictable
```

This is recomputed from the raw statements and clues — it never consults
`solution_chain`. That independence is what makes check 4 meaningful.

## The five checks and their failure strings

**1. Formula conformance.** `is_f2 = (clash[0] == clash[1])`, and the expected
label follows from that, not from the `formula` field.

```
formula: expected {expected}, got {actual}
formula: no self-contradiction found for suspect {a} on '{topic}'
formula: no cross-source clash exists (not an F1 case)
formula: claimed clash {a}<->{b} on '{topic}' is not real
```

**2. Tiebreaker present.**

```
tiebreaker: clue {id} does not exist
tiebreaker: solution clue is a red herring (cannot convict)
tiebreaker: clue does not resolve clash topic '{topic}'
tiebreaker: clue does not point at the right suspect
```
The last one allows `[a]` for F2 and `[a, b]` for F1.

**3. Solvability.**

```
solvability: chain convicts {convicts}, killer is {killer_id}
```

**4. Uniqueness.**

```
uniqueness: no suspect convictable (unsolvable)
uniqueness: {sorted list} all convictable (>1 solution = unfair)
uniqueness: convictable={set}, not killer {killer_id}
```

**5. Red-herring fairness.** `real_topics` is the union of every F1 clash topic
and every F2 contradiction topic.

```
red-herring fairness: clue {id} (herring) resolves a real clash toward {suspect}
```

## Self-test

`python phase_3_5_test/f1_validator.py` runs four fixtures — F1 good, F2 good,
F1 with no real clash, F1 with two solutions — and prints `TRUSTWORTHY` or
`BUG — DO NOT TRUST PASS RATES`.

A validator that passes a case it should reject silently inflates every pass rate
downstream. Run the self-test after any change to the primitives or the
convictability functions, before any batch run.

## Harness caveats

`phase_3_5_test/run_validation.py`:

- `n` is **hardcoded to 20**. The README advertises `--n 10` and `--formula F1`,
  but the code reads `sys.argv[1]` as the bare formula name — flags are not
  parsed and `--formula` would be swallowed as the formula string.
- Failures are histogrammed on the **first token of the first failure message**,
  so every Groq error collapses into a single `exception` bucket alongside real
  logic failures. Separate them before quoting a pass rate.
- There is no rate-limit backoff and no token budget guard. The 2026-06-12 run
  burned the free 100k tokens/day cap 6 cases in.
