"""Works out a whole crime in code: who was where, who lied, and what proves it. No words, no model.

The six ways to solve one are in patterns.py. What is lying about, who is called what and what they are hiding all come
from lists that belong to the place, so nothing turns up where it could not be.
"""

from __future__ import annotations

import random
from dataclasses import dataclass, field

from casegen import gadgets as g
from casegen.dress import dress
from casegen.motives import MOTIVES
from casegen.names import called
from casegen.patterns import ASLEEP, CLAIMS, PATTERNS, TRUTH, USUAL, lies_for, shape_for
from casegen.victims import ANYWHERE, VICTIMS
from casegen.weapons import differ, found_in


@dataclass
class Plan:
    seed: int
    world: str
    theme: str
    pattern: str
    shape: str
    rooms: list[str]  # left, middle, right
    names: dict[str, str]  # room id -> name
    outside: str
    sealed: str
    door: str
    cast: list[str]  # four ids, in the order the film meets them
    called: dict[str, str]  # id -> what they are called in this case
    motives: dict[str, str]  # id -> kind of wrong
    aliases: dict[str, str]  # id -> code name
    roles: dict[str, str]  # K, A, B, C -> id
    scene: str  # where the body is
    watched: str
    other: str
    moment: int  # what the watch says, in minutes after midnight, like every time in here
    fast: int  # how many minutes the watch is ahead of the truth
    victim_look: str
    lies: dict[str, str]
    claims: dict[str, str]  # id -> where they say they were
    last: dict[str, tuple[int, str]]
    said_last: dict[str, tuple[int, str]]
    reach: tuple[str, ...]  # who could get at the weapon; empty when anybody could
    why_reach: str
    stains: list[str]  # the weapon's, and an innocent one
    weapons: list[str]  # the real one first
    clears: list[int]  # not used since dress.py; kept so that older plans still load
    watcher: tuple[str, str, str]  # how, prop, what it does
    note: tuple[str, ...]
    sight: tuple[str, ...] | None
    stamp: tuple[str, str] | None
    spill: str | None
    exhibits: dict[str, tuple[str, str]] = field(default_factory=dict)  # id -> room, prop
    waits: dict[str, str] = field(default_factory=dict)
    outfits: dict[str, str] = field(default_factory=dict)
    faces: dict[str, int] = field(default_factory=dict)
    acts: dict[str, str] = field(default_factory=dict)  # what they are doing when we meet them
    # everything below is filled in by dress.py
    they: dict[str, str] = field(default_factory=dict)  # id -> he or she
    signs: dict[str, str] = field(default_factory=dict)  # id -> the one thing they always wear
    coats: dict[str, str] = field(default_factory=dict)  # id -> a colour, where two clothes clash
    bare: list[str] = field(default_factory=list)  # who goes without the hat
    builds: dict[str, str] = field(default_factory=dict)
    clearing: list[str] = field(default_factory=list)  # what sits on each innocent weapon
    smears: list[str] = field(default_factory=list)
    seal: str = ""  # what is drawn on the way out
    victim_coat: str = ""

    def who(self, role: str) -> str:
        return self.roles[role]

    def room(self, letter: str) -> str:
        return {"S": self.scene, "W": self.watched, "O": self.other, "X": "outside"}[letter]

    @property
    def real(self) -> int:
        """When it happened, whatever the watch says."""
        return self.moment - self.fast

    @property
    def crime(self) -> str:
        """Where it happened, wherever the body is."""
        return self.other if self.shape == "moved" else self.scene

    @property
    def noted(self) -> str:
        """Who lied about the last talk."""
        return next(i for i, t in self.lies.items() if t == "last")

    @property
    def seer(self) -> str | None:
        """Who made up a sight or a sound, as opposed to sleeping and saying otherwise."""
        asleep = self.who("B") if self.shape in ASLEEP else None
        return next((i for i, t in self.lies.items() if t == "saw" and i != asleep), None)


def clock(minutes: int) -> str:
    return f"{(minutes // 60 - 1) % 12 + 1}:{minutes % 60:02d}"


def make(seed: int, parts: dict, avoid: set[str] = frozenset(), pattern: str = "") -> Plan:
    """The same seed always gives the same crime. `avoid` holds whatever was used lately: worlds, faces, patterns..."""
    rng = random.Random(seed)
    fresh = lambda xs: [x for x in xs if x not in avoid] or list(xs)  # noqa: E731
    while True:
        world = rng.choice(fresh(sorted(parts["worlds"])))
        w = parts["worlds"][world]
        way = pattern or rng.choice(fresh(PATTERNS))
        shape = shape_for(rng, way)
        exit_room = next(k for k, v in w["rooms"].items() if v.get("exit"))
        rooms = [exit_room, *rng.sample([k for k in w["rooms"] if k != exit_room], 2)]
        rng.shuffle(rooms)
        scene, watched, other = rng.sample(rooms, 3)
        people = sorted(parts["people"])
        likely = fresh(people)
        cast = rng.sample(likely if len(likely) >= 4 else people, 4)
        roles = dict(zip("KABC", rng.sample(cast, 4), strict=True))
        lies = {roles[r]: t for r, t in lies_for(rng, shape).items()}
        moment = rng.randint(9 * 60, 11 * 60 + 40)
        spots = {"S": scene, "W": watched, "O": other, "X": "outside"}
        claims = {roles[r]: spots[x] for r, x in CLAIMS[shape].items()}

        times = rng.sample(range(9, 26), 4)
        last = {i: (moment - 5 * t, "trouble") for i, t in zip(cast, times, strict=True)}
        kind = rng.choice([i for i in cast if lies[i] != "last" and i != roles["K"]])
        last[kind] = (last[kind][0], "friendly")
        said = dict(last)
        fibber = next(i for i, t in lies.items() if t == "last")
        said[fibber] = (last[fibber][0] - rng.choice([120, 180, 240]), "friendly")

        how = "recording" if shape in ASLEEP else "camera"
        prop, does = rng.choice(g.WATCHERS[how])
        note = rng.choice(g.NOTES)
        needs_sight = shape not in ("fast_asleep", "vouched")
        sight = rng.choice([s for s in g.FALSE_SIGHTS if s[2] != prop]) if needs_sight else None
        stamp = (
            rng.choice(g.STAMPS) if shape in ("fast_asleep", "vouched", "moved", "early") else None
        )
        used = {prop, note[0], sight[2] if sight else ""}
        around = [x for x in found_in(world) if x not in used]
        weapons = rng.sample(around, 3)
        if weapons[0] in avoid or not differ(weapons):
            continue
        reach = [roles["K"], rng.choice([roles["B"], roles["C"]])] if way == "two_lists" else []
        rng.shuffle(reach)
        look = rng.choice(fresh([*w["victims"], *ANYWHERE]))
        victim = random.Random(seed).choice(VICTIMS[look])[0]
        plan = Plan(
            seed, world, w["theme"], way, shape, rooms, {k: w["rooms"][k]["name"] for k in rooms},
            w["outside"], w["sealed"], w["door"], cast, called(rng, world, cast, parts["people"], victim),
            dict(zip(cast, rng.sample(fresh(sorted(MOTIVES)), 4), strict=True)), dict(zip(cast, rng.sample(g.ALIASES, 4), strict=True)),
            roles, scene, watched, other, moment, 20 if shape == "early" else 0, look, lies, claims, last, said, tuple(reach),
            rng.choice(g.REACH if reach else g.OPEN), rng.sample(sorted(g.STAINS), 2), weapons, [],
            (how, prop, does), note, sight, stamp, rng.choice(sorted(g.SPILLS)) if shape == "vouched" else None,
        )  # fmt: skip
        waiting = [*rooms, rng.choice(rooms)]
        rng.shuffle(waiting)
        plan.waits = dict(zip(cast, waiting, strict=True))
        plan.outfits = dict(zip(cast, rng.sample(w["outfits"], 4), strict=True))
        looks = random.Random(
            f"looks{seed}"
        )  # its own dice, so new faces never change an old crime
        plan.faces = {i: looks.randrange(parts["faces"][i]) for i in cast}
        plan.acts = dict(zip(cast, looks.sample(parts["acts"], 4), strict=True))
        if dress(rng, plan, parts):
            return plan


def really(p: Plan, i: str) -> str:
    """The room somebody was in when the watch stopped."""
    role = next(r for r, x in p.roles.items() if x == i)
    return p.room(TRUTH.get(p.shape, USUAL)[role])
