"""The six ways a case can be solved, and the shape of story each one is told with. Plain facts, no words.

  two_lists   two people have no alibi and two could reach the weapon: one name is on both lists
  vouched     anybody could reach the weapon; one alibi is only somebody's word, and that somebody was asleep
  moved       the body was carried: the person beside it is innocent, and the killer told the truth about where they were
  early       the watch runs fast: the killer has a perfect alibi for the wrong minute
  stain       anybody could reach the weapon, but it left a mark on the hands that used it
  code        the weapon was lent to a code name, and only the secrets say whose name it is

K is the killer, A is alone somewhere innocent, B and C are together in the watched room. Every shape has four lies.
"""

from __future__ import annotations

import random

PATTERNS = ("two_lists", "vouched", "moved", "early", "stain", "code")
OLD_SHAPES = ("dropped_in", "fast_asleep", "wrong_room")
ASLEEP = ("fast_asleep", "vouched", "moved")  # B slept through it, and says otherwise
UNSEALED = (
    "dropped_in",
    "fast_asleep",
    "wrong_room",
)  # the way out is a clue; elsewhere it is told at the start

# Where each says they were: W the watched room, O the other room, X outside.
CLAIMS = {
    "dropped_in": {"K": "W", "A": "X", "B": "W", "C": "W"}, "fast_asleep": {"K": "X", "A": "W", "B": "W", "C": "W"},
    "wrong_room": {"K": "X", "A": "O", "B": "O", "C": "W"}, "vouched": {"K": "W", "A": "W", "B": "W", "C": "W"},
    "moved": {"K": "O", "A": "W", "B": "W", "C": "W"}, "early": {"K": "W", "A": "W", "B": "O", "C": "W"},
}  # fmt: skip
# Where each really was when the watch stopped: S is where the body was found.
TRUTH = {
    "moved": {"K": "O", "A": "S", "B": "W", "C": "W"}, "early": {"K": "W", "A": "O", "B": "W", "C": "W"},
}  # fmt: skip
USUAL = {"K": "S", "A": "O", "B": "W", "C": "W"}


def shape_for(rng: random.Random, pattern: str) -> str:
    return (
        pattern if pattern in CLAIMS else rng.choices(OLD_SHAPES, (5, 4, 1))[0]
    )  # in wrong_room only the killer keeps quiet, so it is rare


def lies_for(rng: random.Random, shape: str) -> dict[str, str]:
    """role -> the question they lie about. Every question has a liar in every case."""
    if shape in ("fast_asleep", "vouched"):
        return {"K": "where", "A": "where", "B": "saw", "C": "last"}
    pair = ["last", "saw"]
    rng.shuffle(pair)
    if shape == "dropped_in":
        return {"K": "where", "A": "where", "B": pair[0], "C": pair[1]}
    if shape == "wrong_room":
        return {"K": "where", "B": "where", "A": pair[0], "C": pair[1]}
    if shape == "moved":
        return {"A": "where", "B": "saw", "K": pair[0], "C": pair[1]}
    return {"A": "where", "B": "where", "K": pair[0], "C": pair[1]}  # early
