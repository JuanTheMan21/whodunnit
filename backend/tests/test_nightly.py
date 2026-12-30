"""The nightly runner's gates: nothing reaches the stock unless every one of them says yes."""

from __future__ import annotations

import json
from types import SimpleNamespace

import pytest
from casegen import fill, nightly, robot
from casegen.blanks import faults
from casegen.fill import load_parts, store
from casegen.form import form
from casegen.patterns import PATTERNS
from casegen.plan import make
from casegen.stock import lately, rarest
from test_plan import dummy

from llm.client import LLMError


@pytest.fixture(scope="module")
def parts() -> dict:
    return load_parts()


@pytest.fixture
def night(monkeypatch):
    """A writer, two judges and a robot that all say yes, unless a test changes one of them."""

    def write(_client, p, parts, out, repairs=5, used=(), titles=(), old=()):
        assert store(p, dummy(form(p)), parts, out) == []
        return {"outcome": "pass", "rounds": [0], "problems": []}

    monkeypatch.setattr(nightly, "use_model", lambda _m: None)
    monkeypatch.setattr(nightly, "patient_client", lambda: None)
    monkeypatch.setattr(nightly, "write", write)
    monkeypatch.setattr(nightly, "judge", lambda *_a: {})
    monkeypatch.setattr(nightly, "edit", lambda *_a: {})
    monkeypatch.setattr(nightly, "proofread", lambda *_a: {})
    monkeypatch.setattr(nightly, "garbled", lambda *_a: {})
    monkeypatch.setattr(nightly, "play", lambda *_a: [])
    monkeypatch.setattr(nightly, "fill", lambda *_a: [0])
    return monkeypatch


def raises(*_a):
    raise LLMError("busy")


@pytest.mark.parametrize(
    ("change", "outcome"),
    [
        ({}, "stocked"),
        ({"judge": lambda *_a: {"title": "no"}}, "judged"),
        ({"edit": lambda *_a: {"title": "no"}}, "judged"),
        ({"proofread": lambda *_a: {"title": "no"}}, "judged"),
        ({"proofread": raises}, "api"),
        ({"garbled": lambda *_a: {"title": "no"}}, "judged"),
        ({"garbled": raises}, "api"),
        ({"judge": raises}, "api"),
        ({"play": lambda *_a: ["blank screen"]}, "played"),
        ({"write": lambda *_a, **_k: {"outcome": "logic", "problems": ["x"]}}, "logic"),
        ({"write": lambda *_a, **_k: {"outcome": "api", "problems": ["429"]}}, "api"),
    ],
)
def test_every_gate_can_stop_a_case(night, parts, tmp_path, change, outcome):
    for name, new in change.items():
        night.setattr(nightly, name, new)
    done = nightly.one(3, parts, tmp_path, ("a", "b"))
    assert done["outcome"] == outcome
    assert len(list(tmp_path.glob("*.json"))) == (outcome == "stocked")
    assert len(nightly.stocked(tmp_path)) == (outcome == "stocked")
    assert nightly.tried(tmp_path) == (set() if outcome == "api" else {3})


def test_one_objection_sends_the_line_back_and_both_judges_read_again(night, parts, tmp_path):
    says = [{}, {"title": "no"}, {}, {}]
    night.setattr(nightly, "judge", lambda *_a: says.pop(0))
    done = nightly.one(3, parts, tmp_path, ("a", "b"))
    assert done["outcome"] == "stocked" and done["objections"] == [{"title": "no"}, {}]
    assert says == []


def test_neighbouring_nights_differ(night, parts, tmp_path):
    for seed in range(12):
        assert nightly.one(seed, parts, tmp_path, ())["outcome"] == "stocked"
    kept = nightly.stocked(tmp_path)
    for i, d in enumerate(kept):
        assert d["world"] not in {x["world"] for x in kept[max(0, i - 5) : i]}
        if i:
            assert not set(d["cast"]) & set(kept[i - 1]["cast"])
            assert d["weapon"] != kept[i - 1]["weapon"]
        assert d["pattern"] not in {x["pattern"] for x in kept[max(0, i - 3) : i]}


def test_a_crash_costs_one_case_and_not_the_night(night, parts, tmp_path, monkeypatch):
    calls = []

    def play(*_a):
        calls.append(1)
        if len(calls) == 1:
            raise TypeError("odd")
        return []

    night.setattr(nightly, "play", play)
    night.setattr(nightly, "load_parts", lambda: parts)
    monkeypatch.setattr("sys.argv", ["nightly", "--tries", "2", "--stock", str(tmp_path)])
    nightly.main()
    log = [json.loads(x) for x in (tmp_path / "log.jsonl").read_text("utf-8").splitlines()]
    assert [d["outcome"] for d in log] == ["crash", "stocked"]


def test_odd_characters_from_the_robot_are_read(tmp_path):
    fake = tmp_path / "test"
    fake.mkdir()
    (fake / "noel.py").write_text(
        "import sys; sys.stdout.buffer.write(b'phone: PASS \\xd7 desktop: PASS')", "utf-8"
    )
    (fake / "drawn.py").write_text(
        "import sys; sys.exit('hat' in open(sys.argv[1]).read())", "utf-8"
    )
    (tmp_path / "c.json").write_text("{}", "utf-8")
    (tmp_path / "hidden.json").write_text("hat", "utf-8")
    old, robot.TOON = robot.TOON, tmp_path
    try:
        assert robot.play(tmp_path / "c.json", tmp_path) == []
        assert robot.play(
            tmp_path / "hidden.json", tmp_path
        )  # it could be played, but a clue cannot be seen
    finally:
        robot.TOON = old


@pytest.mark.parametrize(
    ("runs", "fails"),
    [
        ([["Page.click: Target crashed"], []], False),
        ([["Page.click: Target crashed"], ["Page.click: Target crashed"]], True),
        ([["phone: FAIL"], []], True),
    ],
)
def test_only_a_dead_browser_earns_a_second_go(monkeypatch, tmp_path, runs, fails):
    left = list(runs)
    monkeypatch.setattr(robot, "unseen", lambda _case: [])
    monkeypatch.setattr(robot, "played", lambda *_a: left.pop(0))
    assert bool(robot.play(tmp_path / "c.json", tmp_path)) is fails


def test_no_victim_comes_back_within_five_nights(parts):
    kept = []
    for seed in range(60):
        p = make(seed, parts, frozenset(lately(kept)))
        assert p.victim_look not in {d["victim"] for d in kept[-5:]}
        kept.append(
            {
                "world": p.world,
                "victim": p.victim_look,
                "cast": p.cast,
                "weapon": p.weapons[0],
                "pattern": p.pattern,
                "motives": list(p.motives.values()),
            }
        )
    assert len({d["victim"] for d in kept}) > 8


def test_a_title_is_never_used_twice(parts, tmp_path, monkeypatch):
    seen = {}

    def grab(_c, blanks, *_a, **_k):
        seen.update(blanks)
        return [1]

    monkeypatch.setattr(fill, "fill", grab)
    monkeypatch.setattr(fill, "store", lambda *_a: [])
    client = SimpleNamespace(usage=SimpleNamespace(completion_tokens=0))
    fill.write(client, make(1, parts), parts, tmp_path / "c", titles=("The Mayor's Final Bow",))
    assert "title" in faults({"title": seen["title"]}, {"title": "The Mayor's Final Bow!"})
    assert not faults({"title": seen["title"]}, {"title": "A Bow Too Far"})


def test_a_busy_model_does_not_use_up_the_case(tmp_path):
    rows = [{"seed": 1, "outcome": "api"}, {"seed": 2, "outcome": "judged"}]
    (tmp_path / "log.jsonl").write_text("\n".join(map(json.dumps, rows)), "utf-8")
    assert nightly.tried(tmp_path) == {2}


def test_the_rarest_way_of_solving_comes_next():
    kept: list[dict] = []
    for seed in range(30):
        kept.append({"pattern": rarest(kept, seed)})
    count = [sum(d["pattern"] == w for d in kept) for w in PATTERNS]
    assert min(count) >= 4 and max(count) <= 6


def test_a_busy_judge_does_not_cost_the_writing(night, parts, tmp_path):
    night.setattr(nightly, "judge", raises)
    assert nightly.one(3, parts, tmp_path, ("a", "b"))["outcome"] == "api"
    night.setattr(nightly, "judge", lambda *_a: {})
    night.setattr(nightly, "faults", lambda *_a: {})  # the stand-in words are only filler
    night.setattr(nightly, "write", raises)  # writing it again would fail
    done = nightly.one(3, parts, tmp_path, ("a", "b"))
    assert (done["outcome"], done["resumed"]) == ("stocked", True)


@pytest.mark.parametrize(("why", "outcome"), [("obscure: x", "stocked"), ("garbled: x", "judged")])
def test_at_the_last_reading_a_new_whim_is_let_go(night, parts, tmp_path, why, outcome):
    says = [
        {"title": "missing: x"},
        {"place": "missing: x"},
        {"title": "missing: y"},
        {"tagline": why},
    ]
    night.setattr(nightly, "judge", lambda *_a: says.pop(0))
    assert nightly.one(3, parts, tmp_path, ("a",))["outcome"] == outcome
