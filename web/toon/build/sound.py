"""Mix the church case's music and effects from real CC0 instrument recordings (VCSL).

  python web/toon/build/sound.py VCSL_WAV_DIR web/toon/sound/noel

The tune is "Silent Night" (Gruber, 1818, public domain). Mixing helpers come from the first 3D test.
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "lifelike" / "build"))
from sound import OUT, SR, effect, hall, lay, load, rng, save, slow_in

# semitones above the lowest G of the tune, and lengths in beats (3 to a bar)
TUNE = [(7, 1.5), (9, 0.5), (7, 1), (4, 3)] * 2
TUNE += [(14, 2), (14, 1), (11, 3), (12, 2), (12, 1), (7, 3)]
TUNE += [(9, 2), (9, 1), (12, 1.5), (11, 0.5), (9, 1), (7, 1.5), (9, 0.5), (7, 1), (4, 3)] * 2
TUNE += [(14, 2), (14, 1), (17, 1.5), (14, 0.5), (11, 1), (12, 3), (16, 3)]
TUNE += [(12, 1), (7, 1), (4, 1), (7, 1.5), (5, 0.5), (2, 1), (0, 3), (0, 3)]
CHORDS = [0, 0, 0, 0, 7, 7, 0, 0, 5, 5, 0, 0, 5, 5, 0, 0, 7, 7, 0, 0, 0, 7, 0, 0]


def carol() -> None:
    """Vibraphone tune, plucked bass, glass and bowed strings: a music box with something wrong with it."""
    beat = 60 / 84
    bed = np.zeros((int(beat * 72 * SR), 2))
    bells = {n: load("Vibes_soft_G3_v1_rr1_Main", n + 5, 4.5) for n in {n for n, _ in TUNE}}
    when = 0.0
    for note, beats in TUNE:
        lay(bed, bells[note], when * beat + rng.normal(0, 0.008), 0.42, -0.15)
        when += beats
    low = {n: load("Cs3_mf_1", n - 13, 3.0) for n in {0, 5, 7}}
    mid = {n: load("Ds3_mf_1", n - 3, 1.6) for n in {0, 5, 7}}
    for bar, root in enumerate(CHORDS):
        lay(bed, low[root], bar * 3 * beat, 0.30, 0.1)
        for k in (1, 2):
            lay(bed, mid[root], (bar * 3 + k) * beat, 0.11, 0.35)
    glass = slow_in(load("glass1_Ds4_Slow_1_Main", -3, 14, "lowpass=f=1800"), 4)
    bow = slow_in(load("BowedPsaltery_D4_Main_LongBow_rr1", -14, None, "lowpass=f=1100"), 1.5)
    for bar in range(0, 24, 8):
        lay(bed, glass, bar * 3 * beat, 0.07, 0.4)
        lay(bed, bow, (bar * 3 + 12) * beat, 0.07, -0.4)
    save("music", hall(bed, 3.0, 0.38, True), 0.6)


def chase() -> None:
    """Hand drums and a scurrying pluck, for running round a church."""
    beat = 60 / 152
    bed = np.zeros((int(beat * 32 * SR), 2))
    drum, slap = load("Darbuka_1_hit_vl1_rr1"), load("Darbuka_4_hit_vl1_rr1")
    shake, wood = load("LShaker_Shake1D_rr2_Mid", 5, 0.15), load("wood_click_mp", -4)
    for b in range(32):
        lay(bed, drum, b * beat, 0.5 if b % 4 in (0, 3) else 0.22)
        lay(bed, slap, (b + 0.5) * beat, 0.30 if b % 2 else 0.14, 0.3)
        lay(bed, shake, (b + 0.5) * beat, 0.16, -0.4)
        if b % 8 == 7:
            lay(bed, wood, (b + 0.75) * beat, 0.3, 0.4)
    riff = [0, 3, 7, 3, 8, 7, 3, 2] * 3 + [0, 3, 7, 12, 11, 8, 7, 2]
    notes = {n: load("Cs3_mf_1", n - 1, 0.5) for n in set(riff)}
    for b, n in enumerate(riff):
        lay(bed, notes[n], b * beat, 0.42, -0.2)
    save("chase", hall(bed, 1.2, 0.14, True), 0.62)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    carol()
    chase()
    thud, clang = load("BDrumNew_hit_v2_rr1_Sum", -2), load("HB_2", -9, 2.5, "lowpass=f=900")
    effect("thud", [(thud, 0, 0.7), (clang, 0.01, 0.45)], 0.35, 0.8, 1.8)
    effect("toll", [(load("HB_2", -7, 6), 0, 0.8), (load("gong_p", -5, 5), 0, 0.2)], 0.5, 0.6, 3)
    effect("power", [(load("Anvil_Hit2_v1_rr1_Mid", -14, 0.4), 0, 0.7)], 0.3, 0.6, 1.0)
    chime = [
        (load("Vibes_soft_G3_v1_rr1_Main", n, 2.5), i * 0.09, 0.5) for i, n in enumerate((5, 9, 12))
    ]
    effect("found", chime, 0.3, 0.5, 1.4)
    snap = [(load("wood_click3_vl1", -5), 0, 0.6), (load("HDrumL_Hit_v2_rr2_Sum", 2), 0.02, 0.6)]
    chord = [
        (load("Cs3_mf_1", n, 2.5), 0.16 + i * 0.05, 0.45) for i, n in enumerate((0, 7, 12, 15))
    ]
    effect("caught", snap + chord, 0.3, 0.7, 1.4)
    effect(
        "wrong",
        [(load("Darbuka_5_hit_vl2_rr1", -8), 0, 0.6), (load("B1_mf_1", -4, 1.2), 0.05, 0.5)],
        0.2,
        0.5,
    )
    effect("tap", [(load("Claves1_Hit_v1_rr1_Mid", -7, 0.12), 0, 0.5)], 0.06, 0.22, 0.4)
    effect(
        "paper",
        [(load("LShaker_Shake1D_rr2_Mid", 4, 0.3, "highpass=f=1200"), 0, 0.6)],
        0.1,
        0.35,
        0.5,
    )
    effect("step", [(load("HDrumL_HitMuted_v3_rr1_Sum", 5, 0.12), 0, 0.5)], 0.15, 0.3, 0.6)


if __name__ == "__main__":
    main()
