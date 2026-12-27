"""Mix the test piece's music, room tone and effects from real CC0 recordings (VCSL).

  python sound.py VCSL_WAV_DIR OUT_DIR

Nothing here is synthesised: every sound starts as a microphone recording of an instrument.
Needs ffmpeg on PATH and numpy.
"""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

import numpy as np

SR = 44100
SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2])
rng = np.random.default_rng(7)


def load(name: str, semis: float = 0.0, secs: float | None = None, cut: str = "") -> np.ndarray:
    """Read a recording as stereo. `semis` repitches it like tape; `cut` is an ffmpeg filter."""
    rate = 2 ** (semis / 12)
    chain = f"asetrate={int(SR * rate)},aresample={SR}" + (f",{cut}" if cut else "")
    cmd = [
        "ffmpeg",
        "-v",
        "error",
        "-i",
        str(SRC / f"{name}.wav"),
        "-af",
        f"aresample={SR},{chain}",
    ]
    raw = subprocess.run([*cmd, "-f", "f32le", "-ac", "2", "-"], capture_output=True, check=True)
    wave = np.frombuffer(raw.stdout, np.float32).reshape(-1, 2).copy()
    loud = np.abs(wave).max(axis=1)
    wave = wave[max(int(np.argmax(loud > 0.02 * loud.max())) - 200, 0) :]
    if secs:
        wave = wave[: int(secs * SR)]
    fade = min(len(wave) // 4, int(0.3 * SR))
    wave[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2
    return wave / max(np.abs(wave).max(), 1e-6)


def slow_in(wave: np.ndarray, secs: float) -> np.ndarray:
    n = min(int(secs * SR), len(wave))
    wave[:n] *= (np.linspace(0, 1, n) ** 1.5)[:, None]
    return wave


def lay(bed: np.ndarray, wave: np.ndarray, at: float, gain: float, pan: float = 0.0) -> None:
    """Add a sound, wrapping past the end so loops have no seam."""
    spots = (int(at * SR) + np.arange(len(wave))) % len(bed)
    sides = np.array([min(1, 1 - pan), min(1, 1 + pan)])
    np.add.at(bed, spots, wave * gain * sides)


def hall(wave: np.ndarray, secs: float, wet: float, wrap: bool) -> np.ndarray:
    n = int(secs * SR)
    tail = rng.normal(size=(n, 2)) * np.exp(-6.5 * np.linspace(0, 1, n))[:, None]
    kernel = np.ones(24) / 24  # dull the tail, like soft studio drapes
    tail = np.stack([np.convolve(tail[:, c], kernel, "same") for c in (0, 1)], axis=1)
    tail /= np.sqrt((tail**2).sum(axis=0))
    size = len(wave) if wrap else len(wave) + n
    spec = np.fft.rfft(wave, size, axis=0) * np.fft.rfft(tail, size, axis=0)
    dry = wave if wrap else np.pad(wave, ((0, n), (0, 0)))
    return dry + wet * np.fft.irfft(spec, size, axis=0)


def save(name: str, wave: np.ndarray, peak: float) -> None:
    wave = np.tanh(wave / np.abs(wave).max() * 1.1) / np.tanh(1.1) * peak
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-"]
    rate = "112k" if len(wave) > 8 * SR else "128k"
    cmd += ["-b:a", rate, str(OUT / f"{name}.mp3")]
    subprocess.run(cmd, input=wave.astype(np.float32).tobytes(), check=True)
    print(f"{name}: {len(wave) / SR:.1f}s")


def music() -> None:
    """A slow, uneasy zither line over frame drum, bowed strings and a wine-glass drone."""
    beat = 60 / 58
    bed = np.zeros((int(beat * 48 * SR), 2))
    pluck = {
        n: load(f"{f}_mf_1", s)
        for n, (f, s) in {
            "Cs": ("Cs3", 0),
            "Ds": ("Ds3", 0),
            "E": ("Ds3", 1),
            "Fs": ("Cs3", 5),
            "Gs": ("Cs3", 7),
            "B": ("B1", 12),
            "low": ("Cs3", -12),
        }.items()
    }
    line = [
        (0, "Cs"),
        (1.5, "E"),
        (2, "Ds"),
        (5, "B"),
        (8, "Gs"),
        (9.5, "Fs"),
        (10, "E"),
        (13, "Cs"),
    ]
    line += [(16, "Cs"), (17.5, "E"), (18, "Gs"), (21, "Fs"), (24.5, "Ds"), (25, "E"), (29, "B")]
    line += [
        (32, "Gs"),
        (32.5, "Fs"),
        (34, "E"),
        (37, "Ds"),
        (40, "E"),
        (41.5, "Ds"),
        (42, "Cs"),
        (45, "B"),
    ]
    for i, (when, note) in enumerate(line):
        lag = rng.normal(0, 0.012)
        lay(bed, pluck[note], (when * beat + lag) % (48 * beat), 0.30 + 0.06 * (i % 3), -0.25)
    for bar in range(0, 48, 8):
        lay(bed, pluck["low"], bar * beat, 0.34, 0.15)
    hand, deep = (
        load("HDrumL_Hand_rr1_Sum"),
        load("HDrumL_Hit_v2_rr2_Sum", -3, None, "lowpass=f=500"),
    )
    for bar in range(0, 48, 4):
        lay(bed, deep, bar * beat, 0.34)
        lay(bed, hand, (bar + 2.5) * beat, 0.10, 0.3)
        if bar % 16 == 12:
            lay(bed, hand, (bar + 3.0) * beat, 0.08, 0.3)
            lay(bed, hand, (bar + 3.5) * beat, 0.12, 0.3)
    glass = slow_in(load("glass1_Ds4_Slow_1_Main", -2, 18, "lowpass=f=1800"), 5)
    for bar in (0, 16, 32):
        lay(bed, glass, bar * beat, 0.10, 0.4)
    bow = slow_in(load("BowedPsaltery_D4_Main_LongBow_rr1", -13, None, "lowpass=f=1100"), 1.5)
    for bar, gain in ((6, 0.10), (22, 0.12), (38, 0.12)):
        lay(bed, bow, bar * beat, gain, -0.4)
    save("music", hall(bed, 2.6, 0.30, True), 0.62)


def room() -> None:
    """Studio air: an ocean drum, slowed and dulled until it is ventilation, plus a far metal creak."""
    air = load("OceanDrum_Sus_2_Mid", -9, None, "lowpass=f=420,highpass=f=50")
    bed = np.zeros((24 * SR, 2))
    for at in range(0, 24, 6):
        lay(bed, slow_in(air.copy(), 4), at, 0.5, 0.3 if at % 12 else -0.3)
    creak = load("susCymb1_bow_13", -14, None, "lowpass=f=700")
    lay(bed, slow_in(creak, 1.5), 15, 0.10, 0.6)
    save("room", bed, 0.4)


def effect(name: str, parts: list[tuple], wet: float, peak: float, secs: float = 1.2) -> None:
    length = max(int(at * SR) + len(w) for w, at, _ in parts) + 10
    bed = np.zeros((length, 2))
    for wave, at, gain in parts:
        lay(bed, wave, at, gain)
    save(name, hall(bed, secs, wet, False), peak)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    music()
    room()
    metal = load("Anvil_Hit3_v1_rr1_Mid", -10, 0.5, "lowpass=f=2600")
    lid = load("susCymb1_scrape_1", 3, 0.28, "highpass=f=700,lowpass=f=5000")
    wood = load("wood_click3_vl1", -9)
    board = load("Cajon_hit3_mp_rr2", 2)
    paper = load("LShaker_Shake1D_rr2_Mid", 4, 0.3, "highpass=f=1200")
    effect("lift_cooker", [(lid, 0, 0.35), (metal, 0.12, 0.5)], 0.12, 0.5, 0.6)
    effect("lift_pin", [(wood, 0, 0.6), (load("wood_click_mp", -12), 0.09, 0.4)], 0.12, 0.5, 0.6)
    effect("lift_sheet", [(paper, 0, 0.6), (board, 0.10, 0.25)], 0.10, 0.4, 0.6)
    effect("down", [(board, 0, 0.6), (wood, 0.02, 0.2)], 0.12, 0.45, 0.6)
    effect("tap", [(load("Claves1_Hit_v1_rr1_Mid", -7, 0.12), 0, 0.5)], 0.06, 0.22, 0.4)
    clue = [
        (load("Cs3_mf_1", 12), 0, 0.5),
        (load("Cs3_mf_1", 19), 0.11, 0.45),
        (load("HB_2", -5), 0.11, 0.18),
    ]
    effect("clue", clue, 0.45, 0.55, 2.0)
    wrong = [
        (load("HDrumL_HitMuted_v3_rr1_Sum", -5), 0, 0.8),
        (load("bassdrum_rub2", -4, 1.6), 0.08, 0.5),
    ]
    effect("wrong", wrong, 0.3, 0.6, 1.5)
    swell = load("susCymb1_bow_13", -5, 2.2)
    run = [
        (load("Cs3_mf_1", s), 0.55 + 0.085 * i, 0.34) for i, s in enumerate((0, 3, 7, 12, 15, 19))
    ]
    hit = [(load("BDrumNew_hit_v2_rr1_Sum", -2), 0.5, 0.9), (load("gong_p", -3, 5), 0.5, 0.5)]
    effect("break", [(swell, 0, 0.3), *run, *hit], 0.45, 0.8, 2.6)


if __name__ == "__main__":
    main()
