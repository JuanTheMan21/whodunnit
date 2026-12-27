"""Ask a model for world packs: new rooms, things, people and gestures as data, gated by web/toon/src/pack.js.

cd backend && python -m casegen.write_world OUT_DIR --model z-ai/glm-5.3:free
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
from concurrent.futures import ThreadPoolExecutor
from dataclasses import asdict
from pathlib import Path

from casegen.write_case import TOON, patient_client, summary, write_one

WORLDS = [
    "a jungle research camp in the rain",
    "a space station orbiting Mars",
    "an old hill mansion on the night of a dinner party",
    "a riverside boathouse at dawn",
    "a city flat with a balcony during a rooftop festival",
]
SHAPE = """{
 "name": "...", "sky": "navy",
 "things": {
  "lamp": {"kind": "furniture", "parts": [
    {"shape": "cylinder", "size": [0.4, 0.06, 0.4], "at": [0, 0.03, 0], "color": "ink"},
    {"shape": "cylinder", "size": [0.06, 1.3, 0.06], "at": [0, 0.7, 0], "color": "brown"},
    {"shape": "cone", "size": [0.6, 0.4, 0.6], "at": [0, 1.5, 0], "color": "turmeric"}]}
 },
 "rooms": [{"name": "Study", "wall": "teal", "floor": ["brown", "cream"],
   "items": [{"thing": "lamp", "x": -1.9, "z": -1.0}]}],
 "suspects": {"mara": {"name": "Mara", "job": "...", "tall": 1.05, "head": [0.34, 0.35, 0.33],
   "skin": "skinB", "body": [[0.4, 0], [0.45, 0.2], [0.3, 0.5], [0.18, 0.7]],
   "coat": "plum", "legs": "ink", "shoes": "chilli", "extras": ["glasses"],
   "wear": [{"shape": "ring", "size": [0.76, 0.1, 0.76], "at": [0, 0.2, 0], "color": "turmeric"}],
   "gestures": [{"left": [0.62, 0.08, 0.28], "right": [0.62, 0.08, 0.28], "lean": -0.04, "twist": 0, "tilt": 0.05}]}}
}"""
RULES = """You design worlds for a cartoon murder mystery: 1930s rubber-hose characters, bold comic colours,
chunky toy-like shapes. Design this place: {theme}.

Reply with one JSON object only, in exactly this shape (this example is far too short):
{shape}

Things: 8 to 14 of them, 2 to 14 parts each. At least 3 are "prop" (small, possible weapons or clues),
the rest "furniture". Each must be recognisable from its outline alone, and belong to this place only.
Units are metres; a person is about 1.7 tall. "at" is the CENTRE of a part, y is up, z points at the
player. The floor is y 0, so a part 0.6 high standing on the floor has at y 0.3. "size" is the full
width, height and depth. "turn" is optional, degrees about x, y, z. Shapes: {shapes}. A ring lies flat
like a hoop; a cone points up; a dome is half a ball, flat side down. Every part must touch another part or the
floor. Centre each thing on x 0, z 0. Largest size: 2.6 wide, 3 high, 1.7 deep.

Rooms: exactly 3, each 5 wide (x -2.5 to 2.5) and 3 deep (z -1.5 at the back wall to 1.5 at the
player), 3 to 6 items each. Furniture stays in the back half, with nothing past z 0.35. Nothing may
overlap. Use every thing at least once. Room names have at most 14 letters.

Suspects: exactly 4, very different outlines (tall, round, short, broad) and different coat colours.
"body" is rings of [radius, height] from hem to neck. "wear" is up to 6 parts placed around the CENTRE
OF THE HEAD, for a hat, helmet or hair that suits the place; the head is about 0.35 in radius.
Extras: {extras}. Only one of hat, bandana, bun, quiff, cap, chefhat.
Gestures: 3 or 4 each, showing how that person talks. A hand is [out from the body 0 to 0.75, up from
the shoulder -0.5 to 0.5, forward 0 to 0.6]; keep a hand either 0.35 out or 0.35 forward.
lean, twist and tilt are from -0.25 to 0.25.

Colours: {colours}. Skins: skinA, skinB, skinC."""


def opening(theme: str) -> list[dict[str, str]]:
    code = (
        "import(process.argv[1]).then((p)=>console.log(JSON.stringify("
        "{shapes:p.SHAPES,extras:p.EXTRAS,colours:p.COLOURS})))"
    )
    cmd = ["node", "-e", code, (TOON / "src" / "pack.js").as_uri()]
    done = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", timeout=30)
    names = {k: ", ".join(v) for k, v in json.loads(done.stdout).items()}
    return [{"role": "user", "content": RULES.format(theme=theme, shape=SHAPE, **names)}]


def check(path: Path) -> list[str]:
    cmd = ["node", str(TOON / "src" / "pack.js"), str(path)]
    done = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", timeout=30)
    return json.loads(done.stdout)["problems"]


def main() -> None:
    from dotenv import load_dotenv

    parser = argparse.ArgumentParser()
    parser.add_argument("out", type=Path)
    parser.add_argument("--model")
    parser.add_argument("--repairs", type=int, default=3)
    parser.add_argument("--at-once", type=int, default=2)
    args = parser.parse_args()
    load_dotenv(Path(__file__).resolve().parents[1] / ".env")
    if args.model:
        os.environ["OPENROUTER_MODEL_HEAVY"] = args.model
    args.out.mkdir(parents=True, exist_ok=True)

    def run(i: int):
        path = args.out / f"world_{i}.json"
        result = write_one(
            patient_client(), WORLDS[i], path, args.repairs, check, opening(WORLDS[i])
        )
        print(json.dumps(asdict(result), ensure_ascii=False), flush=True)
        return result

    with ThreadPoolExecutor(args.at_once) as pool:
        results = list(pool.map(run, range(len(WORLDS))))
    report = {"summary": summary(results), "results": [asdict(r) for r in results]}
    (args.out / "report.json").write_text(json.dumps(report, indent=1), encoding="utf-8")
    print(json.dumps(report["summary"], indent=1))


if __name__ == "__main__":
    main()
