/* Rig parts: hair styles, headwear, face features, coats. All cut paper, all driven by the rig params in STAGE.rigs. */
(function () {
  const P = (pts, col, o) => F.polyP(pts, col, { shadow: 0, jitter: 1.1, ...o });
  const arc = (rx, ry, n = 10) => { const p = []; for (let i = 0; i <= n; i++) { const a = Math.PI + (i / n) * Math.PI; p.push(Math.cos(a) * rx, Math.sin(a) * ry); } return p; };
  const R = F.rigParts = {};

  R.hair = (head, c, rd) => {
    const col = c.hair.color, k = rd;
    if (c.hair.style === "short") head.addChild(P([...arc(66 * k, 80, 10), 66 * k, -14, 54 * k, -34, 22, -46, -20, -48, -52 * k, -34, -66 * k, -14], col, { shadow: 0.4 }));
    if (c.hair.style === "long") longCap(head, c, rd);
    if (c.hair.style === "bun") head.addChild(P([...arc(67 * k, 80, 10), 66 * k, -8, 52 * k, -28, 20, -46, -20, -48, -52 * k, -28, -66 * k, -8], col, { shadow: 0.4 }));
  };

  /* long hair: the cap with a centre part, and two locks that hang over the shoulders (bodyAcc, drawn behind the head) */
  const longCap = (head, c, rd) => head.addChild(P([...arc(69 * rd, 84, 10), 69 * rd, 14, 61 * rd, -14, 42 * rd, -37, 14, -50, 0, -53, -14, -50, -42 * rd, -37, -61 * rd, -14, -69 * rd, 14], c.hair.color, { shadow: 0.4 }));
  R.locks = (body, c, rd) => [-1, 1].forEach((s) => {
    body.addChild(P([s * 58 * rd, -20, s * 76 * rd, 20, s * 84 * rd, 90, s * 80 * rd, 150, s * 98 * rd, 186, s * 62 * rd, 190, s * 56 * rd, 120, s * 54 * rd, 40], c.hair.color, { shadow: 0.6, jitter: 0.8 }));
    const g = new PIXI.Graphics(); g.lineStyle(3, 0xffffff, 0.16, 0.5); g.moveTo(s * 70 * rd, 30); g.quadraticCurveTo(s * 80 * rd, 100, s * 76 * rd, 170); body.addChild(g);
  });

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
    if (f.includes("blush")) [-1, 1].forEach((s) => head.addChild(Object.assign(F.ellP(13, 8, 0xf2807f, { shadow: 0, edge: 0, alpha: 0.42 }), { x: s * 38, y: 24 })));
    if (f.includes("lashes")) [-1, 1].forEach((s) => { const g = new PIXI.Graphics(); g.lineStyle(4.5, I, 1, 0.5); g.moveTo(s * 40, -12); g.lineTo(s * 51, -22); g.moveTo(s * 41, -6); g.lineTo(s * 52, -8); head.addChild(g); });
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
    if (c.coat === "lab") { /* white lab coat over scrubs: lapels, a pocket and a pen */
      body.addChild(P([-34, 90, 34, 90, 0, 160], c.scrubs, { jitter: 0.6 }));
      [-1, 1].forEach((s) => body.addChild(P([s * 36, 88, s * 10, 94, s * 4, 156, s * 50, 130], F.lerpColor(c.outfit, 0x000000, 0.09), { shadow: 0.3, jitter: 0.6 })));
      body.addChild(P([-98, 140, -62, 140, -62, 186, -98, 186], F.lerpColor(c.outfit, 0x000000, 0.06), { shadow: 0.2, jitter: 0.5 }));
      body.addChild(Object.assign(F.rectP(5, 26, 0x2d6fd6, { shadow: 0.2, jitter: 0.3 }), { x: -90, y: 136 }));
    }
    if (c.coat === "jacket") { /* open casual jacket over a tee, with collar flaps and a zip line */
      body.addChild(P([-28, 91, 28, 91, 22, 210, -22, 210], c.inner || W, { jitter: 0.5 }));
      [-1, 1].forEach((s) => { body.addChild(P([s * 40, 88, s * 14, 94, s * 24, 142, s * 52, 120], F.lerpColor(c.outfit, 0x000000, 0.16), { shadow: 0.3, jitter: 0.6 })); const g = new PIXI.Graphics(); g.lineStyle(4, F.pal.ink, 0.45, 0.5); g.moveTo(s * 27, 138); g.lineTo(s * 24, 210); body.addChild(g); });
      body.addChild(P([-28, 91, 28, 91, 16, 112, 0, 118, -16, 112], F.lerpColor(c.inner || W, 0x000000, 0.1), { jitter: 0.5 }));
    }
    if (c.coat === "tee") body.addChild(P([-24, 92, 24, 92, 14, 112, 0, 118, -14, 112], F.lerpColor(c.skin, 0, 0.1), { jitter: 0.6 }));
    if (c.coat === "apron") {
      body.addChild(P([-130, 210, -122, 146, -86, 108, -30, 92, 30, 92, 86, 108, 122, 146, 130, 210], W, { shadow: 0.2, sub: 2 }));
      body.addChild(P([-46, 118, 46, 118, 54, 210, -54, 210], c.outfit, { shadow: 0.8, jitter: 0.8 }));
      [-1, 1].forEach((s) => { const g = new PIXI.Graphics(); g.lineStyle(7, c.outfit, 1, 0.5); g.moveTo(s * 40, 118); g.lineTo(s * 24, 94); body.addChild(g); });
      body.addChild(Object.assign(F.rectP(46, 30, F.lerpColor(c.outfit, 0, 0.12), { shadow: 0.3, jitter: 0.6 }), { y: 166 }));
    }
  };
  /* over the coat: long-hair locks, a stethoscope, and cat hair clinging to a shoulder (acc: "stethoscope", "furhair") */
  R.bodyAcc = (body, c, rd) => {
    const acc = c.acc || [];
    if (c.hair && c.hair.style === "long") R.locks(body, c, rd);
    if (acc.includes("stethoscope")) {
      const g = new PIXI.Graphics(), col = 0x2b3236; g.lineStyle(7, col, 1, 0.5);
      [-1, 1].forEach((s) => { g.moveTo(s * 38, 90); g.bezierCurveTo(s * 44, 130, s * 12, 138, 0, 138); });
      g.moveTo(0, 138); g.lineTo(0, 154); body.addChild(g);
      body.addChild(Object.assign(F.ellP(12, 12, 0xcdd5d8, { shadow: 0.5, n: 18 }), { x: 0, y: 160 })); body.addChild(Object.assign(F.ellP(5, 5, 0x8f9a9e, { shadow: 0, edge: 0, n: 10 }), { x: 0, y: 160 }));
      [-1, 1].forEach((s) => body.addChild(Object.assign(F.ellP(5, 5, 0xcdd5d8, { shadow: 0.2, n: 10 }), { x: s * 38, y: 90 })));
    }
    if (acc.includes("furhair")) { /* white hairs on the shoulders, drawn as short curls */
      const g = new PIXI.Graphics(); g.lineStyle(2.6, c.furCol || 0xffffff, 0.95, 0.5);
      [[-112, 124, 16, 0.6], [-100, 138, 12, -0.5], [-118, 146, 14, 0.2], [-92, 120, 10, 1.1], [-106, 156, 13, -1], [-84, 132, 11, 0.3], [112, 128, 14, -0.4], [98, 142, 12, 0.8], [118, 150, 12, -0.9], [90, 124, 10, 0.1]].forEach(([x, y, l, a]) => { g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5, y - l * 0.7, x + Math.cos(a) * l, y + Math.sin(a) * l * 0.4); });
      body.addChild(g);
    }
  };
})();
