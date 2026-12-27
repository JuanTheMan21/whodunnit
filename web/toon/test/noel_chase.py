"""Run the last chase many times. Nobody may ever be stuck in it.

python web/toon/test/noel_chase.py [runs]

"idle" players touch nothing at all; "dash" players only press the button.
"""

from __future__ import annotations

import sys
import time

from playwright.sync_api import sync_playwright
from robot import FLAGS, SCREENS

LIMIT = 40
SOLVED = """(() => {
  const C = noel.C, breaks = Object.fromEntries(Object.entries(C.exhibits).filter(([, x]) => x.breaks).map(([e, x]) => [x.breaks, e]));
  const heard = Object.keys(C.suspects).flatMap((s) => ['where', 'last', 'saw'].map((q) => `${s}.${q}`));
  localStorage.setItem(`whodunit-${C.id}-3`, JSON.stringify({ heard, said: [],
    found: Object.keys(C.exhibits), broken: breaks, candles: 5, relit: 0, secs: 0 }));
})()"""


def main() -> int:
    runs = int(sys.argv[1]) if len(sys.argv) > 1 else 8
    times: dict[str, list[float]] = {"idle": [], "dash": []}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", args=FLAGS)
        page = browser.new_context(**SCREENS["phone"]).new_page()
        page.goto("http://localhost:8091/?bare")
        page.wait_for_function("window.noel", timeout=40000)
        page.evaluate(SOLVED)
        for i in range(runs):
            page.reload()
            page.locator("#resume").click(timeout=40000)
            page.locator("#openboard").click()
            page.locator("#name").click()
            for pick in ("who-juan", "how-STAR", "why-juan"):
                page.locator(f"[data-pick={pick}]").click()
            page.locator("#accuse").click()
            page.locator("#card button", has_text="After them").click()
            kind, start = ("idle", "dash")[i % 2], time.monotonic()
            while page.evaluate("noel.mode") == "chase" and time.monotonic() - start < LIMIT:
                if kind == "dash":
                    page.evaluate("document.querySelector('#act').click()")
                page.wait_for_timeout(200)
            times[kind].append(round(time.monotonic() - start, 1))
        browser.close()
    print(times)
    stuck = max(max(t, default=0) for t in times.values()) >= LIMIT
    print("FAIL: a chase never ended" if stuck else "PASS")
    return 1 if stuck else 0


if __name__ == "__main__":
    sys.exit(main())
