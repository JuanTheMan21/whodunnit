"""What a straight playthrough misses: the film alone, stray taps, dragging, candles, replays, resuming.

python web/toon/test/noel_edges.py
"""

from __future__ import annotations

import sys
import time

from playwright.sync_api import Page, sync_playwright
from robot import FLAGS, SCREENS, WIDE


def drag(page: Page) -> list[str]:
    """Push left with a thumb, reverse without lifting, let go."""
    bad = []
    start = page.evaluate("noel.me.pos.x")
    page.mouse.move(200, 560)
    page.mouse.down()
    page.mouse.move(100, 560, steps=6)
    page.wait_for_timeout(700)
    left = page.evaluate("noel.me.pos.x")
    page.mouse.move(180, 560, steps=6)
    page.wait_for_timeout(700)
    back = page.evaluate("noel.me.pos.x")
    page.mouse.up()
    page.wait_for_timeout(250)
    rest = page.evaluate("noel.me.pos.x")
    page.wait_for_timeout(300)
    print(f"drag: {start:.2f} -> left {left:.2f} -> reversed {back:.2f}")
    if left > start - 1 or back < left + 0.8:
        bad.append("dragging did not steer both ways")
    if abs(page.evaluate("noel.me.pos.x") - rest) > 0.02:
        bad.append("still sliding after letting go")
    return bad


def beside(page: Page, thing: str) -> None:
    """Stand next to something and use the big button."""
    page.evaluate(
        f"""(() => {{
          const t = noel.things().find((t) => t.id === '{thing}'), g = t.go ?? [t.x + 1.1, t.z + 0.3];
          noel.me.stop(); noel.me.pos = {{ x: g[0], y: g[1] }};
        }})()"""
    )
    page.wait_for_timeout(700)
    page.locator("#act").click()
    page.wait_for_function("noel.mode === 'card'", timeout=5000)


def candles(page: Page) -> list[str]:
    """Spend all five on wrong guesses. Nothing found may be lost."""
    title = ""
    for _ in range(5):
        page.locator("#openboard").click()
        page.locator("[data-key='emran.last']").click()
        page.locator("[data-exhibit='SNOW']").click()
        page.locator("#test").click()
        title = page.locator("#cardtitle").inner_text()
        page.locator("#cardbuttons button", has_text="Keep looking").click()
    state = page.evaluate("noel.state")
    ok = title == "The candles are out" and state["candles"] == 5 and state["found"] == ["SNOW"]
    return [] if ok else [f"after five wrong guesses: '{title}', {state}"]


def main() -> int:
    bad: list[str] = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", args=FLAGS)
        page = browser.new_context(**SCREENS["phone"]).new_page()
        page.on("pageerror", lambda e: bad.append(f"page error: {e}"))
        page.goto("http://localhost:8091/")
        page.locator("#start").click(timeout=40000)
        began = time.monotonic()
        page.wait_for_function("noel.film.shot === 'hall'", timeout=20000)
        for _ in range(4):
            page.mouse.click(190, 400)
        if page.evaluate("noel.film.shot") != "hall":
            bad.append("a stray tap skipped part of the film")
        page.wait_for_function("noel.mode === 'walk'", timeout=150000)
        print(f"film runs {time.monotonic() - began:.0f} s by itself")
        bad += drag(page)
        beside(page, "emran")
        page.locator("#card button", has_text="When did you last speak").click()
        if page.locator("#card button", has_text="Hear it again").count():
            bad.append("the first telling already offers a replay")
        page.wait_for_timeout(1200)
        loud = page.evaluate("noel.cast.emran.talkUntil > 0")
        page.locator("#card button", has_text="When did you last speak").click()
        page.wait_for_timeout(300)
        if not loud or page.evaluate("noel.cast.emran.talkUntil > 0"):
            bad.append("an answer must be spoken the first time, and only the first time")
        page.locator("#card button", has_text="Hear it again").wait_for(timeout=2000)
        page.locator("#card button", has_text="Leave").click()
        beside(page, "SNOW")
        page.locator("#card button", has_text="Keep looking").click()
        bad += candles(page)
        page.reload()
        page.locator("#resume").click(timeout=40000)
        state = page.evaluate("noel.state")
        if state["heard"] != ["emran.last"] or state["found"] != ["SNOW"]:
            bad.append(f"carrying on lost progress: {state}")
        # any other case offers the way back to today's, whatever today is
        page.goto(f"{page.url.split('?')[0]}?case=fog-warning")
        page.wait_for_function("window.noel?.C.id === 'fog-warning'", timeout=40000)
        if page.locator("#other").is_visible():
            page.locator("#other").click()
            page.wait_for_function(
                "window.noel && window.noel.C.id !== 'fog-warning'", timeout=40000
            )
        elif page.locator("#day").inner_text() == "":
            bad.append("another day's case offers no way back to today's")
        if page.evaluate(WIDE):
            bad.append("the page scrolls sideways")
        browser.close()
    print("FAIL" if bad else "PASS", *bad, sep="\n  ")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
