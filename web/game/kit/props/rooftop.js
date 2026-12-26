/* Rooftop props, cut paper at night: a skyline with lit windows and a moon, a water tank, an antenna, the top of a fire escape,
   the parapet ledge and fresh tar patches. */
(function () {
  const { R, E, G, line, shade } = F.pp, K = () => F.pal;
  const lcg = (s) => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; /* a private random stream: the layout never depends on the global seed */
  const METAL = 0x2a2f55, METAL2 = 0x4a5088;

  F.props.skyline = (o) => {
    const c = new PIXI.Container(), w = o.W + 80, r = lcg(11), cols = [0x1a1f52, 0x232968, 0x2d3478];
    for (let i = 0; i < (o.H > 400 ? 26 : 0); i++) { const s = F.sprite(F.tex.star, (r() - 0.5) * w, -250 + r() * 130, { tint: 0xfff2c4, alpha: 0.4 + r() * 0.5, scale: 0.1 + r() * 0.16, add: true }); s.qaFade = s.qaOver = true; c.addChild(s); }
    if (o.H > 400) E(c, 34, 34, 0xf6ecc8, -w * 0.12, -165, { shadow: 0.4, edge: 0 }); /* the sky is for the room, not the map tile */
    if (o.H > 400) [[-9, -8, 7], [8, 9, 5], [10, -12, 4]].forEach(([x, y, k]) => E(c, k, k, 0xdcd0a4, -w * 0.12 + x, -165 + y, { shadow: 0, edge: 0 }));
    for (let x = -w / 2, i = 0; x < w / 2; i++) {
      const bw = 56 + r() * 70, bh = 70 + r() * 150, top = 130 - bh, cx = x + bw / 2;
      R(c, bw, bh, cols[i % 3], cx, top + bh / 2, { jitter: 1.2, sub: 1, shadow: 0.6 });
      if (r() < 0.5) R(c, bw * 0.3, 16, shade(cols[i % 3], 0.2), cx - bw * 0.2, top - 8, { shadow: 0.3, jitter: 0.6 });
      if (r() < 0.3) { line(c, 3, METAL2, [cx + bw * 0.2, top, cx + bw * 0.2, top - 34]); E(c, 3, 3, K().red, cx + bw * 0.2, top - 36, { shadow: 0, edge: 0 }); }
      for (let ry = 0; ry < Math.floor((bh - 26) / 22); ry++) for (let cx2 = 0; cx2 < Math.floor((bw - 8) / 18); cx2++) if (r() < 0.3) R(c, 8, 11, r() < 0.8 ? K().warm : 0xbfe6ff, x + 12 + cx2 * 18, top + 18 + ry * 22, { shadow: 0, edge: 0, jitter: 0.3 });
      x += bw + 4 + r() * 6;
    }
    return c;
  };
  F.props.watertank = () => {
    const c = new PIXI.Container(), W = 0x8a5a3b;
    [-1, 1].forEach((s) => { R(c, 12, 130, METAL, s * 56, 100, { jitter: 0.8, shadow: 0.7 }).rotation = s * 0.05; });
    line(c, 5, METAL, [-56, 160, 56, 60]); line(c, 5, METAL, [56, 160, -56, 60]); R(c, 150, 10, METAL, 0, 62, { jitter: 0.6, shadow: 0.6 });
    G(c, [-70, -80, 70, -80, 76, 62, -76, 62], W, 0, 0, { jitter: 1.4, sub: 2, shadow: 1.2 });
    [-48, -24, 0, 24, 48].forEach((x) => line(c, 2, shade(W, 0.35), [x, -78, x * 1.05, 60], 0.6)); [-50, 6, 50].forEach((y) => R(c, 156, 8, METAL, 0, y, { jitter: 0.6, shadow: 0.5 }));
    G(c, [-84, -80, 0, -142, 84, -80], shade(W, 0.3), 0, 0, { jitter: 1.4, sub: 1, shadow: 1 }); R(c, 10, 22, METAL, 0, -150, { shadow: 0.5 });
    line(c, 4, 0x9aa3c0, [80, 62, 80, -70], 0.9); [-50, -30, -10, 10, 30, 50].forEach((y) => line(c, 3, 0x9aa3c0, [74, y, 90, y], 0.9));
    return c;
  };
  F.props.antenna = () => {
    const c = new PIXI.Container();
    [-1, 1].forEach((s) => line(c, 2, 0x9aa3c0, [0, -100, s * 90, 150], 0.6)); R(c, 9, 300, 0x9aa3c0, 0, 0, { jitter: 0.8, shadow: 0.9 });
    [[-120, 100], [-92, 74], [-66, 56], [-42, 40], [-20, 26]].forEach(([y, w]) => R(c, w, 6, 0xc9d0ea, 0, y, { jitter: 0.6, shadow: 0.6 }));
    R(c, 44, 20, METAL, 0, 142, { jitter: 0.8, shadow: 0.8 });
    const g = F.sprite(F.tex.glow, 0, -160, { tint: K().red, add: true, scale: 0.9, alpha: 0.7 }); g.qaFade = g.qaOver = true; c.addChild(g); E(c, 6, 6, K().red, 0, -160, { shadow: 0, edge: 0 });
    return c;
  };
  F.props.fireescape = () => {
    const c = new PIXI.Container();
    R(c, 230, 12, METAL, 0, 70, { jitter: 0.8, shadow: 1 }); R(c, 230, 6, METAL2, 0, 78, { shadow: 0, edge: 0 });
    for (let i = 0; i <= 5; i++) R(c, 8, 70, METAL, -110 + i * 44, 32, { jitter: 0.6, shadow: 0.5 }); R(c, 236, 8, METAL2, 0, -2, { jitter: 0.6, shadow: 0.7 });
    [-1, 1].forEach((s) => R(c, 8, 170, METAL2, s * 70 + 60, -40, { jitter: 0.6, shadow: 0.6 }));
    for (let y = 40; y > -120; y -= 22) R(c, 148, 6, METAL2, 60, y - 40, { jitter: 0.5, shadow: 0.3, edge: 0.5 });
    G(c, [-110, 70, -110, 94, -20, 140, -20, 118], METAL, 0, 0, { jitter: 0.8, shadow: 0.7 }); for (let i = 0; i < 4; i++) R(c, 22, 5, METAL2, -96 + i * 24, 96 + i * 12, { shadow: 0, jitter: 0.4 });
    return c;
  };
  F.props.ledge = (o) => {
    const c = new PIXI.Container(), w = o.W * 0.96, B = 0x4a4f7a;
    R(c, w, 56, B, 0, 0, { jitter: 1.4, sub: 4, shadow: 1.2 }); R(c, w + 16, 16, 0x7078ac, 0, -34, { jitter: 1.2, sub: 4, shadow: 1 });
    for (let x = -w / 2 + 50; x < w / 2; x += 78) { line(c, 2, 0x000000, [x, -26, x, 26], 0.18); line(c, 2, 0x000000, [x + 39, -26, x + 39, 0], 0.18); }
    line(c, 2, 0x000000, [-w / 2, 0, w / 2, 0], 0.18);
    return c;
  };
  F.props.tar = () => {
    const c = new PIXI.Container();
    [[-120, 6, 70, 22], [20, -4, 96, 28], [150, 8, 56, 18]].forEach(([x, y, rx, ry]) => { G(c, F.ngon(rx, ry, 18, 0.16), 0x14141c, x, y, { jitter: 1, shadow: 0.5 }); E(c, rx * 0.4, ry * 0.22, 0x3c3c58, x - rx * 0.2, y - ry * 0.3, { shadow: 0, edge: 0 }); });
    return c;
  };
})();
