# Phase 3.5 Test Sandbox

Isolated validation environment for the `logic_skeleton` generator.
**Never modifies `backend/`.**

## Setup

Copy your `.env` from `backend/` into this folder:

```
cp backend/.env phase_3_5_test/.env
```

The sandbox shares the same `chroma_db/` and `corpus/` at the repo root — no re-ingestion needed.

Install dependencies (same venv as backend works fine):

```
pip install -r phase_3_5_test/requirements.txt
```

ChromaDB and sentence-transformers must also be installed (they are in `backend/venv`):

```
pip install chromadb sentence-transformers
```

## How to run

```
cd phase_3_5_test
python run_validation.py
```

To run N trials of a specific formula:

```
python run_validation.py --formula F1 --n 10
python run_validation.py --formula F2 --n 10
```

To test the generator alone (no validator):

```
python generator.py F1
python generator.py F2
```

## What the output means

`run_validation.py` calls `generate_case(formula)` N times, passes each
`(case, logic_skeleton)` pair through `f1_validator.validate()`, and prints:

```
Run 1/10 ... PASS
Run 2/10 ... FAIL  missing tiebreaker clue
Run 3/10 ... PASS
...
Score: 8/10 (80.0%)  PASS
```

Each run either passes all validator checks or fails with a short reason.

## What counts as passing

**>=60% of runs must PASS** to consider the formula validated.

A single run PASSes when all of the following hold:

| Check | Description |
|-------|-------------|
| `statements_count` | Exactly 5 statement entries, one per suspect id 1-5 |
| `claim_keys_unique` | All 5 `claim_key` values are distinct |
| `topics_consistent` | All statements share the same `topic` string |
| `clash_valid` | F1: clash has 2 different ids; F2: same id twice |
| `clash_suspects_exist` | Both ids in `clash` are valid suspect ids (1-5) |
| `tiebreaker_exists` | `tiebreaker_clue` id appears in the clues array |
| `tiebreaker_is_real` | Tiebreaker clue has `is_red_herring: false` |
| `convicts_is_killer` | `solution_chain.convicts` equals `case.killer_id` |
| `at_least_2_red_herrings` | At least 2 clues have `is_red_herring: true` |

A run FAILs if any check does not hold. The failure reason is printed inline.

## Formula semantics

**F1_TWO_SUSPECT_CLASH** — two different suspects cannot both be telling the
truth about the same topic. One is the killer. A real clue resolves the clash.
`solution_chain.clash = [killer_id, innocent_id]`

**F2_SELF_CONTRADICTION** — the killer contradicted themselves across two
interrogations. Their own testimony collapses under scrutiny.
`solution_chain.clash = [killer_id, killer_id]`
