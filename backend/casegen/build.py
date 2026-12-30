"""Puts a plan and a filled-in form together into the case file the game plays. Facts come from the plan, never the form."""

from __future__ import annotations

import json
import random
import re

from casegen.clues import cap, end, exhibits
from casegen.facts import hushed, proof_at, saw_kind, seen_by, truth, vouches_for
from casegen.intro import intros
from casegen.pairs import also, near
from casegen.patterns import ASLEEP, UNSEALED
from casegen.plan import Plan, clock
from casegen.victims import victim
from casegen.weapons import WEAPONS

# What Monty says if the player is stuck once every lie is broken. It points at the clue, never at the person.
NUDGE = {
    "two_lists": "Two people can't prove where they were. Now read who could get at the weapon.",
    "vouched": "Whose alibi is a fact, and whose is only somebody's word?",
    "moved": "Look at the body again, then at the weapon. Was he really killed where he was found? Then an alibi may prove the opposite.",
    "early": "Read the repair ticket on that watch. What time was it really?",
    "stain": "Whoever swung that weapon had to wipe their hands afterwards. Whose handkerchief matches?",
    "code": "The weapon was lent to a code name. Whose secret goes with that name?",
}


def _shuffled(case: dict, seed: int) -> dict:
    """The real weapon must not always come first, in the film, on the board or in the file."""
    names = random.Random(seed).sample(["WEAPON_A", "WEAPON_B", "WEAPON_C"], 3)
    text = json.dumps(case, ensure_ascii=False)
    for i, name in enumerate(names):
        text = text.replace(f"WEAPON{i}", name)
    case = json.loads(text)
    case["exhibits"] = dict(sorted(case["exhibits"].items()))
    return case


def _count(p: Plan) -> str:
    if p.shape not in UNSEALED:  # no exhibit says so, so the film does
        return "The only way out was locked from the inside at supper, and it stays locked. Five people are here."
    return (
        "There are five people here tonight. Soon there will be four.",
        "Five people are here tonight. By midnight, there will be four.",
        "Five guests, one roof, and not everybody will see midnight.",
    )[p.seed % 3]


def _explain(p: Plan, w: dict[str, str], nearby: str) -> str:
    n, at, r = p.called, clock(p.moment), p.names
    k, a, b, c = (p.who(x) for x in "KABC")
    v, _, he = victim(p)
    him = "him" if he == "he" else "her"
    it = f"The mark on {v} says it was the {WEAPONS[p.weapons[0]].word}"
    pair = f"{n[b]} and {n[c]} were both in the {r[p.watched]}"
    if p.pattern == "two_lists":
        o = next(i for i in p.reach if i != k)
        return f"{it}, and only {n[k]} and {n[o]} could get at it. {n[o]} was in the {r[p.watched]}. That leaves {n[k]}.{nearby}"
    if p.pattern == "vouched":
        return f"{it}, which anybody could have taken. {pair}, and {n[a]} was signing a book in the {r[p.other]}. {n[k]} only had {n[b]}'s word for it, and {n[b]} was asleep."
    if p.pattern == "moved":
        return f"{it}, and the glass from the watch lay under it. So {v} died in the {r[p.crime]} and was dragged to the {r[p.scene]}. {n[a]} was in the {r[p.scene]} at the time, {n[b]} and {n[c]} in the {r[p.watched]}. {n[k]} had a perfect alibi: in the {r[p.crime]}, with the time stamped on it."
    if p.pattern == "early":
        return f"{it}. The watch said {at}, but it runs {p.fast} minutes fast, so {v} died at {clock(p.real)}. The others were all seen at that minute. {n[k]} only walked into the {r[p.watched]} at {clock(p.real + 9)}."
    if p.pattern == "stain":
        return f"{it}. Its handle was wet with {p.stains[0]}, and so was {n[k]}'s handkerchief. {n[a]}'s had only {p.stains[1]} on it. {pair}.{nearby}"
    return f"{it}, and {v} had lent it to {p.aliases[k]}. In the code list, {p.aliases[k]} goes with {w[f'{k}.word']}, and that was {n[k]}'s secret. {he.capitalize()} had handed over the thing that killed {him}.{nearby}"


def _quiet(p: Plan, w: dict[str, str]) -> dict[str, str]:
    """The CAPITALS words belong on the victim's list. Anywhere else they are ordinary words, on screen and aloud."""
    out = dict(w)
    for i in p.cast:
        word = w[f"{i}.word"]
        for key in w:
            if not key.endswith(".word"):
                out[key] = re.sub(
                    rf"(^|[.!?] )?\b{word}\b",
                    lambda m, x=word: (m[1] or "")
                    + (x.capitalize() if m[1] is not None else x.lower()),
                    out[key],
                )
    return out


def _low(s: str) -> str:
    s = s.strip().rstrip(".")
    return s[:1].lower() + s[1:]


def build(p: Plan, w: dict[str, str], world: dict, signs: dict[str, str]) -> dict:
    """signs: what is drawn for each sign, from people.js."""
    w = _quiet(p, w)
    n = p.called
    v, role, he = victim(p)
    at, k = clock(p.moment), p.who("K")
    shown = exhibits(p, w, n)
    also(p, n, shown)
    suspects, meet = {}, intros(p, {i: w[f"{i}.job"] for i in p.cast})
    for i in p.cast:
        lie, home = p.lies[i], truth(p, i)
        seen = seen_by(p, i)
        heard = [seen] if seen else []
        saw = {"sight": [p.sight[0]] if p.sight else [], "vouch": [vouches_for(p)]}.get(
            saw_kind(p, i), heard
        )
        t = {
            "at": home,
            "last": dict(zip(("at", "mood"), (clock(p.last[i][0]), p.last[i][1]), strict=True)),
            "saw": heard,
        }
        why = "fast asleep" if p.shape in ASLEEP and i == p.who("B") else "too busy to look round"
        t["missed"] = {o: why for o in p.cast if o != i and truth(p, o) == home and o not in heard}
        s_at, s_mood = p.said_last[i]
        claim = p.claims[i]
        after = f"Not {p.outside if claim == 'outside' else 'in the ' + p.names[claim]}. Won't say where" if i in hushed(p) else \
            f"In the {p.names[home]}, {w[f'{i}.doing'].strip().rstrip('.').lower()}"  # fmt: skip
        suspects[i] = {
            "name": n[i], "job": cap(w[f"{i}.job"].strip().rstrip(".")), "now": p.waits[i], "outfit": p.outfits[i], "face": p.faces[i],
            "sign": p.signs[i], "wear": [signs[p.signs[i]]], "build": p.builds[i], "bare": i in p.bare, **({"coat": p.coats[i]} if i in p.coats else {}),
            "intro": meet[i], "doing": p.acts[i], "hello": end(w[f"{i}.hello"]), "truth": t, "lie": lie, "hushed": i in hushed(p),
            "says": {
                "where": {"line": end(w[f"{i}.where"]), "claim": {"at": claim}},
                "last": {"line": end(w[f"{i}.last"]), "claim": {"last": {"at": clock(s_at), "mood": s_mood}}},
                "saw": {"line": end(w[f"{i}.saw"]), "claim": {"saw": saw}},
            },
            "caught": end(w[f"{i}.caught"]), "after": after, "miss": end(w[f"{i}.miss"]),
            "secret": {"word": w[f"{i}.word"], "text": f"{p.they[i].capitalize()} {_low(w[f'{i}.secret'])}", "proof": proof_at(p, i)},
        }  # fmt: skip
    a = p.who("A")
    nearby = f" {n[a]} was in the {p.names[truth(p, a)]}, {w[f'{a}.doing'].strip().rstrip('.').lower()}." if a in hushed(p) else ""  # fmt: skip
    case = {
        "format": 5, "id": f"{p.world}-{p.seed}", "title": w["title"].strip().rstrip("."), "tagline": w["tagline"], "world": p.world,
        "pattern": p.pattern, "nudge": NUDGE[p.pattern].replace("Was he", f"Was {he}").replace("he was found", f"{he} was found"),
        "outside": p.outside, "set": {x: world["rooms"][x] for x in p.rooms}, "shut": p.shape not in UNSEALED,
        "film": {"place": end(w["place"]), "inside": _count(p), "victim": f"This is {v}. {end(w['habit'])}"},
        "victim": {"name": v, "role": role, "look": p.victim_look, "coat": p.victim_coat}, "moment": at, "scene": p.scene, "killer": k, "weapon": "WEAPON0",
        "rooms": {x: p.names[x] for x in p.rooms},
        "setup": f"{cap(p.theme)}. {v} has written down a secret about each of the four people here, and at midnight {he} "
                 f"means to tell. At {clock(p.real - 2)} the lights fail. At {clock(p.moment + 4)} they come back, and {v} is dead: {p.names[p.scene]}.",
        "suspects": suspects, "exhibits": shown, "near": near(p, n, shown),
        "ending": {"why": _low(w[f"{k}.secret"]), "confession": end(w["confession"]), "explain": _explain(p, w, nearby)},
    }  # fmt: skip
    return _shuffled(case, p.seed)
