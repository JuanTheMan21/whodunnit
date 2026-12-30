"""A late whim about wording must not sink a good case, and a real fault must sink it however late it is found."""

from __future__ import annotations

import pytest
from casegen.taste import add, only_taste

LINE = {"bob.miss": "Cover or fold, friend."}


@pytest.mark.parametrize(
    ("found", "before", "fine"),
    [
        ({"bob.miss": "obscure: betting talk"}, [({}, LINE)], True),
        ({"bob.miss": "garbled: needs the"}, [({}, LINE)], False),
        ({"bob.miss": "contradicts: he was in the Ward"}, [({}, LINE)], False),
        ({"bob.miss": "spoiler: names the killer"}, [({}, LINE)], False),
        ({"bob.miss": "missing: no crime in it"}, [({}, LINE)], False),
        ({"bob.miss": "obscure: betting talk"}, [({}, {"bob.miss": "Another line."})], False),
        ({"bob.miss": "obscure: betting talk"}, [], False),
        ({"bob.miss": "obscure: again"}, [({"bob.miss": "obscure: drum"}, LINE), ({}, LINE)], False),
        ({"bob.miss": "obscure: x", "title": "spoiler: y"}, [({}, LINE)], False),
        ({"nowhere": "obscure: x"}, [({}, LINE)], False),
    ],
)  # fmt: skip
def test_only_a_new_whim_about_a_passed_line_is_let_go(found, before, fine):
    assert only_taste(found, LINE, before) is fine


def test_a_whim_never_hides_a_real_fault():
    found = {"a": "obscure: x", "b": "spoiler: y"}
    add(found, {"a": "garbled: z", "b": "obscure: w", "c": "obscure: v"})
    assert found == {"a": "garbled: z", "b": "spoiler: y", "c": "obscure: v"}
