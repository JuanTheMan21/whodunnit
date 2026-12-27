"""Photograph world packs in the house style, at two moments, and fail on any page error or blank picture.

python web/toon/test/pack_shots.py OUT_DIR PACK.json [PACK.json ...]     (needs the server on port 8091)
"""

from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

FLAGS = ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"]
HOME = "http://localhost:8091"


def colours(shot: Path) -> int:
    """How many different colours cover at least one part in 500 of the picture."""
    small = Image.open(shot).convert("RGB").resize((300, 112), Image.Resampling.NEAREST)
    rough = small.point(lambda v: v // 40).getcolors(9999)
    return sum(n > 300 * 112 / 500 for n, _ in rough)


def main() -> int:
    out, packs = Path(sys.argv[1]), [Path(p) for p in sys.argv[2:]]
    out.mkdir(parents=True, exist_ok=True)
    failed = 0
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome", args=FLAGS)
        for pack in packs:
            name, errors = f"{pack.parent.name}_{pack.stem}", []
            page = browser.new_page(viewport={"width": 1500, "height": 560})
            page.on("pageerror", lambda e, errors=errors: errors.append(str(e)))
            body = pack.read_text(encoding="utf-8")
            page.route(
                f"{HOME}/the-pack.json",
                lambda r, _request, body=body: r.fulfill(
                    body=body, content_type="application/json"
                ),
            )
            page.goto(f"{HOME}/pack.html?pack=/the-pack.json")
            try:
                page.wait_for_function("window.ready === true", timeout=15000)
                for i, secs in enumerate((1.2, 3.4)):
                    # drawing and copying in one step: a WebGL canvas may be cleared in between
                    page.evaluate(f"draw({secs})")
                    shot = out / f"{name}_{i}.png"
                    page.screenshot(path=str(shot))
                    if (seen := colours(shot)) < 9:
                        errors.append(f"almost blank: only {seen} colours")
            except Exception as exc:  # a pack that cannot be drawn is a result, not a crash
                errors.append(str(exc).splitlines()[0])
            page.close()
            failed += bool(errors)
            print(f"{name}: {'FAIL ' + errors[0][:200] if errors else 'drawn'}", flush=True)
        browser.close()
    return min(failed, 1)


if __name__ == "__main__":
    sys.exit(main())
