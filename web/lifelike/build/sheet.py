"""Draw the sign-out sheet texture (system Python: Blender has no Pillow).

python sheet.py OUT_DIR
"""

from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

FONTS = Path("C:/Windows/Fonts")


def sheet_image(path: Path) -> None:
    """The sign-out sheet, with Station Two's two entries readable up close."""
    img = Image.new("RGB", (1024, 1400), (228, 221, 202))
    pen = ImageDraw.Draw(img)

    def font(name, size):
        return ImageFont.truetype(str(FONTS / name), size)

    ink, line = (38, 40, 44), (120, 116, 104)
    pen.text((70, 60), "STUDIO 4 · KITCHEN EQUIPMENT", font=font("arialbd.ttf", 44), fill=ink)
    pen.text((70, 122), "Sign out before the show", font=font("arial.ttf", 32), fill=line)
    cols, top, step = (70, 236, 640, 954), 210, 84
    for x, name in zip(cols, ("STATION", "ITEM", "SIGNED"), strict=False):
        pen.text((x + 14, top + 24), name, font=font("arialbd.ttf", 27), fill=ink)
    rows = [
        ("One", "tawa", "Feba J."),
        ("One", "piping bags x4", "Feba J."),
        ("Two", "pressure cooker x1", "E. Hashmi"),
        ("Two", "rolling pin x1", "E. Hashmi"),
        ("Judges", "tasting spoons x6", "R. Fernandes"),
        ("Judges", "water jug", "R. Fernandes"),
    ]
    hand = [("Inkfree.ttf", 46), ("segoeprb.ttf", 38)]
    for i, row in enumerate(rows):
        y = top + step * (i + 1)
        style = font(*hand[1 if row[0] == "Two" else 0])
        shade = (14, 26, 92) if row[0] == "Two" else (52, 52, 58)
        for x, word in zip(cols, row, strict=False):
            pen.text((x + 14, y + 10 + (i * 7) % 5), word, font=style, fill=shade)
    for i in range(14):
        pen.line((70, top + step * i, 954, top + step * i), fill=line, width=3)
    for x in cols:
        pen.line((x, top, x, top + step * 13), fill=line, width=3)
    img.save(path, quality=92)


if __name__ == "__main__":
    sheet_image(Path(sys.argv[1]) / "sheet.jpg")
