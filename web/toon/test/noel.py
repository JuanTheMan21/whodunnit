"""Play a whole case in real Chrome, with taps only, from the opening film to the arrest.

  npx http-server web/toon -p 8091
  python web/toon/test/noel.py SHOTS_DIR [desktop phone landscape] [case=fog-warning | case=path/to/case.json]

A path plays a case that is not on the site yet, which is how the nightly runner tries one before it ships.

port=8092 plays the finished site as served by build/serve_dist.mjs, where the page must not hold the answers;
port=https://the-address/ plays the real one.

Sizes run one after another: two copies at once have hung this laptop's graphics driver before.
"""

from __future__ import annotations

import contextlib
import sys
import time
from pathlib import Path

from playwright.sync_api import Error, sync_playwright
from robot import FLAGS, FPS, ORDER, PLAN, QUESTIONS, SCREENS, Play, alone, expect, film, set_time

CASES = Path(__file__).resolve().parents[1] / "case"


def run(name: str, shots: Path, pw, case: str, port: str) -> list[str]:
    browser = pw.chromium.launch(channel="chrome", args=FLAGS)
    page = browser.new_context(**SCREENS[name]).new_page()
    play = Play(page, name, shots)
    try:
        source = Path(case) if case.endswith(".json") else CASES / f"{case}.json"
        if not source.exists():  # one of the machine-made cases
            made = CASES.parents[2] / "casegen_out"
            source = next(
                f for d in ("drafts", "stock") if (f := made / d / f"{case}.json").exists()
            )
        body = source.read_text(encoding="utf-8")
        if case.endswith(".json"):
            page.route(
                "**/case/shown.json",
                lambda r: r.fulfill(body=body, content_type="application/json"),
            )
            page.route(
                "**/voice/shown/words.json",
                lambda r: r.fulfill(body="{}", content_type="application/json"),
            )
            case = "shown"
        home = port if port.startswith("https") else f"http://localhost:{port}/"
        page.goto(f"{home}?case={case}")
        page.wait_for_function("window.noel && document.fonts.status === 'loaded'", timeout=40000)
        if port != "8091" and page.evaluate("'killer' in noel.C || 'near' in noel.C"):
            play.bad.append("the published page holds the answers")
        page.evaluate("full => { window.answers = JSON.parse(full); }", body)  # the robot cheats
        play.shot("00_title", 900)
        page.locator("#start").click()
        film(play)
        play.mode("walk")
        play.shot("20_walk", 900)
        for side in ("left", "right"):  # an edge arrow must lead to a card
            page.wait_for_timeout(700)  # the camera is still swinging back from the last card
            if page.locator(f"#{side}").is_visible():
                page.locator(f"#{side}").click(timeout=4000)
                play.mode("card")
                talking = page.evaluate("card.className").startswith("talk")
                play.press("Leave" if talking else "Keep looking")
                print(f"{name}: {side} arrow works")
        trips = []
        killer, weapon, wrong, near, other, everyone = page.evaluate(PLAN)
        for thing, room in page.evaluate(ORDER):
            trips.append(play.visit(thing, room))
            if thing.isupper() or thing == everyone[0]:
                play.shot(f"21_{thing}", 900)
            if thing.islower():
                for q in QUESTIONS:
                    play.press(q)
                if thing == everyone[1]:
                    play.shot("22_answer", 300)
                play.press("Leave")
            else:
                play.press("Keep looking")
        print(
            f"{name}: walks took {min(trips):.1f} to {max(trips):.1f} s; {page.evaluate(FPS)} fps"
        )
        play.rim("#openboard")
        play.mode("board")
        play.shot("30_board", 400)
        expect(play, play.test(*wrong), "That doesn't hold up", "wrong pair")
        play.press("Back to the board")
        expect(play, play.test(*near), "Not quite", "near pair")
        play.shot("31_near", 600)
        play.press("Back to the board")
        pairs = "Object.entries(answers.exhibits).filter(([, x]) => x.breaks).map(([e, x]) => [x.breaks, e])"
        for i, (key, exhibit) in enumerate(page.evaluate(pairs)):
            expect(play, play.test(key, exhibit), "Lie broken", key)
            play.shot(f"32_broken{i}", 700)
            play.press("Back to the board")
        play.shot("33_strings", 300)
        page.evaluate("document.querySelector('.cork').scrollTop = 420")
        play.shot("33_strings_down", 200)
        set_time(play)
        page.locator("#name").click()
        for pick in (f"who-{other}", f"how-{weapon}", f"why-{killer}"):
            page.locator(f"[data-pick={pick}]").click()
        play.shot("34_accuse", 200)
        page.locator("#accuse").click()
        page.wait_for_function("cardtitle.textContent !== 'One moment'", timeout=9000)
        expect(
            play, page.locator("#cardtext").inner_text()[:19], "2 of your 3 answers", "wrong killer"
        )
        play.press("Back to the board")
        page.locator("#name").click()
        page.locator(f"[data-pick=who-{killer}]").click()
        page.locator("#accuse").click()
        play.shot("40_runs", 700)
        play.press("After them")
        start = time.monotonic()
        while page.evaluate("noel.mode") == "chase" and time.monotonic() - start < 45:
            x, y = page.evaluate(
                "(() => { const p = noel.cast[answers.killer].root.position; return noel.screen(p.x, 0.8, p.z); })()"
            )
            if 0 < x < SCREENS[name]["viewport"]["width"]:
                page.mouse.click(x, y)
            page.wait_for_timeout(350)
            if 1.2 < time.monotonic() - start < 1.8:
                play.shot("41_chase")
            page.evaluate("document.querySelector('#act').click()")
        print(f"{name}: chase took {time.monotonic() - start:.1f} s")
        play.shot("42_nabbed", 700)
        page.locator("#cardtitle", has_text="Caught!").wait_for(timeout=5000)
        play.shot("43_confession", 500)
        play.press("Close the case")
        play.shot("44_closed", 300)
    except Exception as exc:  # a broken step is a finding, with a picture
        play.bad.append(f"stopped: {str(exc)[:300]}")
        if "crashed" not in str(exc):
            with contextlib.suppress(Error):
                page.screenshot(path=str(shots / f"{name}_99_stopped.png"))
    with contextlib.suppress(Error):  # a browser that died cannot be closed
        browser.close()
    return play.bad


def main() -> int:
    case = next((a[5:] for a in sys.argv if a.startswith("case=")), "silent-night")
    port = next((a[5:] for a in sys.argv if a.startswith("port=")), "8091")
    shots, names = Path(sys.argv[1]), [a for a in sys.argv[2:] if a in SCREENS] or list(SCREENS)
    shots.mkdir(parents=True, exist_ok=True)
    failed = 0
    with alone(), sync_playwright() as pw:
        for name in names:
            bad = run(name, shots, pw, case, port)
            failed += bool(bad)
            print(f"{name}: {'FAIL' if bad else 'PASS'}", *bad, sep="\n  ", flush=True)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
