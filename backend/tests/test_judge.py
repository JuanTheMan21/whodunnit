"""The judges' fixed rules, the planted holes and the scoring, all without a model."""

from __future__ import annotations

import json

import pytest
from casegen.fill import load_parts
from casegen.form import form
from casegen.judge import blocking, duties, judge
from casegen.measure import jobs, report
from casegen.plan import make
from casegen.plant import KINDS, plant
from test_plan import dummy

from llm.client import LLMError


@pytest.fixture(scope="module")
def parts() -> dict:
    return load_parts()


class Says:
    def __init__(self, *replies: str) -> None:
        self.replies = list(replies)

    def complete(self, _ask: object) -> str:
        return self.replies.pop(0)


WORDS = {"bob.saw": "I saw a ghost, plain as day."}


@pytest.mark.parametrize(
    ("fault", "blocks"),
    [
        ({"line": "bob.saw", "kind": "CONTRADICTS", "quote": "saw a ghost", "why": "x"}, True),
        ({"line": "bob.saw", "kind": "CONTRADICTS", "quote": "saw a goat", "why": "x"}, False),
        ({"line": "bob.saw", "kind": "CONTRADICTS", "quote": "", "why": "x"}, False),
        ({"line": "bob.saw", "kind": "MISSING", "quote": "", "why": "x"}, True),
        ({"line": "bob.saw", "kind": "TASTE", "quote": "saw a ghost", "why": "x"}, False),
        ({"line": "bob.hat", "kind": "MISSING", "quote": "", "why": "x"}, False),
        ("nonsense", False),
    ],
)
def test_only_real_quotes_of_known_faults_block(fault, blocks):
    assert bool(blocking([fault], WORDS)) is blocks


def test_every_hole_can_be_planted_in_every_shape_of_case(parts):
    people = parts["people"]
    for seed in range(60):
        p = make(seed, parts)
        words = dummy(form(p, people))
        must = duties(p, words, people)
        for kind in KINDS:
            for wording in range(3):
                key, text = plant(kind, wording, p, words, people)
                assert key in must, (kind, key)
                assert text != words[key]


def test_an_unreadable_verdict_is_asked_again_and_then_an_api_failure(parts):
    p = make(1, parts)
    words = dummy(form(p, parts["people"]))
    assert judge(Says("hm", json.dumps({"faults": []})), p, words, parts["people"]) == {}
    with pytest.raises(LLMError):
        judge(Says("hm", "hm"), p, words, parts["people"])


def test_final_wordings_are_never_used_for_tuning(tmp_path):
    cases = [tmp_path / "a", tmp_path / "b"]
    tune = {j["wording"] for j in jobs("tune", cases, 0)}
    final = jobs("final", cases, 0)
    assert len(final) == 30 and not tune & {j["wording"] for j in final}


def test_the_report_keeps_api_failures_apart():
    job = {"case": "c", "wording": 1}
    done = [
        job | {"model": "x/a", "kind": "slipped_out", "code": False, "caught": True, "blocks": {"l": "w"}},
        job | {"model": "x/b", "kind": "slipped_out", "code": False, "caught": False, "blocks": {}},
        job | {"model": "x/a", "kind": "clean", "code": False, "caught": False, "blocks": {}},
        job | {"model": "x/b", "kind": "clean", "api_error": "429"},
    ]  # fmt: skip
    r = report(done)
    assert r["x/a"] == {
        "holes_read": 1, "caught": 1, "clean_read": 1, "wrongly_blocked": 0, "api_failures": 0,
    }  # fmt: skip
    assert r["x/b"]["api_failures"] == 1 and r["x/b"]["holes_read"] == 1
    assert r["either"]["caught"] == 1 and r["both"]["caught"] == 0
