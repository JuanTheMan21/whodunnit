"""Does the picture flicker? Two tests on the real game, frame by frame.

  npx http-server web/toon -p 8091
  python web/toon/test/flicker.py SHOTS_FOLDER CASE.json [phone|desktop] [port=8091]

pop:   at a thirtieth of the speed nothing moves half a pixel in a frame, so a pixel that leaves its colour for one frame and
       comes straight back is two surfaces fighting, or a line that comes and goes.
stale: time stops in the middle of a movement. The next frame must be the same picture; if not, some part of the
       last one (a shadow, once) was drawn for an earlier moment, and shakes whenever anything moves.

Add --planted to draw the shadows at half rate, as they once were: then it must fail, or the check itself is broken.
Both are counted per million pixels, and none may be over LIMIT. The pictures saved show in red where they were.
"""

from __future__ import annotations

import io
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from playwright.sync_api import Page, sync_playwright
from robot import FLAGS, SCREENS, alone

LIMIT, FRAMES, STEP = 100, 16, 17
SPEED = """(() => { const real = performance.now.bind(performance); let was = real(), now = was; window.speed = 1;
  performance.now = () => { const t = real(); now += (t - was) * window.speed; was = t; return now; }; })()"""
FIRST = "Object.keys(noel.C.suspects)[0]"


def picture(page: Page) -> np.ndarray:
    png = page.locator("#view").screenshot(type="png")
    return np.asarray(Image.open(io.BytesIO(png)).convert("RGB"), dtype=np.int16)


def save(shots: Path, label: str, now: np.ndarray, seen: np.ndarray) -> None:
    where = (now // 3).astype(np.uint8)
    where[seen] = (255, 0, 0)
    Image.fromarray(where).save(shots / f"flicker_{label}.png")
    Image.fromarray(now.astype(np.uint8)).save(shots / f"clean_{label}.png")


def differ(a: np.ndarray, b: np.ndarray) -> np.ndarray:
    return np.abs(a - b).max(2)


def pops(page: Page, shots: Path, label: str) -> float:
    page.evaluate("window.speed = 0.033")
    a = picture(page)
    page.clock.run_for(STEP)
    b = picture(page)
    seen, total = np.zeros(a.shape[:2], bool), 0
    for _ in range(FRAMES):
        page.clock.run_for(STEP)
        c = picture(page)
        blink = (np.minimum(differ(a, b), differ(b, c)) > 40) & (differ(a, c) < 16)
        seen |= blink
        total += int(blink.sum())
        a, b = b, c
    page.evaluate("window.speed = 1")
    save(shots, f"{label}_pop", b, seen)
    return total / FRAMES / seen.size * 1e6


def stale(page: Page, shots: Path, label: str) -> float:
    worst, kept = -1.0, None
    for i in range(6):
        page.clock.run_for(
            STEP * (3 + i % 2)
        )  # odd and even frames, or a fault on every second one could hide
        page.evaluate("window.speed = 0")
        a = picture(page)
        page.clock.run_for(STEP)
        b = picture(page)
        page.evaluate("window.speed = 1")
        # solid patches only: a line may still settle by half a pixel
        apart = Image.fromarray(((differ(a, b) > 24) * 255).astype(np.uint8))
        seen = np.asarray(apart.filter(ImageFilter.MinFilter(3))) > 0
        if seen.mean() * 1e6 > worst:
            worst, kept = seen.mean() * 1e6, (b, seen)
    save(shots, f"{label}_stale", *kept)
    return worst


def scenes(page: Page):
    """Each scene is set up, then named."""
    yield "title"
    page.locator("#start").click()
    page.clock.run_for(3000)
    yield "film"
    page.evaluate("noel.film.skip()")
    page.clock.run_for(2500)
    yield "stand"
    page.evaluate("noel.me.go([noel.me.pos.x > 0 ? -7 : 7, 0.9])")
    page.clock.run_for(500)
    yield "walk"
    page.clock.run_for(6000)
    page.evaluate(
        f"document.querySelector(`#rooms button[data-room=${{noel.C.suspects[{FIRST}].now}}]`).click()"
    )
    page.clock.run_for(8000)
    x, y = page.evaluate(
        f"(() => {{ const t = noel.things().find((t) => t.id === {FIRST}); return noel.screen(t.x, t.y, t.z); }})()"
    )
    page.mouse.click(x, y)
    page.clock.run_for(6000)
    page.locator("#card button", has_text="Where were you").first.click()
    page.clock.run_for(900)
    yield "talk"


def main() -> int:
    shots, case = Path(sys.argv[1]), Path(sys.argv[2])
    size = "phone" if "phone" in sys.argv else "desktop"
    port = next((a[5:] for a in sys.argv if a.startswith("port=")), "8091")
    shots.mkdir(parents=True, exist_ok=True)
    body, bad = case.read_text(encoding="utf-8"), []
    with alone(), sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", args=FLAGS)
        page = browser.new_context(**SCREENS[size]).new_page()
        page.route("**/case/shown.json", lambda r: r.fulfill(body=body, content_type="application/json"))  # fmt: skip
        page.route("**/voice/shown/words.json", lambda r: r.fulfill(body="{}", content_type="application/json"))  # fmt: skip
        if "--planted" in sys.argv:
            code = (Path(__file__).parents[1] / "src" / "noel.js").read_text(encoding="utf-8")
            half = "renderer.shadowMap.needsUpdate = window.odd = !window.odd; //"
            broken = code.replace("renderer.shadowMap.needsUpdate = true; // every", half)
            assert broken != code, "there is nothing left to plant the bug in"
            page.route("**/src/noel.js", lambda r: r.fulfill(body=broken, content_type="text/javascript"))  # fmt: skip
        page.clock.install()
        page.goto(f"http://localhost:{port}/?case=shown")
        page.wait_for_function("window.noel && document.fonts.status === 'loaded'", timeout=40000)
        page.clock.pause_at(page.evaluate("Date.now() + 1500"))
        page.evaluate(SPEED)
        for label in scenes(page):
            for test in (stale, pops):
                n = test(page, shots, f"{size}_{label}")
                print(
                    f"{case.stem} {size} {label} {test.__name__}: {n:.0f} per million", flush=True
                )
                if n > LIMIT:
                    bad.append(f"{label} {test.__name__}")
        browser.close()
    print("FAIL: " + ", ".join(bad) if bad else "PASS")
    return bool(bad)


if __name__ == "__main__":
    raise SystemExit(main())
