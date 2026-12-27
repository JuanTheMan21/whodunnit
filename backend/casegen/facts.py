"""What the plan says is true, for the form, the case file and the judges to share."""

from __future__ import annotations

from casegen.patterns import ASLEEP
from casegen.plan import Plan, really

# What sits beside each exhibit and gives a secret away.
PROOF = {
    "NOTE": "{v}'s own written words to {me}, naming the crime plainly",
    "SIGHT": "a second scrap of paper found with it, which names {me}'s crime in plain words",
    "camera": "the label {v} once wrote on an old reel kept beside it, which names {me}'s crime in plain words",
    "recording": "the label {v} once wrote on an old tape kept beside it, which names {me}'s crime in plain words",
    "DOOR": "a paper {me} dropped beside it, which names the crime in plain words",
    "STAMP": "a note in {v}'s writing stuck to it, which names {me}'s crime in plain words",
    "WEAPON2": "a note in {v}'s writing tucked underneath, which names {me}'s crime in plain words",
    "WEAPON1": "a note in {v}'s writing tucked underneath, which names {me}'s crime in plain words",
}
truth = really


def proof_ask(p: Plan, i: str) -> str:
    e = proof_at(p, i)
    return PROOF[p.watcher[0] if e == "WATCH" else e]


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
