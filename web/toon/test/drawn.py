"""Can a player really SEE what a clue says? fair.js makes sure that "it is wearing a paper hat" comes with drawn: ["hat"].
This looks at the picture: each detail is drawn and left out, and if the two pictures are nearly the same, it is hidden.

  npx http-server web/toon -p 8091
  python web/toon/test/drawn.py                       every detail the planner may ever put on anything
  python web/toon/test/drawn.py CASE.json [...]       just these cases
  python web/toon/test/drawn.py --blind               the same, with the details left out: every one must be reported

A red smear on a red guitar, a nest above the top of the picture and a note behind a camera were all found this way.
"""

from __future__ import annotations

import io
import json
import sys
from pathlib import Path

from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright
from robot import FLAGS, alone

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "backend"))
from casegen.gadgets import FALSE_SIGHTS, NOTES, STAINS, STAMPS, WATCHERS
from casegen.places import DOORS, SEALS
from casegen.weapons import WEAPONS

SIZE = (400, 330)
LEAST = 0.0022  # of the picture: about a 17 by 17 patch, what the smallest smear needs


def possible() -> set[tuple[str, tuple[str, ...]]]:
    """Every (object, details) the planner can make. A weapon always has its smear when it has anything else."""
    out = {(w, ("smear", d)) for w, x in WEAPONS.items() for d in x.clears.split()}
    out |= {(w, ("smear", "note")) for w in WEAPONS} | {(w, ("glass",)) for w in WEAPONS}
    for colour in STAINS.values():
        out |= {(w, (f"wet:{colour}",)) for w, x in WEAPONS.items() if x.mark}
    out |= {(w, ("smear", "note", "hanky:purple")) for w in WEAPONS}
    papers = {n[0] for n in NOTES if n[4]} | {s[0] for s in STAMPS} | {s[2] for s in FALSE_SIGHTS}
    papers |= {prop for ways in WATCHERS.values() for prop, _ in ways}
    out |= {(p, ("note",)) for p in papers}
    return out | {(d, (s,)) for s, (needs, _) in SEALS.items() for d in DOORS if needs in ("any", d)}  # fmt: skip


def used(paths: list[str]) -> set[tuple[str, tuple[str, ...]]]:
    cases = [json.loads(Path(p).read_text(encoding="utf-8")) for p in paths]
    return {(x["prop"], tuple(x["drawn"])) for c in cases for x in c["exhibits"].values() if x.get("drawn")}  # fmt: skip


def hidden(items: set, blind: bool = False) -> list[str]:
    """What cannot be seen, each with the share of the picture it changes."""
    out = []
    with alone(), sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", args=FLAGS)
        page = browser.new_page(viewport=dict(zip(("width", "height"), SIZE, strict=True)))
        page.on("pageerror", lambda e: out.append(f"the page broke: {e}"))
        page.goto("http://localhost:8091/closeup.html")
        page.wait_for_function("window.ready === true", timeout=20000)

        def look(name: str, details: list[str]) -> Image.Image:
            page.evaluate("([n, d]) => draw(n, d)", [name, details])
            return Image.open(io.BytesIO(page.screenshot())).convert("RGB")

        for name, details in sorted(items):
            whole = look(name, [] if blind else list(details))
            for d in details:
                without = whole if blind else look(name, [x for x in details if x != d])
                diff = ImageChops.difference(whole, without).convert("L")
                share = sum(diff.histogram()[24:]) / (SIZE[0] * SIZE[1])
                if share < LEAST:
                    out.append(f"{d} on the {name} cannot be seen ({share:.2%} of the picture)")
        browser.close()
    return out


def main() -> None:
    paths = [a for a in sys.argv[1:] if not a.startswith("--")]
    items, blind = used(paths) if paths else possible(), "--blind" in sys.argv
    bad = hidden(items, blind)
    print("\n".join(bad))
    if blind:
        blind_ok = len(bad) == sum(len(d) for _, d in items)
        print("PASS: it notices when nothing is drawn" if blind_ok else "FAIL: it missed some")
        sys.exit(not blind_ok)
    print(f"{len(items)} objects with details: {'FAIL' if bad else 'PASS'}")
    sys.exit(bool(bad))


if __name__ == "__main__":
    main()
