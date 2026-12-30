"""Which of tonight's possible crimes is least like the last few? A choice, not a gate: it never throws a finished case away.

Every new check can only say no, and a factory that only hears no ends up making the one case that always passes. This
pulls the other way: many crimes are planned (planning is free), and the one that shares least with the recent stock is
written.

  cd backend && python -m casegen.variety            how alike 60 nights in a row are, with this choice and without it
"""

from __future__ import annotations

import json
import sys
from collections.abc import Iterable
from pathlib import Path

from casegen.plan import Plan, make
from casegen.stock import lately, rarest

LAST = 10  # cases a player may still remember
TRIES = 40  # crimes to choose from


def ingredients(p: Plan) -> frozenset[str]:
    """What a player could recognise from another day, whatever the words are."""
    out = {
        f"world {p.world}", f"pattern {p.pattern}", f"shape {p.shape}", f"weapon {p.weapons[0]}", f"victim {p.victim_look}",
        f"watcher {p.watcher[1]}", f"note {p.note[0]}", f"killer {p.who('K')}", f"seal {p.seal}",
    }  # fmt: skip
    out |= {f"near {w}" for w in p.weapons[1:]} | {f"clear {c}" for c in p.clearing}
    out |= {f"smear {s}" for s in p.smears} | {f"motive {m}" for m in p.motives.values()}
    out |= {f"wears {s}" for s in p.signs.values()} | {f"does {a}" for a in p.acts.values()}
    if p.sight:
        out.add(f"sight {p.sight[0]}")
    if p.stamp:
        out.add(f"stamp {p.stamp[0]}")
    return frozenset(out)


def alike(new: frozenset[str], old: list[frozenset[str]]) -> float:
    """0 when nothing in it was used lately, 1 when all of it was used yesterday. Yesterday counts most."""
    if not old or not new:
        return 0.0
    recent = old[-LAST:][::-1]
    score = sum(max((1 / (n + 1) for n, o in enumerate(recent) if x in o), default=0) for x in new)
    return round(score / len(new), 3)


def remembered(stock: Path, kept: Iterable[dict]) -> list[frozenset[str]]:
    """The ingredients of the newest cases in stock, oldest first."""
    out = []
    for d in list(kept)[-LAST:]:
        f = stock / f"{d.get('case')}.words"
        if f.exists():
            out.append(ingredients(Plan(**json.loads(f.read_text(encoding="utf-8"))["plan"])))
    return out


def freshest(seed: int, parts: dict, kept: list[dict], old: list[frozenset[str]]) -> Plan:
    """The crime for this seed. With nothing in stock it is the plain one, so a seed can still be looked at alone."""
    avoid, way = frozenset(lately(kept)), rarest(kept, seed)
    if not old:
        return make(seed, parts, avoid, way)
    crimes = [make(seed * 1000 + k, parts, avoid, way) for k in range(TRIES)]
    best = min(crimes, key=lambda p: alike(ingredients(p), old))
    best.seed = seed  # what it is filed under
    return best


def nights(parts: dict, count: int, choose: bool) -> list[float]:
    """How alike each night is to the ones before it, planning only."""
    kept: list[dict] = []
    old: list[frozenset[str]] = []
    out = []
    for seed in range(1, count + 1):
        p = freshest(seed, parts, kept, old if choose else [])
        out.append(alike(ingredients(p), old))
        old.append(ingredients(p))
        kept.append({"world": p.world, "victim": p.victim_look, "pattern": p.pattern, "weapon": p.weapons[0],
                     "cast": p.cast, "motives": list(p.motives.values())})  # fmt: skip
    return out[LAST:]


if __name__ == "__main__":
    from casegen.fill import load_parts

    for label, choose in (("any crime", False), ("the freshest crime", True)):
        got = nights(load_parts(), 60, choose)
        print(f"{label}: {sum(got) / len(got):.2f} alike on average, {max(got):.2f} on the worst night", file=sys.stdout)  # fmt: skip
