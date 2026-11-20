/* The victim, face down in the pot: a comic paper silhouette (white coat, askew hat, hanging arms). Not gory: no face, no colour of blood. */
(function () {
  const { R, E, G, line } = F.pp, K = () => F.pal;
  F.props.victim = () => {
    const c = new PIXI.Container(), v = STAGE.victim, coat = v.outfit;
    G(c, [-80, -10, -46, -64, 46, -64, 80, -10, 92, 92, -92, 92], coat, 0, 0, { jitter: 1.6, sub: 2, shadow: 1.2 });
    line(c, 3, 0x9aa7a3, [0, -50, 0, 80], 0.8); [-1, 1].forEach((s) => line(c, 3, 0x9aa7a3, [s * 40, -40, s * 52, 70], 0.5));
    line(c, 4, K().ink, [-30, 46, 0, 40, 30, 46], 0.9); E(c, 7, 7, K().ink, -34, 52, { shadow: 0, edge: 0 }); E(c, 7, 7, K().ink, 34, 52, { shadow: 0, edge: 0 });
    [-1, 1].forEach((s) => { G(c, [s * 80, -20, s * 118, 40, s * 104, 120, s * 78, 108, s * 70, 10], coat, 0, 0, { jitter: 1.2, shadow: 0.9 }); E(c, 13, 16, v.skin, s * 96, 128, { shadow: 0.6 }); });
    [[-48, -92, 30, 26], [-84, -80, 26, 22], [-14, -100, 32, 28]].forEach(([x, y, rx, ry]) => E(c, rx, ry, v.hat, x, y, { shadow: 0.8 })); R(c, 70, 20, v.hat, -52, -72, { shadow: 0.8 }).rotation = -0.5;
    E(c, 100, 26, 0x6e787e, 0, -52, { shadow: 1 }); G(c, [-96, -52, 96, -52, 84, 12, -84, 12], 0x8a949a, 0, 0, { jitter: 1.4, sub: 2, shadow: 1 }); E(c, 98, 22, 0x6e787e, 0, -52, { shadow: 0 });
    E(c, 80, 14, 0xf0c04a, 0, -50, { shadow: 0, edge: 0 }); G(c, [-60, -46, -30, -66, 10, -70, 50, -60, 70, -46], 0xf3d36b, 0, 0, { jitter: 2, shadow: 0.4 });
    [-1, 1].forEach((s) => G(c, [s * 84, -40, s * 118, -48, s * 112, -30], v.moustache, 0, 0, { jitter: 0.8, shadow: 0.5 }));
    return c;
  };
})();
