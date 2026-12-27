"""Act out a case with Qwen3-TTS (Apache-2.0), on this PC's graphics card. One mp3 per line.

  C:/Users/juant/Tools/qwen_tts/venv/Scripts/python web/toon/build/voice.py web/toon/case/silent-night.json

Each character is a description of a voice plus a direction for the line. Lines whose words and direction
have not changed are kept (words.json remembers), so a rerun only renders edits. For every line it makes a
few takes and keeps the one closest to that character's usual pitch, so nobody changes voice mid-case. If all
of them sound like somebody else it tries again. `--recheck` puts lines recorded earlier through the same test.
"""

from __future__ import annotations

import argparse
import json
import socket
import subprocess
import time
from pathlib import Path

import numpy as np
import soundfile as sf
import torch
from qwen_tts import Qwen3TTSModel

TOON = Path(__file__).resolve().parents[1]
MODEL = Path("C:/Users/juant/Tools/qwen_tts/model")
# voice description, and the pitch in hertz it should sit near
CAST = {
    "narrator": (
        "A warm, deep, elderly British male storyteller, like a classic radio mystery narrator. "
        "Unhurried and wry, with a hint of menace.",
        105,
    ),
    "emran": (
        "A young British Asian man with a warm, medium-low voice. Quick and friendly, a bit nervous.",
        140,
    ),
    "feba": ("A theatrical British woman in her forties, rich, haughty, icily sweet.", 215),
    "juan": ("A pompous theatre director, male, thirties, crisp, smooth, self-important.", 135),
    "bob": ("A gruff old British man, low gravelly voice, slow, sleepy, blunt.", 95),
    "nia": ("A bright, fast-talking young British Black woman, high lively voice, gossipy.", 230),
    "otto": ("A jolly, booming German man in his sixties, deep round voice, slight accent.", 110),
    "meera": ("A dry, clever young British Indian woman, cool, precise, sarcastic.", 200),
    "gus": (
        "A cheerful Scottish man in his forties, big rough voice, strong Scottish accent.",
        125,
    ),
    "monty": (
        "A charming, vain, theatrical gentleman detective, male, fifties, rich velvety voice, "
        "amused by everything, savouring each word.",
        125,
    ),
}
OFF, ROUNDS = 0.45, 6  # octaves; how many times to try again
HOW = {
    "hello": "Greeting a detective.",
    "where": "Answering a detective, a little too casual.",
    "last": "Remembering the last talk they had with somebody.",
    "saw": "Remembering something in the dark.",
    "caught": "Caught lying: bursts out, then confesses, upset.",
    "miss": "Relieved and mocking.",
    "confession": "Furious, theatrical confession.",
    "film": "Telling the opening of a murder story.",
    "monty": "Introducing himself to a room full of suspects.",
}


def lines(case: dict, film: list[dict]) -> dict[str, tuple[str, str, str]]:
    """key: (who, kind of line, words)"""
    out = {
        s["clip"]: (s.get("by", "narrator"), "monty" if s.get("by") else "film", s["say"])
        for s in film
    }
    for who, s in case["suspects"].items():
        out |= {f"{who}_{k}": (who, k, s[k]) for k in ("hello", "caught", "miss")}
        out |= {f"{who}_{k}": (who, k, said["line"]) for k, said in s["says"].items()}
    out["confession"] = (case["killer"], "confession", case["ending"]["confession"])
    return out


def pitch(wav: np.ndarray, rate: int) -> float:
    """Median pitch of the voiced parts, by autocorrelation."""
    size, found = int(rate * 0.05), []
    for start in range(0, len(wav) - size, size):
        x = wav[start : start + size] - wav[start : start + size].mean()
        if np.sqrt((x**2).mean()) < 0.03:
            continue
        ac = np.correlate(x, x, "full")[size - 1 :]
        lo, hi = rate // 400, rate // 65
        best = lo + int(ac[lo:hi].argmax())
        if ac[best] > 0.5 * ac[0]:
            found.append(rate / best)
    return float(np.median(found)) if found else 0.0


def trim(wav: np.ndarray, rate: int) -> np.ndarray:
    loud = np.flatnonzero(np.abs(wav) > 0.015)
    if not len(loud):
        return wav
    return wav[max(0, loud[0] - rate // 20) : loud[-1] + rate // 7]


def odd(wav: np.ndarray, rate: int, text: str, want: float) -> float:
    """How wrong a take sounds: far from the character's pitch, or rushed, or dragging."""
    pace = len(text.split()) / (len(wav) / rate)
    hz = pitch(wav, rate) or want * 3
    return abs(np.log2(hz / want)) * 2 + max(0, pace - 3.9) + max(0, 1.5 - pace) * 2


def stranger(wav: np.ndarray, rate: int, want: float) -> bool:
    """Is this take so far from the character's pitch that it sounds like another person?"""
    return abs(np.log2((pitch(wav, rate) or want * 3) / want)) > OFF


def recorded(mp3: Path) -> np.ndarray:
    cmd = ["ffmpeg", "-v", "error", "-i", str(mp3), "-f", "f32le", "-ac", "1", "-ar", "24000", "-"]
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("case", type=Path)
    parser.add_argument("--takes", type=int, default=3)
    parser.add_argument("--seed", type=int, default=7)
    parser.add_argument("--recheck", action="store_true")
    args = parser.parse_args()
    case = json.loads(args.case.read_text(encoding="utf-8"))
    shots = subprocess.run(
        ["node", str(TOON / "src" / "opening.js"), str(args.case)], capture_output=True, check=True
    )
    out = TOON / "voice" / case["id"]
    out.mkdir(parents=True, exist_ok=True)
    memories = {d: d / "words.json" for d in (out, TOON / "voice" / "every")}
    (TOON / "voice" / "every").mkdir(exist_ok=True)
    kept = {
        d: json.loads(m.read_text(encoding="utf-8")) if m.exists() else {}
        for d, m in memories.items()
    }
    turn = (
        socket.socket()
    )  # the robots' lock (test/robot.py): loading takes the memory that keeps Chrome alive
    while True:
        try:
            turn.bind(("127.0.0.1", 8099))
            break
        except OSError:
            time.sleep(2)
    model = Qwen3TTSModel.from_pretrained(str(MODEL), device_map="cuda:0", dtype=torch.bfloat16)
    turn.close()
    for key, (who, kind, text) in lines(case, json.loads(shots.stdout)).items():
        voice, want = CAST[who]
        direction = f"{voice} {HOW[kind]}"
        shared = key.startswith("every/")  # said in every case, so recorded once for all of them
        home, done = (
            (TOON / "voice", kept[TOON / "voice" / "every"]) if shared else (out, kept[out])
        )
        mp3 = home / f"{key}.mp3"
        same = done.get(key) == [direction, text] and mp3.exists()
        if same and not (args.recheck and stranger(recorded(mp3), 24000, want)):
            continue
        start = time.monotonic()
        takes: list[np.ndarray] = []
        for again in range(ROUNDS):
            torch.manual_seed(args.seed + again)
            wavs, rate = model.generate_voice_design(
                text=[text] * args.takes, language=["English"] * args.takes,
                instruct=[direction] * args.takes, max_new_tokens=400,
            )  # fmt: skip
            takes += [trim(w, rate) for w in wavs]
            takes.sort(key=lambda w: odd(w, rate, text, want))
            if not stranger(takes[0], rate, want):
                break
        sf.write(out / "take.wav", takes[0], rate)
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-i", str(out / "take.wav"),
             "-af", "loudnorm=I=-17:TP=-1.5", "-ar", "24000", "-b:a", "64k", str(mp3)],
            check=True,
        )  # fmt: skip
        done[key] = [direction, text]
        memories[home / "every" if shared else out].write_text(
            json.dumps(done, ensure_ascii=False, indent=1), encoding="utf-8"
        )
        secs, hz = len(takes[0]) / rate, pitch(takes[0], rate)
        took = time.monotonic() - start
        print(
            f"{key[:40]:<16}{secs:5.1f}s {hz:4.0f} Hz (want {want}), {len(takes)} takes, took {took:.0f}s",
            flush=True,
        )
    (out / "take.wav").unlink(missing_ok=True)


if __name__ == "__main__":
    main()
