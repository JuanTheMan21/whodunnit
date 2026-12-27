"""The form a model fills in: about forty short blanks. Every fact in a blank was already decided by plan.py."""

from __future__ import annotations

import random
from dataclasses import replace

from casegen.blanks import Blank
from casegen.facts import hushed, proof_ask, saw_kind, seen_by, truth, vouches_for
from casegen.moods import (
    CRIME,
    DARK,
    DARKNESS,
    DAYTIME,
    NOT_TONIGHT,
    OWNS_UP,
    REMARKS,
    SHRUGS,
    SLEEP,
    STALE,
)
from casegen.motives import MOTIVES
from casegen.patterns import ASLEEP
from casegen.plan import Plan, clock
from casegen.victims import VICTIMS
from casegen.weapons import WEAPONS


def victim(p: Plan) -> tuple[str, str, str]:
    """Name, role, and "he" or "she"."""
    return random.Random(p.seed).choice(VICTIMS[p.victim_look])


def _copied(example: str, rule: str) -> tuple[str, ...]:
    """The words that belong to the example and not to the rule: a model likes to hand the example back."""
    words = {w.strip(".,'").lower() for w in example.split()}
    return tuple(sorted(w for w in words if len(w) > 4 and w not in rule.lower()))


def _saw(p: Plan, i: str, everyone: tuple[str, ...], at: str) -> Blank:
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


def _person(
    p: Plan,
    i: str,
    everyone: tuple[str, ...],
    rng: random.Random,
    weapon: str,
    moods: tuple[str, str],
) -> dict[str, Blank]:
    me, lie = p.called[i], p.lies[i]
    v, k, at = victim(p)[0], p.who("K"), clock(p.moment)
    others = tuple(x for x in everyone if x != me)
    did, like = MOTIVES[p.motives[i]]
    out = {
        "job": Blank(f"{me}'s job here, as a verb phrase, like: Sells the tickets. Nothing about the secret", 6, (), everyone),
        "word": Blank(f"one plain word in CAPITALS from {me}'s secret, that nobody could guess from the job: a thing or a place "
                      "the crime was about, never anybody's name", 1, (), (at,)),
        "secret": Blank(f"what {me} did, years ago or in secret. It must be this: {me} {did}. Say exactly what, in this place, in a "
                        f"way that makes it plain who was hurt. One proper verb phrase that reads well after the words \"because {me}\", keeping "
                        f"small words like the, his and and. The form is like this, but use nothing in it: {like}. It holds the CAPITALS word",
                        14, (), (*CRIME, *everyone, *_copied(like, did), v)),
        "act": Blank(f"the narrator meets {me} before the murder: {me} is {p.acts[i]} something, or {p.acts[i]} at something, right "
                     f"now. Uses the word {p.acts[i]}. One small detail looks innocent, and turns out to be a trace of the secret itself", 16, (me, p.acts[i]), (*others, *CRIME)),
    }  # fmt: skip
    remark = (
        f", then a grumble or a joke about {rng.choice(REMARKS).format(w=weapon)}" if weapon else ""
    )
    out["hello"] = Blank(f"{me} speaks to the detective for the first time after the murder, in character{remark}. Never says where "
                         "anything was tonight, who can get at it, or whether it works", 20, (weapon,) if weapon else (), (*others, at))  # fmt: skip
    say = p.outside if p.claims[i] == "outside" else p.names[p.claims[i]]
    stay = ("the whole time",) if i == p.who("A") and p.shape == "fast_asleep" else ()
    out["where"] = Blank(f'{me} says where {me} was when the lights were out: "{say}"' + (", the whole time" if stay else "")
                         + ", and one small thing they were doing there. Nothing about who else was there, or how busy or empty it was"
                         + (" (a lie, said calmly)" if lie == "where" else ""), 16, (say, *stay), (*others, at))  # fmt: skip
    t, mood = p.said_last[i]
    how = (f"it was friendly, with one kind or silly thing {v} said or did" if mood == "friendly"
           else "they argued. Never says what about, and gives one vivid thing somebody did as it ended, like a hat being thrown")  # fmt: skip
    out["last"] = Blank(
        f"{me} says the last talk with {v} was at {clock(t)}, and that {how}",
        18,
        (clock(t),),
        (*others, at, *NOT_TONIGHT),
    )
    out["saw"] = _saw(p, i, everyone, at)
    out["miss"] = Blank(f"the detective has just accused {me} with the wrong clue. {me} {moods[0]}. Names no object from "
                        "the case and no person", 14, (), (*others, *STALE))  # fmt: skip
    if i in hushed(p):
        out["caught"] = Blank(f"{me} admits the answer about where {me} was is false, says {me} was alone, and will not say where",
                              24, (), (*others, p.names[truth(p, i)], *CRIME))  # fmt: skip
    else:
        out["caught"] = Blank(f"{me}'s lie is broken, and the secret comes out: {me} {moods[1]}. It must be clear "
                              f"what {me} did and that {v} knew. Whole sentences, the way people really talk", 32, (), (*others, *CRIME, "going to tell"))  # fmt: skip
    if i != k or p.shape in ("moved", "early"):
        asleep = p.shape in ASLEEP and i == p.who("B")
        out["doing"] = Blank(f'how {me} was sleeping in the {p.names[truth(p, i)]}. Starts with "fast asleep"' if asleep
                             else f"something ordinary {me} was doing in the {p.names[truth(p, i)]}, while the lights were out. "
                             "Starts with an -ing verb, and never names the room" + ("" if p.lies[i] == "where" else f". The same activity as in {i}.where"), 8, ("fast asleep",) if asleep else (),
                             (*everyone, *CRIME, *p.names.values()))  # fmt: skip
    # nobody who claims to have been awake may say otherwise first
    if p.shape in ASLEEP and i == p.who("B"):
        for key in ("act", "hello", "where", "miss"):
            said = " ".join(out[key].must).lower()  # a Sleeping Tent is a room
            out[key] = replace(out[key], ban=(*out[key].ban, *(x for x in SLEEP if x not in said)))
    out["proof"] = Blank(
        proof_ask(p, i).format(me=me, v=v) + ". It holds the CAPITALS word",
        12,
        (me,),
        (*others, at, *CRIME),
    )
    for key in (
        "hello",
        "where",
        "last",
        "saw",
        "miss",
        "caught",
    ):  # their own name makes it narration, not speech
        out[key] = replace(out[key], ban=(*out[key].ban, me))
    for key in (
        "act",
        "where",
        "last",
        "saw",
        "caught",
        "doing",
        "proof",
    ):  # nothing may back up, or knock down, a false sight
        if key in out and not (key == "saw" and lie == "saw"):
            dark = tuple(
                x for x in DARK if x not in " ".join(out[key].must).lower()
            )  # the Lamp Room is a room
            out[key] = replace(out[key], ban=(*out[key].ban, *dark))
    return {f"{i}.{key}": b for key, b in out.items()}


def form(p: Plan) -> dict[str, Blank]:
    n = p.called
    v, _, he = victim(p)
    k, everyone, rng = p.who("K"), tuple(n.values()), random.Random(p.seed)
    top = (*everyone, *DAYTIME)
    out = {
        "title": Blank(
            "a title for the case, that could only belong to this place, with a double meaning in it. It must not point "
            "at any one suspect, their job or their secret",
            5, (), top,
        ),
        "tagline": Blank("two short sentences that sell the case: the place, and that somebody has killed "
                         f"{v}. Not that anybody knew too much", 24, (), top),
        "place": Blank(f"the narrator's first words: that it is about {clock(p.real - 30)} at night, the place and the weather, "
                       "and nothing else", 18, (), top),
        "habit": Blank(f'the narrator on {v}: starts with "{he.capitalize()}", and says how {he} finds out and keeps '
                       "other people's secrets", 14, (), everyone),
    }  # fmt: skip
    speak = dict(zip(rng.sample(p.cast, 3), p.weapons, strict=True))
    moods = dict(
        zip(p.cast, zip(rng.sample(SHRUGS, 4), rng.sample(OWNS_UP, 4), strict=True), strict=True)
    )
    for i in p.cast:
        out |= _person(p, i, everyone, rng, WEAPONS[speak[i]].word if i in speak else "", moods[i])
    out["confession"] = Blank(f"{n[k]}, arrested: says outright that it was them who did it, then the secret told in whole sentences, and what {v} would have "
                              "cost them. The feeling is in how it is said, never named, and is never remorse", 34, (), tuple(x for x in everyone if x != n[k]))  # fmt: skip
    # a suspect seen with a weapon, when the evidence says who could reach it, would be a hole nobody states
    arms = tuple(WEAPONS[w].word for w in p.weapons)
    # and anything wet or sticky on a person's hands would point at the wrong one
    mess = tuple(s.split()[-1] for s in p.stains) if p.pattern == "stain" else ()
    for key, b in out.items():
        if key.endswith(
            ".word"
        ):  # a word some other line may not say could never be shown by its proof
            out[key] = replace(b, ban=(*b.ban, *DARK, *DAYTIME, *CRIME, *arms, *mess))
        if key.endswith((".act", ".secret", ".doing", ".proof", ".where")):
            out[key] = replace(
                b, ban=b.ban + tuple(x for x in arms + mess if x not in " ".join(b.must).lower())
            )
    return out
