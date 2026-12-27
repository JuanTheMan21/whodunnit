"""Play the test piece from start to finish in a real browser, on several screens.

  npx http-server web/lifelike -p 8090        # in another terminal
  python web/lifelike/test/play.py SHOTS_DIR [desktop phone landscape]

Fails (exit 1) on a page error, a button outside the screen, a subtitle covered by buttons,
a clue that cannot be reached, or a wrong result. Uses the installed Chrome.
"""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

from playwright.sync_api import Page, sync_playwright

URL = "http://localhost:8090/?qa"
SCREENS = {
    "desktop": {"viewport": {"width": 1280, "height": 720}},
    "phone": {"viewport": {"width": 390, "height": 844}, "device_scale_factor": 2, "has_touch": True, "is_mobile": True},
    "landscape": {"viewport": {"width": 844, "height": 390}, "device_scale_factor": 2, "has_touch": True, "is_mobile": True},
}  # fmt: skip
LAYOUT = """() => {
  const bad = [], seen = (n) => n.offsetParent !== null || getComputedStyle(n).position === 'fixed';
  for (const b of document.querySelectorAll('#panel button, #spots button, #mute')) {
    const r = b.getBoundingClientRect();
    if (!r.width || !seen(b)) continue;
    const clip = b.closest('#panel')?.getBoundingClientRect();
    if (r.left < -1 || r.right > innerWidth + 1) bad.push(`off screen sideways: ${b.textContent}`);
    if ((r.top < -1 || r.bottom > innerHeight + 1) && !(clip && clip.top >= 0 && document.querySelector('#panel').scrollHeight > clip.height + 1)) bad.push(`off screen: ${b.textContent}`);
    if (r.height < 40) bad.push(`too small to tap: ${b.textContent}`);
  }
  const s = document.querySelector('#say'), p = document.querySelector('#panel');
  if (s.textContent && p.children.length) {
    const a = s.getBoundingClientRect(), b = p.getBoundingClientRect();
    if (a.bottom > b.top + 1 && a.top < b.bottom && a.right > b.left && a.left < b.right) bad.push('subtitle is under the buttons');
  }
  const spots = [...document.querySelectorAll('#spots button')].filter((n) => n.getBoundingClientRect().width).map((n) => [n.textContent, n.getBoundingClientRect()]);
  spots.forEach(([n, a], i) => spots.slice(i + 1).forEach(([m, b]) => { if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) bad.push(`labels overlap: ${n} / ${m}`); }));
  const w = s.getBoundingClientRect();
  if (s.textContent) spots.forEach(([n, b]) => { if (w.left < b.right && b.left < w.right && w.top < b.bottom && b.top < w.bottom) bad.push(`subtitle covers label: ${n}`); });
  return bad;
}"""


def play(page: Page, shots: Path, name: str) -> list[str]:
    problems: list[str] = []
    page.on("pageerror", lambda e: problems.append(f"page error: {e}"))
    page.on(
        "console", lambda m: problems.append(f"console: {m.text}") if m.type == "error" else None
    )

    def step(label: str, wait: int = 1600) -> None:
        page.wait_for_timeout(wait)
        page.screenshot(path=str(shots / f"{name}_{label}.png"))
        problems.extend(f"{label}: {p}" for p in page.evaluate(LAYOUT))

    def check(label: str, code: str, want) -> None:
        got = page.evaluate(code)
        if got != want:
            problems.append(f"{label}: got {got}, wanted {want}")

    def press(text: str) -> None:
        page.locator("#panel button:enabled", has_text=text).first.click()

    def drag(dx: int, dy: int) -> None:
        w, h = page.viewport_size["width"], page.viewport_size["height"]
        x, y = w * 0.3, h * 0.42
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x + dx, y + dy, steps=8)
        page.mouse.up()

    page.goto(URL)
    page.locator("#start:not([disabled])").wait_for(timeout=45000)
    step("0_cover", 800)
    page.locator("#start").click()
    step("1_look", 2500)
    gpu = page.evaluate(
        "async () => { let n = 0; const end = performance.now() + 2000; while (performance.now() < end) { await new Promise(requestAnimationFrame); n++; } return [n / 2, qa.renderer.info.render.triangles]; }"
    )
    print(f"{name}: {gpu[0]:.0f} frames a second, {gpu[1]} triangles", flush=True)

    page.locator("#spots button", has_text="Pressure cooker").click()
    step("2_cooker_held")
    check("clue is not given away on pick-up", "qa.game().found.length", 0)
    for _ in range(8):
        if page.evaluate("qa.game().found.includes('COOKER')"):
            break
        drag(0, 60)
        page.wait_for_timeout(350)
    if not page.evaluate("qa.game().found.includes('COOKER')"):
        problems.append("dragging the cooker over does not reveal its clue")
        press("Turn it for me")
    step("3_cooker_clue")
    press("Put it back")
    page.wait_for_timeout(900)
    page.locator("#spots button", has_text="Rolling pin").click()
    step("4_pin")
    press("Look at the gap")
    press("Put it back")
    page.wait_for_timeout(900)
    page.locator("#spots button", has_text="Sign-out sheet").click()
    page.wait_for_timeout(1200)
    press("Turn it for me")
    step("5_sheet", 1500)
    check("three clues found", "qa.game().found.length", 3)
    press("Put it back")

    press("Talk to Emran")
    step("6_talk", 1800)
    for ask in ("Where were you?", "Who was with you?", "What was in your hands?"):
        press(ask)
        step(f"7_{ask.split()[0].lower()}", 1300)
    page.locator(".answer", has_text="One white cloud").get_by_role("button").click()
    step("8_choose", 500)
    press("Rolling pin")
    step("9_miss", 900)
    check("a wrong pair is one strike", "qa.game().strikes", 1)
    page.locator(".answer", has_text="both hands on the handles").get_by_role("button").click()
    press("Pressure cooker")
    step("a_break", 3500)
    check("the right pair solves it", "qa.game().status", "solved")
    page.locator("#panel .clue").wait_for(timeout=12000)
    step("b_end", 400)
    press("Play again")
    page.wait_for_timeout(300)
    check(
        "play again starts clean",
        "[qa.game().strikes, qa.game().found.length, qa.mode()].join()",
        "0,0,look",
    )
    return problems


def main() -> int:
    shots, names = Path(sys.argv[1]), sys.argv[2:] or list(SCREENS)
    shots.mkdir(parents=True, exist_ok=True)
    if len(names) > 1:
        # one at a time: two copies at once can hang a laptop's graphics driver
        return max(
            subprocess.run([sys.executable, __file__, str(shots), n]).returncode for n in names
        )
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel="chrome", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"]
        )
        page = browser.new_context(**SCREENS[names[0]]).new_page()
        problems = play(page, shots, names[0])
        browser.close()
    for p in problems:
        print(f"{names[0]} PROBLEM  {p}")
    print(f"{names[0]}: {'FAIL' if problems else 'PASS'}")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
