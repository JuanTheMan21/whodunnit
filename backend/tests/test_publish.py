"""Only whole cases go online, and a day that has been promised never changes its case."""

from __future__ import annotations

from casegen.publish import calendar, missing, needed
from casegen.write_case import TOON

CASE = TOON / "case" / "silent-night.json"


def test_a_case_needs_its_film_its_people_and_the_shared_lines():
    keys = needed(CASE)
    assert {"film_place", "film_bob", "bob_saw", "feba_last", "juan_caught", "confession"} <= keys
    assert any(k.startswith("every/") for k in keys)
    assert len([k for k in keys if "/" not in k]) == 7 + 4 * 6 + 1


def test_one_missing_recording_is_noticed(tmp_path):
    for k in needed(CASE):
        f = tmp_path / (f"{k}.mp3" if "/" in k else f"{CASE.stem}/{k}.mp3")
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_bytes(b"x")
    assert missing(CASE, tmp_path) == []
    (tmp_path / CASE.stem / "bob_saw.mp3").unlink()
    assert missing(CASE, tmp_path) == ["bob_saw"]


def test_promised_days_keep_their_case():
    assert calendar(None, "2026-12-28", ["a", "b"]) == {"first": "2026-12-28", "order": ["a", "b"]}
    old = {"first": "2026-12-28", "order": ["b", "a"]}
    assert calendar(old, "2027-01-05", ["a", "b", "c"]) == {
        "first": "2026-12-28",
        "order": ["b", "a", "c"],
    }
    assert calendar(old, "2026-12-28", ["c"])["order"] == ["b", "a", "c"]


def test_cases_that_look_alike_are_kept_apart():
    alike = {"a": {"space"}, "b": {"space"}, "c": {"river"}, "d": {"river"}, "e": {"zoo"}}
    order = calendar(None, "2026-12-28", list("abcde"), alike)["order"]
    assert sorted(order) == list("abcde")
    assert abs(order.index("a") - order.index("b")) > 1
    assert abs(order.index("c") - order.index("d")) > 1
