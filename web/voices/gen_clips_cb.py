"""Render every line in lines.json to web/game/voices/clips/<key>.mp3 (Masala v3 cast, Chatterbox).

Cast: narrator = Chatterbox stock voice; feba = clone of the Kokoro hf_beta clip; emran and bob =
clone of the Kokoro hm_omega clip (all exaggeration 0.5-0.6, cfg 0.5); juan = Kokoro hm_omega read
through the English pipeline. Run `node web/voices/dump_lines.mjs` first.

Usage (from web/voices/), two steps because the engines live in different venvs:
  .venv_cb/Scripts/python gen_clips_cb.py cb [masala|ffiles]       # everyone but juan (GPU)
  .venv_kokoro/Scripts/python gen_clips_cb.py kokoro [masala|ffiles]   # juan
The ffiles cast: narrator stock, feba hf_beta clone, bob hf_alpha clone, frankie hm_psi clone.
Each step appends its per-clip log to clips_log_<engine>.json.
"""

import json
import subprocess
import sys
import time
from pathlib import Path

HERE = Path(__file__).parent
AUD = HERE / "audition"
# Per case: where the lines and clips live, and which Kokoro clip each Chatterbox voice clones.
CASTS = {
    "masala": {
        "lines": HERE / "lines.json",
        "clips": HERE.parent / "game" / "voices" / "clips",
        "refs": {
            "feba": AUD / "kokoro_hf_beta_en_narrator.mp3",
            "emran": AUD / "kokoro_hm_omega_en_narrator.mp3",
            "bob": AUD / "kokoro_hm_omega_en_narrator.mp3",
        },
        "exag": {"narrator": 0.5},
    },
    "ffiles": {
        "lines": HERE / "lines_ffiles.json",
        "clips": HERE.parent / "game" / "cases" / "ffiles" / "clips",
        "refs": {
            "feba": AUD / "kokoro_hf_beta_en_narrator.mp3",
            "bob": AUD / "kokoro_hf_alpha_en_narrator.mp3",
            "frankie": AUD / "kokoro_hm_psi_en_narrator.mp3",
        },
        "exag": {"narrator": 0.5, "bob": 0.7, "frankie": 0.75},
    },
}
# intro.1 pieces, rendered separately and laid on the intro timeline by ffmpeg (see lines_ffiles_seg.json)
CASTS["ffiles_seg"] = {
    **CASTS["ffiles"],
    "lines": HERE / "lines_ffiles_seg.json",
    "clips": HERE / "seg_ffiles",
}
# a few re-voiced lines, rendered to a staging folder (lines_ffiles_fix.json), then slowed and copied in
CASTS["ffiles_fix"] = {
    **CASTS["ffiles"],
    "lines": HERE / "lines_ffiles_fix.json",
    "clips": HERE / "fix_ffiles",
}
CAST = CASTS[sys.argv[2] if len(sys.argv) > 2 else "masala"]
CLIPS, REFS, CB_EXAG, CB_CFG = CAST["clips"], CAST["refs"], CAST["exag"], 0.5
LOUDNORM = "loudnorm=I=-18:TP=-1.5:LRA=11"


def to_mp3(wav: Path, out: Path) -> None:
    out.parent.mkdir(parents=True, exist_ok=True)
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-af", LOUDNORM]
    subprocess.run([*cmd, "-ac", "1", "-b:a", "64k", str(out)], check=True)


def run_chatterbox(lines: list[dict]) -> list[dict]:
    import torch
    import torchaudio as ta
    from chatterbox.tts import ChatterboxTTS

    device = "cuda" if torch.cuda.is_available() else "cpu"
    model = ChatterboxTTS.from_pretrained(device=device)
    refs = {}
    for who, mp3 in REFS.items():
        refs[who] = str(mp3.with_suffix(".ref.wav"))
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-i", str(mp3), refs[who]], check=True
        )
    rows = []
    for item in lines:
        who = item["voice"]
        if who == "juan":
            continue
        # proof.* lines carry the speaker as the suspect id; the stock narrator has no reference
        t0 = time.perf_counter()
        wav = model.generate(
            item["text"],
            audio_prompt_path=refs.get(who),
            exaggeration=CB_EXAG.get(who, 0.6),
            cfg_weight=CB_CFG,
        )
        tmp = CLIPS / f"{item['key']}.tmp.wav"
        CLIPS.mkdir(parents=True, exist_ok=True)
        ta.save(str(tmp), wav.cpu(), model.sr)
        to_mp3(tmp, CLIPS / f"{item['key']}.mp3")
        tmp.unlink()
        rows.append(_row(item, who, wav.shape[-1] / model.sr, time.perf_counter() - t0, device))
    return rows


def run_kokoro(lines: list[dict]) -> list[dict]:
    import numpy as np
    import soundfile as sf

    sys.path.insert(0, str(HERE))
    from kokoro_util import SAMPLE_RATE, pipe_for

    pipe = pipe_for("a")  # English pipeline reading the Indian hm_omega style vector
    style = pipe.load_voice("hm_omega")
    rows = []
    for item in lines:
        if item["voice"] != "juan":
            continue
        t0 = time.perf_counter()
        parts = [np.asarray(a) for _, _, a in pipe(item["text"], voice=style, speed=1.0)]
        audio = np.concatenate([np.zeros(int(SAMPLE_RATE * 0.15), dtype=np.float32), *parts])
        tmp = CLIPS / f"{item['key']}.tmp.wav"
        CLIPS.mkdir(parents=True, exist_ok=True)
        sf.write(tmp, audio, SAMPLE_RATE)
        to_mp3(tmp, CLIPS / f"{item['key']}.mp3")
        tmp.unlink()
        rows.append(
            _row(item, "juan", len(audio) / SAMPLE_RATE, time.perf_counter() - t0, "kokoro")
        )
    return rows


def _row(item: dict, who: str, secs: float, took: float, device: str) -> dict:
    print(f"{item['key']:<16} {who:<9} {secs:5.1f}s audio in {took:5.1f}s ({device})")
    return {"key": item["key"], "voice": who, "secs": round(secs, 1), "render_s": round(took, 1)}


def main() -> None:
    engine = sys.argv[1] if len(sys.argv) > 1 else "cb"
    lines = json.loads(CAST["lines"].read_text(encoding="utf-8"))
    t0 = time.perf_counter()
    rows = run_chatterbox(lines) if engine == "cb" else run_kokoro(lines)
    wall = time.perf_counter() - t0
    (CLIPS / f"clips_log_{engine}.json").write_text(json.dumps(rows, indent=1), encoding="utf-8")
    audio = sum(r["secs"] for r in rows)
    print(f"{engine}: {len(rows)} clips, {audio:.0f}s audio, {wall:.0f}s wall")


if __name__ == "__main__":
    main()
