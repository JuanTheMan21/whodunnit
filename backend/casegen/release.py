"""Puts each version of the game's code in a folder of its own, so a browser can never mix an old file with a new one.

An update takes a minute to reach every corner of the network, and somebody always has the page open. Without this, such a
page could load yesterday's half of the game beside today's, and it would not start. If its version is gone, the page
fetches itself again, once (web/toon/app/app.js).
"""

from __future__ import annotations

import hashlib
import shutil
from pathlib import Path

START = 'src="app/app.js"'


def release(site: Path) -> str:
    """Copies src/ and app/ into v/<stamp>/ and starts the page from there. The same code always gets the same stamp."""
    code = sorted(f for d in ("src", "app") for f in (site / d).rglob("*") if f.suffix == ".js")
    stamp = hashlib.sha256(b"".join(f.name.encode() + f.read_bytes() for f in code)).hexdigest()[
        :10
    ]
    for f in code:
        to = site / "v" / stamp / f.relative_to(site)
        to.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(f, to)
    page = (site / "index.html").read_text(encoding="utf-8")
    if page.count(START) != 1:
        raise ValueError("index.html no longer starts the app the way release.py expects")
    page = page.replace(START, f'src="v/{stamp}/app/app.js"')
    (site / "index.html").write_text(page, encoding="utf-8")
    return stamp
