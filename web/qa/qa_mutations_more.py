"""Fix-round mutations (input, gestures, context loss, wide board, result labels, answer-card tell, Accuse button)."""

K = "kit/"

MORE = [
    (
        "a tap in the 300 ms while a scene is being left still reaches it",
        "input-during-leave",
        [
            (K + "core.js", "F.leaving = !instant; F.input = null;", ""),
            (
                K + "scenes/talk.js",
                "if (S === sc && !F.leaving && F.current === F.scenes.talk) fn();",
                "fn();",
            ),
        ],
        {"flow": "game_lose", "devices": "desktop_1440"},
    ),
    (
        "a cancelled gesture is treated as a release and confronts",
        "cancelled-gesture",
        [
            (
                K + "core.js",
                'addEventListener("pointercancel", inp("cancel"));',
                'addEventListener("pointercancel", inp("up"));',
            )
        ],
        {"flow": "game_lose", "devices": "desktop_1440"},
    ),
    (
        "the scene is not rebuilt after the GL context is restored",
        "context-not-rebuilt",
        [(K + "core.js", "if (F.current) F.go(F.current.name, true, F.arg); });", "});")],
        {"flow": "game_lose", "devices": "desktop_1440"},
    ),
    (
        "the wide board is not fitted: cards start cut off behind the strip",
        "partly-hidden",
        [
            (
                K + "scenes/board.js",
                "B.k = P ? 1 : Math.min(1, Math.max((B.view.h - 8) / (B.H - Math.max(64, F.minTap()) - 80 + 16), 0.5 / F.scale));",
                "B.k = 1;",
            )
        ],
        {"devices": "desktop_1440"},
    ),
    (
        "result slot labels crowd each other",
        "text-overlap",
        [
            (
                K + "scenes/result.js",
                "t.position.set((i - 1.5) * 84, 34);",
                "t.position.set((i - 1.5) * 40, 34);",
            )
        ],
    ),
    (
        "a truth is drawn in another text colour than a lie (answer card)",
        "tell",
        [
            (
                K + "scenes/talk.js",
                "say, top: 32, bottom: 14 });",
                'say, top: 32, bottom: 14, color: st.key === "bob.with" ? 0x444444 : undefined });',
            )
        ],
    ),
    (
        "the Accuse button floats over board text",
        "overlap",
        [(K + "scenes/board.js", "B.view.h = B.baseH - fab;", "B.view.h = B.baseH;")],
    ),
]
