/* Spice Pantry props: shelves of jars, chilli sacks, a saffron tin. */
(function () {
  const { R, E, G, line, shade } = F.pp, K = () => F.pal;
  const JAR = [0xd63a26, 0xf2b01e, 0x2aa7a0, 0xf6eedb, 0x8a5a2b, 0x7a9a3a];
  F.props.shelfjars = () => {
    const c = new PIXI.Container(), I = K().ink; let k = 0;
    [-1, 1].forEach((s) => R(c, 14, 340, 0x4a2c1b, s * 210, 0, { jitter: 1, shadow: 1 }));
    for (let r = 0; r < 3; r++) {
      const y = -110 + r * 112; R(c, 440, 14, 0x6b4128, 0, y + 46, { jitter: 1, shadow: 1 });
      for (let i = 0; i < 6; i++) {
        const x = -170 + i * 68 + (r % 2) * 8, h = 46 + ((i * 7 + r * 5) % 4) * 8, col = JAR[k++ % 6];
        R(c, 44, h, col, x, y + 40 - h / 2, { jitter: 1, sub: 1, shadow: 0.6 }); R(c, 48, 8, I, x, y + 40 - h - 2, { shadow: 0.3, jitter: 0.5 });
        R(c, 30, 16, K().paper, x, y + 40 - h / 2, { shadow: 0, jitter: 0.5, edge: 0 }); line(c, 2, I, [x - 10, y + 40 - h / 2, x + 10, y + 40 - h / 2], 0.5);
      }
    }
    return c;
  };
  F.props.chillisacks = () => {
    const c = new PIXI.Container(), I = K().ink;
    [[-130, 10, 1], [0, 0, 1.12], [135, 12, 0.95]].forEach(([x, y, s]) => {
      const sack = new PIXI.Container(); sack.position.set(x, y); sack.scale.set(s); c.addChild(sack);
      G(sack, [-62, 80, -70, 0, -46, -44, 46, -44, 70, 0, 62, 80], 0xb9915a, 0, 0, { jitter: 2, sub: 3, shadow: 1.2 });
      E(sack, 52, 16, 0xc9a56a, 0, -46, { shadow: 0.3 }); E(sack, 44, 12, K().red, 0, -50, { shadow: 0, edge: 0 });
      [[-18, -56], [10, -60], [26, -54], [-34, -52]].forEach(([cx, cy]) => E(sack, 8, 3.5, shade(K().red, 0.2), cx, cy, { shadow: 0, edge: 0 }));
      line(sack, 2, I, [-40, 20, 40, 20], 0.35); line(sack, 2, I, [-44, 44, 44, 44], 0.35);
      const t = F.txt("MIRCH", 22, I, { ls: 2 }); t.anchor.set(0.5); t.alpha = 0.7; t.position.set(0, 4); sack.addChild(t); t.qaFade = true;
    });
    return c;
  };
  /* exhibit art: the saffron tin, knocked over, spilling dyed corn silk */
  F.props.tin = () => {
    const c = new PIXI.Container(), I = K().ink;
    G(c, [-60, 42, -30, 24, 40, 30, 70, 44, 20, 54], 0xe8c04a, 0, 8, { jitter: 1.4, sub: 1, shadow: 0.6 });
    [[-30, 40], [10, 44], [40, 40], [-4, 36]].forEach(([x, y]) => { R(c, 18, 4, K().red, x, y + 8, { shadow: 0, edge: 0 }).rotation = x * 0.03; });
    const tin = new PIXI.Container(); tin.position.set(-10, -14); tin.rotation = -0.5; c.addChild(tin);
    R(tin, 70, 60, K().red, 0, 0, { jitter: 1.2, sub: 1, shadow: 1 }); R(tin, 78, 12, 0xb52b1b, 0, -34, { shadow: 0.5 }); R(tin, 46, 26, K().paper, 0, 4, { shadow: 0, edge: 0 });
    const t = F.txt("KESAR", 17, I, { ls: 1 }); t.anchor.set(0.5); t.position.set(0, 4); t.qaTiny = true; /* the label printed on the tin */ tin.addChild(t);
    return c;
  };
})();
