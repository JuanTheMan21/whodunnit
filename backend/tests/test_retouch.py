"""Bringing finished cases up to date, and lines that stop half way."""

from __future__ import annotations

import pytest
from casegen import retouch
from casegen.blanks import faults
from casegen.fill import ask_for, load_parts
from casegen.plan import make
from test_plan import dummy


@pytest.fixture(scope="module")
def parts() -> dict:
    return load_parts()


def test_only_stale_lines_are_rewritten(parts, tmp_path):
    p = make(3, parts)
    blanks, _ = ask_for(p, parts["people"])
    words = dummy(blanks)
    clean = retouch.stale(
        p, words, blanks, tmp_path, {}
    )  # filler words repeat; nothing else is wrong
    assert all(why.startswith("repeats") for why in clean.values())
    who = p.cast[0]
    broken = words | {f"{who}.last": words[f"{who}.last"].split(" w")[0] + " yesterday"}
    found = retouch.stale(p, broken, blanks, tmp_path, {})
    assert {k for k, why in found.items() if "yesterday" in why} == {f"{who}.last"}
    asked = retouch.stale(p, words, blanks, tmp_path, {"proof:NOTE": "old", "tale": "old"})
    assert set(asked) - set(clean) == {f"{p.noted}.proof"}


def test_a_line_may_not_stop_half_way(parts):
    p = make(3, parts)
    blanks, _ = ask_for(p, parts["people"])
    key = f"{p.noted}.proof"
    words = dummy(blanks)
    assert key not in faults(blanks, words)
    assert (
        "middle"
        in faults(
            blanks, words | {key: " ".join([*words[key].split()[:4], *blanks[key].must, "for."])}
        )[key]
    )
