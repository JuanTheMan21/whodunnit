"""The blank for "what did you see or hear in the dark", which depends on who was really near whom."""

from __future__ import annotations

import random

from casegen.blanks import Blank
from casegen.facts import saw_kind, seen_by, vouches_for
from casegen.moods import DARKNESS
from casegen.patterns import ASLEEP
from casegen.plan import Plan
from casegen.victims import victim


def saw(p: Plan, i: str, everyone: tuple[str, ...], at: str) -> Blank:
    n, me = p.called, p.called[i]
    others = tuple(x for x in everyone if x != me)
    kind = saw_kind(p, i)
    if kind == "sight":
        return Blank(f"{me} claims to have seen, heard or smelled this in the dark: {p.sight[1]} (a lie)", 16, (), (*others, at))  # fmt: skip
    if kind == "vouch":
        o = n[vouches_for(p)]
        return Blank(
            f"{me} claims to have been wide awake and to have noticed {o} there (a lie)",
            14,
            (o,),
            (at,),
        )
    if kind == "noticed":
        o = n[seen_by(p, i)]
        quiet = f", before {o} went quiet. Never a snore" if p.shape in ASLEEP else ""
        return Blank(f"{me} heard {o} nearby in the dark: one small odd noise or remark{quiet}", 14, (o,), (at, "snor", "sleep", "slept"))  # fmt: skip
    if kind == "drag":
        return Blank(f"{me} heard something heavy being dragged along the floor in the dark, and thought it was furniture. "
                     "Not where it came from, and nobody's name", 16, ("dragged",), (*others, at, "body"))  # fmt: skip
    if kind == "dark":
        return Blank(f"{me} says only how dark it was, and {random.Random(f'{p.seed}{i}').choice(DARKNESS)}. No word at all about any person", 12, (),
                     (*others, at, victim(p)[0], "nobody", "anybody", "no one", "alone"))  # fmt: skip
    return Blank(f"{me} saw and heard nobody at all in the dark", 12, (), (*others, at))
