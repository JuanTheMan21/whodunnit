"""How the narrator introduces each suspect. Written by code, because every word of it is on the screen at that moment.

A model used to write these, and spoke of trays, skewers and hats that nobody could see.
"""

from __future__ import annotations

import random

from casegen.plan import Plan

# What each action in web/toon/src/acts.js looks like, with the thing it puts in their hands and nothing else.
DOING = {
    "polishing": "polishing away with a cloth", "counting": "counting a handful of coins", "writing": "writing in a notepad",
    "reading": "reading a book", "sweeping": "sweeping the floor", "stirring": "stirring a big bowl", "sipping": "sipping from a cup",
    "mending": "mending something with a spanner", "humming": "humming and swaying", "hiding": "hiding a letter, badly",
    "turning": "tossing a coin", "watching": "watching everybody closely", "fidgeting": "wringing {his} hands",
}  # fmt: skip
WEARS = ("and never takes off {his} {sign}", "as always, with {his} {sign}", "proud as ever of {his} {sign}", "and is never seen without {his} {sign}",
         "and {his} {sign} goes everywhere too", "and would not lend you {his} {sign}")  # fmt: skip
PLURAL = ("pearls", "flowers")


def intros(p: Plan, jobs: dict[str, str]) -> dict[str, str]:
    """id -> two short sentences: the job, then what the player is looking at."""
    ways, out = random.Random(f"intro{p.seed}").sample(WEARS, 4), {}
    for i, way in zip(p.cast, ways, strict=True):
        he, sign = p.they[i], p.signs[i]
        his = "his" if he == "he" else "her"
        if sign in PLURAL:
            way = way.replace("goes everywhere", "go everywhere")
        job = jobs[i].strip().rstrip(".")
        out[i] = (
            f"{p.called[i]} {job[:1].lower() + job[1:]}. {he.capitalize()} is {DOING[p.acts[i]].format(his=his)}, {way.format(his=his, sign=sign)}."
        )
    return out
