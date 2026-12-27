"""A new place to play in, as a form: a model picks from menus and writes six short names. No drawing, no code.

  cd backend && python -m casegen.world_form lighthouse circus --model nvidia/nemotron-3.5-super-vl:free
  cd backend && python -m casegen.world_form --list

Each world that passes is saved in casegen/worlds/ and the planner uses it from then on. Every piece on the menus is
already drawn and has been looked at, so a new world is a new mix, never a new risk. Photograph it with world_shots.py.
"""

from __future__ import annotations

import argparse
import json
import re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from casegen.places import DOORS, SEALS, SPECIAL, THEMES
from casegen.write_case import patient_client, read_json, use_model
from llm.client import LLMClient, LLMError

HOME = Path(__file__).resolve().parent / "worlds"

ASK = """Fill in this form for a cartoon murder mystery. The place is {theme}. Pick only from the menus, spelled exactly.

MENUS
colours: {colours}
backs (what is painted on the back wall): {backs}
furniture: {furniture}
victims: {victims}
outfits: {outfits}
doors: door, gate, airlock
seals (why nobody can have used the way out): {seals}

FORM. Reply with this JSON object only:
{{"outside": "where you are if you leave, as you would say it: out on the rocks (2 to 5 words, starting with out, outside, down or up)",
 "door": "one door", "seal": "the seal that suits this place and its weather",
 "victims": ["two victims who could be here"], "outfits": ["four different outfits people here would wear"],
 "rooms": [{{"name": "Lamp Room", "wall": "colour", "trim": "colour", "floor": "colour", "back": "back", "furniture": ["three", "different", "pieces"]}}]}}

Exactly 4 rooms. The first is the way in. Names are 1 or 2 plain words, 14 letters at most, and make sense after
"in the". Within a room the wall, trim and floor are three different colours. No piece of furniture is used twice in
the whole place. No two rooms have the same wall. Choose what makes the place recognisable at a glance."""


def menus(parts: dict) -> dict[str, list[str]]:
    menu = {k: parts[k] for k in ("colours", "backs", "furniture", "victims", "outfits")}
    return {k: [x for x in v if x not in SPECIAL and x not in DOORS] for k, v in menu.items()}


def faults(got: dict, menu: dict[str, list[str]]) -> list[str]:
    bad: list[str] = []
    out = str(got.get("outside", ""))
    if not re.fullmatch(r"(out|outside|down|up)( [a-z]+){1,4}", out):
        bad.append('outside must be 2 to 5 small words, like "out on the rocks"')
    if got.get("door") not in DOORS:
        bad.append("door must be door, gate or airlock")
    if got.get("seal") not in SEALS:
        bad.append(f"seal must be one of {', '.join(SEALS)}")
    elif SEALS[got["seal"]][0] not in ("any", got.get("door")):
        bad.append(f"the seal {got['seal']} does not go with a {got.get('door')}")
    for key, many in (("victims", 2), ("outfits", 4)):
        have = got.get(key)
        if not isinstance(have, list) or len(set(map(str, have))) != many or len(have) != many:
            bad.append(f"{key} must be {many} different picks")
        elif wrong := [x for x in have if x not in menu[key]]:
            bad.append(f"{key}: {wrong[0]} is not on the menu")
    rooms = got.get("rooms")
    if (
        not isinstance(rooms, list)
        or len(rooms) != 4
        or not all(isinstance(r, dict) for r in rooms)
    ):
        return [*bad, "there must be exactly 4 rooms"]
    used: list[str] = []
    for r in rooms:
        name, paint = str(r.get("name", "")), [r.get("wall"), r.get("trim"), r.get("floor")]
        if (
            not re.fullmatch(r"[A-Z][a-z]+( [A-Z][a-z]+)?", name)
            or len(name) > 14
            or name.startswith("The ")
        ):
            bad.append(
                f'"{name}" must be 1 or 2 words with capitals, 14 letters at most, without The'
            )
        if re.search(r"\b(Door|Gate|Airlock|Exit|Outside)\b", name):
            bad.append(f"{name} sounds like the way out, so call the room something else")
        if name and name.lower() in out:
            bad.append(f"{name} is both a room and outside")
        if any(c not in menu["colours"] for c in paint) or len(set(map(str, paint))) != 3:
            bad.append(
                f"{name}: wall, trim and floor must be three different colours from the menu"
            )
        if r.get("back") not in menu["backs"]:
            bad.append(f"{name}: back is not on the menu")
        things = r.get("furniture")
        if not isinstance(things, list) or len(things) != 3:
            bad.append(f"{name}: furniture must be 3 pieces")
            continue
        bad += [
            f"{name}: {t} is not on the furniture menu"
            for t in things
            if t not in menu["furniture"]
        ]
        bad += [f"{name}: {t} is already used" for t in things if t in used]
        used += [str(t) for t in things]
    for key, what in (("name", "name"), ("wall", "wall colour")):
        if len({str(r.get(key)) for r in rooms}) != 4:
            bad.append(f"every room needs its own {what}")
    if len({str(r.get("back")) for r in rooms}) < 3:
        bad.append("use at least 3 different backs")
    return bad


def build(theme: str, got: dict) -> dict:
    """The form as a world, in the same shape as src/worlds.js. The way out is put in by code."""
    rooms = {}
    for i, r in enumerate(got["rooms"]):
        things = r["furniture"] if i else [got["door"], *r["furniture"][:3]]
        room = {k: r[k] for k in ("name", "wall", "trim", "floor", "back")} | {"furniture": things}
        rooms[r["name"].lower().replace(" ", "")] = room | ({"exit": True} if i == 0 else {})
    return {
        "theme": theme, "outside": got["outside"], "victims": got["victims"], "outfits": got["outfits"],
        "door": got["door"], "sealed": SEALS[got["seal"]][1].format(way=DOORS[got["door"]]), "rooms": rooms,
    }  # fmt: skip


def write(
    client: LLMClient, theme: str, menu: dict[str, list[str]], repairs: int = 3
) -> tuple[dict | None, list]:
    """The world, or None, and how many faults each try had. Raises LLMError when the model cannot be reached."""
    seals = "; ".join(f"{k} ({v[0]} only)" if v[0] != "any" else k for k, v in SEALS.items())
    lists = {k: ", ".join(v) for k, v in menu.items()}
    talk = [{"role": "user", "content": ASK.format(theme=theme, seals=seals, **lists)}]
    rounds: list[list[str]] = []
    for _ in range(repairs + 1):
        reply = client.complete(talk)
        try:
            got = read_json(reply)
            bad = faults(got, menu)
        except ValueError as exc:
            bad = [f"not readable JSON: {exc}"]
        rounds.append(bad)
        if not bad:
            return build(theme, got), rounds
        talk = [talk[0], {"role": "assistant", "content": reply},
                {"role": "user", "content": "Fix these and send the whole form again:\n" + "\n".join(bad)}]  # fmt: skip
    return None, rounds


def main() -> None:
    from casegen.fill import load_parts

    parser = argparse.ArgumentParser()
    parser.add_argument("names", nargs="*")
    parser.add_argument("--list", action="store_true")
    parser.add_argument("--model")
    parser.add_argument("--at-once", type=int, default=2)
    args = parser.parse_args()
    if args.list:
        print(
            "\n".join(
                f"{k}: {v}{' (made)' if (HOME / f'{k}.json').exists() else ''}"
                for k, v in THEMES.items()
            )
        )
        return
    use_model(args.model)
    menu = menus(load_parts())
    HOME.mkdir(exist_ok=True)

    def run(name: str) -> None:
        try:
            world, rounds = write(patient_client(), THEMES[name], menu)
        except LLMError as exc:
            print(json.dumps({"world": name, "outcome": "api", "why": str(exc)[:200]}), flush=True)
            return
        if world:
            (HOME / f"{name}.json").write_text(json.dumps(world, indent=1), encoding="utf-8")
        print(
            json.dumps({"world": name, "outcome": "pass" if world else "logic", "rounds": rounds}),
            flush=True,
        )

    with ThreadPoolExecutor(args.at_once) as pool:
        list(pool.map(run, [n for n in args.names if not (HOME / f"{n}.json").exists()]))


if __name__ == "__main__":
    main()
