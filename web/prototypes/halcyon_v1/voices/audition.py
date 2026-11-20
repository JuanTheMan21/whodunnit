"""Kokoro audition: about 8 voices read the same 4 suspect lines, plus a narrator line.

Usage (from voices/): .venv/Scripts/python audition.py
Writes audition/<voice>_<n>.mp3 and audition/index.html.
"""

import html
import time
from pathlib import Path

from kokoro_util import render

HERE = Path(__file__).parent
OUT = HERE / "audition"
VOICES = [
    "af_heart",
    "af_bella",
    "af_sarah",
    "bf_emma",
    "am_michael",
    "am_fenrir",
    "bm_george",
    "bm_fable",
]
LINES = [
    ("Dex", "Engineering, at the breakers. I got the power back."),
    ("Nadia", "No. I know my racks in the dark."),
    ("June", "Hydroponics, picking feverfew for the med kit."),
    ("Rafe", "Course. My own, from my locker."),
    (
        "Narrator",
        "Halcyon Relay. Saturn orbit, day two hundred and twelve. Then the lights went out.",
    ),
]


def main() -> None:
    rows, t0 = [], time.perf_counter()
    for v in VOICES:
        cells = []
        for i, (who, text) in enumerate(LINES):
            name = f"{v}_{i}.mp3"
            secs = render(text, v, OUT / name)
            cells.append(
                f'<td><button data-src="{name}" aria-label="{v} as {who}">▶ {who}</button>'
                f"<small>{secs:.1f}s</small></td>"
            )
        rows.append(f"<tr><th>{v}</th>{''.join(cells)}</tr>")
        print(f"{v}: done")
    head = "".join(
        f"<th>{html.escape(w)}<br><small>{html.escape(t)}</small></th>" for w, t in LINES
    )
    page = (HERE / "audition_template.html").read_text(encoding="utf-8")
    page = page.replace("{{HEAD}}", head).replace("{{ROWS}}", "\n".join(rows))
    (OUT / "index.html").write_text(page, encoding="utf-8")
    print(f"{len(VOICES) * len(LINES)} clips in {time.perf_counter() - t0:.1f}s -> {OUT}")


if __name__ == "__main__":
    main()
