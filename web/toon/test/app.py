"""Walks through the app around the game: every page, every sheet, into a case and back, and the result at the end.

  npx http-server web/toon -p 8091
  python web/toon/test/app.py SHOTS_DIR [desktop phone landscape short small]

It does not solve the case (noel.py does); it hands the app a result the way the game would.
"""

from __future__ import annotations

import sys
from pathlib import Path

from playwright.sync_api import Page, sync_playwright
from robot import FLAGS, SCREENS, TOUCH, alone

SIZES = SCREENS | {
    "short": {"viewport": {"width": 390, "height": 664}, "device_scale_factor": 2, **TOUCH},
    "small": {"viewport": {"width": 320, "height": 568}, **TOUCH},
}
HOME = "http://localhost:8091/"
# buttons that are cut off, sit under something else, or are too small for a thumb
AWKWARD = """() => { const box = document.querySelector('#app dialog[open]') ?? document.querySelector('#app'), out = [];
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push('the page scrolls sideways');
  for (const b of box.querySelectorAll('button, input')) { const r = b.getBoundingClientRect(); if (!r.width) continue; const n = (b.ariaLabel || b.textContent || b.name).trim().slice(0, 30);
    if (r.left < -1 || r.right > innerWidth + 1) out.push(`off the side: ${n}`);
    if (!b.classList.contains('link') && (r.width < 43.5 || r.height < 43.5) && !b.closest('#tabs')) out.push(`too small (${Math.round(r.width)}x${Math.round(r.height)}): ${n}`);
    if (b.scrollWidth > b.clientWidth + 2 && !b.classList.contains('stamp')) out.push(`words cut: ${n}`); }
  for (const h of box.querySelectorAll('h1, h2, .tagline')) { const r = h.getBoundingClientRect(); if (r.width && h.scrollWidth > h.clientWidth + 2) out.push(`heading too wide: ${h.textContent}`); }
  return out; }"""


def look(page: Page, shots: Path, name: str, label: str, bad: list[str]) -> None:
    page.wait_for_timeout(2300 if "result" in label else 750)
    page.screenshot(path=str(shots / f"{name}_{label}.png"))
    bad += [f"{label}: {x}" for x in page.evaluate(AWKWARD)]


def result(page: Page, secs: int, lost: int) -> None:
    page.evaluate(
        f"whodunit.solved({{ id: whodunit.game?.id ?? 'silent-night', secs: {secs}, lost: {lost} }})"
    )


def run(name: str, shots: Path, pw) -> list[str]:
    bad: list[str] = []
    browser = pw.chromium.launch(channel="chrome", args=FLAGS)
    page = browser.new_context(**SIZES[name]).new_page()
    page.on("pageerror", lambda e: bad.append(f"page error: {e}"))
    page.on("console", lambda m: bad.append(m.text) if m.type == "error" else None)

    def tap(sel: str) -> None:
        page.locator(sel).first.click(timeout=5000)

    def see(label: str) -> None:
        look(page, shots, name, label, bad)

    try:
        page.route(
            "**/days.json", lambda r: r.fulfill(json=r.fetch().json() | {"open": 1})
        )  # as the preview: shows sign-in
        page.goto(HOME)
        page.locator("#p-today h1").wait_for(timeout=20000)
        see("01_today")
        for tab in ("cases", "you"):
            tap(f"[data-tab={tab}]")
            see(f"02_{tab}")
        for sheet in ("how", "privacy", "install", "signin"):
            if not page.locator(f"#p-you [data-do={sheet}]").count():
                continue  # no sign-in without a key
            tap(f"#p-you [data-do={sheet}]")
            see(f"03_{sheet}")
            tap("#sheet .x")
            page.wait_for_function("!document.querySelector('#sheet').open")
        tap("[data-tab=today]")
        tap("[data-do=play]")
        page.wait_for_timeout(400)
        page.screenshot(path=str(shots / f"{name}_04_door.png"))
        page.wait_for_function("window.noel?.mode === 'film'", timeout=60000)
        page.locator("#skip").click(timeout=20000)
        page.wait_for_function("noel.mode === 'walk'", timeout=9000)
        page.wait_for_timeout(900)
        page.screenshot(path=str(shots / f"{name}_05_game.png"))
        page.evaluate("noel.state.heard.push('emran.where')")
        page.locator("#home").click()
        see("06_back_today")
        if page.locator("[data-do=play]").first.inner_text() != "Carry on":
            bad.append("leaving a case half way must offer to carry on")
        before = page.evaluate("noel.state.secs")
        page.wait_for_timeout(600)
        if page.evaluate("noel.state.secs") != before:
            bad.append("the clock runs while the player is away")
        tap("[data-do=play]")
        page.wait_for_function("document.querySelector('#app').classList.contains('away')")
        if page.evaluate("noel.mode") != "walk":
            bad.append("carrying on did not go straight back into the room")
        page.go_back()  # the phone's own back button
        page.wait_for_function("!document.querySelector('#app').classList.contains('away')")
        result(page, 662, 1)
        see("07_result")
        if page.locator(".points b").inner_text() != "915":
            bad.append(f"915 points expected, not {page.locator('.points b').inner_text()}")
        tap("#result [data-do=done]")
        see("08_today_solved")
        for tab in ("cases", "you"):
            tap(f"[data-tab={tab}]")
            see(f"09_{tab}_solved")
        # a week later, with a run behind it: longer words, a promotion, a covered day
        page.evaluate(
            """() => localStorage.setItem('whodunit-results', JSON.stringify([1, 2, 3, 5, 6].map((d) => ({ id: d === 1 ? 'x' + d : 'y' + d, day: d, secs: 640, lost: 0, at: d }))))"""
        )
        page.clock.set_fixed_time("2027-01-02T19:00:00")
        page.goto(f"{HOME}?c=silent-night&beat=870")
        page.locator("#p-today h1").wait_for(timeout=20000)
        see("10_dared")
        page.evaluate("whodunit.solved({ id: 'fog-warning', secs: 500, lost: 0 })")
        see("11_result_run")
        tap("#result [data-do=done]")
        tap("[data-tab=you]")
        see("12_you_run")
    except Exception as exc:
        bad.append(f"stopped: {str(exc)[:900]}")
        page.screenshot(path=str(shots / f"{name}_99_stopped.png"))
    browser.close()
    return bad


def main() -> int:
    shots, names = Path(sys.argv[1]), [a for a in sys.argv[2:] if a in SIZES] or list(SIZES)
    shots.mkdir(parents=True, exist_ok=True)
    failed = 0
    with alone(), sync_playwright() as pw:
        for name in names:
            bad = run(name, shots, pw)
            failed += bool(bad)
            print(f"{name}: {'FAIL' if bad else 'PASS'}", *bad, sep="\n  ", flush=True)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
