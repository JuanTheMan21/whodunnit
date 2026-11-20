"""Kokoro helpers: performance markup, voice blends, and an ffmpeg finishing chain.

Markup in a line:
  [600]      a pause of 600 ms
  {0.8}      the speed for the following phrase (multiplies the base speed)
Example: "Halcyon Relay. [700] Saturn orbit. [900] {0.82}Then the lights went out."

A voice spec is a single id ("am_michael") or a blend ("am_michael*0.6+am_onyx*0.4").
"""

import re
import subprocess
import tempfile
from dataclasses import dataclass
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro import KPipeline

SAMPLE_RATE = 24_000
_PIPES: dict[str, KPipeline] = {}
_TOKEN = re.compile(r"\[(\d+)\]|\{([\d.]+)\}")


@dataclass
class Fx:
    pitch_st: float = 0.0  # semitones; negative = deeper, tempo kept
    bass_db: float = 0.0  # low-shelf boost around 110 Hz
    room: bool = False  # a faint short reflection, not a reverb


def pipe_for(lang: str) -> KPipeline:
    if lang not in _PIPES:
        _PIPES[lang] = KPipeline(lang_code=lang, repo_id="hexgrad/Kokoro-82M")
    return _PIPES[lang]


def voice_for(spec: str):
    """Return (lang, voice) where voice is an id or a blended style tensor."""
    parts = [
        (p.split("*")[0], float(p.split("*")[1]) if "*" in p else 1.0) for p in spec.split("+")
    ]
    lang = parts[0][0][0]
    if len(parts) == 1:
        return lang, parts[0][0]
    pipe = pipe_for(lang)
    total = sum(w for _, w in parts)
    mix = sum(pipe.load_voice(v) * (w / total) for v, w in parts)
    return lang, mix


def parse(markup: str) -> list[tuple[str, float, int]]:
    """Split markup into (text, speed_mult, pause_after_ms) phrases."""
    out, speed, pos = [], 1.0, 0
    for m in _TOKEN.finditer(markup):
        text = markup[pos : m.start()].strip()
        if text:
            out.append([text, speed, 0])
        if m.group(1):
            if out:
                out[-1][2] += int(m.group(1))
        else:
            speed = float(m.group(2))
        pos = m.end()
    tail = markup[pos:].strip()
    if tail:
        out.append([tail, speed, 0])
    return [tuple(x) for x in out]


def plain(markup: str) -> str:
    """The display text: markup removed."""
    return re.sub(r"\s+", " ", _TOKEN.sub(" ", markup)).strip()


def _filters(fx: Fx) -> str:
    chain = []
    if fx.pitch_st:
        chain.append(f"rubberband=pitch={2 ** (fx.pitch_st / 12):.4f}:formant=preserved")
    if fx.bass_db:
        chain.append(f"bass=g={fx.bass_db}:f=110:w=0.6")
    if fx.room:
        chain.append("aecho=0.8:0.5:28:0.12")
    chain.append("loudnorm=I=-18:TP=-1.5:LRA=11")
    return ",".join(chain)


def render(
    markup: str, spec: str, out_mp3: Path, speed: float = 1.0, fx: Fx | None = None
) -> float:
    """Perform markup with a voice spec into out_mp3. Returns the duration in seconds."""
    lang, voice = voice_for(spec)
    pieces = []
    for text, mult, pause_ms in parse(markup):
        for _, _, audio in pipe_for(lang)(text, voice=voice, speed=speed * mult):
            pieces.append(np.asarray(audio))
        pieces.append(np.zeros(int(SAMPLE_RATE * pause_ms / 1000), dtype=np.float32))
    audio = np.concatenate([np.zeros(int(SAMPLE_RATE * 0.15), dtype=np.float32), *pieces])
    out_mp3.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "clip.wav"
        sf.write(wav, audio, SAMPLE_RATE)
        cmd = [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-i",
            str(wav),
            "-af",
            _filters(fx or Fx()),
            "-ar",
            str(SAMPLE_RATE),
            "-ac",
            "1",
            "-b:a",
            "64k",
            str(out_mp3),
        ]
        subprocess.run(cmd, check=True)
    return len(audio) / SAMPLE_RATE
