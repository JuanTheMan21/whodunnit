"""Work out mouth shapes for every recorded line, from its text and its loudness.

  python lipsync.py SLICE.json VOICE_DIR

Writes VOICE_DIR/lipsync.json: for each clip, its length, a loudness curve (25 per second) and
[time, mouth shape] steps. Needs ffmpeg on PATH and numpy.
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
from itertools import pairwise
from pathlib import Path

import numpy as np

RATE, HOP = 16000, 160  # loudness every 10 ms
SOUNDS = [
    ("tion", ["SS", "nn"]), ("igh", ["aa", "I"]), ("ould", ["U", "DD"]), ("th", ["TH"]),
    ("ch", ["CH"]), ("sh", ["CH"]), ("ph", ["FF"]), ("wh", ["U"]), ("ck", ["kk"]), ("ng", ["nn", "kk"]),
    ("ee", ["I", "I"]), ("ea", ["I", "I"]), ("oo", ["U", "U"]), ("ou", ["aa", "U"]), ("ow", ["O", "U"]),
    ("ai", ["E", "I"]), ("ay", ["E", "I"]), ("oi", ["O", "I"]), ("er", ["E", "RR"]), ("a", ["aa"]),
    ("e", ["E"]), ("i", ["I"]), ("o", ["O"]), ("u", ["U"]), ("y", ["I"]), ("b", ["PP"]), ("p", ["PP"]),
    ("m", ["PP"]), ("f", ["FF"]), ("v", ["FF"]), ("d", ["DD"]), ("t", ["DD"]), ("l", ["nn"]),
    ("n", ["nn"]), ("k", ["kk"]), ("c", ["kk"]), ("g", ["kk"]), ("q", ["kk"]), ("x", ["kk", "SS"]),
    ("s", ["SS"]), ("z", ["SS"]), ("j", ["CH"]), ("r", ["RR"]), ("w", ["U"]), ("h", []),
]  # fmt: skip
VOWELS = {"aa", "E", "I", "O", "U"}


def shapes(text: str) -> list[str]:
    out: list[str] = []
    for word in re.findall(r"[a-z']+", text.lower()):
        word = word.replace("'", "")
        if len(word) > 3 and word.endswith("e"):
            word = word[:-1]
        while word:
            for letters, made in SOUNDS:
                if word.startswith(letters):
                    out += made
                    word = word[len(letters) :]
                    break
            else:
                word = word[1:]
    return out


def loudness(clip: Path) -> np.ndarray:
    cmd = [
        "ffmpeg",
        "-v",
        "error",
        "-i",
        str(clip),
        "-ar",
        str(RATE),
        "-ac",
        "1",
        "-f",
        "f32le",
        "-",
    ]
    wave = np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32)
    frames = wave[: len(wave) // HOP * HOP].reshape(-1, HOP)
    level = np.sqrt((frames**2).mean(axis=1))
    level = np.convolve(level, np.ones(5) / 5, "same")
    return np.clip(level / np.percentile(level, 95), 0, 1)


def pieces(text: str, voiced: np.ndarray) -> list[tuple[str, int, int]]:
    """Match the phrases between punctuation to the longest pauses in the recording."""
    parts = [p for p in re.split(r"[.,?!:;]+", text) if re.search("[a-z]", p.lower())]
    idx = np.flatnonzero(voiced)
    gaps = [(b - a, a, b) for a, b in pairwise(idx) if b - a > 6]
    cuts = sorted(sorted(gaps, reverse=True)[: len(parts) - 1], key=lambda g: g[1])
    if len(cuts) < len(parts) - 1:
        return [(text, int(idx[0]), int(idx[-1]))]
    starts = [idx[0], *(g[2] for g in cuts)]
    ends = [*(g[1] for g in cuts), idx[-1]]
    return [(p, int(a), int(b)) for p, a, b in zip(parts, starts, ends, strict=True)]


def main() -> None:
    case, folder = json.loads(Path(sys.argv[1]).read_text("utf8")), Path(sys.argv[2])
    lines = {k: s["line"] for k, s in case["statements"].items()}
    lines |= {"greeting": case["suspect"]["greeting"], "break": case["break"]["say"]}
    lines |= {f"miss{i}": m for i, m in enumerate(case["misses"])}
    out = {}
    for key, text in lines.items():
        level = loudness(folder / f"{key}.mp3")
        voiced, steps = level > 0.09, []
        for part, a, b in pieces(text, voiced):
            made = shapes(part)
            spots = np.flatnonzero(voiced[a : b + 1]) + a
            cost = np.cumsum([0.0] + [1.7 if s in VOWELS else 1.0 for s in made])
            for shape, at in zip(made, cost / cost[-1], strict=False):
                steps.append([round(float(spots[int(at * (len(spots) - 1))]) / 100, 2), shape])
            steps.append([round(b / 100, 2), "sil"])
        out[key] = {
            "secs": len(level) / 100,
            "level": [round(float(x), 2) for x in level[::4]],
            "steps": steps,
        }
        print(key, out[key]["secs"], len(steps))
    (folder / "lipsync.json").write_text(json.dumps(out, separators=(",", ":")), "utf8")


main()
