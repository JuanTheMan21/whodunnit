"""The proofreader: what code does with its answer, without a model."""

from __future__ import annotations

import json

import pytest
from casegen.exam import planted
from casegen.fill import load_parts
from casegen.form import form
from casegen.plan import make
from casegen.proof import pairs, proofread
from test_judge import Says
from test_plan import dummy


@pytest.fixture(scope="module")
def case() -> tuple:
    p = make(3, load_parts())
    return p, dummy(form(p))


def says(faults=(), same=()) -> Says:
    return Says(json.dumps({"faults": list(faults), "pairs": list(same)}))


def fault(line: str, kind: str, quote: str) -> dict:
    return {"line": line, "kind": kind, "quote": quote, "why": "x"}


def test_only_a_known_kind_on_its_own_line_with_a_real_quote_counts(case):
    p, words = case
    i = p.cast[0]
    assert proofread(says([fault("title", "SPOILER", words["title"])]), p, words) == {"title": "spoiler: x"}  # fmt: skip
    assert not proofread(says([fault("title", "SPOILER", "never written")]), p, words)
    assert not proofread(says([fault("place", "SPOILER", words["place"])]), p, words)
    assert not proofread(says([fault(f"{i}.hello", "TWIN", words[f"{i}.hello"])]), p, words)
    assert not proofread(says([fault("title", "DULL", words["title"])]), p, words)


def test_a_clash_counts_only_for_somebody_who_was_asked_about(case):
    p, words = case
    asked = pairs(p, words)
    assert asked and all(p.lies[i] != "where" for i in asked)
    liar = next(i for i in p.cast if i not in asked)
    assert list(proofread(says(same=[{"who": asked[0], "same": False}]), p, words)) == [f"{asked[0]}.doing"]  # fmt: skip
    assert not proofread(says(same=[{"who": asked[0], "same": True}]), p, words)
    assert not proofread(says(same=[{"who": liar, "same": False}]), p, words)


def test_a_note_about_another_crime_goes_back(case):
    p, words = case
    i = p.cast[0]

    def read(*crimes) -> dict:
        return proofread(Says(json.dumps({"crimes": list(crimes)})), p, words)

    assert list(read({"who": i, "same": False})) == [f"{i}.proof"]
    assert not read({"who": i, "same": True}, {"who": "nobody", "same": False}, "odd")


def test_every_planted_mistake_changes_the_case(case):
    p, words = case
    kinds = {kind for kind, _, new in planted("any", p, words) if words | new != words}
    assert kinds == {"TWIN", "CLASH"}
