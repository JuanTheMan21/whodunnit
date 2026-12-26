/* Stairwell props, cut paper: a flight of steps, its handrail (same local frame: place both at the same spot), a flickering bulb, mailboxes and an EXIT sign. */
(function () {
  const { R, E, G, line, shade } = F.pp, K = () => F.pal;
  const STEP = [0x6c6f9c, 0x5b5e8a], N = 7, SW = 70, SH = 34, X0 = -245, Y0 = 130;
  const treadY = (i) => Y0 - (i + 1) * SH;

  F.props.steps = () => {
    const c = new PIXI.Container();
    for (let i = 0; i < N; i++) {
      R(c, SW, (i + 1) * SH, STEP[i % 2], X0 + i * SW + SW / 2, Y0 - ((i + 1) * SH) / 2, { jitter: 1, sub: 1, shadow: 0.9 });
      R(c, SW + 6, 9, 0x9a9ed0, X0 + i * SW + SW / 2, treadY(i) + 4, { jitter: 0.6, shadow: 0.4 }); R(c, SW - 6, 4, shade(STEP[i % 2], 0.3), X0 + i * SW + SW / 2, treadY(i) + 19, { shadow: 0, edge: 0, alpha: 0.5 });
    }
    return c;
  };
  F.props.stairrail = () => {
    const c = new PIXI.Container(), RAIL = 0x15182e, h = 92;
    for (let i = 0; i < N; i++) { const x = X0 + i * SW + 14; R(c, 6, h, RAIL, x, treadY(i) - h / 2, { jitter: 0.5, shadow: 0.5 }); R(c, 4, h * 0.7, RAIL, x + 36, treadY(i) - h * 0.35 + 2, { jitter: 0.4, shadow: 0.3 }); }
    line(c, 10, RAIL, [X0, treadY(0) - h, X0 + N * SW, treadY(N - 1) - h]); line(c, 4, 0xb1b6e8, [X0, treadY(0) - h - 3, X0 + N * SW, treadY(N - 1) - h - 3], 0.7);
    return c;
  };
  F.props.flickerbulb = () => {
    const c = new PIXI.Container();
    const beam = G(c, [-14, 30, 14, 30, 120, 330, -120, 330], K().warm, 0, 0, { shadow: 0, edge: 0, jitter: 3, alpha: 0.1 }); beam.qaFade = true; beam.qaOver = "translucent light cone";
    line(c, 3, K().ink, [0, -160, 0, 6]); R(c, 18, 22, 0x2a2f55, 0, 14, { jitter: 0.5, shadow: 0.6 });
    const g = F.sprite(F.tex.glow, 0, 40, { tint: K().warm, add: true, scale: 2.4, alpha: 0.5 }); g.qaFade = g.qaOver = true; c.addChild(g);
    E(c, 14, 18, K().warm, 0, 40, { shadow: 0, edge: 0 }); E(c, 7, 9, 0xfffbe6, 0, 38, { shadow: 0, edge: 0 });
    [[-34, 20, -22, 14, -28, 28], [34, 24, 24, 16, 30, 32], [-12, 76, -6, 62, -14, 66]].forEach((p) => line(c, 3, K().lamp, p, 0.9)); /* the flicker */
    return c;
  };
  F.props.mailboxes = () => {
    const c = new PIXI.Container(), BOX = 0x8f96b8;
    R(c, 330, 214, 0x2a2f55, 0, 0, { jitter: 1.4, sub: 3, shadow: 1.2 });
    for (let r = 0; r < 2; r++) for (let q = 0; q < 3; q++) {
      const x = -104 + q * 104, y = -50 + r * 100, d = new PIXI.Container(); d.position.set(x, y); c.addChild(d);
      R(d, 92, 86, BOX, 0, 0, { jitter: 1, sub: 1, shadow: 0.8 }); R(d, 56, 8, 0x1b1f3a, 0, -14, { shadow: 0, edge: 0 }); R(d, 44, 20, K().paper, 0, 20, { shadow: 0, jitter: 0.5 }); E(d, 4, 4, K().lamp, 32, 34, { shadow: 0, edge: 0 });
      const t = F.txt(["3A", "3B", "4A", "4B", "5A", "TOP"][r * 3 + q], 16, K().ink, { ls: 1 }); t.anchor.set(0.5); t.position.set(0, 20); t.qaTiny = true; d.addChild(t);
    }
    return c;
  };
  F.props.exitsign = () => {
    const c = new PIXI.Container();
    c.addChild(F.sprite(F.tex.glow, 0, 0, { tint: 0x35d07f, add: true, scale: 2.2, alpha: 0.4 })).qaFade = true; c.children[0].qaOver = "translucent glow";
    R(c, 130, 52, 0x1b1f3a, 0, 0, { jitter: 1, sub: 1, shadow: 1.1 }); R(c, 116, 40, 0x1f9d5c, 0, 0, { jitter: 0.6, shadow: 0, edge: 0 });
    const t = F.txt("EXIT", 34, K().paper, { ls: 4 }); t.anchor.set(0.5); c.addChild(t);
    return c;
  };
})();
