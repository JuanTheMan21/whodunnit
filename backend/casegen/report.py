"""What the nightly system has done so far, in numbers: python -m casegen.report [LOG]

Each seed counts once, by its last result. Failures of the service, the browser or the runner are kept apart from
failures of the case, so a busy model never looks like a bad writer.
"""

from __future__ import annotations

import json
import sys
from collections import Counter
from pathlib import Path

from casegen.nightly import STOCK

THE_CASE = {
    "logic": "broke a rule",
    "judged": "a judge kept objecting",
    "played": "the robot could not finish it",
}
NOT_THE_CASE = {"api": "model unavailable", "crash": "the runner itself failed"}


def report(rows: list[dict]) -> dict:
    last = {d["seed"]: d for d in rows}
    # cases written while the judges were being measured were read and mended by hand: never count those
    alone = [d for d in last.values() if "from" not in d]
    ends = Counter(d["outcome"] for d in alone)
    fair = [d for d in alone if d["outcome"] not in NOT_THE_CASE]
    kept = [d for d in fair if d["outcome"] == "stocked"]
    took = sorted(d["seconds"] for d in kept)
    return {
        "tried": len(alone),
        "stocked": len(kept),
        "stocked_out_of_fair_tries": f"{len(kept)}/{len(fair)}",
        "failed_because_of_the_case": {why: ends[k] for k, why in THE_CASE.items() if ends[k]},
        "failed_for_other_reasons": {why: ends[k] for k, why in NOT_THE_CASE.items() if ends[k]},
        "written_right_first_time": sum(d["writer"]["rounds"] == [0] for d in kept),
        "sent_back_by_a_judge": sum(bool(d["objections"][0]) for d in kept),
        "replayed_after_a_fix_to_the_game_or_robot": sum("replayed" in d for d in kept),
        "passed_every_gate_but_had_a_hole": sum("mended_by_hand" in d for d in kept),
        "stocked_after_reading_by_hand": sum(
            "from" in d and d["outcome"] == "stocked" for d in last.values()
        ),
        "places": len({d["world"] for d in kept}),
        "typical_minutes": round(took[len(took) // 2] / 60) if took else None,
    }


def main() -> None:
    log = Path(sys.argv[1]) if len(sys.argv) > 1 else STOCK / "log.jsonl"
    rows = [json.loads(x) for x in log.read_text(encoding="utf-8").splitlines() if x.strip()]
    print(json.dumps(report(rows), indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main()
