"""Fetch CC0 assets from Poly Haven into a local cache (not committed).

python polyhaven.py list models chair     search ids by word
python polyhaven.py get CACHE_DIR 1k id…  download glTF models, texture sets or HDRIs
"""

from __future__ import annotations

import json
import sys
import urllib.request
from pathlib import Path

API = "https://api.polyhaven.com"
AGENT = {"User-Agent": "scene-prototype/1.0 (asset fetch for a browser game prototype)"}
MAPS = {"Diffuse": "diff", "nor_gl": "nor", "Rough": "rough"}


def fetch(url: str) -> bytes:
    return urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=120).read()


def save(url: str, dest: Path) -> int:
    """Download once; later runs reuse the cached file."""
    if not dest.exists():
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(fetch(url))
    return dest.stat().st_size


def search(kind: str, words: list[str]) -> None:
    found = json.loads(fetch(f"{API}/assets?type={kind}"))
    for key, meta in sorted(found.items()):
        text = " ".join([key, *meta.get("tags", []), *meta.get("categories", [])]).lower()
        if any(w in text for w in words):
            print(key, end="; ")
    print()


def get(root: Path, res: str, asset: str) -> None:
    files = json.loads(fetch(f"{API}/files/{asset}"))
    base, size = root / asset, 0
    if "gltf" in files and "mtlx" not in files:  # material sets also ship a sample ball
        entry = files["gltf"][res]["gltf"]
        size += save(entry["url"], base / f"{asset}.gltf")
        for rel, part in entry.get("include", {}).items():
            target = (base / rel).resolve()
            if base.resolve() not in target.parents:
                raise ValueError(f"unsafe path in {asset}: {rel}")
            size += save(part["url"], target)
    elif "hdri" in files:
        size += save(files["hdri"][res]["hdr"]["url"], base / f"{asset}.hdr")
    else:
        for name, short in MAPS.items():
            if name in files:
                size += save(files[name][res]["jpg"]["url"], base / f"{short}.jpg")
    print(f"{asset}: {size / 1e6:.1f} MB")


if __name__ == "__main__":
    if sys.argv[1] == "list":
        search(sys.argv[2], sys.argv[3:])
    else:
        for name in sys.argv[4:]:
            try:
                get(Path(sys.argv[2]), sys.argv[3], name)
            except Exception as err:  # one missing asset must not stop the rest
                print(f"{name}: FAILED {err}")
