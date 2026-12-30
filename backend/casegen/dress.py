"""Everything about a planned crime that can be seen: clothes, signs, what sits on each object, and where it all stands.

Kept apart from plan.py, which settles who did what, so that an old crime can be dressed again when the toolkit learns
something new, without becoming a different crime.
"""

from __future__ import annotations

import random
from typing import TYPE_CHECKING

from casegen import gadgets as g
from casegen.patterns import UNSEALED
from casegen.places import seals_for
from casegen.weapons import SMEARS, details_for, differ, found_in

if TYPE_CHECKING:
    from casegen.plan import Plan

COATS = ("chilli", "turmeric", "teal", "pink", "sky", "leaf", "brown", "navy", "plum")
NECK_HIDDEN = {"redbeard"}
SAME_COLOUR = {"red scarf": "chilli", "bow tie": "chilli", "yellow tie": "turmeric", "flowers": "pink", "white ruff": "white",
               "pearls": "white", "gold chain": "turmeric", "money bag": "turmeric"}  # fmt: skip


def _costumes(rng: random.Random, p: Plan, parts: dict) -> bool:
    """Four people nobody could mix up: no shared coat, hat, outline or sign, and every sign in plain sight."""
    clothes, seen, hats = parts["clothes"], set(), set()
    p.coats, p.bare = {}, []
    for i in p.cast:
        c = clothes[p.outfits[i]]
        coat = c["coat"]
        if coat in seen:
            coat = rng.choice([x for x in COATS if x not in seen])
            p.coats[i] = coat
        seen.add(coat)
        if c["hat"] and c["hat"] in hats and c["hat"] != "helmet":
            p.bare.append(i)
        hats.add(c["hat"])
    p.builds = dict(zip(p.cast, rng.sample(parts["builds"], 4), strict=True))
    heard = [p.who("B"), p.who("C")] if p.watcher[0] == "recording" else []
    for _ in range(80):
        p.signs = {}
        for i in rng.sample(p.cast, 4):
            c, look = clothes[p.outfits[i]], parts["looks"][i][p.faces.get(i, 0)]
            coat = p.coats.get(i, c["coat"])
            ok = [
                s for s in g.NOISE
                if not any(x.lower() in s for x in p.called.values())  # somebody may be called Pearl
                and s not in p.signs.values() and SAME_COLOUR.get(s) != coat and (i not in heard or g.NOISE[s])
                and not (s in g.AT_THE_NECK and NECK_HIDDEN & set(look))
                and not (c["hat"] == "helmet" and s not in g.UNDER_A_HELMET)
            ]  # fmt: skip
            if not ok:
                break
            p.signs[i] = rng.choice(ok)
        # two rattles on one recording could not be told apart
        noises = [g.NOISE[p.signs[i]] for i in heard if i in p.signs]
        if len(p.signs) == 4 and len(set(noises)) == len(noises):
            p.signs = {i: p.signs[i] for i in p.cast}
            return True
    return False


def _things(rng: random.Random, p: Plan, own: str) -> bool:
    """The clues' own wording and drawings. The kind of clue stays; only a weapon nobody could tell apart is swapped."""
    how = p.watcher[0]
    p.watcher = (how, *rng.choice(g.WATCHERS[how]))
    if p.sight:
        p.sight = next(s for s in g.FALSE_SIGHTS if s[0] == p.sight[0])
        if p.sight[2] == p.watcher[1]:
            return False
    if p.stamp:
        p.stamp = next(s for s in g.STAMPS if s[0] == p.stamp[0])
    if p.spill:
        p.spill = next(
            k for k in g.SPILLS if k.replace("white", "") in p.spill
        )  # an older plan holds a sentence
    busy = {p.watcher[1], p.sight[2] if p.sight else "", p.stamp[0] if p.stamp else ""}
    p.note = rng.choice([n for n in g.NOTES if n[0] not in busy and n[0] not in p.weapons])
    if not differ(p.weapons):
        around = [w for w in found_in(p.world) if w not in busy and w != p.note[0]]
        p.weapons = rng.sample(around, 3)
        if not differ(p.weapons):
            return False
    p.clearing = [rng.choice(details_for(p.world, w)) for w in p.weapons[1:]]
    p.smears = rng.sample(SMEARS, 2)
    detail, p.sealed = rng.choice(seals_for(p.door, own))
    p.seal = detail
    if len({*p.clearing, detail}) < 3 or any(p.stains[0].split()[-1] in s for s in p.smears):
        return False
    p.why_reach = rng.choice(g.REACH if p.reach else g.OPEN)
    return True


def _place(rng: random.Random, p: Plan, parts: dict) -> bool:
    """Give every exhibit a room and a prop the room can show. False if this throw of the dice does not fit."""
    left = {p.rooms[0]: 2, p.rooms[1]: 3, p.rooms[2]: 2}  # free places for things that are put down
    exit_room = next(k for k in p.rooms if parts["worlds"][p.world]["rooms"][k].get("exit"))
    full = {k: 0 for k in p.rooms}
    seen: set[tuple[str, str]] = set()
    p.exhibits = {}

    def put(e: str, room: str, prop: str) -> bool:
        if prop in parts["props"]:
            left[room] -= 1
        full[room] += 1
        clash = (room, prop) in seen
        seen.add((room, prop))
        p.exhibits[e] = (room, prop)
        return not clash and left[room] >= 0 and full[room] <= 4

    ok = put("BODY", p.scene, "victim") and put("WATCH", p.watched, p.watcher[1])
    ok = ok and put("NOTE", rng.choice(p.rooms), p.note[0])
    if p.shape in UNSEALED:
        ok = ok and put("DOOR", exit_room, p.door)
    if p.stamp:
        ok = ok and put("STAMP", p.scene if p.shape == "moved" else p.other, p.stamp[0])
    if p.spill:
        ok = ok and put("SPILL", p.watched, p.spill)
    if p.sight:
        ok = ok and put("SIGHT", rng.choice(p.rooms), p.sight[2])
    # the real one lies where the killer has been, or it would point at somebody else
    ok = ok and put("WEAPON0", p.watched if p.shape == "early" and rng.random() < 0.4 else p.crime, p.weapons[0])  # fmt: skip
    for i in (1, 2):
        ok = ok and put(f"WEAPON{i}", rng.choice(p.rooms), p.weapons[i])
    return ok and max(full.values()) - min(full.values()) <= 2


def dress(rng: random.Random, p: Plan, parts: dict, tries: int = 60) -> bool:
    """Fill in everything that shows. False if this crime cannot be shown well, so another should be planned."""
    before, own = list(p.weapons), p.sealed
    p.they = {i: parts["people"][i]["they"] for i in p.cast}
    for _ in range(tries):
        p.weapons = list(before)
        if _things(rng, p, own) and _costumes(rng, p, parts) and _place(rng, p, parts):
            worn = {p.coats.get(i, parts["clothes"][p.outfits[i]]["coat"]) for i in p.cast}
            p.victim_coat = rng.choice([c for c in COATS if c not in worn])
            return True
    return False
