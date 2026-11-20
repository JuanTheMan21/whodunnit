"""Voice audition, Kokoro half: the current cast vs Kokoro's Indian voices reading English.

The Indian voices (hf_*/hm_*) are style vectors; they are run through the English (a) pipeline so the
English is phonemised correctly, and through the Hindi (h) pipeline for comparison.
Usage (from masala_v3/voices/): ../../halcyon_v1/voices/.venv/Scripts/python audition_kokoro.py
Writes audition/kokoro_<tag>_<line>.mp3 and audition/kokoro.json.
"""

import json
import subprocess
import sys
import tempfile
import time
from pathlib import Path

import numpy as np
import soundfile as sf

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "halcyon_v1" / "voices"))
from kokoro_util import SAMPLE_RATE, pipe_for

HERE = Path(__file__).parent
OUT = HERE / "audition"
LINES = json.loads((HERE / "audition_lines.json").read_text(encoding="utf-8"))
# tag -> (pipeline lang, voice id, speed); None = the shipped cast, per speaker
TAKES = {
    "cast_now": None,
    "hf_alpha_en": ("a", "hf_alpha", 1.0),
    "hf_beta_en": ("a", "hf_beta", 1.0),
    "hm_omega_en": ("a", "hm_omega", 1.0),
    "hm_psi_en": ("a", "hm_psi", 1.0),
    "hm_omega_hi": ("h", "hm_omega", 1.0),
    "hf_alpha_hi": ("h", "hf_alpha", 1.0),
}
CAST_NOW = {
    "narrator": ("a", "am_michael", 0.95),
    "feba": ("a", "af_bella", 1.0),
    "emran": ("a", "am_fenrir", 1.0),
    "juan": ("a", "am_eric", 1.0),
    "bob": ("a", "am_puck", 1.0),
}


def to_mp3(audio: np.ndarray, out: Path) -> None:
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "c.wav"
        sf.write(wav, audio, SAMPLE_RATE)
        af = "loudnorm=I=-18:TP=-1.5:LRA=11"
        cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-af", af]
        subprocess.run(
            [*cmd, "-ar", str(SAMPLE_RATE), "-ac", "1", "-b:a", "64k", str(out)], check=True
        )


def say(lang: str, voice_id: str, speed: float, text: str) -> np.ndarray:
    pipe = pipe_for(lang)
    style = pipe.load_voice(voice_id)
    parts = [np.asarray(a) for _, _, a in pipe(text, voice=style, speed=speed)]
    return np.concatenate([np.zeros(int(SAMPLE_RATE * 0.15), dtype=np.float32), *parts])


def main() -> None:
    OUT.mkdir(exist_ok=True)
    rows = []
    for tag, spec in TAKES.items():
        for line in LINES:
            lang, vid, speed = spec or CAST_NOW[line["who"]]
            out = OUT / f"kokoro_{tag}_{line['id']}.mp3"
            t0 = time.perf_counter()
            try:
                audio = say(lang, vid, speed, line["text"])
                to_mp3(audio, out)
            except Exception as e:  # a pipeline that cannot read English is a result, not a crash
                print(f"{tag:<13} {line['id']:<9} FAILED {e!r}"[:160])
                continue
            secs = round(len(audio) / SAMPLE_RATE, 1)
            took = round(time.perf_counter() - t0, 1)
            rows.append(
                {
                    "engine": "kokoro",
                    "take": tag,
                    "voice": vid,
                    "line": line["id"],
                    "file": out.name,
                    "secs": secs,
                    "render_s": took,
                }
            )
            print(f"{tag:<13} {line['id']:<9} ok {took}s")
    (OUT / "kokoro.json").write_text(json.dumps(rows, indent=1), encoding="utf-8")
    print(f"{len(rows)} clips")


if __name__ == "__main__":
    main()
