"""The story editor and the AI player: what code does with their answers, without a model."""

from __future__ import annotations

import json

import pytest
from casegen import player
from casegen.build import build
from casegen.editor import edit
from casegen.fill import load_parts
from casegen.form import form
from casegen.patterns import PATTERNS
from casegen.plan import make
from casegen.player import came_out, person, report, seen
from test_judge import Says
from test_plan import dummy


@pytest.fixture(scope="module")
def cases() -> list[dict]:
    parts = load_parts()
    out = []
    for i, way in enumerate(PATTERNS):
        p = make(i, parts, pattern=way)
        out.append(build(p, dummy(form(p)), parts["worlds"][p.world], parts["signs"]))
    return out


def note(line: str, kind: str, quote: str) -> str:
    return json.dumps({"faults": [{"line": line, "kind": kind, "quote": quote, "why": "x"}]})


def test_the_editor_counts_only_real_quotes_of_known_faults(cases):
    c = cases[0]
    i = next(iter(c["suspects"]))
    ok = c["suspects"][i]["secret"]["text"]
    assert edit(Says(note(f"{i}.secret", "WEAK_MOTIVE", ok)), c, "x")
    assert not edit(Says(note(f"{i}.secret", "WEAK_MOTIVE", "never written")), c, "x")
    assert not edit(Says(note(f"{i}.secret", "BORING", ok)), c, "x")
    assert not edit(Says(note(f"{i}.hello", "WEAK_MOTIVE", c["suspects"][i]["hello"])), c, "x")


def test_the_player_is_never_shown_an_answer(cases):
    for c in cases:
        page = seen(c)
        assert c["ending"]["explain"] not in page and c["nudge"] not in page
        assert all(s["caught"] not in page for s in c["suspects"].values())
        talk = seen(c, evidence=False)
        assert all(x["text"] in page and x["text"] not in talk for x in c["exhibits"].values())
        assert came_out(c)


def test_an_answer_is_marked_right_only_when_it_is(cases, monkeypatch):
    c = cases[0]
    good = {i: {"lie": s["lie"], "exhibit": next(e for e, x in c["exhibits"].items() if x.get("breaks") == f"{i}.{s['lie']}")} for i, s in c["suspects"].items()}  # fmt: skip
    monkeypatch.setattr(player, "ask", lambda _p: good)
    assert player.play(c, "lies")["lies_right"] == 4
    monkeypatch.setattr(
        player, "ask", lambda _p: {"killer": c["killer"], "weapon": "NOTE", "possible": [1, 2]}
    )
    r = player.play(c, "who")
    assert r["killer_right"] and not r["weapon_right"] and not r["sure"]
    rows = [r | {"mode": "who"}, {"mode": "who", "api_error": "429"}]
    assert report(rows)["who"] == {"read": 1, "api_failures": 1, "killer_named": 1, "and_sure_of_it": 0, "weapon_named": 0}  # fmt: skip


def test_a_name_counts_as_the_person(cases):
    for c in cases:
        for i, one in c["suspects"].items():
            assert person(c, one["name"].upper()) == person(c, i) == i
        assert person(c, None) not in c["suspects"]
