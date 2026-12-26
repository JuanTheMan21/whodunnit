/* Emran the kitten, sitting hurt in the Courtyard: cone of shame, a plaster on his head, a bandaged paw, eyes open and grumpy.
   Built from the victim rig (STAGE.victim.rig, species "cat") so he is the same cat as on the polaroid. Cartoon, not gory. */
(function () {
  const { R, E, G, line, shade } = F.pp;
  F.props.victimcat = () => {
    const c = new PIXI.Container(), cfg = F.rigCfg("victim"), fur = cfg.skin, k = cfg.cat || {}, pink = k.nose || 0xef8c9c;
    line(c, 24, fur, [60, 120, 100, 130, 134, 120, 152, 96, 154, 66, 140, 46]);
    E(c, 78, 74, fur, 0, 64, { shadow: 1, n: 34, edge: 1 });
    G(c, [-78, 60, -66, 14, -30, -6, -26, 60, -50, 120, -84, 112], k.patch || fur, 0, 0, { jitter: 0.8, shadow: 0 });
    E(c, 36, 44, k.muzzle || fur, 0, 84, { shadow: 0.2, n: 24 });
    [-1, 1].forEach((s) => E(c, 30, 15, fur, s * 56, 130, { shadow: 0.8, n: 18, edge: 1 }));
    [-1, 1].forEach((s) => {
      R(c, 28, 66, fur, s * 22, 108, { shadow: 0.6, jitter: 0.5 });
      E(c, 19, 14, fur, s * 22, 142, { shadow: 0.7, n: 16, edge: 1 });
      [-6, 6].forEach((x) => E(c, 2.8, 3.6, pink, s * 22 + x, 144, { shadow: 0, edge: 0, n: 8 }));
    });
    /* the bandage on his left forearm: three white wraps */
    [112, 122, 132].forEach((y, i) => { const w = R(c, 34, 8, 0xfaf6ec, -22, y, { shadow: 0.3, jitter: 0.3 }); w.rotation = i % 2 ? 0.05 : -0.05; });
    const rig = F.makeRig("victim"); rig.body.visible = false; rig.root.scale.set(0.86); rig.root.position.set(0, -2);
    Object.assign(rig.p, F.expr(cfg, "guarded"), { brow: 0.36, curve: -8, sweat: 1 }); rig.draw();
    c.addChild(rig.root);
    /* the plaster on his forehead */
    const pl = new PIXI.Container(), tape = 0xf2d3a0;
    [0, 1].forEach((i) => { const p = R(pl, 40, 12, tape, 0, 0, { shadow: 0.2, jitter: 0.3 }); p.rotation = i ? 0.9 : -0.1; });
    R(pl, 10, 8, shade(tape, 0.2), 0, 0, { shadow: 0, jitter: 0.2 });
    pl.position.set(-12, -58); pl.rotation = -0.3; rig.head.addChild(pl);
    c.qaBox = "victimcat"; return c;
  };
})();
