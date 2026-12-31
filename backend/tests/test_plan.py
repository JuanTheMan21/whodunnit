"""The planner must give a fair crime for any seed, checked by the game's own fairness checker."""

from __future__ import annotations

import json
import subprocess
from pathlib import Path

import pytest
from casegen.blanks import clipped, faults, tidy
from casegen.build import build
from casegen.facts import truth
from casegen.form import form
from casegen.fresh import repeats, runs
from casegen.intro import DOING, intros
from casegen.patterns import PATTERNS
from casegen.plan import make
from casegen.weapons import FOUND_IN, WEAPONS, found_in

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
    letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    out = {k: "SECRET" + letters[i % 26] for i, k in enumerate(blanks) if k.endswith(".word")}
    for key, b in blanks.items():
        if key in out:
            continue
        must = (
            " I in the ".join((b.must[0], " ".join(b.must[1:])))
            if key.endswith(".where")
            else " ".join(b.must)
        )
        if key.endswith((".secret", ".proof")):
            must += " " + out[key.split(".")[0] + ".word"]
        if key.endswith((".where", ".last", ".secret", ".proof", ".job")):  # in whole sentences
            must = (
                {".job": "Sells", ".last": "the last time I"}.get(key[key.index(".") :], "")
                + " "
                + must
            )
        more = b.most - len(must.split())
        out[key] = " ".join([must, *(["the", "word"] * 20)[40 - more :]]).strip()
    return out


def node(script: str, cases: list[dict], tmp_path: Path) -> list[str]:
    file = tmp_path / "cases.json"
    file.write_text(json.dumps(cases), encoding="utf-8")
    cmd = ["node", str(TOON / script), str(file)]
    return subprocess.run(cmd, capture_output=True, encoding="utf-8").stdout.splitlines()


@pytest.fixture(scope="module")
def batch(parts) -> list[dict]:
    out = []
    for seed in range(600):
        p = make(seed, parts)
        words = dummy(form(p))
        assert faults(form(p), words) == {}
        out.append(build(p, words, parts["worlds"][p.world], parts["signs"]))
    return out


def test_every_seed_gives_a_fair_case(batch, tmp_path):
    read = [json.loads(x) for x in node("fair.js", batch, tmp_path)]
    assert len(read) == 600
    assert not [r for r in read if r["problems"]][:3]
    assert {c["pattern"] for c in batch} == set(PATTERNS)


def test_no_lazy_trick_finds_the_killer_most_days(batch, tmp_path):
    """The first 30 cases all fell to one trick. Now each is measured, and none may be worth learning."""
    r = json.loads("\n".join(node("shortcuts.js", batch, tmp_path)))
    assert r["solved_by_reasoning"] == 600
    assert max(r["solved_by_trick"].values()) < 0.6, r["solved_by_trick"]


def test_every_weapon_belongs_where_it_is_found(parts):
    assert set(FOUND_IN) >= set(parts["worlds"])
    for seed in range(200):
        p = make(seed, parts)
        assert set(p.weapons) <= set(found_in(p.world))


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
    for seed in range(300):
        p = make(seed, parts)
        assert set(p.lies.values()) == {"where", "last", "saw"}
        if not p.fast:
            assert [i for i in p.cast if truth(p, i) == p.crime] == [p.who("K")]
        assert set(p.reach) != {p.who("K"), p.who("A")}
        assert len({n[0] for n in p.called.values()}) == 4 and len(set(p.motives.values())) == 4


def test_faults_are_named_per_blank(parts):
    p = make(1, parts)
    blanks = form(p)
    words = dummy(blanks)
    k = p.who("K")
    words[f"{k}.where"] = "I was somewhere."
    words["title"] = "one two three four five six seven"
    del words["tagline"]
    assert set(faults(blanks, words)) == {f"{k}.where", "title", "tagline"}


def test_tidy_gives_one_plain_line():
    assert tidy("It\u2019s dark\u2014very\n dark") == "It's dark, very dark"
    assert (
        tidy("he sold the fakes", "bob.secret") == "Sold the fakes"
    )  # it was shown as "He he sold"
    assert tidy("he sold the fakes", "bob.saw") == "he sold the fakes"


def test_the_narrator_never_says_i(parts):
    blanks = form(make(1, parts))
    words = dummy(blanks) | {"place": "Midnight, and I was cold."}
    assert set(faults(blanks, words)) == {"place"}


@pytest.mark.parametrize("text", ["'Evening,' says a voice.", 'A salute. "Detective!"'])
def test_spoken_lines_are_only_speech(parts, text):
    blanks = form(make(1, parts))
    key = next(k for k in blanks if k.endswith(".miss"))
    assert key in faults(blanks, dummy(blanks) | {key: text})
    assert key not in faults(
        blanks, dummy(blanks) | {key: "I'm sure that's fine. It's the boss' hat."}
    )


def test_the_real_weapon_is_not_always_listed_first(batch):
    first = sum(
        next(e for e, x in c["exhibits"].items() if x["kind"] == "weapon") == c["weapon"]
        for c in batch
    )
    assert 150 < first < 250


def test_nobody_is_introduced_holding_a_weapon(parts):
    """Case 1006 showed a man playing the guitar that, by the evidence, he could never reach."""
    p = next(p for s in range(99) if (p := make(s, parts, pattern="stain")).shape == "dropped_in")
    blanks = form(p)
    word = WEAPONS[p.weapons[0]].word
    for key in ("secret", "doing"):
        blank = f"{p.who('B')}.{key}"
        words = {k: v for k, v in dummy(blanks).items() if k != blank} | {
            blank: f"{' '.join(blanks[blank].must)} {word}"
        }
        assert word in faults(blanks, words)[blank]


def test_the_secret_word_is_explained_only_by_the_evidence(parts):
    p = make(1, parts)
    i, words = p.cast[0], dummy(form(p))
    early = words | {f"{i}.hello": f"{words[f'{i}.hello']} {words[f'{i}.word']}".split(" ", 1)[1]}
    assert f"{i}.hello" in faults(form(p), early)
    assert f"{i}.proof" in faults(form(p), words | {f"{i}.proof": f"{p.called[i]} did it."})


def test_a_phrase_from_an_older_case_goes_back(parts):
    blanks = form(make(1, parts))
    key = next(k for k in blanks if k.endswith(".miss"))
    words = {key: "You could not find a fish in a bucket."}
    assert repeats(blanks, words, frozenset()) == {}
    assert key in repeats(blanks, words, frozenset(runs("could not find a fish anywhere")))


@pytest.mark.parametrize("key, bad, good", [
    ("bob.where", "11:02. Entry Hall. Stood eating bread.", "At 11:02 I was in the Entry Hall, eating some bread."),
    ("bob.where", "11:02 finds the bench in the Entry Hall and the boots on it.", "At 11:02? In the Entry Hall, with my boots off."),
    ("bob.last", "9:17 last. We argued, and he left.", "The last time was 9:17. We argued, and he left."),
    ("bob.secret", "Burned old aqueduct for insurance, village went thirsty", "Burned down the old aqueduct for the insurance money"),
    ("bob.secret", "Passed off vinegar as prize wine, club ruined", "Sold the hotel's secret cove map to a rival diving club"),
    ("bob.proof", "U. sold it; the village went thirsty.", "U. sold it, and the village went thirsty."),
])  # fmt: skip
def test_telegrams_go_back(key, bad, good):
    """The backup writer's first case, on 30 December, was in telegrams from end to end."""
    assert clipped(key, bad) and not clipped(key, good)


def test_the_narrator_only_says_what_the_player_sees(parts):
    assert set(DOING) == set(parts["acts"])
    for seed in range(60):
        p = make(seed, parts)
        for i, said in intros(p, {i: "Sells the last few tickets" for i in p.cast}).items():
            assert p.signs[i] in said and said.startswith(p.called[i]) and len(said.split()) <= 23
