"""Render every voiced line in lines.json to web/game/voices/clips/<key>.mp3 with the chosen cast.

Masala Masters cast. Narrator is Juan's pick (am_michael, natural pacing, no inserted pauses).
Usage (from web/voices/): .venv_kokoro/Scripts/python gen_clips.py
"""

import json
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from kokoro_util import render

HERE = Path(__file__).parent
CLIPS = HERE.parent / "game" / "voices" / "clips"  # served by the game
CAST = {
    "narrator": ("am_michael", 0.95),
    "feba": ("af_bella", 1.0),
    "emran": ("am_fenrir", 1.0),
    "juan": ("am_eric", 1.0),
    "bob": ("am_puck", 1.0),
}


def main() -> None:
    lines = json.loads((HERE / "lines.json").read_text(encoding="utf-8"))
    t0, total = time.perf_counter(), 0.0
    for item in lines:
        voice, speed = CAST[item["voice"]]
        secs = render(item["text"], voice, CLIPS / f"{item['key']}.mp3", speed)
        total += secs
        print(f"{item['key']:<16} {voice:<11} {secs:5.1f}s")
    print(f"{len(lines)} clips, {total:.0f}s of audio, rendered in {time.perf_counter() - t0:.0f}s")


if __name__ == "__main__":
    main()
