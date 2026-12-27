"""What the plan says is true, for the form, the case file and the judges to share."""

from __future__ import annotations

from casegen.plan import Plan

# What sits beside each exhibit and gives a secret away.
PROOF = {
    "NOTE": "{v}'s own written words to {me}, naming the secret plainly and giving {me} until midnight to own up",
    "SIGHT": "a second scrap of paper found with it, which gives {me}'s secret away in plain words",
    "camera": "what the camera saw {me} do there in the dark, which gives the secret away in plain words",
    "recording": "words the recording heard {me} mumble in the dark, which give the secret away in plain words",
    "DOOR": "a thing {me} dropped beside it, with writing on it that gives the secret away in plain words",
    "STAMP": "what {me} wrote there, which gives the secret away in plain words",
    "WEAPON2": "a note in {v}'s writing tucked underneath, which gives {me}'s secret away in plain words",
    "WEAPON1": "a note in {v}'s writing tucked underneath, which gives {me}'s secret away in plain words",
}


def proof_ask(p: Plan, i: str) -> str:
    e = proof_at(p, i)
    return PROOF[p.watcher[0] if e == "WATCH" else e]


def hushed(p: Plan) -> tuple[str, ...]:
    """Who, once caught, still won't say where they were. Two people whenever the plot allows, never the killer alone
    by habit: the weapon has to tell them apart."""
    a = p.who("A")
    return (p.who("K"), a) if p.lies[a] == "where" else (p.who("K"),)


def truth(p: Plan, i: str) -> str:
    return {p.who("K"): p.scene, p.who("A"): p.other}.get(i, p.watched)


def seen_by(p: Plan, i: str) -> str | None:
    """Who i really noticed. B says nothing in "wrong_room", because it would give B away."""
    b, c = p.who("B"), p.who("C")
    if i == c:
        return b
    return c if i == b and p.shape == "dropped_in" else None


def proof_at(p: Plan, i: str) -> str:
    """The exhibit that gives i's secret away; for the innocent it is the one that breaks their lie."""
    if i in (
        p.who("K"),
        p.who("A"),
    ):  # both people without an alibi, so the place of a note never names the killer
        return "WEAPON1" if i == p.who("K") else "WEAPON2"
    if p.lies[i] == "last":
        return "NOTE"
    if p.lies[i] == "saw":
        return "SIGHT" if p.sight else "WATCH"
    return {"dropped_in": "DOOR", "fast_asleep": "STAMP", "wrong_room": "WATCH"}[p.shape]
