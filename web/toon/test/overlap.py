"""Build the set of every case given, measure every object, and fail if any two touch or evidence is missing.

python web/toon/test/overlap.py CASES.json [CASE.json ...]     (needs the server on port 8091)
A file may hold one case or a list of them. Nothing is drawn, so 600 sets take about half a minute.
Add --planted to break the spacing on purpose: then it must fail, or the check itself is broken.
"""

from __future__ import annotations

import json
import sys
from collections import Counter
from pathlib import Path

from pack_shots import FLAGS, HOME
from playwright.sync_api import sync_playwright

MEASURE = """async (cases) => {
  const THREE = await import('three');
  const { buildPlace } = await import('./src/stage.js');
  const { STANDS, VICTIMS, PLAN } = await import('./src/layout.js');
  const box = (g) => new THREE.Box3().setFromObject(g);
  const touch = (a, b, d = 0.03) => ['x', 'y', 'z'].every((k) => Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k]) > d);
  const person = ([x, z]) => new THREE.Box3(new THREE.Vector3(x - 0.3, 0.1, z - 0.2), new THREE.Vector3(x + 0.3, 1.5, z + 0.2));
  return cases.map((C) => {
    const bad = [], { props, pieces, world } = buildPlace(C), rooms = Object.keys(C.rooms);
    const things = pieces.map((p) => [p.name, box(p.group), p.group.position.x]);
    for (const [e, p] of Object.entries(props)) {
      if (!p) bad.push(`missing: ${C.exhibits[e].prop} has no place in the room`);
      else if (p.group) things.push([C.exhibits[e].prop, box(p.group), p.group.position.x]);
    }
    for (let i = 0; i < things.length; i++) for (let j = i + 1; j < things.length; j++)
      if (touch(things[i][1], things[j][1])) bad.push(`overlap: ${things[i][0]} and ${things[j][0]}`);
    for (const [n, b, x] of things) {
      const r = PLAN.find((r) => x > r.from && x < r.to);
      if (!r || b.min.x < r.from + 0.05 || b.max.x > r.to - 0.05) bad.push(`through a wall: ${n}`);
    }
    // the most who can wait in each room, and the body
    for (const [i, r] of rooms.entries()) {
      const here = Object.values(C.suspects).filter((s) => s.now === r).length;
      for (const spot of STANDS[i].slice(0, here)) for (const [n, b] of things) if (touch(person(spot), b)) bad.push(`somebody stands in: ${n}`);
    }
    const kept = pieces.length, asked = typeof C.set === 'string' ? kept : Object.values(C.set).flatMap((r) => r.furniture).length;
    world.traverse((o) => o.geometry?.dispose());
    return { id: C.id, bad, left: asked - kept };
  });
}"""


def main() -> int:
    cases = []
    planted = "--planted" in sys.argv
    for f in (a for a in sys.argv[1:] if a != "--planted"):
        got = json.loads(Path(f).read_text(encoding="utf-8"))
        cases += got if isinstance(got, list) else [got]
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome", args=FLAGS)
        page = browser.new_page()
        if planted:
            code = (Path(__file__).parents[1] / "src" / "layout.js").read_text(encoding="utf-8")
            broken = code.replace("wide = (p) => p.left + p.right", "wide = (p) => 0.4")
            assert broken != code, "there is nothing left to plant the bug in"
            page.route("**/src/layout.js", lambda r: r.fulfill(body=broken, content_type="text/javascript"))  # fmt: skip
        page.goto(f"{HOME}/people.html?who=bob&wear=sailor")
        page.wait_for_function("window.ready === true", timeout=20000)
        found = []
        for i in range(0, len(cases), 50):
            found += page.evaluate(MEASURE, cases[i : i + 50])
        browser.close()
    what = Counter(b for f in found for b in f["bad"])
    for line, n in what.most_common(25):
        print(f"{n:5} {line}")
    wrong = sum(bool(f["bad"]) for f in found)
    worlds = len({c.get("world", c["id"]) for c in cases})
    print(f"{len(found)} sets, {worlds} worlds, {wrong} with a fault, {sum(f['left'] for f in found)} pieces left out")  # fmt: skip
    return bool(wrong)


if __name__ == "__main__":
    sys.exit(main())
