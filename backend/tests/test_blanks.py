"""Faults found by reading the first two cases that a night made with nobody watching (31 December). Both had passed."""

from __future__ import annotations

import pytest
from casegen.blanks import Blank, adrift, blurred, clipped, faults
from casegen.fill import load_parts
from casegen.form import form
from casegen.plan import make


@pytest.mark.parametrize(
    ("place", "bad", "good"),
    [
        ("Camp", "At 11:15 I was checking the Camp medical logs.", "I was in the Camp at 11:15."),
        ("Stores", "I was counting the Stores inventory.", "11:15 had me in the Stores coiling ropes."),
        ("Stage", "I sorted the Stage programmes at 10:54.", "I paced the Stage at 10:54."),
        ("Ring", "I swept the Ring sawdust.", "I spent 9:33 in the Ring re-threading my bootlace."),
        ("Camp", "I read the Camp diary.", "The Camp kept me at 11:09, sorting biscuits."),
    ],
)  # fmt: skip
def test_an_alibi_says_where_they_were(place, bad, good):
    assert adrift(bad, place) and not adrift(good, place)
    blank = {"bob.where": Blank("x", 18, ("I", place))}
    assert "plainly" in faults(blank, {"bob.where": bad})["bob.where"]


def test_padding_goes_back_and_one_strong_word_does_not():
    form_ = {"feba.hello": Blank("x", 24)}
    bad = "This storm makes me very dreadfully cold and deeply irritable indeed."
    assert "padded" in faults(form_, {"feba.hello": bad})["feba.hello"]
    assert not faults(form_, {"feba.hello": "This storm makes me very cold."})
    told = "Someone has murdered Hugo right deep inside the very high tower."
    assert "padded" in faults({"tagline": Blank("x", 24)}, {"tagline": told})["tagline"]


def test_two_things_are_joined_by_a_word():
    assert "comma" in clipped("emran.secret", "Sold the big lens, put a glass copy in its place")
    assert not clipped("emran.secret", "Sold the big lens and put a glass copy in its place")
    assert not clipped("a.proof", "B. called the death an accident, costing the widow money.")


def test_three_secrets_about_one_person_are_told_apart():
    words = {
        "a.secret": "Hid the rotten step that killed the keeper",
        "b.secret": "Left the keeper to die in the storm",
        "c.secret": "Crushed the keeper's leg with the winch",
        "d.secret": "Sold the big lens and hid it in the storm",
    }
    assert set(blurred(words, list(words))) == {"b.secret", "c.secret"}
    assert not blurred(words | {"c.secret": "Burned the boat for the money"}, list(words))


def test_the_opening_never_says_in_which_room_it_happened():
    p = make(3, load_parts())
    blanks, room = form(p), next(iter(p.names.values()))
    for key in ("title", "tagline", "place"):
        said = f"Killed in the {room}"
        assert "must not mention" in faults(blanks, {key: said})[key]


def test_we_last_argued_is_plain_enough():
    assert not clipped("emran.last", "At 8:35 we last argued. He slammed the door shut behind him.")
