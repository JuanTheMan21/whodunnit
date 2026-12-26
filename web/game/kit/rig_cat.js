/* Cat rig parts, used by F.makeRig when STAGE.rigs.<id>.species === "cat". Same origin and expression params as the human rig.
   cfg.skin = fur base. cfg.cat = { patch, spots, eye, eyeK, muzzle, brow, nose, headK, bodyK, earH, fluff, tornEar, scarEye, stripes, cone, collar, bodyPatch, patchSide }. */
(function () {
  const I = () => F.pal.ink, sh = (c, k) => F.lerpColor(c, 0x000000, k), tn = (c, k) => F.lerpColor(c, 0xffffff, k);
  const P = (pts, col, o) => F.polyP(pts, col, { shadow: 0, jitter: 0.9, ...o });
  const E = (rx, ry, col, x, y, o) => Object.assign(F.ellP(rx, ry, col, { shadow: 0, edge: 0, ...o }), { x, y });
  const arc = (rx, ry, cy, n = 12) => { const p = []; for (let i = 0; i <= n; i++) { const a = Math.PI + (i / n) * Math.PI; p.push(Math.cos(a) * rx, cy + Math.sin(a) * ry); } return p; };
  const line = (c, w, col, a, pts) => { const g = new PIXI.Graphics(); g.lineStyle(w, col, a, 0.5); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); c.addChild(g); return g; };
  const R = (F.rigCat = {});
  const K = (c) => ({ eye: 0x86b94a, nose: 0xef8c9c, muzzle: tn(c.skin, 0.55), brow: sh(c.skin, 0.4), ...c.cat });
  R.browCol = (c) => K(c).brow;
  R.eyeK = (c) => K(c).eyeK || 1;

  /* the translucent cone of shame: a funnel seen from the front, so a ring round the head. Lives in the head container (it moves with it). */
  const cone = (head, col) => {
    const g = new PIXI.Graphics(), rx = 116, ry = 94, cy = 20;
    g.beginFill(0x000000, 0.07); g.drawEllipse(5, cy + 8, rx, ry); g.endFill();
    g.beginFill(col, 0.62); g.drawEllipse(0, cy, rx, ry); g.endFill();
    g.beginFill(tn(col, 0.5), 0.5); g.drawEllipse(0, cy + 6, 66, 58); g.endFill();
    g.lineStyle(3, 0xffffff, 0.5);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.moveTo(Math.cos(a) * 70, cy + 6 + Math.sin(a) * 61); g.lineTo(Math.cos(a) * rx * 0.97, cy + Math.sin(a) * ry * 0.97); }
    g.lineStyle(7, 0xffffff, 0.9); g.drawEllipse(0, cy, rx, ry);
    g.lineStyle(2.5, I(), 0.35); g.drawEllipse(0, cy, rx + 4, ry + 4);
    g.lineStyle(8, 0xffffff, 0.9); g.arc(0, cy, rx - 14, Math.PI * 1.08, Math.PI * 1.32);
    head.addChild(g);
  };

  R.head = (head, c, rd) => {
    const k = K(c), s0 = c.skin, hw = 70 * rd, ear = k.patch || s0, mz = k.muzzle, eh = k.earH || 1;
    if (k.cone) cone(head, k.cone);
    if (k.fluff) [-1, 1].forEach((s) => head.addChild(P([s * hw * 0.85, 0, s * (hw + 24 * k.fluff), 26, s * (hw + 6), 36, s * (hw + 22 * k.fluff), 56, s * hw * 0.78, 60], s0, { shadow: 0.4, jitter: 0.6 })));
    /* ears, behind the head; the torn one has a bite out of its tip */
    [-1, 1].forEach((s) => {
      const q = (a) => a.map((v, i) => (i % 2 ? -48 + (v + 48) * eh : v * s * (i % 2 ? 1 : rd)));
      const torn = k.tornEar === s;
      const out = torn ? [14, -48, 24, -80, 34, -104, 42, -88, 47, -100, 56, -78, 64, -86, 70, -30] : [14, -48, 24, -82, 46, -116, 64, -84, 70, -30];
      head.addChild(P(q(out), ear, { shadow: 0.5, jitter: 0.6, edge: 1 }));
      head.addChild(P(q(torn ? [22, -56, 28, -80, 36, -96, 48, -74] : [22, -56, 30, -82, 46, -102, 54, -72]), k.inner || F.lerpColor(k.nose, s0, 0.25), { jitter: 0.4, sub: 0 }));
    });
    head.addChild(E(hw, 62, s0, 0, 6, { shadow: 0.6, n: 36, wob: 0.012, edge: 1 }));
    if (k.patch) { /* the orange cap: stays above the eyes, runs lower on one cheek */
      const t = -(k.patchSide || -1), cut = [[64, -14], [52, -30], [38, -42], [16, -46], [-4, -40], [-22, -48], [-44, -36], [-58, -8], [-64, 14]].map(([x, y]) => [x * t * rd, y]);
      head.addChild(P([...arc(hw, 62, 6).map((v, i) => (i % 2 ? v : v * t)), ...cut.flat()], k.patch, { shadow: 0, jitter: 0.7, edge: 1 }));
    }
    if (k.stripes) [-14, 0, 14].forEach((x) => line(head, 5, k.stripes, 0.9, [x, -54, x * 0.8, -38]));
    if (k.stripes) [-1, 1].forEach((s) => [14, 24].forEach((y) => line(head, 4, k.stripes, 0.75, [s * 62 * rd, y, s * 46 * rd, y + 4])));
    (k.spots || []).forEach(([x, y, rx, ry]) => head.addChild(E(rx, ry || rx, I(), x, y, { n: 12 })));
    [-1, 1].forEach((s) => head.addChild(E(18, 13, mz, s * 12, 38, { shadow: 0.1 })));
    head.addChild(E(12, 8, mz, 0, 54, { shadow: 0.1 }));
    head.addChild(P([-10, 21, 10, 21, 7, 29, 0, 35, -7, 29], k.nose, { shadow: 0.3, jitter: 0.4, sub: 2 }));
  };

  /* drawn after the mouth: philtrum, whiskers, scar over the eye */
  R.front = (head, c, rd) => {
    const k = K(c);
    line(head, 3, I(), 0.8, [0, 34, 0, 40]);
    [-1, 1].forEach((s) => [0, 1, 2].forEach((i) => line(head, 2.4, I(), 0.55, [s * 32, 34 + (i - 1) * 5, s * (92 + i * 6) * rd, 26 + (i - 1) * 17])));
    [-1, 1].forEach((s) => [[16, 33], [24, 38], [30, 32]].forEach(([x, y]) => head.addChild(E(1.7, 1.7, I(), s * x, y, { n: 8, alpha: 0.5 }))));
    if (k.scarEye) { /* a clean slash through brow and lid: pale cut with ink stitches */
      const s = k.scarEye, x = s * 29, cx = (y) => x - 22 * s + ((y + 40) / 67) * 36 * s;
      head.addChild(P([x - 22 * s, -40, x - 14 * s, -44, x + 22 * s, 24, x + 14 * s, 28], 0xf8cdbd, { shadow: 0.3, jitter: 0.3, sub: 0, edge: 1 }));
      [-24, -6, 12].forEach((y) => line(head, 2.6, I(), 0.6, [cx(y) - 6 * s, y - 3, cx(y) + 7 * s, y + 3]));
    }
  };

  /* eye parts: iris-coloured eye with a cat slit (kittens: a big round pupil), both with a catchlight */
  R.iris = (c) => { const k = K(c), w = F.ellP(14, 11, k.eye, { shadow: 0, edge: 0 }); w.addChild(E(14, 6, sh(k.eye, 0.3), 0, -5, { n: 20 })); return w; };
  R.pupil = (c) => {
    const k = K(c), p = new PIXI.Container();
    p.addChild(k.roundEye ? E(7.5, 7.5, I(), 0, 0, { n: 14 }) : E(4, 9.5, I(), 0, 0, { n: 14 }));
    p.addChild(E(2.6, 2.6, 0xffffff, -2.5, -4, { n: 8 })); if (k.roundEye) p.addChild(E(1.5, 1.5, 0xffffff, 3, 3, { n: 8 }));
    return p;
  };
  R.mouth = (g, p) => {
    const w = 17, a = -p.skew * 0.1, b = p.skew * 0.6;
    if (p.open > 0.05) {
      g.beginFill(I()); g.drawEllipse(0, 7, 12 * (0.8 + p.open * 0.3), 4 + p.open * 13); g.endFill();
      g.beginFill(0xe8707e); g.drawEllipse(0, 7 + p.open * 8, 7, 3 + p.open * 3); g.endFill();
    } else {
      const c2 = 4 + p.curve * 1.3;
      g.lineStyle(4.5, I(), 1, 0.5, false); g.moveTo(-w, a); g.quadraticCurveTo(-w / 2, c2, 0, 0); g.quadraticCurveTo(w / 2, c2, w, b);
      if (p.skew < -3) { g.lineStyle(3, I(), 1); g.moveTo(w, b); g.lineTo(w + 5, b - 5); }
    }
  };

  /* the chest: neck, rounded shoulders, a bib, a patch on the back, an optional collar */
  R.body = (body, c) => {
    const k = K(c), s0 = c.skin, bk = k.bodyK || 1;
    body.addChild(P([-30, 40, 30, 40, 36, 112, -36, 112], sh(s0, 0.1)));
    const sp = [-122, 210, -120, 152, -98, 116, -58, 96, 0, 92, 58, 96, 98, 116, 120, 152, 122, 210].map((v, i) => (i % 2 ? v : v * bk));
    body.addChild(P(sp, s0, { shadow: 0.7, sub: 2, edge: 1 }));
    const bp = k.bodyPatch || k.patch; if (bp) body.addChild(P([-122 * bk, 210, -120 * bk, 152, -98 * bk, 116, -66 * bk, 104, -56 * bk, 150, -80 * bk, 190, -88 * bk, 210], bp, { shadow: 0, jitter: 0.8 }));
    body.addChild(P([0, 100, 34, 128, 30, 176, 0, 198, -30, 176, -34, 128], mz(k), { shadow: 0.2, jitter: 0.8 }));
    (k.bodySpots || []).forEach(([x, y, rx, ry]) => body.addChild(E(rx, ry || rx, I(), x, y, { n: 12 })));
    if (k.collar) {
      line(body, 15, sh(k.collar, 0.15), 1, [-46, 90, -30, 106, 0, 114, 30, 106, 46, 90]);
      line(body, 9, k.collar, 1, [-46, 90, -30, 106, 0, 114, 30, 106, 46, 90]);
      body.addChild(E(11, 11, 0xf2c14a, 0, 122, { shadow: 0.4, n: 16, edge: 1 })); body.addChild(E(3, 3, I(), 0, 122, { n: 8 }));
    }
  };
  const mz = (k) => k.muzzle;

  /* a raised paw for the mark: toes, a big pad and toe beans (c = the hand container, origin at the wrist) */
  R.paw = (h, c) => {
    const k = K(c), s0 = c.skin;
    [[-15, -24], [-5, -31], [6, -31], [16, -24]].forEach(([x, y]) => h.addChild(E(7.5, 9, s0, x, y, { shadow: 0.4, edge: 1, n: 14 })));
    h.addChild(E(22, 24, s0, 0, -4, { shadow: 0.5, edge: 1 }));
    h.addChild(E(18, 9, s0, 0, 22, { shadow: 0.3, edge: 1, n: 16 }));
    h.addChild(P([-11, 0, 0, -3, 11, 0, 9, 11, 0, 14, -9, 11], k.nose, { shadow: 0.2, jitter: 0.3, sub: 1 }));
    [[-15, -22], [-5, -29], [6, -29], [16, -22]].forEach(([x, y]) => h.addChild(E(3.4, 4.2, k.nose, x, y, { n: 8 })));
  };
})();
