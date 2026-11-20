/* The three things in reach of everyone: a cleaver, a rolling pin and a pressure cooker (cut paper), and the prep counter they lie on.
   Difficulty rule: nothing here says which one is the weapon. F.reach() puts every one of them on the same mat, in the same
   size box, with the same shadow and the same drop; only the drawing inside differs. The audit compares them as a "tell" group. */
(function () {
  const { R, E, G, line, shade } = F.pp, K = () => F.pal;
  const STEEL = 0xaeb8b4, STEEL2 = 0x7d8a86, WOOD = 0xc98a4b, WOOD2 = 0x8a5a2b, DARK = 0x23333a;

  F.props.cleaver = () => {
    const c = new PIXI.Container(), s = new PIXI.Container(); s.rotation = -0.5; c.addChild(s);
    G(s, [-26, -34, 78, -34, 82, 30, -26, 30], STEEL, 0, 0, { jitter: 1.4, sub: 2, shadow: 1 });
    R(s, 104, 7, STEEL2, 28, -31, { shadow: 0, jitter: 0.5 }); R(s, 104, 6, STEEL2, 28, 27, { shadow: 0, jitter: 0.5 });
    E(s, 7, 7, DARK, 62, -8, { shadow: 0, edge: 0 });
    R(s, 70, 24, WOOD2, -62, -2, { jitter: 1.2, sub: 1, shadow: 0.8 }); [-78, -58].forEach((x) => E(s, 3.5, 3.5, STEEL, x, -2, { shadow: 0, edge: 0 }));
    return c;
  };
  F.props.rollingpin = () => {
    const c = new PIXI.Container(), s = new PIXI.Container(); s.rotation = 0.42; c.addChild(s);
    [-1, 1].forEach((d) => R(s, 44, 16, WOOD2, d * 82, 0, { jitter: 1, sub: 1, shadow: 0.6 }));
    R(s, 130, 36, WOOD, 0, 0, { jitter: 1.2, sub: 3, shadow: 1 });
    [-1, 1].forEach((d) => R(s, 7, 36, WOOD2, d * 48, 0, { shadow: 0, edge: 0 }));
    line(s, 2, WOOD2, [-40, -8, 40, -8], 0.55); line(s, 2, WOOD2, [-34, 8, 36, 8], 0.55);
    return c;
  };
  F.props.pressurecooker = () => {
    const c = new PIXI.Container();
    [-1, 1].forEach((d) => R(c, 34, 12, DARK, d * 70, 8, { jitter: 0.8, shadow: 0.6 }));
    G(c, [-52, -4, 52, -4, 46, 52, -46, 52], 0x8a949a, 0, 0, { jitter: 1.4, sub: 2, shadow: 1 });
    E(c, 58, 14, STEEL, 0, -6, { shadow: 0.6 }); E(c, 44, 8, STEEL2, 0, -12, { shadow: 0, edge: 0 });
    R(c, 44, 10, DARK, 0, -26, { shadow: 0.5, jitter: 0.6 }); R(c, 9, 16, DARK, 0, -38, { shadow: 0.4, jitter: 0.4 });
    E(c, 9, 9, K().paper, -22, 24, { shadow: 0, edge: 0 }); E(c, 3, 3, K().red, -22, 24, { shadow: 0, edge: 0 });
    return c;
  };
  /* the prep counter the three lie on (a wide bench, steel front) */
  F.props.prepcounter = () => {
    const c = new PIXI.Container();
    R(c, 400, 18, K().paper, 0, -34, { jitter: 1.4, sub: 3, shadow: 1.2 }); R(c, 380, 62, 0x34464d, 0, 6, { jitter: 1.4, sub: 3, shadow: 1.2 });
    [-120, 0, 120].forEach((x) => { R(c, 96, 8, DARK, x, 6, { shadow: 0, jitter: 0.5 }); line(c, 3, shade(0x34464d, 0.4), [x - 30, 24, x + 30, 24], 0.5); });
    return c;
  };

  /* One of the three on its mat, fitted to a box of `size` design px (all alike). ctx names the place it is drawn in ("intro", "room",
     "file", "chooser"): every member of one ctx is a qaTell group (same mat, same children) and a size group (same footprint). */
  F.reach = (id, ctx, size = 100) => {
    const c = new PIXI.Container(), mat = F.ellP(size * 0.5, size * 0.075, 0x1b2428, { shadow: 0, edge: 0, alpha: 0.4, n: 24, jitter: 0, wob: 0 }), s = F.prop(id);
    mat.position.set(0, size * 0.52); c.addChild(mat); c.addChild(s);
    s.position.set(0, 0); const b = s.getLocalBounds(), k = Math.min((size * 1.25) / b.width, size / b.height);
    s.scale.set(k); s.pivot.set(b.x + b.width / 2, b.y + b.height / 2); s.position.set(0, 0);
    c.qaBody = mat.body; c.qaTell = c.qaTellGroup = "reach-" + ctx; c.qaTellVal = () => mat.getBounds().width; c.reachId = id; c.size = size;
    return c;
  };
})();
