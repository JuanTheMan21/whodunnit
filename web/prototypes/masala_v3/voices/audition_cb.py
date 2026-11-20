"""Voice audition, Chatterbox half (MIT licence, runs on the local GPU).

Takes: the stock voice at normal and dramatic emotion, and a clone of Kokoro's Indian voices
(the Kokoro narrator clips are the reference audio) for an Indian-English timbre with acting.
Usage (from masala_v3/voices/): ../../halcyon_v1/voices/.venv_cb/Scripts/python audition_cb.py
Writes audition/cb_<take>_<line>.mp3 and audition/cb.json. Run audition_kokoro.py first.
"""

import json
import subprocess
import time
from pathlib import Path

import torch
import torchaudio as ta
from chatterbox.tts import ChatterboxTTS

HERE = Path(__file__).parent
OUT = HERE / "audition"
LINES = json.loads((HERE / "audition_lines.json").read_text(encoding="utf-8"))
MALE_REF = OUT / "kokoro_hm_omega_en_narrator.mp3"
FEMALE_REF = OUT / "kokoro_hf_beta_en_narrator.mp3"
# take -> (reference clip or None, exaggeration, cfg_weight)
TAKES = {
    "stock": (None, 0.5, 0.5),
    "stock_drama": (None, 0.85, 0.3),
    "indian_clone": ("ref", 0.6, 0.5),
    "indian_drama": ("ref", 0.9, 0.3),
}


def wav_ref(mp3: Path) -> str:
    wav = mp3.with_suffix(".ref.wav")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(mp3), str(wav)], check=True)
    return str(wav)


def to_mp3(wav_tensor: torch.Tensor, sr: int, out: Path) -> None:
    tmp = out.with_suffix(".tmp.wav")
    ta.save(str(tmp), wav_tensor, sr)
    af = "loudnorm=I=-18:TP=-1.5:LRA=11"
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-i",
            str(tmp),
            "-af",
            af,
            "-ac",
            "1",
            "-b:a",
            "64k",
            str(out),
        ],
        check=True,
    )
    tmp.unlink()


def main() -> None:
    device = "cuda" if torch.cuda.is_available() else "cpu"
    t0 = time.perf_counter()
    model = ChatterboxTTS.from_pretrained(device=device)
    print(f"model on {device}, loaded in {time.perf_counter() - t0:.0f}s")
    refs = {"male": wav_ref(MALE_REF), "female": wav_ref(FEMALE_REF)}
    rows = []
    for take, (ref, exag, cfg) in TAKES.items():
        for line in LINES:
            prompt = refs["female" if line["who"] == "feba" else "male"] if ref else None
            out = OUT / f"cb_{take}_{line['id']}.mp3"
            t1 = time.perf_counter()
            wav = model.generate(
                line["text"], audio_prompt_path=prompt, exaggeration=exag, cfg_weight=cfg
            )
            to_mp3(wav, model.sr, out)
            took = round(time.perf_counter() - t1, 1)
            secs = round(wav.shape[-1] / model.sr, 1)
            rows.append(
                {
                    "engine": "chatterbox",
                    "take": take,
                    "line": line["id"],
                    "file": out.name,
                    "secs": secs,
                    "render_s": took,
                    "device": device,
                }
            )
            print(f"{take:<13} {line['id']:<9} {secs}s audio in {took}s")
    (OUT / "cb.json").write_text(json.dumps(rows, indent=1), encoding="utf-8")
    print(f"{len(rows)} clips")


if __name__ == "__main__":
    main()
