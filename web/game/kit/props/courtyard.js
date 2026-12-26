/* Courtyard props, cut paper: the streetlight (the star of the cold open: it has lamps that switch on and go out), the building's facade,
   a bench, two bins and a cat bowl. */
(function () {
  const { R, E, G, line, shade } = F.pp, K = () => F.pal;
  const IRON = 0x20233f;

  /* a double streetlight, 560 tall, origin at its middle. lamps[i] = { lens, beam } like the studio lights; setOn(i, on) */
  F.props.streetlight = () => {
    const c = new PIXI.Container(); c.lamps = [];
    G(c, [-30, 280, -14, 200, 14, 200, 30, 280], IRON, 0, 0, { jitter: 1, sub: 1, shadow: 1 }); R(c, 16, 480, IRON, 0, -40, { jitter: 0.8, shadow: 1.2 }); R(c, 28, 14, 0x4a5088, 0, 190, { jitter: 0.6, shadow: 0.5 }); R(c, 24, 10, 0x4a5088, 0, -270, { shadow: 0.5 });
    line(c, 10, IRON, [0, -278, -70, -300, -92, -272]); line(c, 10, IRON, [0, -278, 70, -300, 92, -272]);
    [-1, 1].forEach((s) => {
      const lamp = new PIXI.Container(); lamp.position.set(s * 92, -262); c.addChild(lamp);
      const beam = new PIXI.Container(); beam.qaFade = true; beam.qaOver = "translucent light cone"; lamp.addChild(beam);
      beam.addChild(G(lamp, [-18, 10, 18, 10, 90, 500, -90, 500], K().warm, 0, 0, { shadow: 0, edge: 0, jitter: 3, alpha: 0.12 }));
      beam.addChild(F.sprite(F.tex.glow, 0, 18, { tint: K().warm, add: true, scale: 2.6, alpha: 0.6 }));
      G(lamp, [-34, 0, 34, 0, 24, -22, -24, -22], 0x4a5088, 0, 0, { jitter: 0.8, shadow: 0.9 }); G(lamp, [-26, 0, 26, 0, 22, 12, -22, 12], 0x2d3166, 0, 0, { shadow: 0, jitter: 0.5 });
      const lens = E(lamp, 22, 7, K().warm, 0, 14, { shadow: 0, edge: 0 }); lens.qaFade = true; c.lamps.push({ lens, beam });
    });
    c.setOn = (i, v) => { const l = c.lamps[i]; l.lens.alpha = v ? 1 : 0.25; l.beam.alpha = v ? 1 : 0; };
    c.lamps.forEach((l, i) => c.setOn(i, true));
    return c;
  };
  F.props.facade = (o) => {
    const c = new PIXI.Container(), w = o.W + 60, h = 330, B = 0x5b3a52, r = (i) => (Math.sin(i * 91.7) + 1) / 2;
    R(c, w, h, B, 0, 0, { jitter: 1.6, sub: 4, shadow: 0, edge: 0 });
    for (let y = -h / 2 + 22; y < h / 2; y += 22) line(c, 2, 0x000000, [-w / 2, y, w / 2, y], 0.16);
    const n = Math.max(3, Math.round(w / 190));
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
      const x = -w / 2 + ((i + 0.5) / n) * w, y = -h / 2 + 70 + j * 130, lit = r(i * 3 + j) < 0.55;
      R(c, 70, 90, 0xe9e0cc, x, y, { jitter: 0.8, sub: 1, shadow: 0.8 }); R(c, 56, 76, lit ? K().warm : 0x1e2250, x, y, { shadow: 0, edge: 0.5, jitter: 0.5 });
      if (lit) { const g = F.sprite(F.tex.glow, x, y, { tint: K().warm, add: true, scale: 1.4, alpha: 0.3 }); g.qaFade = g.qaOver = true; c.addChild(g); R(c, 24, 76, 0xd95f6e, x - 16, y, { shadow: 0, edge: 0, alpha: 0.9 }); }
      line(c, 3, 0xe9e0cc, [x, y - 38, x, y + 38]); R(c, 80, 8, 0x8a8fc0, x, y + 50, { shadow: 0.5, jitter: 0.5 });
    }
    return c;
  };
  F.props.bench = () => {
    const c = new PIXI.Container(), W = 0xb9794a, W2 = 0x8a5330;
    [-1, 1].forEach((s) => { line(c, 9, IRON, [s * 128, 14, s * 134, 76]); line(c, 9, IRON, [s * 128, 14, s * 140, -64]); E(c, 10, 5, IRON, s * 134, 78, { shadow: 0, edge: 0 }); });
    [0, 1, 2].forEach((i) => R(c, 320, 20, i % 2 ? W : W2, 0, -62 + i * 24, { jitter: 1, sub: 3, shadow: 0.9 }));
    [0, 1].forEach((i) => R(c, 330, 20, i % 2 ? W2 : W, 0, 22 + i * 22, { jitter: 1, sub: 3, shadow: 1 }));
    return c;
  };
  F.props.bins = () => {
    const c = new PIXI.Container();
    [[-70, 0x2f8f6a, 1], [70, 0x3b6fb0, 0.92]].forEach(([x, col, s]) => {
      const b = new PIXI.Container(); b.position.set(x, 130 - 130 * s); b.scale.set(s); c.addChild(b);
      G(b, [-54, -50, 54, -50, 46, 130, -46, 130], col, 0, 0, { jitter: 1.4, sub: 2, shadow: 1.2 }); G(b, [-62, -78, 62, -78, 58, -50, -58, -50], shade(col, 0.25), 0, 0, { jitter: 1, sub: 1, shadow: 1 });
      R(b, 40, 8, shade(col, 0.4), 0, -64, { shadow: 0, edge: 0 }); [-18, 18].forEach((q) => line(b, 3, shade(col, 0.3), [q, -40, q * 0.9, 120], 0.5));
      E(b, 9, 9, IRON, -38, 134, { shadow: 0.4, edge: 0 }); R(b, 30, 36, K().paper, 0, 20, { shadow: 0, jitter: 0.6 }); line(b, 4, shade(col, 0.5), [-8, 20, 8, 20], 0.7);
    });
    G(c, [-16, -90, 6, -110, 26, -92, 16, -82], K().paper, -70, 0, { jitter: 1.2, shadow: 0.5 }); /* paper spilling out */
    return c;
  };
  F.props.catbowl = () => {
    const c = new PIXI.Container();
    E(c, 62, 14, 0x15191c, 0, 30, { shadow: 0.5, edge: 0, alpha: 0.4 }); G(c, [-60, -6, 60, -6, 44, 32, -44, 32], 0x6fb7c9, 0, 0, { jitter: 1, sub: 1, shadow: 1 });
    E(c, 62, 14, 0x9fd4e6, 0, -6, { shadow: 0.4 }); E(c, 50, 9, 0x4a2c1b, 0, -7, { shadow: 0, edge: 0 });
    [[-24, -9], [-6, -6], [14, -9], [28, -6], [4, -11]].forEach(([x, y]) => E(c, 5, 3, 0xc98a4b, x, y, { shadow: 0, edge: 0 }));
    E(c, 7, 5, K().paper, 0, 20, { shadow: 0, edge: 0, alpha: 0.8 }); [[-11, 12], [-4, 9], [4, 9], [11, 12]].forEach(([x, y]) => E(c, 2.6, 3.2, K().paper, x, y + 8, { shadow: 0, edge: 0, alpha: 0.8 })); /* a painted paw */
    return c;
  };
})();
