"""The planner must give a fair crime for any seed, checked by the game's own fairness checker."""

from __future__ import annotations

import json
import subprocess
from pathlib import Path

import pytest
from casegen.blanks import faults, tidy
from casegen.build import build
from casegen.facts import truth
from casegen.form import form
from casegen.gadgets import WEAPONS
from casegen.plan import make

ROOT = Path(__file__).resolve().parents[2]
TOON = ROOT / "web" / "toon" / "src"


@pytest.fixture(scope="module")
def parts() -> dict:
    out = subprocess.run(
        ["node", str(TOON / "parts.js")], capture_output=True, check=True, encoding="utf-8"
    )
    return json.loads(out.stdout)


def dummy(blanks: dict) -> dict[str, str]:
    """The longest answers the form allows, so a real case can never be longer than these."""
    out = {}
    for i, (key, b) in enumerate(blanks.items()):
        if key.endswith(".word"):
            out[key] = "SECRET" + "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[i % 26]
            continue
        must = " ".join(b.must)
        out[key] = " ".join(
            [must, *["fact" if key.endswith(".secret") else "word"] * (b.most - len(must.split()))]
        ).strip()
    return out


def test_every_seed_gives_a_fair_case(parts, tmp_path):
    cases, shapes = [], set()
    for seed in range(400):
        p = make(seed, parts)
        blanks = form(p, parts["people"])
        words = dummy(blanks)
        assert faults(blanks, words) == {}
        shapes.add(p.shape)
        cases.append(build(p, words, parts["people"], parts["worlds"][p.world]))
    assert len(shapes) == 3
    file = tmp_path / "cases.json"
    file.write_text(json.dumps(cases), encoding="utf-8")
    run = subprocess.run(
        ["node", str(TOON / "fair.js"), str(file)], capture_output=True, encoding="utf-8"
    )
    bad = [r for r in map(json.loads, run.stdout.splitlines()) if r["problems"]]
    assert len(run.stdout.splitlines()) == 400
    assert not bad, bad[:3]


def test_same_seed_same_crime(parts):
    assert make(7, parts) == make(7, parts)


def test_recently_used_parts_are_avoided(parts):
    old = make(3, parts)
    new = make(3, parts, avoid={old.world, *old.cast, *old.weapons})
    assert (
        new.world != old.world
        and not {*new.cast} & {*old.cast}
        and not {*new.weapons} & {*old.weapons}
    )


def test_the_plan_has_one_killer_and_a_lie_on_every_question(parts):
    for seed in range(200):
        p = make(seed, parts)
        assert set(p.lies.values()) == {"where", "last", "saw"}
        assert [i for i in p.cast if truth(p, i) == p.scene] == [p.who("K")]
        assert set(p.reach) != {p.who("K"), p.who("A")}


def test_faults_are_named_per_blank(parts):
    p = make(1, parts)
    blanks = form(p, parts["people"])
    words = dummy(blanks)
    k = p.who("K")
    words[f"{k}.where"] = "I was somewhere."
    words["title"] = "one two three four five six seven"
    del words["tagline"]
    assert set(faults(blanks, words)) == {f"{k}.where", "title", "tagline"}


def test_tidy_gives_one_plain_line():
    assert tidy("It\u2019s dark\u2014very\n dark") == "It's dark, very dark"


def test_the_narrator_never_says_i(parts):
    blanks = form(make(1, parts), parts["people"])
    words = dummy(blanks) | {"place": "Midnight, and I was cold."}
    assert set(faults(blanks, words)) == {"place"}


@pytest.mark.parametrize("text", ["'Evening,' says a voice.", 'A salute. "Detective!"'])
def test_spoken_lines_are_only_speech(parts, text):
    blanks = form(make(1, parts), parts["people"])
    key = next(k for k in blanks if k.endswith(".miss"))
    assert key in faults(blanks, dummy(blanks) | {key: text})
    assert key not in faults(
        blanks, dummy(blanks) | {key: "I'm sure that's nothing. It's the boss' hat."}
    )


def test_no_habit_gives_the_killer_away(parts):
    """What a daily player could learn to spot: where the real weapon is listed or lies, and who keeps quiet."""
    first, at_scene, quiet, outside = 0, 0, 0, 0
    for seed in range(300):
        p = make(seed, parts)
        c = build(p, dummy(form(p, parts["people"])), parts["people"], parts["worlds"][p.world])
        weapons = [e for e, x in c["exhibits"].items() if x["kind"] == "weapon"]
        outside += p.claims[p.who("K")] == "outside"
        first += weapons[0] == c["weapon"]
        at_scene += c["exhibits"][c["weapon"]]["room"] == c["scene"]
        notes = [e for e in weapons if "Under it, a note" in c["exhibits"][e]["text"]]
        assert len(notes) == 2
        assert list(c["exhibits"]) == sorted(c["exhibits"])
        quiet += sum(s["hushed"] for s in c["suspects"].values()) == 2
    assert 70 < first < 130 and 70 < at_scene < 130
    assert quiet > 170
    assert 120 < outside < 180  # of 300: claiming to be outside says nothing


def test_nobody_is_introduced_holding_a_weapon(parts):
    """Case 1006 showed a man playing the guitar that, by the evidence, he could never reach."""
    p = make(3, parts)
    blanks = form(p, parts["people"])
    word = WEAPONS[p.weapons[0]].word
    for key in ("act", "secret", "doing"):
        blank = f"{p.who('B')}.{key}"
        words = {k: v for k, v in dummy(blanks).items() if k != blank} | {
            blank: f"{parts['people'][p.who('B')]['name'] if key == 'act' else ''} {word}"
        }
        assert word in faults(blanks, words)[blank]
