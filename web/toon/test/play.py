"""Play Follow the Flour in Chrome: read the print, accuse wrongly, then rightly, then win the chase.

npx http-server web/toon -p 8091
python web/toon/test/play.py SHOTS_DIR [desktop phone]
"""

from __future__ import annotations

import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

SCREENS = {
    "desktop": {"viewport": {"width": 1280, "height": 720}},
    "phone": {"viewport": {"width": 390, "height": 844}, "device_scale_factor": 2, "has_touch": True, "is_mobile": True},
}  # fmt: skip
FLAGS = ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"]
OUTSIDE = """() => [...document.querySelectorAll('button, #told, #card')].filter((n) => { const r = n.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1); }).map((n) => n.id || n.textContent)"""

# A plain player: follows the paths with the arrow keys, dashes when close, never teleports.
CHASE = """async () => {
  const { nodes, links } = (await import('./src/day.js')).pathGraph();
  const near = (x, z) => Object.keys(nodes).sort((a, b) => Math.hypot(nodes[a][0] - x, nodes[a][1] - z) - Math.hypot(nodes[b][0] - x, nodes[b][1] - z))[0];
  const beside = (n) => links.filter((l) => l.includes(n)).map((l) => (l[0] === n ? l[1] : l[0]));
  const route = (a, b) => { const from = { [a]: null }, q = [a]; while (q.length) { const n = q.shift(); if (n === b) break; for (const m of beside(n)) if (!(m in from)) { from[m] = n; q.push(m); } } const out = [b]; while (from[out[0]]) out.unshift(from[out[0]]); return out; };
  const key = (type, k) => dispatchEvent(new KeyboardEvent(type, { key: k }));
  const start = performance.now(), arrows = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
  let at = near(flour.pos.x, flour.pos.y);
  while (flour.mode === 'chase' && performance.now() - start < 40000) {
    const p = flour.folk().find((f) => f.act === 'run')?.root.position;
    if (!p) break;
    let to = [p.x, p.z];
    const d = Math.hypot(p.x - flour.pos.x, p.z - flour.pos.y);
    if (d > 1.5) { const way = route(at, near(p.x, p.z)); if (Math.hypot(nodes[at][0] - flour.pos.x, nodes[at][1] - flour.pos.y) < 0.4 && way[1]) at = way[1]; to = nodes[at]; }
    else at = near(flour.pos.x, flour.pos.y);
    const dx = to[0] - flour.pos.x, dz = to[1] - flour.pos.y;
    for (const [k, on] of [[0, dx < -0.12], [1, dx > 0.12], [2, dz < -0.12], [3, dz > 0.12]]) key(on ? 'keydown' : 'keyup', arrows[k]);
    if (d < 2) key('keydown', ' ');
    await new Promise((r) => setTimeout(r, 40));
  }
  arrows.forEach((k) => key('keyup', k));
  return flour.mode === 'won' ? Math.round((performance.now() - start) / 100) / 10 : null;
}"""


def run(name: str, shots: Path, pw) -> list[str]:
    bad: list[str] = []
    browser = pw.chromium.launch(channel="chrome", args=FLAGS)
    page = browser.new_context(**SCREENS[name]).new_page()
    page.on("pageerror", lambda e: bad.append(f"page error: {e}"))
    page.on("console", lambda m: bad.append(m.text) if m.type == "error" else None)

    def shot(label: str, wait: int = 700) -> None:
        page.wait_for_timeout(wait)
        page.screenshot(path=str(shots / f"{name}_{label}.png"))
        bad.extend(f"{label}: outside the screen: {x}" for x in page.evaluate(OUTSIDE))

    def stand(code: str) -> None:
        page.evaluate(f"(() => {{ const p = {code}; flour.pos.set(p[0], p[1]); }})()")
        page.wait_for_timeout(500)

    def press(text: str) -> None:
        page.locator("#card button", has_text=text).click()

    page.goto("http://localhost:8091/flour.html")
    page.wait_for_function("window.flour && document.fonts.status === 'loaded'", timeout=30000)
    page.evaluate("flour.load(12); document.body.dataset.mode = 'title'")
    page.reload()
    page.wait_for_function("window.flour")
    shot("0_title", 1500)
    page.locator("#start").click()
    page.evaluate("flour.load(12)")
    shot("1_walk", 1500)
    before = page.evaluate("flour.pos.x")
    page.keyboard.down("ArrowRight")
    page.wait_for_timeout(450)
    page.screenshot(path=str(shots / f"{name}_2_step.png"))
    page.keyboard.up("ArrowRight")
    if page.evaluate("flour.pos.x") - before < 0.4:
        bad.append("arrow keys do not move the detective")
    stand("flour.day.trail[1]")
    page.locator("#act", has_text="Look at the prints").click()
    shot("3_print")
    press("Keep looking")
    beside = "(() => {{ const s = flour.day.suspects.find((s) => {}); return [s.at[0], s.at[1] + 0.85]; }})()"
    stand(beside.format("s.id !== flour.day.culprit"))
    page.locator("#act", has_text="Talk to").click()
    shot("4_talk", 1100)
    press("Show me your shoe")
    shot("5_shoe", 300)
    press("It was you")
    shot("6_wrong", 300)
    press("Keep looking")
    stand(beside.format("s.id === flour.day.culprit"))
    page.locator("#act", has_text="Talk to").click()
    press("Show me your shoe")
    press("It was you")
    shot("7_chase", 900)
    if page.evaluate("flour.mode") != "chase":
        bad.append("the culprit does not run")
    took = page.evaluate(CHASE)
    print(f"{name}: caught the runaway in {took} seconds, on foot")
    if took is None:
        bad.append("a steady player cannot catch the culprit in 40 seconds")
        browser.close()
        return bad
    shot("8_caught", 900)
    gap = page.evaluate(
        "Math.abs(flour.folk().find((a) => a.act === 'caught').root.position.x - flour.pos.x)"
    )
    if gap < 0.7:
        bad.append(f"the detective hides the culprit they caught ({gap:.2f} apart)")
    page.locator("#card button", has_text="Another day").click(timeout=5000)
    shot("9_next", 1200)
    fps = page.evaluate(
        "async () => { let n = 0; const end = performance.now() + 1500; while (performance.now() < end) { await new Promise(requestAnimationFrame); n++; } return Math.round(n / 1.5); }"
    )
    print(
        f"{name}: {fps} frames a second, {page.evaluate('flour.renderer.info.memory.geometries')} shapes"
    )
    for seed in (13, 14, 15):
        page.evaluate(f"flour.load({seed})")
        shot(f"day{seed}", 500)
    browser.close()
    return bad


def main() -> int:
    shots, names = Path(sys.argv[1]), sys.argv[2:] or list(SCREENS)
    shots.mkdir(parents=True, exist_ok=True)
    failed = 0
    with sync_playwright() as pw:
        for name in names:
            bad = run(name, shots, pw)
            failed += bool(bad)
            print(f"{name}: {'FAIL' if bad else 'PASS'}", *bad, sep="\n  " if bad else "")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
