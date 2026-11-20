"""Mutations for Masala Masters v3 (qa_mutations.py --game masala_v3): the new tap -> tap -> CONFRONT gesture, the coach card,
and the board's strings, plus three v2-new mutations that never ran (intro auto-advance, case file without a scrim, weapon glint)."""

import qa_mutations_v2 as v2

K = "kit/"
FAST = {"flow": "mut_v3", "devices": "iphone_se"}
V2_BY_NAME = {m[0]: m for m in v2.V2}
PICK_V2 = [
    "the intro moves on to the next chapter by itself",
    "the case file has no scrim behind it",
    "one weapon prop has a glint (the others do not)",
]

V3 = [
    (
        "the CONFRONT button is never built",
        "confront-button",
        [(K + "scenes/talk.js", "if (on && !S.cf) {", "if (false && on && !S.cf) {")],
        FAST,
    ),
    (
        "the CONFRONT button is under 44px",
        "confront-button",
        [
            (
                K + "scenes/talk.js",
                "go.children[1].style.fill = pal.paper; go.qaTell = null;",
                "go.children[1].style.fill = pal.paper; go.qaTell = null; go.bh = 20;",
            )
        ],
        FAST,
    ),
    (
        "the coach card shows on a screen where its step cannot be done",
        "coach-misplaced",
        [(K + "game.js", 'ctx.scene === "talk" && ctx.who === s.who ? ', "true ? ")],
        FAST,
    ),
    (
        "a string is drawn on the board before a lie is proven",
        "board-string",
        [
            (
                K + "scenes/board.js",
                "bump(it.node, 1.06); F.guide.staged = it.id.slice(3);",
                "bump(it.node, 1.06); B.ropes.addChild(new PIXI.Graphics(), new PIXI.Graphics(), new PIXI.Graphics()); F.guide.staged = it.id.slice(3);",
            )
        ],
        FAST,
    ),
]

NEEDLE = {
    "the CONFRONT button is never built": "missing or under 44px",
    "the CONFRONT button is under 44px": "missing or under 44px",
    "the coach card shows on a screen where its step cannot be done": "",
    "a string is drawn on the board before a lie is proven": "strings drawn",
    **v2.NEEDLE,
}
MASALA_V3 = V3 + [V2_BY_NAME[n] for n in PICK_V2]
