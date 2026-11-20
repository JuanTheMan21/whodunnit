"""The T33 bugs, reintroduced in a copy of feel_spike (flows/mut_board.json). See qa_mutations_data.py."""

SPIKE = [
    (
        "stamp back over the words",
        "text-occlusion",
        [
            (
                "js/board_art.js",
                "st.position.set(w / 2 - bw / 2 - 10, -c.h / 2 + t.height / 2 + 2);",
                "st.position.set(w * 0.2, c.h / 2 - bh / 2 - 10);",
            ),
            ("js/board_art.js", 'F.txt("LIE", 30,', 'F.txt("LIE", 60,'),
        ],
    ),
    (
        "rope routed over the card text",
        "text-occlusion",
        [("js/board.js", ": rest(dc.card) + dc.card.h / 2 + 8,", ": rest(dc.card) - 20,")],
    ),
    (
        "view runs under the strip (cannot pan clear)",
        "unreachable",
        [("js/board.js", "B.view.h = st.top - B.view.y - 4;", "B.view.h = L.H - B.view.y;")],
    ),
    (
        "initial pan hides the exhibits label under the strip",
        "partly-hidden",
        [("js/board.js", "B.world.qaPan = panRange; bestPan();", "B.world.qaPan = panRange;")],
    ),
    (
        "chooser without a scrim",
        "modal-no-scrim",
        [
            (
                "js/board_strip.js",
                "B.zoomLayer.addChild(sc); gsap.to(sc, { alpha: a, duration: 0.25 }); return sc;",
                "return sc;",
            )
        ],
    ),
    (
        "slot tags shrink text one by one",
        "text-size-mismatch",
        [
            (
                "js/board_strip.js",
                'S.tagSize(w, h), I, { wrap: w - 24, align: "center" }); t.anchor.set(0.5); /*FIT*/',
                '30, I, { wrap: w - 24, align: "center" }); t.anchor.set(0.5); F.fit(t, w - 24);',
            ),
        ],
    ),
]
