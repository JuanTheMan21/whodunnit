"""The form a model fills in: about forty short blanks. Every fact in a blank was already decided by plan.py."""

from __future__ import annotations

import random
from dataclasses import replace

from casegen.blanks import Blank
from casegen.facts import hushed, proof_ask, seen_by, truth
from casegen.gadgets import WEAPONS
from casegen.plan import Plan, clock
from casegen.victims import VICTIMS


def victim(p: Plan) -> tuple[str, str, str]:
    """Name, role, and "he" or "she"."""
    return random.Random(p.seed).choice(VICTIMS[p.victim_look])


ANGLES = ["who paid for it", "its colour", "its smell", "the dust on it", "its shape", "what it is worth",
          "what it reminds them of", "how often it is polished"]  # fmt: skip


# every murder happens at night, and a time of day in the title would contradict the watch
DAYTIME = (
    "dawn",
    "sunrise",
    "sunset",
    "morning",
    "noon",
    "afternoon",
    "midday",
    "daylight",
    "lunch",
    "breakfast",
)
DARK = ("torch", "candle", "lamp", "lantern", "flashlight", "chime", "bell", "clock")


def form(p: Plan, people: dict) -> dict[str, Blank]:
    n = {i: people[i]["name"] for i in p.cast}
    v, _, he = victim(p)
    k = p.who("K")
    everyone, at = tuple(n.values()), clock(p.moment)
    crime = ("kill", "murder")
    out = {
        "title": Blank("a title for the case, with a joke or a double meaning in it", 5, (), everyone),
        "tagline": Blank("two short sentences that sell the case: the place, and that somebody has killed "
                         f"{v}. Not that anybody knew too much", 24, (), everyone),
        "place": Blank(f"the narrator's first words: that it is about {clock(p.moment - 30)} at night, the place and the weather, "
                         "and nothing else", 18, (), everyone),
        "habit": Blank(f'the narrator on {v}: starts with "{he.capitalize()}", and says how {he} collects '
                       "other people's secrets", 14, (), everyone),
    }  # fmt: skip
    speak = dict(zip(random.Random(p.seed).sample(p.cast, 3), p.weapons, strict=True))
    about = dict(
        zip(
            [WEAPONS[w].word for w in p.weapons],
            random.Random(p.seed).sample(ANGLES, 3),
            strict=True,
        )
    )
    for i in p.cast:
        me, lie, room = n[i], p.lies[i], p.claims[i]
        others = tuple(x for x in everyone if x != me)
        out[f"{i}.job"] = Blank(
            f"{me}'s job here, as a verb phrase, like: Sells the tickets", 6, (), everyone
        )
        out[f"{i}.word"] = Blank(
            f"one word in CAPITALS that sums up {me}'s secret, like: TICKETS", 1, (), (at,)
        )
        out[f"{i}.secret"] = Blank(
            f"{me}'s guilty secret from before tonight: bad enough to lose everything over, and silly "
            "enough to laugh at. A verb phrase, like: Kept half the ticket money", 8, (), (*crime, *everyone))  # fmt: skip
        out[f"{i}.act"] = Blank(
            f"the narrator meets {me} before the murder: what {me} is doing right now, with one odd detail "
            "that hints at the secret without giving it away", 16, (me,), (*others, *crime))  # fmt: skip
        word = WEAPONS[speak[i]].word if i in speak else ""
        out[f"{i}.hello"] = Blank(
            f"{me} greets the detective after the murder, in character, starting with a greeting such as Detective, Hello or Evening" + (f", and makes one odd remark about the {word}, on {about[word]}; not where it was or whether it works" if word else ""),
            18, (word,) if word else (), (*others, at))  # fmt: skip

        say = p.outside if room == "outside" else p.names[room]
        stayed = ("the whole time",) if i == p.who("A") and p.shape == "fast_asleep" else ()
        out[f"{i}.where"] = Blank(
            f'{me} says where {me} was when the lights were out: "{say}"' + (", the whole time" if stayed else "")
            + ". Nothing about who else was there, or how empty or busy it was"
            + (" (a lie, said calmly)" if lie == "where" else ""), 14, (say, *stayed), (*others, at))  # fmt: skip
        t, mood = p.said_last[i]
        how = (
            f"it was friendly, and says one kind thing {v} did"
            if mood == "friendly"
            else "they argued, without saying what about"
        )
        out[f"{i}.last"] = Blank(
            f"{me} says the last talk with {v} was at {clock(t)}, and that {how}",
            18,
            (clock(t),),
            (*others, at),
        )
        if lie == "saw" and p.sight:
            out[f"{i}.saw"] = Blank(
                f"{me} claims to have seen or heard this in the dark: {p.sight[1]} (a lie)",
                16,
                (),
                (*others, at),
            )
        elif lie == "saw":
            a = n[p.who("A")]
            out[f"{i}.saw"] = Blank(
                f"{me} claims to have been wide awake and to have noticed {a} there (a lie)",
                14,
                (a,),
                (at,),
            )
        elif seen := seen_by(p, i):
            out[f"{i}.saw"] = Blank(
                f"{me} heard {n[seen]} nearby in the dark: one small funny noise or remark, before {n[seen]} went quiet. Never a snore",
                14,
                (n[seen],),
                (at, "snor", "sleep", "slept"),
            )
        elif i == k:  # the killer met the victim, so "nobody" would be a second lie
            out[f"{i}.saw"] = Blank(
                f"{me} says only how dark it was, with a joke, and nothing at all about any person",
                12, (), (*others, at, v, "nobody", "anybody", "no one", "alone"))  # fmt: skip
        else:
            out[f"{i}.saw"] = Blank(
                f"{me} saw and heard nobody at all in the dark", 12, (), (*others, at)
            )
        out[f"{i}.miss"] = Blank(
            f"{me} mocks the detective for offering evidence that proves nothing. Names no object, no person and no clue",
            12,
            (),
            others,
        )
        if i in hushed(p):
            out[f"{i}.caught"] = Blank(
                f"{me} admits the answer about where {me} was is false, says {me} was alone, and refuses to say where",
                24, (), (*others, p.names[truth(p, i)], *crime))  # fmt: skip
        if i != k:
            asleep = p.shape == "fast_asleep" and i == p.who("B")
            out[f"{i}.doing"] = Blank(
                f"how {me} was sleeping in the {p.names[truth(p, i)]}, with one detail that hints at the secret. "
                'Starts with "fast asleep"' if asleep else
                f"what {me} was really doing in the dark in the {p.names[truth(p, i)]}, to hide the secret. "
                "Starts with an -ing verb", 8, ("fast asleep",) if asleep else (), (*everyone, *crime))  # fmt: skip
        if i not in hushed(p):
            out[f"{i}.caught"] = Blank(
                f"{me} bursts out with the truth: the secret, and that {v} was going to tell", 28, (), (*others, *crime))  # fmt: skip
        out[f"{i}.proof"] = Blank(
            proof_ask(p, i).format(me=me, v=v),
            12,
            (me,),
            (*others, at, *crime),
        )
    for i in p.cast:  # nothing may quietly back up, or knock down, the false sight: no torchlight if the torch is locked away
        for key in ("act", "where", "last", "saw", "caught", "doing", "proof"):
            if f"{i}.{key}" in out and not (key == "saw" and p.lies[i] == "saw"):
                b = out[f"{i}.{key}"]
                out[f"{i}.{key}"] = replace(b, ban=(*b.ban, *DARK))
    for i in p.cast:  # a line with the speaker's own name in it is narration, not speech
        for key in ("hello", "where", "last", "saw", "miss", "caught"):
            b = out[f"{i}.{key}"]
            out[f"{i}.{key}"] = replace(b, ban=(*b.ban, n[i]))
    out["confession"] = Blank(
        f"{n[k]}, arrested, gives a furious, funny confession: says outright that it was them who did it, then the secret, and why {v} had to go",
        30,
        (),
        tuple(x for x in everyone if x != n[k]),
    )
    for key in ("title", "tagline", "place"):
        out[key] = replace(out[key], ban=out[key].ban + DAYTIME)
    # a suspect seen with a weapon, when the evidence says who could reach it, would be a hole nobody states
    arms = tuple(WEAPONS[w].word for w in p.weapons)
    for key, b in out.items():
        if key.endswith((".act", ".secret", ".doing", ".proof")):
            out[key] = replace(b, ban=b.ban + arms)
    return out
