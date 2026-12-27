"""Takes the app's pictures from the game itself, so the menus and the game are drawn by the same hand.

npx http-server web/toon -p 8091
python web/toon/build/pictures.py monty             Monty's poses and the app icon, into web/toon/app/
python web/toon/build/pictures.py cases FOLDER      a poster for every case in FOLDER, into web/toon/poster/
"""

from __future__ import annotations

import io
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from playwright.sync_api import Page, sync_playwright

TOON = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(TOON / "test"))
from robot import FLAGS, alone  # noqa: E402

HOME = "http://localhost:8091"
POSES = {
    "hello": "act=tip&t=0.5&turn=0.25",
    "think": "doing=watching&t=1.5&turn=0.35",
    "read": "doing=reading&t=0.9&turn=0.3",
    "write": "doing=writing&t=0.8&turn=-0.3",
    "cheer": "act=cheer&t=0.65&turn=0.15",
    "sleep": "act=sleep&t=1&turn=0.3",
}


def cut(png: bytes, width: int) -> Image.Image:
    """Lift the figure off its green ground. Taken big and shrunk, so the ink edge stays smooth."""
    rgb = np.asarray(Image.open(io.BytesIO(png)).convert("RGB")).astype(int)
    ground = (rgb[..., 1] - np.maximum(rgb[..., 0], rgb[..., 2])) > 90
    solid = np.dstack([np.where(ground[..., None], 0, rgb), np.where(ground, 0, 255)])
    im = Image.fromarray(solid.astype("uint8"), "RGBA")
    im = im.crop(im.getbbox())
    return im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)


def monty(page: Page) -> None:
    page.set_viewport_size({"width": 700, "height": 800})
    for name, how in POSES.items():
        page.goto(f"{HOME}/build/monty.html?{how}")
        page.wait_for_function("window.ready", timeout=40000)
        cut(page.screenshot(), 640).save(TOON / "app" / f"monty-{name}.webp", quality=90)
    page.set_viewport_size({"width": 512, "height": 512})
    page.goto(f"{HOME}/build/monty.html?turn=0.25&y=1.32&tall=1.15")
    page.wait_for_function("window.ready", timeout=40000)
    face = cut(page.screenshot(), 800)
    icon = Image.new("RGB", (900, 900), "#ffb01f")
    icon.paste(face, (50, max(60, 900 - face.height)), face)
    for size in (512, 180):
        icon.resize((size, size), Image.LANCZOS).save(TOON / "app" / f"icon-{size}.png")


def cases(page: Page, folder: Path) -> None:
    out = TOON / "poster"
    out.mkdir(exist_ok=True)
    now = {}
    page.route(
        "**/case/shown.json",
        lambda r: r.fulfill(body=now["case"], content_type="application/json"),
    )
    for f in sorted(folder.glob("*.json")):
        now["case"] = f.read_text(encoding="utf-8")
        page.set_viewport_size({"width": 500, "height": 640})
        page.goto(f"{HOME}/?case=shown")
        page.wait_for_function("window.noel && noel.mode === 'title'", timeout=60000)
        page.add_style_tag(content="body > :not(#view) { display: none !important; }")
        page.evaluate("noel.player.root.visible = false")
        for name, size in (("", (500, 640)), ("-wide", (800, 500))):
            page.set_viewport_size({"width": size[0], "height": size[1]})
            page.wait_for_timeout(1200)
            im = Image.open(io.BytesIO(page.screenshot())).convert("RGB")
            im.save(out / f"{f.stem}{name}.webp", quality=80)
        print(f.stem, flush=True)


def main() -> None:
    with alone(), sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", args=FLAGS)
        page = browser.new_context(device_scale_factor=2).new_page()
        if sys.argv[1] == "monty":
            monty(page)
        else:
            cases(page, Path(sys.argv[2]))
        browser.close()


if __name__ == "__main__":
    main()
