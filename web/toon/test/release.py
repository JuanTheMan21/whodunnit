"""Does the built site start from its own folder of code, and does a page left open through an update find its way back?

node web/toon/build/serve_dist.mjs 8092
python web/toon/test/release.py [http://localhost:8092/]
"""

from __future__ import annotations

import sys

from playwright.sync_api import Page, sync_playwright
from robot import FLAGS, SCREENS, alone

HOME = next((a for a in sys.argv[1:] if a.startswith("http")), "http://localhost:8092/")
INSIDE = "document.querySelector('#app').classList.contains('away')"


def play(page: Page) -> None:
    page.goto(HOME)
    page.locator("[data-do=play]:visible").first.click()


def main() -> int:
    bad = []
    with alone(), sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", args=FLAGS)
        page = browser.new_context(**SCREENS["phone"]).new_page()
        code: list[str] = []
        page.on("request", lambda r: code.append(r.url) if r.url.endswith(".js") else None)
        play(page)
        page.wait_for_function(INSIDE, timeout=60000)
        ours = [u for u in code if u.startswith(HOME)]
        if not ours or any("/v/" not in u for u in ours):
            bad.append(f"code came from outside its release: {[u for u in ours if '/v/' not in u]}")

        page = browser.new_context(**SCREENS["phone"]).new_page()
        loads: list[str] = []
        page.on("load", lambda _p: loads.append("load"))
        # the old version is gone, and the host answers with a web page instead, as Cloudflare does
        page.route("**/src/noel.js", lambda r: r.fulfill(status=200, content_type="text/html", body="<p>"), times=1)  # fmt: skip
        play(page)
        page.wait_for_timeout(8000)
        if len(loads) != 2:
            bad.append(f"a page with old code loaded {len(loads)} times, not twice")
        page.locator("[data-do=play]:visible").first.click()
        page.wait_for_function(INSIDE, timeout=60000)
        browser.close()
    print("release:", "FAIL" if bad else "PASS", *bad, sep="\n  " if bad else " ")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
