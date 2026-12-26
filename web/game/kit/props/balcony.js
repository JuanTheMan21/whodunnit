/* Balcony props, cut paper: the glass door with its curtain, a railing, potted plants, a string of fairy lights and a cane chair. */
(function () {
  const { R, E, G, line, shade } = F.pp, K = () => F.pal;
  const LEAF = [0x2f8f5a, 0x3fae6a, 0x1f6f48];

  F.props.balconydoor = () => {
    const c = new PIXI.Container(), FR = 0xe9e0cc;
    R(c, 250, 330, FR, 0, 0, { jitter: 1.4, sub: 2, shadow: 1.2 }); R(c, 214, 296, 0xffd88a, 0, 0, { jitter: 0.8, sub: 2, shadow: 0, edge: 0.5 });
    const g = F.sprite(F.tex.glow, 0, 20, { tint: K().warm, add: true, scale: 3.2, alpha: 0.28 }); g.qaFade = g.qaOver = true; c.addChild(g);
    line(c, 5, FR, [0, -148, 0, 148]); line(c, 5, FR, [-107, -30, 107, -30]);
    G(c, [-107, -148, -10, -148, -34, 148, -107, 148], 0xd95f6e, 0, 0, { jitter: 1.4, sub: 3, shadow: 1 }); G(c, [107, -148, 40, -148, 30, 148, 107, 148], 0xc24b5c, 0, 0, { jitter: 1.4, sub: 3, shadow: 1 });
    [-80, -62, -46].forEach((x) => line(c, 3, 0x7a2a38, [x, -140, x - 8, 140], 0.25)); E(c, 10, 10, K().lamp, 0, 8, { shadow: 0.5, edge: 0 });
    return c;
  };
  F.props.balconyrail = (o) => {
    const c = new PIXI.Container(), w = o.W * 0.96, RAIL = 0x1b1d33;
    R(c, w, 12, RAIL, 0, -62, { jitter: 1, sub: 3, shadow: 1 }); R(c, w, 8, RAIL, 0, 56, { jitter: 1, sub: 3, shadow: 0.8 });
    for (let x = -w / 2 + 14; x < w / 2; x += 34) R(c, 6, 112, RAIL, x, -3, { jitter: 0.5, shadow: 0.5 });
    for (let x = -w / 2 + 120; x < w / 2; x += 360) { E(c, 9, 9, RAIL, x, -62, { shadow: 0.4, edge: 0 }); R(c, 16, 130, RAIL, x, -3, { jitter: 0.6, shadow: 0.6 }); }
    return c;
  };
  F.props.pottedplants = () => {
    const c = new PIXI.Container(), pot = (x, y, s, col) => {
      const p = new PIXI.Container(); p.position.set(x, y); p.scale.set(s); c.addChild(p);
      for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4, l = 70 + (i % 3) * 22; G(p, [-9, 0, 0, -l, 9, 0], LEAF[i % 3], 0, -34, { jitter: 1.2, shadow: 0.5 }).rotation = a; }
      G(p, [-34, -34, 34, -34, 26, 40, -26, 40], col, 0, 0, { jitter: 1.4, sub: 2, shadow: 1 }); R(p, 76, 10, shade(col, 0.2), 0, -34, { jitter: 0.8, shadow: 0.5 });
    };
    pot(-84, 20, 1, 0xd9703e); pot(0, 40, 1.25, 0x3b8ab0); pot(86, 22, 0.9, 0xe8c04a);
    [[-30, -80], [70, -56], [-100, -50]].forEach(([x, y]) => { for (let i = 0; i < 5; i++) E(c, 6, 6, i % 2 ? 0xff6f91 : 0xffd166, x + Math.cos(i * 1.3) * 12, y + Math.sin(i * 1.3) * 12, { shadow: 0, edge: 0 }); E(c, 4, 4, K().paper, x, y, { shadow: 0, edge: 0 }); });
    return c;
  };
  F.props.fairylights = (o) => {
    const c = new PIXI.Container(), w = o.W * 0.94, n = Math.round(w / 52), cols = [K().warm, 0xff8fa3, 0x8fe3ff, 0xc7f08a];
    const g = new PIXI.Graphics(); g.lineStyle(3, 0x15191c, 0.8); const y = (x) => 34 * (1 - (2 * x / w) ** 2) * -1 + 34;
    g.moveTo(-w / 2, y(-w / 2)); for (let x = -w / 2; x <= w / 2; x += 20) g.lineTo(x, y(x)); c.addChild(g);
    for (let i = 0; i <= n; i++) { const x = -w / 2 + (i / n) * w, by = y(x) + 12, col = cols[i % 4]; const h = F.sprite(F.tex.glow, x, by, { tint: col, add: true, scale: 0.55, alpha: 0.55 }); h.qaFade = h.qaOver = true; c.addChild(h); E(c, 6, 8, col, x, by, { shadow: 0.3, edge: 0 }); }
    return c;
  };
  F.props.chair = () => {
    const c = new PIXI.Container(), W = 0xb07a45, W2 = 0x7a4d28;
    [[-52, 20, 0.14], [52, 20, -0.14]].forEach(([x, y, r]) => { R(c, 10, 120, W2, x, y + 62, { jitter: 0.8, shadow: 0.8 }).rotation = r; });
    R(c, 124, 14, W, 0, 22, { jitter: 1, sub: 2, shadow: 1.2 });
    G(c, [-48, 18, -52, -112, 52, -112, 48, 18], W, 0, 0, { jitter: 1.4, sub: 2, shadow: 1 });
    G(c, [-38, 8, -40, -102, 40, -102, 38, 8], 0xe8cf9a, 0, 0, { jitter: 1, sub: 2, shadow: 0, edge: 0.5 });
    R(c, 112, 22, 0xd95f6e, 0, 6, { jitter: 1, sub: 2, shadow: 0.8 }); R(c, 100, 5, 0xf0a0ac, 0, -2, { shadow: 0, edge: 0 }); G(c, [-44, -112, 44, -112, 50, -70, -50, -70], 0x3b8ab0, 0, 0, { jitter: 1.2, sub: 2, shadow: 0.6 }); /* a cushion and a throw: it is somebody's chair */
    for (let i = -3; i <= 3; i++) line(c, 2, W2, [i * 12, -66, i * 12, -102], 0.5); for (let j = 0; j < 5; j++) line(c, 2, W2, [-40, -92 + j * 22, 40, -92 + j * 22], 0.5);
    return c;
  };
})();
