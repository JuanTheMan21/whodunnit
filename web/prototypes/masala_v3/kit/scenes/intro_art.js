/* Intro helpers: cut-out title type, billowing paper smoke, caption cards, the chapter text lookup, and the per-chapter visuals. */
(function () {
  const pal = F.pal, A = (F.introArt = {});

  /* "title.1" -> CASE.scenes.title[1], "victim" -> CASE.scenes.victim */
  A.text = (ref) => { const [k, i] = ref.split("."); const v = CASE.scenes[k]; return i === undefined ? v : v[+i]; };
  /* split words into n lines with the shortest longest line */
  A.split = (str, n) => {
    const w = str.split(" "); if (n <= 1 || w.length < 2) return [str];
    let best = null; const join = (a) => a.join(" ");
    const tryCuts = (cuts) => { const parts = []; let p = 0; cuts.forEach((c) => { parts.push(join(w.slice(p, c))); p = c; }); parts.push(join(w.slice(p))); const m = Math.max(...parts.map((x) => x.length)); if (!best || m < best.m) best = { m, parts }; };
    if (n === 2 || w.length < 3) for (let i = 1; i < w.length; i++) tryCuts([i]); else for (let i = 1; i < w.length - 1; i++) for (let j = i + 1; j < w.length; j++) tryCuts([i, j]);
    return best.parts;
  };

  /* huge cut-out type with a hard offset shadow and a steps() reveal mask */
  A.cutLine = (str, size, y, maxW, main = pal.ink, back = pal.paper) => {
    const c = new PIXI.Container(), sh = F.txt(str, size, back), t = F.txt(str, size, main);
    [sh, t].forEach((x) => x.anchor.set(0.5)); F.fit(t, maxW); sh.scale.copyFrom(t.scale); sh.position.set(7, 8);
    sh.qaOver = "cut-out type shadow"; c.qaOver = "tight cut-out title leading"; c.addChild(sh, t); const w = t.width + 30, h = t.height + 30, m = new PIXI.Graphics();
    m.beginFill(0xffffff); m.drawRect(0, -h / 2, w, h); m.endFill(); m.position.set(-w / 2, 0); m.scale.x = 0; c.addChild(m); c.mask = m; c.m = m; c.w = w;
    c.position.set(F.L.cx, y); return c;
  };
  A.wipeIn = (tl, c, at) => tl.to(c.m.scale, { x: 1, duration: 0.55, ease: "steps(8)" }, at);
  A.wipeOut = (tl, c, at) => tl.to(c.m, { x: c.m.x + c.w, duration: 0.45, ease: "steps(6)" }, at).to(c.m.scale, { x: 0, duration: 0.45, ease: "steps(6)" }, at);

  /* a smoke puff: layered wobbly paper clouds, three greys */
  A.puff = (r) => {
    const c = new PIXI.Container(), cols = [0x9aa7a3, 0xc4cbc8, 0xe2e6e3];
    cols.forEach((col, i) => { const k = 1 - i * 0.22; [[0, 0, 1], [-0.55, 0.18, 0.7], [0.55, 0.2, 0.72], [0.1, -0.5, 0.65]].forEach(([x, y, s]) => c.addChild(Object.assign(F.ellP(r * s * k, r * s * k * 0.9, col, { shadow: i === 0 ? 0.6 : 0, n: 20, wob: 0.06, edge: i === 0 ? 1 : 0 }), { x: x * r * k, y: y * r * k }))); });
    return c;
  };

  /* design px kept free at the bottom for the Next / Start the case button (56 CSS px high, 16 above the safe area) and the Back button */
  A.reserve = () => Math.ceil(84 / F.scale) + F.insets().b;
  /* a caption card, bottom aligned above the Next/CTA row. Text is fitted, never fixed. */
  A.caption = (text, tag) => {
    const L = F.L, P = L.portrait, w = P ? 476 : 900, maxH = P ? 340 : 230, c = F.fitCard(null, text, w, { size: P ? 26 : 28, min: 18, maxH });
    c.position.set(L.cx, L.H - A.reserve() - c.h / 2); c.rotation = -0.006; c.qaBox = "caption"; c.qaAllow = []; c.capTag = tag; return c;
  };

  /* a flame burst at (x, y): the pan flares */
  A.flare = (x, y, k) => {
    const c = new PIXI.Container(); c.position.set(x, y);
    [[0, 0, 0xd63a26, 1], [0, -10, 0xf2b01e, 0.7], [0, -16, 0xf8dc8a, 0.4]].forEach(([dx, dy, col, s]) => c.addChild(F.polyP([-34 * s, 20, -40 * s, -40, -12 * s, -20, 0, -120 * s - 40, 14 * s, -30, 42 * s, -60, 36 * s, 20].map((v, i) => v * k), col, { jitter: 1.5, shadow: 0, edge: 0 })));
    return c;
  };
  A.ring = (rx, ry) => { const g = new PIXI.Graphics(); g.lineStyle(4, pal.red, 0.95, 0.5); g.drawEllipse(0, 0, rx, ry); g.qaOver = "hollow marker ring"; return g; };
})();
