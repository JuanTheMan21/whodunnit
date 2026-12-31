"""The form a model fills in: about forty short blanks. Every fact in a blank was already decided by plan.py."""

from __future__ import annotations

import random
from dataclasses import replace

from casegen.blanks import Blank
from casegen.facts import hushed, proof_ask, truth
from casegen.moods import (
    CRIME,
    DARK,
    DAYTIME,
    NOT_TONIGHT,
    OWNS_UP,
    REMARKS,
    SHRUGS,
    SLEEP,
    STALE,
    WHOLE_NIGHT,
)
from casegen.motives import MOTIVES
from casegen.patterns import ASLEEP
from casegen.plan import Plan, clock
from casegen.sights import saw
from casegen.victims import victim
from casegen.weapons import WEAPONS


def _copied(example: str, rule: str) -> tuple[str, ...]:
    """The words that belong to the example and not to the rule: a model likes to hand the example back."""
    words = {w.strip(".,'").lower() for w in example.split()}
    return tuple(sorted(w for w in words if len(w) > 4 and w not in rule.lower()))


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
        "job": Blank(f"{me}'s job here, as a verb phrase after \"{me} ...\", like: Sells the tickets. Nothing about the secret", 5, (), everyone),
        "word": Blank(f"one plain word in CAPITALS from {me}'s secret, that nobody could guess from the job: a thing or a place "
                      "the crime was about, never anybody's name", 1, (), (at,)),
        "secret": Blank(f"what {me} did, years ago or in secret. It must be this: {me} {did}. Say exactly what, in this place, and "
                        f"who was hurt, in the plainest everyday words: a ten-year-old must understand it at once, without a second reading. A verb phrase "
                        f"in the past tense that reads well after \"{p.they[i].capitalize()} ...\", keeping small words like the, a and his. The form is like this, but use nothing "
                        f"in it: {like}. It holds the CAPITALS word", 17, (), (*CRIME, *everyone, *_copied(like, did), v)),
    }  # fmt: skip
    remark = (
        f", then a grumble or a joke about {rng.choice(REMARKS).format(w=weapon)}" if weapon else ""
    )
    out["hello"] = Blank(f"{me} speaks to the detective for the first time after the murder, in character{remark}. Never says where "
                         "anything was tonight, who can get at it, or whether it works", 20, (weapon,) if weapon else (), (*others, at))  # fmt: skip
    say = p.outside if p.claims[i] == "outside" else p.names[p.claims[i]]
    stay = ("the whole time",) if i == p.who("A") and p.shape == "fast_asleep" else ()
    out["where"] = Blank(f'{me} answers the question where they were at {at}, for that minute only, in a whole sentence with "I" and "the" in it: "{say}"' + (", the whole time" if stay else "")
                         + ", and one small thing they were doing there. Nothing about who else was there, or how busy or empty it was"
                         + (" (a lie, said calmly)" if lie == "where" else ""), 18, (at, say, *stay), (*others, *(x for x in WHOLE_NIGHT if x not in say.lower())))  # fmt: skip
    t, mood = p.said_last[i]
    how = (f"it was friendly, with one kind or silly thing {v} said or did" if mood == "friendly"
           else "they argued. Never says what about, and gives one vivid thing somebody shouted or did as it ended, that would leave no mark to look for")  # fmt: skip
    out["last"] = Blank(
        f"{me} says in whole sentences that the LAST time they spoke to {v} was {clock(t)}, and that {how}",
        18,
        (clock(t), "last"),
        (*others, at, *NOT_TONIGHT),
    )
    out["saw"] = saw(p, i, everyone, at)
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
        for key in ("hello", "where", "miss"):
            said = " ".join(out[key].must).lower()  # a Sleeping Tent is a room
            out[key] = replace(out[key], ban=(*out[key].ban, *(x for x in SLEEP if x not in said)))
    out["proof"] = Blank(
        proof_ask(p, i, v)
        + ". One plain sentence that anybody understands at once. It holds the CAPITALS word",
        14,
        (f"{me[0]}.",),
        (*everyone, at, *CRIME),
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
    # naming a room here can give away where it really happened
    rooms = tuple(f"{at} the {r}" for r in p.names.values() for at in ("in", "on", "at", "inside"))
    top = (*everyone, *DAYTIME, *rooms)
    out = {
        "title": Blank(
            "a title for the case, that could only belong to this place, with a double meaning in it. It must not point "
            "at any one suspect, their job or their secret",
            5, (), top,
        ),
        "tagline": Blank("two short sentences that sell the case: the place, and that somebody has killed "
                         f"{v}. Not that anybody knew too much", 24, (), top),
        "place": Blank(f"the narrator's first words, one whole sentence: that it is about {clock(p.real - 30)} at night, the place and the weather, "
                       "and nothing that could be seen indoors", 18, (), top),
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
        if key.endswith((".secret", ".doing", ".proof", ".where")):
            out[key] = replace(
                b, ban=b.ban + tuple(x for x in arms + mess if x not in " ".join(b.must).lower())
            )
    return out
