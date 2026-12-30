"""More checks must not turn every night into the same case: the planner has to pick the crime least like the last ones."""

from __future__ import annotations

import json
from dataclasses import asdict

import pytest
from casegen.fill import load_parts
from casegen.plan import make
from casegen.variety import alike, freshest, ingredients, nights, remembered


@pytest.fixture(scope="module")
def parts() -> dict:
    return load_parts()


def test_the_same_crime_again_is_fully_alike_and_an_old_one_less(parts):
    a, b = ingredients(make(1, parts)), ingredients(make(2, parts))
    assert alike(a, []) == 0
    assert alike(a, [b, a]) == 1
    assert alike(a, [a, b]) < 1


def test_choosing_makes_the_nights_less_alike(parts):
    plain, chosen = nights(parts, 30, False), nights(parts, 30, True)
    assert sum(chosen) < 0.9 * sum(plain)


def test_the_seed_names_the_case_and_the_stock_is_remembered(parts, tmp_path):
    p = make(5, parts)
    (tmp_path / "x-5.words").write_text(json.dumps({"plan": asdict(p), "words": {}}), "utf-8")
    old = remembered(tmp_path, [{"case": "x-5"}, {"case": "gone-6"}])
    assert old == [ingredients(p)]
    kept = [{"world": p.world, "victim": p.victim_look, "pattern": p.pattern, "weapon": p.weapons[0],
             "cast": p.cast, "motives": list(p.motives.values())}]  # fmt: skip
    new = freshest(6, parts, kept, old)
    assert new.seed == 6 and new.world != p.world
