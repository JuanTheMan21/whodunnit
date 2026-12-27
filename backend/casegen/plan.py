"""Works out a whole crime in code: who was where, who lied, and what proves it. No words, no model.

K is the killer, alone at the scene. B and C were together in the watched room, so a camera or a recording clears
them. A was alone in the last room, so A has no alibi. K and one of B or C could reach the weapon.
Three shapes of story, all with one lie on every question:
  dropped_in  K says "the watched room" (the camera says no);  A says "outside" (the way out was sealed)
  fast_asleep K says "outside";  A says "the watched room" (a time stamp says no);  B "saw" A there, but was asleep
  wrong_room  K says "outside";  B says "A's room" (the camera says no)
"""

from __future__ import annotations

import random
from dataclasses import dataclass, field

from casegen.gadgets import CLEARS, FALSE_SIGHTS, NOTES, REACH, STAMPS, WATCHERS, WEAPONS
from casegen.victims import ANYWHERE

SHAPES = ("dropped_in", "fast_asleep", "wrong_room")
ODDS = (
    5,
    3,
    2,
)  # half and half, so "I was outside" is the killer's lie only as often as it is an innocent's


@dataclass
class Plan:
    seed: int
    world: str
    theme: str
    shape: str
    rooms: list[str]  # left, middle, right
    names: dict[str, str]  # room id -> name
    outside: str
    sealed: str
    door: str
    cast: list[str]  # four ids, in the order the film meets them
    roles: dict[str, str]  # K, A, B, C -> id
    scene: str
    watched: str
    other: str
    moment: int  # minutes after midnight, like every time in here
    victim_look: str
    lies: dict[str, str]
    claims: dict[str, str]  # id -> where they say they were
    last: dict[str, tuple[int, str]]
    said_last: dict[str, tuple[int, str]]
    reach: tuple[str, str]
    why_reach: str
    weapons: list[str]  # the real one first, then the one that shows the killer's secret
    clears: list[str]
    watcher: tuple[str, str, str]  # how, prop, what it does
    note: tuple[str, str]
    sight: tuple[str, str, str, str] | None
    stamp: tuple[str, str] | None
    exhibits: dict[str, tuple[str, str]] = field(default_factory=dict)  # id -> room, prop
    waits: dict[str, str] = field(default_factory=dict)
    outfits: dict[str, str] = field(default_factory=dict)

    def who(self, role: str) -> str:
        return self.roles[role]

    def liar(self, topic: str) -> str:
        """The innocent who lies about this. For "where" that is never the killer, who always lies about it."""
        return next(i for i, t in self.lies.items() if t == topic and i != self.roles["K"])


def clock(minutes: int) -> str:
    return f"{(minutes // 60 - 1) % 12 + 1}:{minutes % 60:02d}"


def _lies(rng: random.Random, shape: str, r: dict[str, str]) -> dict[str, str]:
    if shape == "dropped_in":
        where, rest = r["A"], [r["B"], r["C"]]
    elif shape == "fast_asleep":
        return {r["K"]: "where", r["A"]: "where", r["B"]: "saw", r["C"]: "last"}
    else:
        where, rest = r["B"], [r["A"], r["C"]]
    rng.shuffle(rest)
    return {r["K"]: "where", where: "where", rest[0]: "last", rest[1]: "saw"}


def _place(rng: random.Random, p: Plan, parts: dict) -> bool:
    """Give every exhibit a room and a prop the room can show. False if this throw of the dice does not fit."""
    left = {p.rooms[0]: 2, p.rooms[1]: 3, p.rooms[2]: 2}  # free places for things that are put down
    exit_room = next(k for k in p.rooms if parts["worlds"][p.world]["rooms"][k].get("exit"))
    full = {k: 0 for k in p.rooms}
    seen: set[tuple[str, str]] = set()

    def put(e: str, room: str, prop: str) -> bool:
        if prop in parts["props"]:
            left[room] -= 1
        full[room] += 1
        clash = (room, prop) in seen
        seen.add((room, prop))
        p.exhibits[e] = (room, prop)
        return not clash and left[room] >= 0 and full[room] <= 4

    ok = put("BODY", p.scene, "victim") and put("DOOR", exit_room, p.door)
    ok = ok and put("WATCH", p.watched, p.watcher[1])
    if p.stamp:
        ok = ok and put("STAMP", p.other, p.stamp[0])
    for e, prop in [("NOTE", p.note[0]), ("SIGHT", p.sight[2] if p.sight else "")]:
        ok = ok and (not prop or put(e, rng.choice(p.rooms), prop))
    for i, w in enumerate(p.weapons):
        ok = ok and put(f"WEAPON{i}", rng.choice(p.rooms), w)
    return ok and max(full.values()) - min(full.values()) <= 2


def make(seed: int, parts: dict, avoid: set[str] = frozenset()) -> Plan:
    """The same seed always gives the same crime. `avoid` holds worlds, people, victims and weapons used lately."""
    rng = random.Random(seed)
    fresh = lambda xs: [x for x in xs if x not in avoid] or list(xs)  # noqa: E731
    while True:
        world = rng.choice(fresh(sorted(parts["worlds"])))
        w = parts["worlds"][world]
        shape = rng.choices(SHAPES, ODDS)[0]
        exit_room = next(k for k, v in w["rooms"].items() if v.get("exit"))
        rooms = [exit_room, *rng.sample([k for k in w["rooms"] if k != exit_room], 2)]
        rng.shuffle(rooms)
        scene, watched, other = rng.sample(rooms, 3)
        people = sorted(parts["people"])
        likely = fresh(people)
        cast = rng.sample(likely if len(likely) >= 4 else people, 4)
        roles = dict(zip("KABC", rng.sample(cast, 4), strict=True))
        lies = _lies(rng, shape, roles)
        moment = rng.randint(8 * 60 + 40, 11 * 60 + 40)
        claims = {
            roles["K"]: "outside",
            roles["A"]: other,
            roles["B"]: watched,
            roles["C"]: watched,
        }
        if shape == "dropped_in":
            claims |= {roles["K"]: watched, roles["A"]: "outside"}
        elif shape == "fast_asleep":
            claims[roles["A"]] = watched
        else:
            claims[roles["B"]] = other

        times = rng.sample(range(8, 26), 4)
        last = {i: (moment - 5 * t, "trouble") for i, t in zip(cast, times, strict=True)}
        honest = [i for i in cast if lies[i] != "last" and i != roles["K"]]
        kind = rng.choice(honest)
        last[kind] = (last[kind][0], "friendly")
        said = dict(last)
        fibber = next(i for i, t in lies.items() if t == "last")
        said[fibber] = (last[fibber][0] - rng.choice([120, 180, 240]), "friendly")

        how = "recording" if shape == "fast_asleep" else "camera"
        prop, does = rng.choice(WATCHERS[how])
        sight = (
            None
            if shape == "fast_asleep"
            else rng.choice([s for s in FALSE_SIGHTS if s[2] != prop])
        )
        note = rng.choice(NOTES)
        used = {prop, note[0], sight[2] if sight else ""}
        stamp = rng.choice(STAMPS) if shape == "fast_asleep" else None
        weapons = rng.sample(fresh(sorted(set(WEAPONS) - used)), 3)
        reach = [roles["K"], rng.choice([roles["B"], roles["C"]])]
        rng.shuffle(reach)
        plan = Plan(
            seed, world, w["theme"], shape, rooms, {k: w["rooms"][k]["name"] for k in rooms},
            w["outside"], w["sealed"], w["door"], cast, roles, scene, watched, other, moment,
            rng.choice(fresh([*w["victims"], *ANYWHERE])), lies, claims, last, said, tuple(reach), rng.choice(REACH),
            weapons, rng.sample(CLEARS, 2), (how, prop, does), note, sight, stamp,
        )  # fmt: skip
        waiting = [*rooms, rng.choice(rooms)]
        rng.shuffle(waiting)
        plan.waits = dict(zip(cast, waiting, strict=True))
        plan.outfits = dict(zip(cast, rng.sample(w["outfits"], 4), strict=True))
        if _place(rng, plan, parts):
            return plan
