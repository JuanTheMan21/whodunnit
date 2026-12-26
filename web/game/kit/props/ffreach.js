/* The three things lying around in the Courtyard (a vada pav in its paper, a catnip pouch, a laser pointer) and the crate they lie on.
   Same rule as the kitchen set: nothing here says which one started it. F.reach() puts each on the same mat in the same box. */
(function () {
  const { R, E, G, line, shade } = F.pp, K = () => F.pal;
  const KRAFT = 0xc9a56a, DARK = 0x23284a;

  F.props.vadapav = () => {
    const c = new PIXI.Container(), BUN = 0xd9a066;
    G(c, [-54, -4, -30, -34, 40, -40, 56, -2, 50, 44, -50, 48], K().paper, 0, 4, { jitter: 1.4, sub: 2, shadow: 1 }); /* the paper it comes in */
    line(c, 2, shade(K().paper, 0.2), [-40, 30, 36, 34], 0.5); R(c, 60, 8, K().red, 0, 40, { shadow: 0, edge: 0, jitter: 0.5 });
    E(c, 40, 20, shade(BUN, 0.15), 0, 14, { shadow: 0.6 }); /* the bottom of the bun */
    E(c, 30, 16, 0xe8b030, 0, 2, { shadow: 0.5 }); [[-12, -2], [8, 6], [14, -4], [-4, 8]].forEach(([x, y]) => E(c, 3, 2, 0xb8801c, x, y, { shadow: 0, edge: 0 })); /* the fried potato patty */
    G(c, [-40, -2, -34, -22, -8, -34, 22, -34, 40, -20, 44, -2, 20, -10, -10, -10], BUN, 0, 0, { jitter: 1, sub: 2, shadow: 0.8 }); /* the top of the bun */
    [[-14, -24], [4, -28], [20, -22]].forEach(([x, y]) => E(c, 2.5, 1.6, 0xf3e6c4, x, y, { shadow: 0, edge: 0 }));
    G(c, [-4, 10, 38, -6, 52, -14, 54, -8, 40, 6, 0, 16], 0x2f9a3a, 0, 0, { jitter: 0.6, shadow: 0.5 }); /* a green chilli */
    return c;
  };
  F.props.catnip = () => {
    const c = new PIXI.Container(), GR = 0x4fae5a;
    G(c, [-46, -50, 46, -50, 52, 56, -52, 56], GR, 0, 0, { jitter: 1.6, sub: 2, shadow: 1 }); G(c, [-48, -50, -36, -62, -22, -50, -8, -62, 6, -50, 20, -62, 34, -50, 48, -62, 48, -44, -48, -44], shade(GR, 0.2), 0, 0, { jitter: 0.8, shadow: 0.6 });
    E(c, 24, 22, K().paper, 0, 4, { shadow: 0.4 }); [-1, 1].forEach((s) => { G(c, [0, 0, 10, -2, 4, -16], K().paper, s * 14, -12, { jitter: 0.5, shadow: 0.3 }).scale.x = s; E(c, 3, 3, K().ink, s * 8, 2, { shadow: 0, edge: 0 }); });
    G(c, [-3, 12, 0, 8, 3, 12], 0xe8879a, 0, 0, { jitter: 0.3, shadow: 0, edge: 0 }); [[-30, 36], [26, 34], [4, 42]].forEach(([x, y], i) => G(c, [0, 0, 8, -10, 16, 0, 8, 6], 0x2f7f3a, x, y, { jitter: 0.6, shadow: 0.2, edge: 0 }).rotation = i);
    return c;
  };
  F.props.laser = () => {
    const c = new PIXI.Container(), s = new PIXI.Container(); s.rotation = -0.45; c.addChild(s);
    R(s, 150, 28, DARK, 0, 0, { jitter: 0.8, sub: 2, shadow: 1 }); R(s, 100, 5, 0x6a72a8, -6, -8, { shadow: 0, edge: 0 }); R(s, 12, 30, 0xc9d0ea, 74, 0, { shadow: 0, jitter: 0.4 });
    R(s, 8, 36, K().red, 84, 0, { shadow: 0.4, jitter: 0.4 }); E(s, 8, 8, K().red, -30, 0, { shadow: 0.4, edge: 0 }); R(s, 6, 20, 0xc9d0ea, -66, -18, { shadow: 0.4, jitter: 0.4 });
    line(s, 3, K().red, [92, 0, 150, 0], 0.7); E(s, 6, 6, K().red, 158, 0, { shadow: 0, edge: 0 });
    return c;
  };
  /* the crate the three lie on (a wide low wooden bench, the same footprint as a counter) */
  F.props.reachcrate = () => {
    const c = new PIXI.Container();
    R(c, 400, 18, 0xc98a4b, 0, -34, { jitter: 1.4, sub: 3, shadow: 1.2 }); R(c, 380, 62, 0x6b4128, 0, 6, { jitter: 1.4, sub: 3, shadow: 1.2 });
    [-120, 0, 120].forEach((x) => { R(c, 96, 8, 0x3a2416, x, 6, { shadow: 0, jitter: 0.5 }); line(c, 3, shade(0x6b4128, 0.4), [x - 30, 24, x + 30, 24], 0.5); });
    [-150, 150].forEach((x) => R(c, 10, 62, 0x4a2c1b, x, 6, { shadow: 0, edge: 0 }));
    return c;
  };
})();
