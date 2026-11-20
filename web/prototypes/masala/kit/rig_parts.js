/* Rig parts: hair styles, headwear, face features, coats. All cut paper, all driven by the rig params in STAGE.rigs. */
(function () {
  const P = (pts, col, o) => F.polyP(pts, col, { shadow: 0, jitter: 1.1, ...o });
  const arc = (rx, ry, n = 10) => { const p = []; for (let i = 0; i <= n; i++) { const a = Math.PI + (i / n) * Math.PI; p.push(Math.cos(a) * rx, Math.sin(a) * ry); } return p; };
  const R = F.rigParts = {};

  R.hair = (head, c, rd) => {
    const col = c.hair.color, k = rd;
    if (c.hair.style === "short") head.addChild(P([...arc(66 * k, 80, 10), 66 * k, -14, 54 * k, -34, 22, -46, -20, -48, -52 * k, -34, -66 * k, -14], col, { shadow: 0.4 }));
    if (c.hair.style === "bun") head.addChild(P([...arc(67 * k, 80, 10), 66 * k, -8, 52 * k, -28, 20, -46, -20, -48, -52 * k, -28, -66 * k, -8], col, { shadow: 0.4 }));
  };

  R.headwear = (head, c, rd) => {
    const h = c.head; if (!h) return;
    const col = h.color, k = rd, line = (w, a, pts) => { const g = new PIXI.Graphics(); g.lineStyle(w, F.pal.ink, a, 0.5); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); head.addChild(g); return g; };
    if (h.id === "toque") {
      [[-38, -68, 30, 26], [38, -68, 30, 26], [0, -84, 38, 28]].forEach(([x, y, rx, ry]) => head.addChild(Object.assign(F.ellP(rx, ry, col, { shadow: 0.7, n: 24 }), { x, y })));
      head.addChild(Object.assign(F.rectP(124 * k, 24, col, { shadow: 0.9, jitter: 0.8 }), { y: -48 }));
      [-30, 0, 30].forEach((x) => line(3, 0.2, [x, -52, x, -40]));
    }
    if (h.id === "chefhat") {
      [[-46, -82, 42, 34], [46, -82, 42, 34], [0, -100, 52, 40]].forEach(([x, y, rx, ry]) => head.addChild(Object.assign(F.ellP(rx, ry, col, { shadow: 0.7, n: 24 }), { x, y })));
      head.addChild(Object.assign(F.rectP(130 * k, 26, col, { shadow: 0.9, jitter: 0.8 }), { y: -52 })); [-34, 0, 34].forEach((x) => line(3, 0.2, [x, -56, x, -42]));
    }
    if (h.id === "bandana") {
      head.addChild(P([...arc(66 * k, 80, 10), 66 * k, -18, 50 * k, -28, 0, -34, -50 * k, -28, -66 * k, -18], col, { shadow: 0.5 }));
      head.addChild(P([62 * k, -40, 98 * k, -52, 86 * k, -30, 100 * k, -16, 62 * k, -22], col, { shadow: 0.6, jitter: 0.8 }));
      [[-34, -50], [-8, -56], [18, -52], [44, -46], [-48, -38], [0, -42]].forEach(([x, y]) => head.addChild(Object.assign(F.ellP(3.4, 3.4, F.pal.paper, { shadow: 0, edge: 0, n: 8 }), { x, y })));
    }
    if (h.id === "cap") {
      head.addChild(P([...arc(68 * k, 82, 10), 68 * k, -22, 0, -34, -68 * k, -22], col, { shadow: 0.7 }));
      head.addChild(P([-70 * k, -26, 70 * k, -26, 96 * k, -14, 80 * k, -6, -70 * k, -14], h.color2 || F.pal.paper, { shadow: 0.8, jitter: 0.8 }));
      head.addChild(Object.assign(F.ellP(6, 6, h.color2 || F.pal.paper, { shadow: 0.3, n: 10 }), { y: -80 }));
    }
  };

  R.features = (head, c, rd) => {
    const f = c.features || [], I = F.pal.ink;
    if (f.includes("stubble")) {
      const g = new PIXI.Graphics(); g.beginFill(I, 0.34);
      for (let i = 0; i < 70; i++) { const a = F.rand(0.15, 0.85) * Math.PI, r = F.rand(0.55, 0.93); const x = Math.cos(a) * 60 * rd * r, y = 6 + Math.sin(a) * 68 * r; if (y > 24) g.drawCircle(x, y, F.rand(1, 2.2)); }
      g.endFill(); head.addChild(g);
    }
    if (f.includes("smudge")) { [[40, 20, 11, 6, 0.4], [50, 28, 7, 4, -0.3], [34, 30, 5, 3, 0.2]].forEach(([x, y, rx, ry, r]) => head.addChild(Object.assign(F.ellP(rx, ry, 0xffffff, { shadow: 0, edge: 0, n: 14 }), { x, y, rotation: r }))); }
    if (f.includes("bags")) { [-1, 1].forEach((s) => { const g = new PIXI.Graphics(); g.lineStyle(4, I, 0.25, 0.5); g.moveTo(s * 40, 6); g.quadraticCurveTo(s * 26, 14, s * 12, 6); head.addChild(g); }); }
  };
  /* drawn after the mouth so it sits over the lip */
  R.lip = (head, c) => {
    const f = c.features || [], col = c.hair.color;
    if (f.includes("moustache")) head.addChild(P([-44, 28, -22, 20, 0, 27, 22, 20, 44, 28, 30, 42, 0, 33, -30, 42], c.moustacheCol || col, { shadow: 0.5, jitter: 0.8 }));
    if (f.includes("moustachebig")) head.addChild(P([-58, 24, -30, 16, 0, 26, 30, 16, 58, 24, 50, 46, 20, 36, 0, 40, -20, 36, -50, 46], c.moustacheCol, { shadow: 0.6, jitter: 0.8 }));
  };
  R.acc = (head, c) => {
    if (!(c.acc || []).includes("headset")) return;
    const g = new PIXI.Graphics(); g.lineStyle(6, F.pal.ink, 1, 0.5); g.moveTo(-62, -2); g.bezierCurveTo(-64, -70, 64, -70, 62, -2); head.addChild(g);
    head.addChild(Object.assign(F.ellP(13, 18, F.pal.ink, { shadow: 0.6 }), { x: -68, y: 8 }));
    const m = new PIXI.Graphics(); m.lineStyle(5, F.pal.ink, 1, 0.5); m.moveTo(-70, 20); m.bezierCurveTo(-70, 60, -44, 74, -24, 66); head.addChild(m);
    head.addChild(Object.assign(F.ellP(7, 6, F.pal.red, { shadow: 0.3, edge: 0 }), { x: -22, y: 66 }));
  };

  /* coats: over the shoulders polygon. body origin = head centre. */
  R.coat = (body, c) => {
    const W = F.pal.paper;
    if (c.coat === "chef") [130, 152, 174].forEach((y) => { body.addChild(Object.assign(F.ellP(5, 5, 0x9aa7a3, { shadow: 0.3, edge: 0 }), { x: 14, y })); body.addChild(Object.assign(F.ellP(5, 5, 0x9aa7a3, { shadow: 0.3, edge: 0 }), { x: -14, y })); });
    if (c.coat === "tee") body.addChild(P([-24, 92, 24, 92, 14, 112, 0, 118, -14, 112], F.lerpColor(c.skin, 0, 0.1), { jitter: 0.6 }));
    if (c.coat === "apron") {
      body.addChild(P([-130, 210, -122, 146, -86, 108, -30, 92, 30, 92, 86, 108, 122, 146, 130, 210], W, { shadow: 0.2, sub: 2 }));
      body.addChild(P([-46, 118, 46, 118, 54, 210, -54, 210], c.outfit, { shadow: 0.8, jitter: 0.8 }));
      [-1, 1].forEach((s) => { const g = new PIXI.Graphics(); g.lineStyle(7, c.outfit, 1, 0.5); g.moveTo(s * 40, 118); g.lineTo(s * 24, 94); body.addChild(g); });
      body.addChild(Object.assign(F.rectP(46, 30, F.lerpColor(c.outfit, 0, 0.12), { shadow: 0.3, jitter: 0.6 }), { y: 166 }));
    }
  };
})();
