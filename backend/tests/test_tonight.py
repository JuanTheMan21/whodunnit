"""The night tops up the stock, and never touches the site after a step has failed."""

from __future__ import annotations

import json
from contextlib import nullcontext
from datetime import date

import pytest
from casegen import tonight


@pytest.mark.parametrize(("day", "left"), [("2026-12-28", 13), ("2027-01-10", 0), ("2027-01-12", -2)])  # fmt: skip
def test_days_in_hand(day, left):
    calendar = {"first": "2026-12-28", "order": [str(i) for i in range(14)]}
    assert tonight.days_ahead(calendar, date.fromisoformat(day)) == left


def test_it_writes_only_what_is_missing():
    assert [tonight.wanted(n) for n in (-3, 0, 20, 21, 40)] == [2, 2, 1, 0, 0]


@pytest.fixture()
def steps(monkeypatch, tmp_path):
    """A night with every outside step replaced. `ran` lists them; a case is stocked by the writing step."""
    ran: list[str] = []
    calendar = {"first": "2026-12-28", "order": ["a", "b"]}
    (tmp_path / "calendar.json").write_text(json.dumps(calendar), encoding="utf-8")
    monkeypatch.setattr(tonight, "LIVE", tmp_path)
    monkeypatch.setattr(tonight, "served", nullcontext)
    monkeypatch.setattr(tonight, "shown", lambda c: {"a", "b"} & set(c["order"]))
    monkeypatch.setattr(tonight, "posters", lambda _py: ran.append("posters"))
    monkeypatch.setattr(tonight, "online", lambda _day: ran.append("online"))

    def night(writes: bool = True, built: str = "", fails: str = "") -> list[str]:
        def step(name, _cmd, _cwd, _hours=1):
            ran.append(name.split()[0])
            if name.startswith(fails or "\0"):
                raise tonight.Stopped(name)
            if name.startswith("write") and writes:
                line = json.dumps({"seed": 1, "outcome": "stocked", "case": "c"})
                (tmp_path / "log.jsonl").write_text(line + "\n", encoding="utf-8")
            return built

        tonight.night(date(2026, 12, 28), {}, step)
        return ran

    night.ran = ran
    return night


def test_a_good_night_goes_all_the_way(steps):
    assert steps() == ["write", "posters", "record", "put", "online"]


def test_nothing_new_means_nothing_is_published(steps):
    assert steps(writes=False) == ["write"]


@pytest.mark.parametrize("how", [{"fails": "record"}, {"built": "left out c: 3 lines are not recorded yet"}])  # fmt: skip
def test_a_failed_step_never_reaches_the_site(steps, how):
    with pytest.raises(tonight.Stopped):
        steps(**how)
    assert "put" not in steps.ran


def test_a_case_left_over_from_a_stopped_night_goes_out_first(steps):
    with pytest.raises(tonight.Stopped):
        steps(fails="record")
    steps.ran.clear()
    assert steps(writes=False)[-3:] == ["record", "put", "online"]


def test_a_case_whose_upload_failed_is_sent_again(steps, tmp_path):
    with pytest.raises(tonight.Stopped):
        steps(fails="put")
    calendar = {"first": "2026-12-28", "order": ["a", "b", "c"]}  # publish.py had already added it
    (tmp_path / "calendar.json").write_text(json.dumps(calendar), encoding="utf-8")
    steps.ran.clear()
    assert steps(writes=False)[-3:] == ["record", "put", "online"]


def test_what_is_online_is_asked_of_the_site(monkeypatch):
    monkeypatch.setattr(tonight, "get", lambda _u: b'{"order": ["a"]}')
    assert tonight.shown({"order": ["a", "b"]}) == {"a"}

    def down(_u):
        raise OSError("no network")

    monkeypatch.setattr(tonight, "get", down)
    assert tonight.shown({"order": ["a", "b"]}) == {"a", "b"}
