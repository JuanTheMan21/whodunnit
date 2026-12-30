"""The ear: what code does with its verdicts, without a model."""

from __future__ import annotations

import json

import pytest
from casegen.blanks import Blank, faults
from casegen.fill import load_parts
from casegen.form import form
from casegen.grammar import garbled, shown
from casegen.plan import make
from test_judge import Says
from test_plan import dummy

from llm.client import LLMError


@pytest.fixture(scope="module")
def case() -> tuple:
    p = make(3, load_parts())
    return p, dummy(form(p))


def test_a_bad_line_goes_back_and_a_good_one_does_not(case):
    p, words = case
    bad = f"{p.cast[0]}.proof"
    said = dict.fromkeys(shown(p, words), "ok") | {bad: '"at fair" needs "the"', "nobody.last": "x"}
    assert garbled(Says(json.dumps(said)), p, words) == {bad: 'garbled: "at fair" needs "the"'}


def test_a_verdict_that_skips_half_the_lines_is_refused(case):
    p, words = case
    some = dict.fromkeys(list(shown(p, words))[:5], "ok")
    with pytest.raises(LLMError):
        garbled(Says(*[json.dumps(some)] * 2), p, words)


def test_the_notes_and_the_confession_are_read_too(case):
    p, words = case
    lines = shown(p, words)
    assert "confession" in lines and all(f"{i}.proof" in lines for i in p.cast)
    assert all(lines[f"{i}.secret"].startswith(("He ", "She ", "They ")) for i in p.cast)


def test_the_board_speaks_about_people_not_as_them():
    blank = {"a.doing": Blank("x", 8)}
    assert faults(blank, {"a.doing": "mending my torn pearl strand"})
    assert not faults(blank, {"a.doing": "mending his torn pearl strand"})
