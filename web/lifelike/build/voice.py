"""Voice the test piece with Chatterbox, using the cast Juan picked (see web/voices).

  web/voices/.venv_cb/Scripts/python web/lifelike/build/voice.py

Existing clips are kept, so an interrupted run can simply be started again.
"""

from __future__ import annotations

import json
import subprocess
from pathlib import Path

WEB = Path(__file__).resolve().parents[2]
CASE = json.loads((WEB / "lifelike/case/slice.json").read_text(encoding="utf-8"))
OUT = WEB / "lifelike/assets/voice"
EMRAN = WEB / "voices/audition/kokoro_hm_omega_en_narrator.ref.wav"
LOUDNORM = "loudnorm=I=-18:TP=-1.5:LRA=11"


def lines() -> dict[str, tuple[str, str | None, float]]:
    """key -> (text, voice reference, exaggeration)."""
    out: dict[str, tuple[str, str | None, float]] = {"intro": (CASE["intro"], None, 0.5)}
    ref = str(EMRAN)
    out["greeting"] = (CASE["suspect"]["greeting"], ref, 0.6)
    for key, item in CASE["statements"].items():
        out[key] = (item["line"], ref, 0.6)
    out["break"] = (CASE["break"]["say"], ref, 0.7)
    for i, text in enumerate(CASE["misses"]):
        out[f"miss{i}"] = (text, ref, 0.65)
    return out


def main() -> None:
    import torch
    import torchaudio
    from chatterbox.tts import ChatterboxTTS

    torch.set_num_threads(6)  # leave cores free for other work
    OUT.mkdir(parents=True, exist_ok=True)
    todo = {k: v for k, v in lines().items() if not (OUT / f"{k}.mp3").exists()}
    model = ChatterboxTTS.from_pretrained(device="cuda" if torch.cuda.is_available() else "cpu")
    for key, (text, ref, exag) in todo.items():
        wav = model.generate(text, audio_prompt_path=ref, exaggeration=exag, cfg_weight=0.5)
        tmp = OUT / f"{key}.tmp.wav"
        torchaudio.save(str(tmp), wav.cpu(), model.sr)
        cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", str(tmp), "-af", LOUDNORM]
        subprocess.run([*cmd, "-ac", "1", "-b:a", "96k", str(OUT / f"{key}.mp3")], check=True)
        tmp.unlink()
        print(f"{key}: {wav.shape[-1] / model.sr:.1f}s", flush=True)


if __name__ == "__main__":
    main()
