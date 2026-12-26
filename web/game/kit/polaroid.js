/* Hands that show the mark, and the polaroid that holds a suspect's portrait. Everyone's mark is drawn the same way
   (STAGE.marks kind + colour); only the glove differs. Used by the hub lineup, the board and the intro. */
(function () {
  const I = () => F.pal.ink;

  /* one raised palm, about 40 x 50, origin at the wrist */
  const hand = (cfg, mark, side) => {
    const skin = cfg.skin, glove = cfg.hands && cfg.hands.glove, cuff = cfg.hands && cfg.hands.cuff, cat = cfg.species === "cat";
    const c = new PIXI.Container(), base = glove || skin, P = (pts, col, o) => F.polyP(pts, col, { shadow: 0.5, jitter: 0.5, ...o });
    if (cat) F.rigCat.paw(c, cfg);
    else {
    [[-15, -26, -0.2], [-5, -32, -0.05], [6, -32, 0.06], [16, -26, 0.2]].forEach(([x, y, r]) => c.addChild(Object.assign(F.rectP(8.5, 25, base, { shadow: 0.4, jitter: 0.4 }), { x, y, rotation: r })));
    c.addChild(Object.assign(F.rectP(10, 24, base, { shadow: 0.4, jitter: 0.4 }), { x: side * -22, y: -2, rotation: side * -0.9 }));
    c.addChild(P([-20, -18, 20, -18, 22, 12, 12, 22, -12, 22, -22, 12], base));
    if (glove) c.addChild(Object.assign(F.rectP(44, 10, F.pal.paper, { shadow: 0.5, jitter: 0.5 }), { y: 26 }));
    }
    if (cuff) c.addChild(Object.assign(F.rectP(46, 20, cuff, { shadow: 0.5, jitter: 0.5 }), { y: 30 })); /* a sleeve: it can carry the mark too */
    const m = STAGE.marks[mark];
    if (m) {
      const g = new PIXI.Graphics(); c.addChild(g); c.mark = g;
      if (m.kind === "stain") {
        [[-9, -6, 8, 6], [8, -14, 6, 8], [2, 8, 9, 5], [-16, -24, 4, 7], [13, -28, 4, 6]].forEach(([x, y, rx, ry]) => { g.lineStyle(1.6, I(), 0.55); g.beginFill(m.color, 0.96); g.drawEllipse(x, y, rx, ry); g.endFill(); });
      } else {
        g.lineStyle(0); g.beginFill(m.color, 0.95);
        for (let i = 0; i < 26; i++) g.drawCircle(F.rand(-18, 18), F.rand(-34, 18), F.rand(1.2, 3.2));
        if (cuff) for (let i = 0; i < 16; i++) g.drawCircle(F.rand(-21, 21), F.rand(22, 40), F.rand(1.2, 2.8));
        g.endFill(); g.lineStyle(1.4, I(), 0.4); g.beginFill(m.color, 0.95); g.drawEllipse(-6, -4, 8, 6); g.drawEllipse(10, -18, 5, 7); g.endFill();
      }
    }
    return c;
  };
  F.hands = (id, k = 1) => {
    const cfg = F.rigCfg(id), mark = CASE.SUS[id] && CASE.SUS[id].mark, c = new PIXI.Container();
    [-1, 1].forEach((s) => { const h = hand(cfg, mark, s); h.position.set(s * 40 * k, 0); h.rotation = s * 0.18; h.scale.set(k); c.addChild(h); });
    c.mark = mark; return c;
  };

  /* the victim's name: the words before the first comma of the victim scene */
  F.victimName = () => CASE.scenes.victim.split(/[,:]/)[0];

  /* a polaroid: 150 x 190 design px at scale 1. o.name = false hides the name; o.hands = false hides the hands. */
  F.polaroid = (id, o = {}) => {
    const cfg = F.rigCfg(id), c = new PIXI.Container(), paper = F.rectP(150, 190, F.pal.paper, { jitter: 1.4, sub: 2, shadow: 1.2 });
    c.addChild(paper); c.isCard = true; c.qaBody = paper.body;
    c.addChild(Object.assign(F.rectP(131, 131, cfg.bg, { shadow: 0, jitter: 0.7, edge: 0 }), { y: -19 }));
    const rig = F.makeRig(id), holder = new PIXI.Container(), m = new PIXI.Graphics();
    m.beginFill(0xffffff); m.drawRect(-65.5, -84.5, 131, 131); m.endFill(); c.addChild(m); holder.mask = m;
    rig.root.scale.set(0.44); rig.root.position.set(0, -27); holder.addChild(rig.root);
    const isV = id === "victim", label = isV ? F.victimName() : CASE.SUS[id].name;
    if (o.hands !== false && !isV) { const h = F.hands(id, 0.62); h.position.set(0, 26); holder.addChild(h); c.hands = h; }
    c.addChild(holder);
    if (o.name !== false) {
      let nm = F.txt(label, 28, F.pal.ink); /* a long name takes two lines instead of shrinking to nothing */
      if (nm.width > 130) { nm.destroy(); nm = F.txt(label, 23, F.pal.ink, { wrap: 132, align: "center", lh: 22 }); }
      nm.anchor.set(0.5); nm.position.set(0, nm.height > 40 ? 71 : 70); F.fit(nm, 130); c.addChild(nm);
    }
    c.rig = rig; return c;
  };
})();
