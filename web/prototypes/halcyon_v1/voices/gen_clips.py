"""Render every voiced line in lines.json to clips/<key>.mp3 with the chosen cast.

Juan's picks (2026-11-19): narrator am_michael, unprocessed, natural pacing (no inserted pauses).
Usage (from voices/): .venv/Scripts/python gen_clips.py
"""

import json
import time
from pathlib import Path

from kokoro_util import render

HERE = Path(__file__).parent
CAST = {
    "narrator": ("am_michael", 0.95),
    "dex": ("am_fenrir", 1.0),
    "nadia": ("bf_emma", 1.0),
    "june": ("af_sarah", 1.0),
    "rafe": ("bm_lewis", 1.0),
}


def main() -> None:
    lines = json.loads((HERE / "lines.json").read_text(encoding="utf-8"))
    t0, total = time.perf_counter(), 0.0
    for item in lines:
        voice, speed = CAST[item["voice"]]
        secs = render(item["text"], voice, HERE / "clips" / f"{item['key']}.mp3", speed)
        total += secs
        print(f"{item['key']:<16} {voice:<11} {secs:5.1f}s")
    print(f"{len(lines)} clips, {total:.0f}s of audio, rendered in {time.perf_counter() - t0:.0f}s")


if __name__ == "__main__":
    main()
