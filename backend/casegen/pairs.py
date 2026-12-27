"""Every statement next to every exhibit: which other pairings also break a lie, and which deserve a free hint.

A player who has reasoned well must never be told they are wrong. So a pairing that logically disproves an answer counts,
even when another exhibit was meant to do it, and one that touches the truth gets a hint instead of a lost candle.
"""

from __future__ import annotations

from casegen.facts import proof_at, saw_kind, seen_by, vouches_for
from casegen.plan import Plan, clock

TOPICS = ("where", "last", "saw")
SHOWS = {
    "where": "where they were",
    "last": "when they last spoke",
    "saw": "what they saw or heard",
}


def also(p: Plan, n: dict[str, str], x: dict[str, dict]) -> None:
    """Add to each exhibit the lies it breaks besides its own, with the reason."""
    sleeper = next((i for i in p.cast if saw_kind(p, i) == "vouch"), None)
    for ex in x.values():
        more = {}
        for i in p.cast:
            claim = p.claims[i]
            shut = ex.get("denies") == claim and ex.get("about", i) == i
            if p.lies[i] == "where" and (shut or ex.get("places", {}).get(i, claim) != claim):
                more[f"{i}.where"] = f"So {n[i]} was not where they say they were."
        if sleeper:
            o = vouches_for(p)
            shut = ex.get("denies") == p.watched and ex.get("about", o) == o
            if shut or ex.get("places", {}).get(o, p.watched) != p.watched:
                more[f"{sleeper}.saw"] = (
                    f"{n[o]} was not there, so {n[sleeper]} can't have noticed them."
                )
        more.pop(ex.get("breaks"), None)
        if more:
            ex["also"] = more


def near(p: Plan, n: dict[str, str], x: dict[str, dict]) -> dict[str, str]:
    at, room, out = clock(p.moment), p.names[p.watched], {}

    def hint(i: str, topic: str, e: str, text: str) -> None:
        key = f"{i}.{topic}"
        if e in x and x[e].get("breaks") != key and key not in x[e].get("also", {}):
            out.setdefault(f"{key}|{e}", text)

    for i in p.cast:
        claim, me = p.claims[i], n[i]
        for e, ex in x.items():
            if ex.get("places", {}).get(i) == claim:
                hint(i, "where", e, f"This backs {me} up: in the {p.names[claim]} at {at}.")
            if i in ex.get("reach", ()):
                hint(
                    i,
                    "where",
                    e,
                    f"{me} could have got at it, but so could one other person. This doesn't show a place.",
                )
            if i in ex.get("stained", {}):
                hint(
                    i,
                    "where",
                    e,
                    f"That is a mess {me} got into somewhere. It doesn't show a place. What else is wet?",
                )
            if (seen := seen_by(p, i)) and p.lies[i] != "saw" and ex.get("places", {}).get(seen):
                hint(i, "saw", e, f"That's true. {n[seen]} was there.")
        hint(
            i,
            "last",
            "BODY",
            f"{me} may be on the list, so there is a secret. This doesn't show when they last spoke.",
        )
        for t in TOPICS:
            true = p.lies[i] != t
            hint(i, t, proof_at(p, i), "This shows a secret, but this answer is true. Which answer does it break?" if true
                 else f"This is what {me} was hiding. It doesn't show {SHOWS[t]}.")  # fmt: skip
        if saw_kind(p, i) == "vouch":
            o = n[vouches_for(p)]
            hint(
                i,
                "saw",
                "STAMP",
                f"That is about {o}. What shows that {me} can't have noticed anybody?",
            )
        if i == p.seer:
            hint(i, "saw", "WATCH", "It shows who was there, but not what they saw or heard.")
        if p.watcher[0] == "recording" and p.lies[i] == "where" and claim == p.watched:
            hint(
                i,
                "where",
                "WATCH",
                f"You can't hear {me} on it. But being quiet in the {room} proves nothing.",
            )
    return out
