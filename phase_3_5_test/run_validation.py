"""
Phase 3.5 harness. Run from phase_3_5_test/:
    python run_validation.py

Prints pass rate + failure histogram.
60%+ = proceed. Below that = fix the generator prompt first.

Also writes cases.json with every generated case (pass or fail) so you can
inspect the full story prose + logic_skeleton side-by-side.
"""

from __future__ import annotations

import os
import sys

sys.path.insert(0, os.path.dirname(__file__))

import json
from collections import Counter
from pathlib import Path

from f1_validator import Case, Clue, Statement, validate

from generator import generate_case

# ── OUTPUT PATH ──────────────────────────────────────────────────────────────
CASES_JSON = Path(__file__).parent / "cases.json"


def generate_one(seed: int, formula: str = "F1") -> tuple[Case, dict]:
    """Call the real generator and return (Case dataclass, raw record dict)."""
    case_dict, skeleton, context = generate_case(formula=formula)
    combined = {**case_dict, "logic_skeleton": skeleton}
    validator_case = adapt(combined)
    record = build_record(case_dict, skeleton, context, formula)
    return validator_case, record


def adapt(raw: dict) -> Case:
    """Map generator JSON output -> Case dataclass."""
    sk = raw["logic_skeleton"]
    return Case(
        formula=sk["formula"],
        killer_id=raw["killer_id"],
        suspects=[s["id"] for s in raw["suspects"]],
        statements=[
            Statement(s["suspect_id"], s["topic"], s["claim_key"]) for s in sk["statements"]
        ],
        clues=[
            Clue(c["id"], c["points_to_suspect_id"], c["is_red_herring"], c["resolves_topic"])
            for c in sk["clues"]
        ],
        solution_chain=sk["solution_chain"],
    )


def build_record(case_dict: dict, skeleton: dict, context: dict, formula: str) -> dict:
    """Assemble a JSON-serialisable record with story prose + skeleton side-by-side."""
    suspects_by_id = {s["id"]: s for s in case_dict["suspects"]}

    # For F2 the killer appears twice in statements.
    # First occurrence → cover_story (what they claimed in interrogation 1).
    # Second occurrence → true_timeline (what they contradicted themselves with).
    seen: dict[int, int] = {}
    statements_out = []
    for st in skeleton["statements"]:
        sid = st["suspect_id"]
        suspect = suspects_by_id[sid]
        occurrence = seen.get(sid, 0)
        seen[sid] = occurrence + 1
        prose = suspect["true_timeline"] if occurrence > 0 else suspect["cover_story"]
        statements_out.append(
            {
                "suspect_id": st["suspect_id"],
                "topic": st["topic"],
                "claim_key": st["claim_key"],
                "prose": prose,
            }
        )

    clues_by_id = {c["id"]: c for c in case_dict["clues"]}
    clues_out = []
    for c in skeleton["clues"]:
        case_clue = clues_by_id.get(c["id"], {})
        clues_out.append(
            {
                "id": c["id"],
                "points_to_suspect_id": c["points_to_suspect_id"],
                "is_red_herring": c["is_red_herring"],
                "resolves_topic": c["resolves_topic"],
                "prose": case_clue.get("description", ""),
            }
        )

    return {
        "formula": formula,
        "killer_id": case_dict["killer_id"],
        "victim": case_dict["victim"],
        "setting": context["setting"],
        "suspects": [{"id": s["id"], "name": s["name"]} for s in case_dict["suspects"]],
        "statements": statements_out,
        "clues": clues_out,
        "solution_chain": skeleton["solution_chain"],
    }


def first_reason(fails: list[str]) -> str:
    return fails[0].split(":")[0] if fails else "—"


def run(n: int = 20, formula: str = "F1"):
    """Start with n=20 to save LLM calls while tuning. Go to 50 when stable."""
    passed, reasons = 0, Counter()
    all_records: list[dict] = []

    print(f"Running {n} {formula} cases...")
    for i in range(n):
        try:
            case, record = generate_one(i, formula)
            fails = validate(case)
            record["_passed"] = len(fails) == 0
            record["_failures"] = fails
            all_records.append(record)
            if not fails:
                passed += 1
            else:
                reasons[first_reason(fails)] += 1
                if i < 3:  # print first 3 failures in detail for debugging
                    print(f"  Case {i} failures: {fails}")
        except Exception as e:
            reasons["exception"] += 1
            all_records.append(
                {
                    "formula": formula,
                    "_passed": False,
                    "_failures": [f"exception: {type(e).__name__}: {e}"],
                }
            )
            if i < 3:
                print(f"  Case {i} exception: {e}")

    # Write every case (pass + fail) to cases.json for inspection
    CASES_JSON.write_text(json.dumps(all_records, indent=2, ensure_ascii=False), encoding="utf-8")

    rate = passed / n * 100
    print("\n" + "=" * 50)
    print(f"FORMULA: {formula}  |  {passed}/{n} = {rate:.0f}% pass rate")
    if reasons:
        print("Failures:")
        for r, c in reasons.most_common():
            print(f"  {c:3d}  {r}")
    print("-" * 50)
    if rate >= 60:
        print("VERDICT: green. Tune further then add next formula.")
    elif rate >= 25:
        print("VERDICT: needs prompt work.")
    else:
        print("VERDICT: generator fundamentally broken for this formula.")
    print("=" * 50)
    print(f"\nAll cases written to: {CASES_JSON}")


if __name__ == "__main__":
    formula = sys.argv[1] if len(sys.argv) > 1 else "F1"
    run(n=20, formula=formula)
