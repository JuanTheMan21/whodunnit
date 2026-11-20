"""Mutations for Masala Masters v2 (qa_mutations.py --game masala_v2): the whole v1 set, adapted to the v2 source text, plus the
new classes of bug v2 adds: an intro that paces itself, a case file without a scrim or with overflowing text, a case file
button too small to tap, and a weapon prop (or its icon) styled differently from the other two."""

from qa_mutations_data import MASALA

K = "kit/"
SWAPS = [
    (
        "F.hud({ back: true, board: true, help: true });",
        "F.hud({ back: true, board: true, file: true, help: true });",
    )
]
INTRO = {"flow": "v2_intro", "devices": "iphone_se"}
CF = {"flow": "v2_cf", "devices": "iphone_se"}


def _swap(text: str) -> str:
    for a, b in SWAPS:
        text = text.replace(a, b)
    return text


def _adapt(m):
    name, kind, edits, *opt = m
    o = dict(opt[0]) if opt else {}
    if o.get("flow") == "audio_exit":
        o["flow"] = "v2_audio"
    return (name, kind, [(f, _swap(a), _swap(b)) for f, a, b in edits], *([o] if o else []))


V2 = [
    (
        "the intro moves on to the next chapter by itself",
        "intro-auto-advance",
        [
            (
                K + "scenes/intro.js",
                'cta.classList.add("pulse"); F.settle(true); };',
                'cta.classList.add("pulse"); F.settle(true); if (i < last) setTimeout(() => this.next(), 1500); };',
            )
        ],
        INTRO,
    ),
    (
        "a tap on the stage skips the chapter instead of fast-forwarding it",
        "intro-chapter",
        [
            (
                K + "scenes/intro.js",
                "tw = tl.tweenTo(end[S.ch], { duration: 0.5,",
                "tw = tl.tweenTo(end[Math.min(S.ch + 1, last)], { duration: 0.5,",
            )
        ],
        INTRO,
    ),
    (
        "the chapter text fades out on a timer",
        "intro-chapter",
        [(K + "scenes/intro.js", '"c0b"), 8.4, at[1]);', '"c0b"), 8.4, 10.5);')],
        INTRO,
    ),
    (
        "the case file has no scrim behind it",
        "modal-no-scrim",
        [
            (
                K + "casefile.js",
                "const scrim = U.scrim(root, 0.78);",
                "const scrim = new PIXI.Container(); root.addChild(scrim);",
            )
        ],
        CF,
    ),
    (
        "case file text is wider than its card",
        "text-overflow",
        [(K + "casefile_parts.js", "({ iw: w - 44, text:", "({ iw: w + 160, text:")],
        CF,
    ),
    (
        "the Case file button is too small to tap",
        "tap-size",
        [
            (
                "style.css",
                "body.casefile-open #hud { pointer-events: none; }",
                "body.casefile-open #hud { pointer-events: none; } #file { min-height: 30px; }",
            )
        ],
        CF,
    ),
    (
        "one weapon prop sits on a differently coloured mat",
        "tell",
        [
            (
                K + "props/kitchen.js",
                "size * 0.075, 0x1b2428,",
                'size * 0.075, id === "cleaver" ? 0xd63a26 : 0x1b2428,',
            )
        ],
        CF,
    ),
    (
        "one weapon prop has a glint (the others do not)",
        "tell",
        [
            (
                K + "rooms.js",
                "n.position.set(s.x, s.y); art.addChild(n); reach.push(n);",
                "n.position.set(s.x, s.y); if (i === 1) n.addChild(F.sprite(F.tex.star, 0, 0, { add: true, tint: 0xfff2c4, scale: 0.7 })); art.addChild(n); reach.push(n);",
            )
        ],
        CF,
    ),
    (
        "one chooser icon is drawn larger than the others",
        "tell",
        [
            (
                K + "board_strip.js",
                'F.reach(ic, "chooser", 46)',
                'F.reach(ic, "chooser", k === 1 ? 56 : 46)',
            )
        ],
        CF,
    ),
]

NEEDLE = {
    "the intro moves on to the next chapter by itself": "moved on by itself",
    "a tap on the stage skips the chapter instead of fast-forwarding it": "ticks",
    "the chapter text fades out on a timer": "not on screen",
    "the case file has no scrim behind it": "scrim",
    "case file text is wider than its card": "leaves card",
    "the Case file button is too small to tap": "Case file",
    "one weapon prop sits on a differently coloured mat": "reach-room",
    "one weapon prop has a glint (the others do not)": "reach-room",
    "one chooser icon is drawn larger than the others": "reach-chooser",
}
MASALA_V2 = [_adapt(m) for m in MASALA] + V2
