"""The known bugs for qa_mutations.py: (name, expected finding kind, [(file, fixed text, bug text)]).
Each bug is reintroduced in a COPY of the game; the audit must report the expected kind."""

from qa_mutations_spike import (
    SPIKE,  # noqa: F401  (the T33 set, for feel_spike, flows/mut_board.json)
)

K = "kit/"

# T34 (masala), flows/mut_game.json: layout bugs, plus the new classes (tells, leaks, dead tweens, cramped layouts, tiny text).
MASALA = [
    (
        "stamp back over the words",
        "text-occlusion",
        [
            (
                K + "board_art.js",
                "s.position.set(w / 2 - s.bw / 2 - 10, -c.h / 2 + s.th / 2 + 2);",
                "s.position.set(w * 0.2, c.h / 2 - 30);",
            ),
            (K + "board_art.js", "F.lieStamp(22)", "F.lieStamp(70)"),
        ],
    ),
    (
        "ropes drawn over the cards instead of behind them",
        "text-occlusion",
        [
            (
                K + "scenes/board.js",
                "const ropes = new PIXI.Container(); world.addChild(ropes);",
                "const ropes = new PIXI.Container(); queueMicrotask(() => world.addChild(ropes));",
            ),
        ],
    ),
    (
        "chooser without a scrim",
        "modal-no-scrim",
        [
            (
                K + "board_strip.js",
                "S.scrim = (B, a = 0.7) => F.ui.scrim(B.zoomLayer, a);",
                "S.scrim = () => new PIXI.Container();",
            )
        ],
    ),
    (
        "board view runs under the strip",
        "overlap",
        [
            (
                K + "scenes/board.js",
                "B.view.h = st.top - B.view.y - 4;",
                "B.view.h = L.H - B.view.y;",
            )
        ],
    ),
    (
        "tray slots too small to tap",
        "tap-size",
        [(K + "core.js", "pitch = Math.max(72, F.minTap())", "pitch = 30")],
    ),
    (
        "a name is not fitted to its polaroid",
        "text-overflow",
        [
            (
                K + "polaroid.js",
                'if (nm.width > 130) { nm.destroy(); nm = F.txt(label, 23, F.pal.ink, { wrap: 132, align: "center", lh: 22 }); }',
                "",
            ),
            (K + "polaroid.js", "F.txt(label, 28, F.pal.ink);", "F.txt(label, 40, F.pal.ink);"),
            (K + "polaroid.js", "F.fit(nm, 130);", "F.fit(nm, 999);"),
        ],
    ),
    (
        "talk column too tall: the hand runs into the tray",
        "overlap",
        [
            (K + "scenes/talk_parts.js", "AH = P ? 156 : 132", "AH = P ? 336 : 232"),
            (
                K + "scenes/talk_parts.js",
                "if (!P || p.pTop + 34 <= tr.y - 4 || r <= 64) break; r -= 8;",
                "break;",
            ),
        ],
    ),
    (
        "an unproven lie is dressed differently from the truths",
        "tell",
        [
            (
                K + "scenes/board.js",
                "A.statement(key, cw, 20, !!proof)",
                'A.statement(key, cw, 20, !!proof || key === "feba.where")',
            )
        ],
    ),
    (
        "the right exhibit pulses harder than the others",
        "tell",
        [
            (
                K + "scenes/talk.js",
                "s.node.scale.set(s.node.base * k);",
                's.node.scale.set(s.node.base * k * (s.id === "SAFFRON" ? 1.25 : 1));',
            ),
        ],
    ),
    (
        "a tween outlives its scene and targets a destroyed scale",
        "stale",
        [
            (
                K + "scenes/talk.js",
                "F.sfx.stopVoice(); gsap.killTweensOf(F.uiLayer); S.rig && gsap.killTweensOf(S.med);",
                "F.sfx.stopVoice(); gsap.killTweensOf(F.uiLayer); const sc = S.med.scale; setTimeout(() => gsap.to(sc, { x: 2, y: 2, duration: 60 }), 0);",
            ),
        ],
    ),
    (
        "a scene leaks display objects into the camera",
        "memory",
        [
            (
                K + "scenes/talk.js",
                "F.hud({ back: true, board: true, help: true });",
                "F.hud({ back: true, board: true, help: true }); F.cam.addChild(new PIXI.Graphics());",
            )
        ],
    ),
    (
        "an exhibit lies under the tray, out of reach",
        "overlap",
        [
            (
                "case/stage.js",
                "x: 0.12, y: 0.74, s: 1.1, pp: { x: 0.24, y: 0.72, s: 1.2 }",
                "x: 0.4, y: 0.9, s: 1.5, pp: { x: 0.24, y: 0.9, s: 1.3 }",
            ),
        ],
    ),
    (
        "a dim label (qaFade) is pushed off the screen",
        "text-overflow",
        [
            (
                K + "scenes/hub.js",
                "lab.position.set(mx + 4, my - 26)",
                "lab.position.set(mx + 4, my + 900)",
            )
        ],
    ),
    (
        "body copy rendered too small to read",
        "tiny-text",
        [(K + "scenes/hub.js", "P ? 16 : 22,", "P ? 8 : 8,")],
    ),
    (
        "a replaced Text is never destroyed (texture leak)",
        "memory",
        [(K + "polaroid.js", "{ nm.destroy(); nm = F.txt(label, 23,", "{ nm = F.txt(label, 23,")],
    ),
    (
        "a voice clip keeps playing after its scene is left",
        "voice-after-exit",
        [
            (
                K + "core.js",
                'F.$("#flash").style.opacity = 0; F.sfx.stopVoice();',
                'F.$("#flash").style.opacity = 0;',
            ),
            (K + "core.js", "F.fx.clear(); F.sfx.stopVoice();", "F.fx.clear();"),
            (
                K + "scenes/talk.js",
                "F.sfx.stopVoice(); gsap.killTweensOf(F.uiLayer);",
                "gsap.killTweensOf(F.uiLayer);",
            ),
            (
                K + "scenes/intro.js",
                'F.sfx.stopVoice(); F.$("#cap").textContent',
                'F.$("#cap").textContent',
            ),
        ],
        {"flow": "audio_exit", "devices": "desktop_1440", "args": ["--sound"]},
    ),
]

from qa_mutations_more import MORE  # noqa: E402

MASALA = MASALA + MORE
