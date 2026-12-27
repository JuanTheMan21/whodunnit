"""Photograph every room and suspect of some cases in the real game, and fail on page errors or blank rooms.

python web/toon/test/world_shots.py OUT_DIR CASE.json [CASE.json ...]     (needs the server on port 8091)
"""

from __future__ import annotations

import base64
import sys
from pathlib import Path

from pack_shots import FLAGS, HOME, colours
from PIL import Image
from playwright.sync_api import Page, sync_playwright


def rooms(page: Page, out: Path) -> list[Path]:
    page.wait_for_function("window.noel && window.noel.mode === 'title'", timeout=40000)
    page.click("#start")
    page.wait_for_function("window.noel.film.on", timeout=20000)
    page.click("#skip")
    shots = []
    for i, x in enumerate((-7.5, 0, 7)):
        page.evaluate(f"noel.me.pos.x = {x}; noel.me.pos.y = 1.6; noel.me.route = []")
        page.wait_for_timeout(1100)
        shots.append(out.with_name(f"{out.stem}_{i}.png"))
        page.screenshot(path=str(shots[-1]))
    return shots


def faces(page: Page, out: Path) -> None:
    for i in page.evaluate("Object.keys(noel.C.suspects)"):
        data = page.evaluate(f"noel.pictures['{i}']").split(",")[1]
        out.with_name(f"{out.stem}_{i}.jpg").write_bytes(base64.b64decode(data))


def sheet(out: Path, shots: list[Path]) -> None:
    """All of one case on one picture: three rooms, then the four suspects."""
    big = Image.new("RGB", (1500, 560))
    for i, s in enumerate(shots):
        big.paste(Image.open(s).convert("RGB").resize((500, 312)), (i * 500, 0))
    for i, f in enumerate(sorted(out.parent.glob(f"{out.stem}_*.jpg"))):
        big.paste(Image.open(f).resize((248, 248)), (i * 250, 312))
        f.unlink()
    big.save(out.with_suffix(".png"))


def main() -> int:
    folder, cases = Path(sys.argv[1]), [Path(p) for p in sys.argv[2:]]
    folder.mkdir(parents=True, exist_ok=True)
    failed = 0
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome", args=FLAGS)
        for case in cases:
            errors: list[str] = []
            page = browser.new_page(viewport={"width": 1200, "height": 750})
            page.on("pageerror", lambda e, errors=errors: errors.append(str(e)))
            page.on(
                "console",
                lambda m, errors=errors: (
                    errors.append(m.text) if m.type == "error" and "404" not in m.text else None
                ),
            )
            body = case.read_text(encoding="utf-8")
            page.route(
                "**/case/shown.json",
                lambda r, _q, body=body: r.fulfill(body=body, content_type="application/json"),
            )
            page.goto(f"{HOME}/index.html?case=shown")
            out = folder / f"{case.stem}.x"
            try:
                shots = rooms(page, out)
                faces(page, out)
                sheet(out, shots)
                errors += [f"{s.stem} is almost blank" for s in shots if colours(s) < 9]
            except Exception as exc:  # a case that cannot be drawn is a result, not a crash
                errors.append(str(exc).splitlines()[0])
            page.close()
            failed += bool(errors)
            print(
                f"{case.stem}: {'FAIL ' + ' / '.join(errors)[:400] if errors else 'drawn'}",
                flush=True,
            )
        browser.close()
    return min(failed, 1)


if __name__ == "__main__":
    sys.exit(main())
