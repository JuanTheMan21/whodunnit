"""When the first writer is busy the next one writes, and a night with nobody at all is an API failure, not a bad case."""

from __future__ import annotations

import pytest
from casegen.nightly import EDITOR, JUDGES, PROOFREADER
from casegen.writers import WRITERS, Writers

from llm.client import AllProvidersFailed, LLMError, Usage


class Fake:
    def __init__(self, said: str | None) -> None:
        self.said, self.usage, self.asked = said, Usage(), 0

    def complete(self, _prompt: object) -> str:
        self.asked += 1
        if self.said is None:
            raise AllProvidersFailed({"openrouter": "429"})
        return self.said


def test_the_next_writer_takes_over():
    w = Writers(("a", "b", "c"), [Fake(None), Fake("hello"), Fake("never asked")])
    assert w.complete("x") == "hello"
    assert w.wrote == {"a": 0, "b": 1, "c": 0}


def test_nobody_free_is_an_api_failure():
    with pytest.raises(LLMError):
        Writers(("a", "b"), [Fake(None), Fake(None)]).complete("x")


def test_no_writer_marks_its_own_work_and_all_are_free():
    assert not set(WRITERS) & {*JUDGES, EDITOR, PROOFREADER}
    assert all(m.endswith(":free") for m in WRITERS)


def test_a_busy_writer_is_left_alone_for_a_while(monkeypatch):
    first, second = Fake(None), Fake("hello")
    w = Writers(("a", "b"), [first, second])
    for _ in range(3):
        w.complete("x")
    assert (first.asked, second.asked) == (1, 3)
    first.said, w.back["a"] = "back again", 0
    assert w.complete("x") == "back again"
