"""What the plan says is true, for the form, the case file and the judges to share."""

from __future__ import annotations

from casegen.gadgets import a
from casegen.patterns import ASLEEP
from casegen.plan import Plan, clock, really
from casegen.victims import victim
from casegen.weapons import WEAPONS

# What sits beside each exhibit and gives a secret away.
NOTE = "a note in {v}'s writing, which names the crime of {me} plainly"
PROOF = {"NOTE": "what {v} wrote about {me}, naming the crime plainly", "SIGHT": "a scrap of paper in {v}'s writing, which names the crime of {me} plainly"}  # fmt: skip
truth = really


def proof_ask(p: Plan, i: str, v: str) -> str:
    """What the writer must put on it. It gives an initial, never a name, so the player has to work out who that is."""
    return PROOF.get(proof_at(p, i), NOTE).format(v=v, me=f'"{p.called[i][0]}."')


def hushed(p: Plan) -> tuple[str, ...]:
    """Who, once caught, still won't say where they were. In half the patterns nobody, and never a sure sign of guilt."""
    k, a = p.who("K"), p.who("A")
    if p.shape in ("moved", "early"):
        return ()
    return (k, a) if p.lies[a] == "where" and p.shape != "vouched" else (k,)


def seen_by(p: Plan, i: str) -> str | None:
    """Who i really noticed in the dark."""
    k, b, c = p.who("K"), p.who("B"), p.who("C")
    if i == c:
        return b
    if i == k and p.shape == "early":
        return c
    return c if i == b and p.shape == "dropped_in" else None


def vouches_for(p: Plan) -> str:
    """Whoever the sleeper swears was there."""
    return p.who("K") if p.shape == "vouched" else p.who("A")


def saw_kind(p: Plan, i: str) -> str:
    """What sort of answer i gives to "what did you see or hear": sight, vouch, noticed, drag, dark or nobody."""
    if p.lies[i] == "saw":
        return "vouch" if i == p.who("B") and p.shape in ASLEEP else "sight"
    if seen_by(p, i):
        return "noticed"
    if p.shape == "moved" and i == p.who("A"):
        return "drag"
    return (
        "dark" if i == p.who("K") else "nobody"
    )  # the killer met the victim, so "nobody" would be a second lie


def proof_at(p: Plan, i: str) -> str:
    """The exhibit that gives i's secret away; for most it is the one that breaks their lie."""
    k, a = p.who("K"), p.who("A")
    if p.shape in ("moved", "early") and i == a:
        return "STAMP"
    if p.shape not in ("moved", "early") and i in (k, a):
        return (
            "WEAPON1" if i == k else "WEAPON2"
        )  # both people without an alibi, so a note never names the killer
    if p.lies[i] == "last":
        return "NOTE"
    if p.lies[i] == "saw":
        return "SIGHT" if i == p.seer else "WATCH"
    return {"dropped_in": "DOOR"}.get(p.shape, "WATCH")


def truth_told(p: Plan) -> str:
    n = p.called
    v = victim(p)[0]
    out = [
        f"{v} was hit once with the {WEAPONS[p.weapons[0]].word} at {clock(p.real)}, in the dark, in the {p.names[p.crime]}."
    ]
    if p.fast:
        out.append(
            f"{v}'s watch ran {p.fast} minutes fast, so everybody is asked about {clock(p.moment)} instead."
        )
    if p.crime != p.scene:
        out.append(f"The killer then dragged the body to the {p.names[p.scene]}, where it was found.")  # fmt: skip
    out += [f"{n[i]} was in the {p.names[truth(p, i)]} at {clock(p.moment)}." for i in p.cast]
    out.append(f"{n[p.who('K')]} did it. {n[p.who('B')]} and {n[p.who('C')]} were together.")
    return "\n".join(out)


TOPIC = {"where": "where they were", "last": "the last talk", "saw": "what they saw"}


def plot(p: Plan, people: dict) -> str:
    n = p.called
    v, role, he = victim(p)
    out = [
        f"Place: {p.theme}. Rooms: {', '.join(p.names.values())}.",
        f"Victim: {v} ({he}). {role}. Wrote down one secret about each suspect and was going to tell at midnight.",
        f"At {clock(p.real)}, in the dark, {n[p.who('K')]} killed {v} in the {p.names[p.crime]}. Nobody else knows.",
    ]
    for i in p.cast:
        who = people[i]
        out.append(
            f"{n[i]} ({who['they']}): {who['nature']}. Always wears {a(p.signs[i])}. "
            f"Really in the {p.names[truth(p, i)]}. Lies only about: {TOPIC[p.lies[i]]}."
        )
    return "\n".join(out)
