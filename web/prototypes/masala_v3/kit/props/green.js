/* Green Room props: a mirror with bulbs, a couch, a side table, a laptop, a clipboard with the prop sheet. */
(function () {
  const { R, E, G, line, shade } = F.pp, K = () => F.pal;
  F.props.mirror = () => {
    const c = new PIXI.Container();
    R(c, 300, 240, 0x3b2b2a, 0, 0, { jitter: 1.6, sub: 2, shadow: 1.4 });
    R(c, 264, 204, 0xa9d6dc, 0, 0, { jitter: 1, sub: 2, shadow: 0 });
    G(c, [-100, -90, -40, -90, -100, 0], 0xe6f6f7, 0, 0, { shadow: 0, edge: 0, alpha: 0.7 }); G(c, [20, 100, 110, 100, 110, 10], 0xe6f6f7, 0, 0, { shadow: 0, edge: 0, alpha: 0.5 });
    for (let i = 0; i < 6; i++) [-1, 1].forEach((s) => { const y = -90 + i * 36; E(c, 13, 13, K().warm, s * 141, y, { shadow: 0.5, edge: 0 }); const g = F.sprite(F.tex.glow, s * 141, y, { tint: K().warm, add: true, scale: 0.75, alpha: 0.5 }); g.qaFade = true; g.qaOver = "bulb glow"; c.addChild(g); });
    for (let i = 0; i < 5; i++) E(c, 12, 12, K().warm, -96 + i * 48, -118, { shadow: 0.5, edge: 0 });
    return c;
  };
  F.props.couch = () => {
    const c = new PIXI.Container(), col = 0xc2452f;
    R(c, 400, 110, shade(col, 0.15), 0, -34, { jitter: 1.6, sub: 3, shadow: 1.4 });
    R(c, 340, 70, col, 0, 10, { jitter: 1.6, sub: 3, shadow: 1 }); [-1, 1].forEach((s) => R(c, 56, 100, shade(col, 0.1), s * 190, 6, { jitter: 1.2, sub: 2, shadow: 1 }));
    line(c, 3, shade(col, 0.4), [0, -4, 0, 42], 0.8); [-1, 1].forEach((s) => R(c, 14, 24, 0x2a1d14, s * 160, 66, { shadow: 0.5 }));
    G(c, [-110, -20, -60, -30, -70, 10, -120, 20], K().lamp, 0, 0, { jitter: 1, shadow: 0.7 });
    return c;
  };
  F.props.sidetable = () => {
    const c = new PIXI.Container();
    R(c, 220, 16, 0x6b4128, 0, -30, { jitter: 1, sub: 2, shadow: 1.1 }); [-90, 90].forEach((x) => R(c, 12, 100, 0x4a2c1b, x, 22, { jitter: 0.8, shadow: 0.8 }));
    R(c, 200, 10, 0x4a2c1b, 0, 56, { shadow: 0.4 });
    return c;
  };
  /* exhibit art */
  F.props.laptop = () => {
    const c = new PIXI.Container(), I = K().ink;
    G(c, [-62, -52, 62, -52, 56, 18, -56, 18], 0x2b3a40, 0, 0, { jitter: 1, shadow: 1.1 });
    R(c, 100, 56, 0x9fd8e6, 0, -17, { shadow: 0, jitter: 0.6, edge: 0 }); [-34, -22, -10].forEach((y, i) => R(c, 60 - i * 14, 5, I, -10 - i * 4, y + 4, { shadow: 0, edge: 0, alpha: 0.5 }));
    E(c, 9, 9, K().red, 34, -38, { shadow: 0, edge: 0 });
    G(c, [-76, 22, 76, 22, 88, 40, -88, 40], 0x9aa7a3, 0, 0, { jitter: 1, shadow: 1 }); R(c, 34, 6, 0x6e787e, 0, 31, { shadow: 0, edge: 0 });
    E(c, 14, 10, 0xe6d8bd, 30, 30, { shadow: 0, edge: 0, alpha: 0.9 });
    return c;
  };
  F.props.clipboard = () => {
    const c = new PIXI.Container(), I = K().ink;
    R(c, 84, 112, 0x8a5a2b, 0, 0, { jitter: 1.2, sub: 2, shadow: 1.1 }); R(c, 66, 92, K().paper, 0, 6, { shadow: 0, jitter: 0.6 });
    R(c, 34, 14, 0x9aa7a3, 0, -52, { shadow: 0.6 });
    [-22, -8, 6, 20, 34].forEach((y, i) => { line(c, 3, I, [-24, y, 24 - (i % 2) * 14, y], 0.55); R(c, 8, 8, K().paper, -28, y, { shadow: 0, edge: 0.5 }); });
    R(c, 14, 4, K().red, 14, 6, { shadow: 0, edge: 0 }); R(c, 6, 60, 0x2a6fb5, 52, 10, { shadow: 0.5 }).rotation = 0.5;
    return c;
  };
})();
