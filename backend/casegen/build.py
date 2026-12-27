"""Puts a plan and a filled-in form together into the case file the game plays. Facts come from the plan, never the form."""

from __future__ import annotations

import json
import random

from casegen.clues import cap, end, exhibits, near
from casegen.facts import hushed, proof_at, seen_by, truth
from casegen.form import victim
from casegen.gadgets import WEAPONS
from casegen.plan import Plan, clock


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
    return (
        "There are five people here tonight. Soon there will be four.",
        "Five people are here tonight. By midnight, there will be four.",
        "Five guests, one roof, and not everybody will see midnight.",
    )[p.seed % 3]


def build(p: Plan, w: dict[str, str], people: dict, world: dict) -> dict:
    n = {i: people[i]["name"] for i in p.cast}
    v, role, he = victim(p)
    at, k, a, b, c = clock(p.moment), *(p.who(r) for r in "KABC")
    shown = exhibits(p, w, n)
    suspects = {}
    for i in p.cast:
        lie, really = p.lies[i], truth(p, i)
        seen = seen_by(p, i)
        true_saw = [seen] if seen else []
        saw = ([p.sight[0]] if p.sight else [a]) if lie == "saw" else true_saw
        t = {
            "at": really,
            "last": dict(zip(("at", "mood"), (clock(p.last[i][0]), p.last[i][1]), strict=True)),
            "saw": true_saw,
        }
        if i == b and not seen:
            t["missed"] = {
                c: "fast asleep" if p.shape == "fast_asleep" else "too busy to look round"
            }
        s_at, s_mood = p.said_last[i]
        claim = p.claims[i]
        after = f"Not {p.outside if claim == 'outside' else 'in the ' + p.names[claim]}. Won't say where" if i in hushed(p) else \
            f"In the {p.names[really]}, {w[f'{i}.doing'].strip().rstrip('.').lower()}"  # fmt: skip
        suspects[i] = {
            "name": n[i], "job": cap(w[f"{i}.job"].strip().rstrip(".")), "now": p.waits[i], "outfit": p.outfits[i],
            "intro": end(w[f"{i}.act"]), "hello": end(w[f"{i}.hello"]), "truth": t, "lie": lie, "hushed": i in hushed(p),
            "says": {
                "where": {"line": end(w[f"{i}.where"]), "claim": {"at": claim}},
                "last": {"line": end(w[f"{i}.last"]), "claim": {"last": {"at": clock(s_at), "mood": s_mood}}},
                "saw": {"line": end(w[f"{i}.saw"]), "claim": {"saw": saw}},
            },
            "caught": end(w[f"{i}.caught"]), "after": after, "miss": end(w[f"{i}.miss"]),
            "secret": {"word": w[f"{i}.word"], "text": cap(w[f"{i}.secret"].strip().rstrip(".")), "proof": proof_at(p, i)},
        }  # fmt: skip
    r = next(i for i in p.reach if i != k)
    real = WEAPONS[p.weapons[0]].word
    why = w[f"{k}.secret"].strip().rstrip(".")
    more = (
        f" {n[a]} was in the {p.names[truth(p, a)]}, {w[f'{a}.doing'].strip().rstrip('.').lower()}."
    )
    case = {
        "format": 3, "id": f"{p.world}-{p.seed}", "title": w["title"].strip().rstrip("."), "tagline": w["tagline"], "world": p.world,
        "outside": p.outside, "set": {x: world["rooms"][x] for x in p.rooms},
        "film": {"place": end(w["place"]), "inside": _count(p), "victim": f"This is {v}. {end(w['habit'])}"},
        "victim": {"name": v, "role": role, "look": p.victim_look}, "moment": at, "scene": p.scene, "killer": k, "weapon": "WEAPON0",
        "rooms": {x: p.names[x] for x in p.rooms},
        "setup": f"{cap(p.theme)}. {v} has written down a secret about each of the four people here, and at midnight {he} "
                 f"means to tell. At {clock(p.moment - 2)} the lights fail. At {clock(p.moment + 4)} they come back, and {v} is dead: {p.names[p.scene]}.",
        "suspects": suspects, "exhibits": shown, "near": near(p, n),
        "ending": {"why": why[:1].lower() + why[1:], "confession": end(w["confession"]),
                   "explain": f"The blow left {WEAPONS[p.weapons[0]].mark}, so it was the {real}, and only {n[k]} and {n[r]} could get to it. "
                              f"{n[r]} was in the {p.names[p.watched]} with {n[c if r == b else b]}. Nobody came in from outside. That leaves {n[k]}.{more if a in hushed(p) else ''}"},
    }  # fmt: skip
    return _shuffled(case, p.seed)
