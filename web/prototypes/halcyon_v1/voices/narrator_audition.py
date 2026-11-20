"""Round 2: deep male narrator treatments with performed pauses, plus a proposed suspect cast.

Usage (from voices/): .venv/Scripts/python narrator_audition.py
Writes narrator/<id>_<n>.mp3 and narrator/index.html.
"""

import html
from pathlib import Path

from kokoro_util import Fx, plain, render

HERE = Path(__file__).parent
OUT = HERE / "narrator"
DEEP = Fx(pitch_st=-2.0, bass_db=3.0)
NARRATORS = [
    ("N1 michael, plain", "am_michael", 0.9, Fx()),
    ("N2 michael, deepened", "am_michael", 0.88, DEEP),
    ("N3 onyx, deepened", "am_onyx", 0.88, Fx(pitch_st=-1.0, bass_db=3.0)),
    ("N4 michael+onyx blend, deep, room", "am_michael*0.6+am_onyx*0.4", 0.86, Fx(-2.0, 3.0, True)),
    ("N5 george (British), deepened", "bm_george", 0.88, DEEP),
    ("N6 lewis (British), deepened", "bm_lewis", 0.9, Fx(pitch_st=-1.5, bass_db=3.0)),
    ("N7 adam, deepened", "am_adam", 0.9, Fx(pitch_st=-1.5, bass_db=3.0)),
]
NARRATION = [
    "Halcyon Relay. [700] Saturn orbit. [350] Day two hundred and twelve. [1100] {0.8}Then [250] the lights [200] went out.",
    "Everyone lies once. [800] Find where he was killed, [350] with what, [350] and the mark the killer carries. [900] {0.85}Then name who.",
]
CAST = [
    (
        "Dex",
        "am_fenrir",
        1.0,
        Fx(),
        "Engineering. [300] At the breakers. [450] {1.05}I got the power back.",
    ),
    ("Nadia", "bf_emma", 0.95, Fx(), "{0.92}No. [500] I know my racks [200] in the dark."),
    ("June", "af_sarah", 0.93, Fx(), "Hydroponics. [350] Picking feverfew, [200] for the med kit."),
    ("Rafe", "bm_lewis", 0.95, Fx(), "Course. [300] {0.95}My own. [250] From my locker."),
]


def button(name: str, label: str, secs: float) -> str:
    return f'<td><button data-src="{name}" aria-label="{html.escape(label)}">▶ Play</button><small>{secs:.1f}s</small></td>'


def main() -> None:
    rows = []
    for i, (label, spec, speed, fx) in enumerate(NARRATORS):
        cells = [
            button(
                f"n{i}_{j}.mp3",
                f"{label}, line {j + 1}",
                render(line, spec, OUT / f"n{i}_{j}.mp3", speed, fx),
            )
            for j, line in enumerate(NARRATION)
        ]
        rows.append(
            f"<tr><th>{html.escape(label)}<br><small>{spec}</small></th>{''.join(cells)}<td></td><td></td></tr>"
        )
        print(f"{label}: done")
    cast = [
        button(f"c{i}.mp3", f"{who}, {spec}", render(line, spec, OUT / f"c{i}.mp3", speed, fx))
        for i, (who, spec, speed, fx, line) in enumerate(CAST)
    ]
    cast_head = "".join(
        f"<th>{w}<br><small>{s}: {html.escape(plain(t))}</small></th>" for w, s, _, _, t in CAST
    )
    rows.append(
        f'<tr><th colspan="5">Proposed suspect cast</th></tr><tr>{cast_head}</tr><tr>{"".join(cast)}</tr>'
    )
    head = "".join(
        f"<th>Narration {j + 1}<br><small>{html.escape(plain(t))}</small></th>"
        for j, t in enumerate(NARRATION)
    )
    page = (HERE / "audition_template.html").read_text(encoding="utf-8")
    page = page.replace("Halcyon voice audition</h1>", "Halcyon narrator, round 2</h1>")
    page = page.replace("{{HEAD}}", head + "<th></th><th></th>").replace(
        "{{ROWS}}", "\n".join(rows)
    )
    (OUT / "index.html").write_text(page, encoding="utf-8")
    print(f"done -> {OUT}")


if __name__ == "__main__":
    main()
