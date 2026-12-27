"""The world form: only things that are already drawn, and never a place the planner cannot use."""

from __future__ import annotations

import copy
import json

import pytest
from casegen.fill import load_parts
from casegen.form import form
from casegen.places import SEALS, THEMES
from casegen.plan import make
from casegen.world_form import build, faults, menus, write

GOOD = {
    "outside": "out on the rocks", "door": "door", "seal": "frost",
    "victims": ["captain", "mayor"], "outfits": ["sailor", "engineer", "cook", "angler"],
    "rooms": [
        {"name": "Lamp Room", "wall": "sky", "trim": "chilli", "floor": "navy", "back": "sea", "furniture": ["lamp", "barrel", "crates"]},
        {"name": "Kitchen", "wall": "cream", "trim": "teal", "floor": "brown", "back": "boards", "furniture": ["stove", "sink", "plates"]},
        {"name": "Bunk Room", "wall": "teal", "trim": "cream", "floor": "navy", "back": "portholes", "furniture": ["bunk", "lockers", "mirror"]},
        {"name": "Store", "wall": "turmeric", "trim": "navy", "floor": "brown", "back": "ropes", "furniture": ["shelves", "sacks", "workbench"]},
    ],
}  # fmt: skip


@pytest.fixture(scope="module")
def parts() -> dict:
    return load_parts()


class Says:
    def __init__(self, *replies: dict) -> None:
        self.replies = [json.dumps(r) for r in replies]

    def complete(self, talk: list) -> str:
        return self.replies.pop(0)


def spoil(where: list, value: object) -> dict:
    bad = copy.deepcopy(GOOD)
    at = bad
    for k in where[:-1]:
        at = at[k]
    at[where[-1]] = value
    return bad


def test_a_good_form_passes(parts):
    assert faults(GOOD, menus(parts)) == []


@pytest.mark.parametrize(("where", "value"), [
    (["outside"], "The Garden"), (["door"], "window"), (["seal"], "magic"), (["seal"], "counter"),
    (["victims"], ["captain", "captain"]), (["outfits", 0], "wizard"), (["rooms", 1, "name"], "the kitchen"),
    (["rooms", 1, "name"], "Lamp Room"), (["rooms", 0, "back"], "volcano"), (["rooms", 0, "back"], "stars"), (["rooms", 0, "trim"], "sky"),
    (["rooms", 0, "furniture", 0], "cannon"), (["rooms", 0, "furniture", 0], "stove"), (["rooms", 2, "wall"], "sky"),
    (["rooms", 1, "name"], "Main Gate"), (["rooms"], []), (["rooms", 3, "furniture"], ["shelves"]),
])  # fmt: skip
def test_every_wrong_pick_is_caught(parts, where, value):
    assert faults(spoil(where, value), menus(parts))


def test_faults_go_back_to_the_model(parts):
    world, rounds = write(Says(spoil(["door"], "window"), GOOD), THEMES["lighthouse"], menus(parts))
    assert world["rooms"]["lamproom"]["furniture"][0] == "door"
    assert [bool(r) for r in rounds] == [True, False]


def test_the_planner_can_use_it_and_every_saved_world(parts):
    parts = parts | {"worlds": {"lighthouse": build(THEMES["lighthouse"], GOOD)}}
    for seed in range(40):
        p = make(seed, parts)
        assert p.world == "lighthouse"
        assert form(p, parts["people"])


def test_saved_worlds_are_whole(parts):
    for name, w in parts["worlds"].items():
        assert len(w["rooms"]) >= 3, name
        assert sum(bool(r.get("exit")) for r in w["rooms"].values()) == 1, name
        for r in w["rooms"].values():
            assert r["back"] in [None, *parts["backs"]], name
            assert set(r["furniture"]) <= set(parts["furniture"]), name


def test_every_seal_reads_as_a_sentence():
    for _, fact in SEALS.values():
        assert "{way}" in fact and len(fact.split()) <= 26
