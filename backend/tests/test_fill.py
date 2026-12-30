"""A crime that is fine must not be thrown away for one stubborn word."""

from __future__ import annotations

import json

import pytest
from casegen.blanks import Blank, tidy, widen
from casegen.fill import EXTRA, fill
from casegen.writers import Writers

from llm.client import Usage

TALK = [{"role": "user", "content": "write"}]
LAST = Blank("t", 5, ("last",))


class Pen:
    """Says the same thing every time it is asked."""

    def __init__(self, **words: str) -> None:
        self.words, self.usage, self.asked = words, Usage(), 0

    def complete(self, _ask: object) -> str:
        self.asked += 1
        return json.dumps(self.words)


def test_a_line_one_writer_cannot_mend_goes_to_the_other():
    first, second = Pen(title="No"), Pen(title="The last word")
    words: dict[str, str] = {}
    rounds = fill(Writers(("a", "b"), [first, second]), {"title": LAST}, TALK, words, 5)
    assert words == {"title": "The last word"}
    assert (rounds, first.asked, second.asked) == ([1, 1, 0], 2, 1)


def test_a_few_stubborn_lines_get_longer_and_a_hopeless_case_does_not():
    assert len(fill(Pen(title="No"), {"title": LAST}, TALK, {}, 1)) == 2 + EXTRA
    names = [f"t{n}" for n in range(9)]
    many = Pen(**dict.fromkeys(names, "No"))
    assert len(fill(many, dict.fromkeys(names, LAST), TALK, {}, 1)) == 2


def test_a_hard_word_may_be_changed_everywhere_it_is_needed():
    needs = {"feba.word", "feba.secret", "feba.proof", "feba.caught"}
    form = {k: Blank("x", 9) for k in (*needs, "feba.hello")}
    words = {"feba.word": "CODEX", "feba.secret": "Sold the CODEX"}
    hard = widen({"feba.secret": "obscure: CODEX is a rare-book term"}, form, words)
    assert set(hard) == needs
    other = {"feba.secret": "garbled: a mark is missing"}
    assert widen(other, form, words) == other


@pytest.mark.parametrize(
    ("said", "kept"),
    [
        ("The last time was 9:17; we argued.", "The last time was 9:17. We argued."),
        ("I sat; I'm old.", "I sat. I'm old."),
    ],
)
def test_a_semicolon_is_mended_without_asking(said, kept):
    assert tidy(said) == kept
