/* Studio props: stage lights, TV camera, ON AIR sign, judging table, biryani pot, cooking station. */
(function () {
  const { R, E, G, line, shade } = F.pp, K = () => F.pal;
  F.props.stagelights = (o) => {
    const c = new PIXI.Container(), n = (o.lights || 5), w = o.W; c.lamps = [];
    R(c, w + 40, 12, 0x2a3a40, 0, 0, { jitter: 1, shadow: 0.8 });
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * w * 0.92, lamp = new PIXI.Container(); lamp.position.set(x, 8); c.addChild(lamp);
      const beam = G(lamp, [-16, 30, 16, 30, 70, 330, -70, 330], K().warm, 0, 0, { shadow: 0, edge: 0, jitter: 3, alpha: 0.11 }); beam.qaFade = true; beam.qaOver = "translucent light cone";
      R(lamp, 8, 16, 0x1b2428, 0, 8, { shadow: 0 });
      G(lamp, [-22, 16, 22, 16, 30, 44, -30, 44], 0x2b3a40, 0, 0, { jitter: 1, shadow: 0.8 });
      const lens = E(lamp, 22, 7, K().warm, 0, 44, { shadow: 0, edge: 0 }); lens.qaFade = true; /* a lamp is on or dimmed */ c.lamps.push({ lens, beam });
    }
    c.setOn = (i, v) => { const l = c.lamps[i]; l.lens.alpha = v ? 1 : 0.35; l.beam.alpha = v ? 1 : 0; };
    c.lamps.forEach((l, i) => c.setOn(i, true));
    return c;
  };
  F.props.onair = () => {
    const c = new PIXI.Container();
    R(c, 12, 40, 0x1b2428, -90, -34, { shadow: 0 }); R(c, 12, 40, 0x1b2428, 90, -34, { shadow: 0 });
    R(c, 230, 74, K().ink, 0, 0, { jitter: 1.6, sub: 2, shadow: 1.4 });
    c.lit = E(c, 98, 28, K().red, 0, 0, { shadow: 0, edge: 0 }); c.lit.qaFade = true;
    c.glow = F.sprite(F.tex.glow, 0, 0, { tint: K().red, add: true, scale: 3.4, alpha: 0.5 }); c.glow.qaFade = c.glow.qaOver = true; c.glow.qaOver = "translucent glow"; c.addChildAt(c.glow, 0); /* behind the sign, never over its letters */
    const t = F.txt("ON AIR", 52, K().paper, { ls: 4 }); t.anchor.set(0.5); c.addChild(t); c.text = t; t.qaFade = true;
    c.setOn = (v) => { c.lit.alpha = v ? 1 : 0.25; c.glow.alpha = v ? 0.5 : 0; t.alpha = v ? 1 : 0.55; };
    return c;
  };
  F.props.tvcam = () => {
    const c = new PIXI.Container(), I = K().ink;
    [[-60, 110, -0.28], [0, 118, 0], [60, 110, 0.28]].forEach(([x, y, r]) => { R(c, 10, 160, 0x2a3a40, x * 0.6, y * 0.6 + 40, { jitter: 0.8, shadow: 0.7 }).rotation = r; });
    R(c, 20, 40, I, 0, 20, { shadow: 0.6 });
    R(c, 150, 92, 0x34464d, -10, -44, { jitter: 1.4, sub: 2, shadow: 1.2 });
    R(c, 60, 56, I, 76, -44, { jitter: 1, shadow: 0.8 }); E(c, 20, 26, 0x24323a, 106, -44, { shadow: 0 }); E(c, 9, 12, 0x6fb7c9, 108, -44, { shadow: 0, edge: 0 });
    R(c, 70, 26, I, -40, -100, { shadow: 0.6 }); E(c, 6, 6, K().red, 50, -80, { shadow: 0, edge: 0 });
    return c;
  };
  F.props.judgetable = () => {
    const c = new PIXI.Container();
    R(c, 520, 20, K().paper, 0, -64, { jitter: 1.6, sub: 3, shadow: 1.2 });
    R(c, 490, 110, K().lamp, 0, 4, { jitter: 1.8, sub: 3, shadow: 1.2 });
    G(c, [-244, -54, 244, -54, 232, -30, -232, -30], shade(K().lamp, 0.15), 0, 0, { shadow: 0, edge: 0 });
    [-150, 0, 150].forEach((x) => { R(c, 100, 32, K().paper, x, 22, { jitter: 1, shadow: 0.5 }); line(c, 3, K().ink, [x - 34, 22, x + 34, 22], 0.6); });
    return c;
  };
  F.props.biryani = () => {
    const c = new PIXI.Container(), I = K().ink;
    E(c, 96, 22, 0x1b2428, 0, 40, { shadow: 0.5 });
    G(c, [-96, -10, 96, -10, 84, 52, -84, 52], 0x8a949a, 0, 0, { jitter: 1.4, sub: 2, shadow: 1.2 });
    E(c, 98, 22, 0x6e787e, 0, -10, { shadow: 0 });
    E(c, 82, 16, 0xf0c04a, 0, -14, { shadow: 0, edge: 0 });
    G(c, [-70, -14, -40, -42, 0, -52, 44, -40, 72, -14], 0xf3d36b, 0, 0, { jitter: 2, sub: 2, shadow: 0.4 });
    [[-30, -30], [14, -38], [38, -20], [-8, -22]].forEach(([x, y]) => E(c, 7, 4, K().red, x, y, { shadow: 0, edge: 0 }));
    [-12, 10].forEach((x, i) => { line(c, 3, K().paper, [x - 8, -56, x + 6, -76 - i * 8, x - 6, -96 - i * 8], 0.5).qaFade = true; });
    R(c, 12, 70, I, 70, -50, { shadow: 0.5 }).rotation = 0.4;
    return c;
  };
  F.props.cookstation = () => {
    const c = new PIXI.Container(), I = K().ink;
    R(c, 330, 150, 0x34464d, 0, 36, { jitter: 1.6, sub: 3, shadow: 1.4 });
    R(c, 346, 22, 0x9aa7a3, 0, -42, { jitter: 1.2, shadow: 1 });
    [-80, 80].forEach((x) => { E(c, 50, 12, I, x, -58, { shadow: 0.4 }); [-26, -8, 12, 28].forEach((fx) => G(c, [fx - 6, -58, fx, -80 - Math.abs(fx) * 0.2, fx + 6, -58], K().lamp, x, 0, { shadow: 0, edge: 0, jitter: 0.5 })); });
    G(c, [-120, -64, -40, -64, -46, -86, -114, -86], 0x2a3a40, 0, 0, { shadow: 0.7, jitter: 1 }); R(c, 70, 10, I, -150, -76, { shadow: 0.5 });
    [-110, -40, 30, 100].forEach((x) => { R(c, 54, 52, 0x23333a, x, 56, { shadow: 0, jitter: 1 }); E(c, 5, 5, K().paper, x, 44, { shadow: 0, edge: 0 }); });
    for (let i = 0; i < 4; i++) { line(c, 3, 0x9aa7a3, [-130 + i * 26, -42, -130 + i * 26, -120 + (i % 2) * 14]); E(c, 9, 13, 0x9aa7a3, -130 + i * 26, -118 + (i % 2) * 14, { shadow: 0.4 }); }
    return c;
  };
})();
