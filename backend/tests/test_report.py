"""The numbers must not flatter: no failure hides, and no hand-read case counts as the machine's own."""

from __future__ import annotations

from casegen.report import report


def row(seed: int, outcome: str, **more) -> dict:
    base = {"seed": seed, "world": "zoo", "outcome": outcome, "seconds": 600}
    return base | {"writer": {"rounds": [0]}, "objections": [{}]} | more


def test_each_failure_lands_on_the_right_side():
    got = report(
        [
            row(1, "stocked"),
            row(2, "judged"),
            row(3, "api"),
            {"seed": 4, "outcome": "crash", "why": "x"},
            row(5, "stocked", objections=[{"a": "b"}, {}]),
        ]
    )
    assert (got["tried"], got["stocked_out_of_fair_tries"]) == (5, "2/3")
    assert got["failed_because_of_the_case"] == {"a judge kept objecting": 1}
    assert sum(got["failed_for_other_reasons"].values()) == 2
    assert got["sent_back_by_a_judge"] == 1


def test_a_replay_counts_once_and_hand_read_cases_stand_apart():
    by_hand = row(2, "stocked", **{"from": "read by hand"})
    got = report([row(1, "played"), row(1, "stocked", replayed="fixed"), by_hand])
    assert (got["tried"], got["stocked"]) == (1, 1)
    assert got["replayed_after_a_fix_to_the_game_or_robot"] == 1
    assert got["stocked_after_reading_by_hand"] == 1
