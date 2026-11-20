/* Walk-in freezer props: frost, hanging racks, the freezer door, the dish-pit corner and sink, plus two studio exhibits (note, whites). */
(function () {
  const { R, E, G, line } = F.pp, K = () => F.pal;
  F.props.frost = (o) => {
    const c = new PIXI.Container();
    for (let i = -3; i <= 3; i++) R(c, 8, o.H * 0.7, 0x7aaab9, i * (o.W / 7.5), 0, { jitter: 1, shadow: 0, edge: 0, alpha: 0.5 });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
      const pts = [0, 0, 70, 6, 120, 30, 70, 40, 100, 80, 40, 56, 30, 110, 10, 50];
      const g = F.polyP(pts.map((v, i) => (i % 2 ? v * sy : v * sx)), 0xeef8fb, { jitter: 2, sub: 1, shadow: 0, edge: 0, alpha: 0.85 }); g.position.set(sx * o.W * 0.5, sy * o.H * 0.28); c.addChild(g);
    });
    return c;
  };
  F.props.hangracks = (o) => {
    const c = new PIXI.Container();
    R(c, o.W * 0.7, 10, 0x6e787e, 0, 0, { jitter: 1, shadow: 1 });
    for (let i = 0; i < 6; i++) {
      const x = ((i + 0.5) / 6 - 0.5) * o.W * 0.64, len = 70 + (i * 37) % 60; line(c, 3, 0x6e787e, [x, 4, x, len]);
      if (i % 2) { E(c, 22, 22, 0x9aa7a3, x, len + 14, { shadow: 0.8 }); R(c, 8, 28, 0x34464d, x, len + 44, { shadow: 0.5 }); } else G(c, [x - 20, len, x + 20, len, x + 26, len + 70, x - 26, len + 70], 0xd98a8a, 0, 0, { jitter: 1.4, shadow: 0.8 });
    }
    return c;
  };
  F.props.freezerdoor = () => {
    const c = new PIXI.Container();
    R(c, 220, 400, 0x9aa7a3, 0, 0, { jitter: 1.6, sub: 3, shadow: 1.5 }); R(c, 180, 360, 0xb8c4c4, 0, 0, { shadow: 0, jitter: 1 });
    R(c, 70, 90, 0x7aaab9, 0, -90, { shadow: 0, jitter: 0.8 }); R(c, 14, 100, 0x2a3a40, 76, 20, { shadow: 0.8 });
    for (let i = 0; i < 5; i++) R(c, 160, 5, 0xeef8fb, 0, 70 + i * 24, { shadow: 0, edge: 0, alpha: 0.5 });
    return c;
  };
  /* the dish-pit corner (scenery) and the sink (exhibit art): Bob's pin soaks under set dough */
  F.props.dishpit = () => {
    const c = new PIXI.Container();
    R(c, 300, 20, 0x9aa7a3, 0, -60, { jitter: 1.2, shadow: 1 }); R(c, 280, 110, 0x6e787e, 0, 0, { jitter: 1.2, sub: 2, shadow: 1 });
    [-60, 60].forEach((x) => R(c, 110, 70, 0x34464d, x, -10, { shadow: 0, jitter: 0.8 }));
    for (let i = 0; i < 5; i++) E(c, 40, 8, K().paper, 100, -88 - i * 9, { shadow: 0.4 });
    return c;
  };
  F.props.sink = () => {
    const c = new PIXI.Container(), I = K().ink;
    R(c, 170, 22, 0xb8c4c4, 0, -40, { jitter: 1, shadow: 1 }); R(c, 156, 78, 0x6e787e, 0, 4, { jitter: 1.2, sub: 2, shadow: 1.1 });
    R(c, 126, 46, 0x2a3a40, 0, -4, { shadow: 0, jitter: 0.8 }); E(c, 54, 10, 0xe8dcc0, 0, -14, { shadow: 0, edge: 0 }); /* set dough */
    R(c, 90, 15, 0xb67a3e, -6, -22, { shadow: 0.6, jitter: 0.8 }).rotation = -0.18; R(c, 30, 15, 0x8a5a2b, 62, -36, { shadow: 0.6, jitter: 0.8 }).rotation = -0.6; /* the pin's handle */
    line(c, 4, 0xb8c4c4, [-62, -52, -62, -78, -34, -82]); E(c, 5, 5, I, -62, -50, { shadow: 0, edge: 0 });
    return c;
  };
  F.props.medicnote = () => {
    const c = new PIXI.Container();
    R(c, 78, 100, K().paper, 0, 0, { jitter: 1.4, sub: 2, shadow: 1.1 }).rotation = 0.06;
    R(c, 12, 34, K().red, -20, -26, { shadow: 0, edge: 0 }); R(c, 34, 12, K().red, -20, -26, { shadow: 0, edge: 0 });
    [4, 18, 32, 46].forEach((y, i) => line(c, 3, K().ink, [-30, y, 28 - i * 4, y], 0.55));
    return c;
  };
  F.props.whites = () => {
    const c = new PIXI.Container();
    G(c, [-100, -30, -56, -52, -20, -56, 0, -40, 20, -56, 56, -52, 100, -30, 120, 24, 74, 34, 64, 4, 56, 66, -56, 66, -64, 4, -74, 34, -120, 24], 0xfbf7ec, 0, 0, { jitter: 1.6, sub: 1, shadow: 1.1 });
    line(c, 3, 0x9aa7a3, [0, -40, 0, 66], 0.8); [-14, 12, 38].forEach((y) => E(c, 5, 5, 0x9aa7a3, 12, y, { shadow: 0, edge: 0 }));
    G(c, [-40, -34, 0, -20, 40, -34, 30, 22, -30, 22], K().red, 0, 12, { jitter: 3, sub: 1, shadow: 0, edge: 0, alpha: 0.55 });
    [[-60, -40], [-50, -50], [-40, -40]].forEach(([x, y]) => E(c, 6, 14, 0xe29a00, x, y, { shadow: 0, edge: 0 }));
    return c;
  };
})();
