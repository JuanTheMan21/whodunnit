/* Cut-paper toolkit: grain texture, jittered polygons, soft offset shadows, text, cards. */
(function () {
  let seed = 7;
  const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  F.seed = (s) => { seed = s; };

  const mk = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); return c; };
  F.makeTextures = () => {
    const grain = mk(256, 256, (g, w, h) => {
      const im = g.createImageData(w, h);
      for (let i = 0; i < im.data.length; i += 4) { const v = 226 + rnd() * 29; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
      g.putImageData(im, 0, 0);
      g.globalAlpha = 0.07; g.strokeStyle = "#000"; g.lineWidth = 1;
      for (let i = 0; i < 70; i++) { const x = rnd() * w, y = rnd() * h, a = rnd() * 6.28, l = 6 + rnd() * 18; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    });
    const radial = (size, stops) => mk(size, size, (g) => { const r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); stops.forEach(([o, c]) => r.addColorStop(o, c)); g.fillStyle = r; g.fillRect(0, 0, size, size); });
    const star = mk(64, 64, (g) => { g.fillStyle = "#fff"; g.beginPath(); g.moveTo(32, 0); g.quadraticCurveTo(34, 30, 64, 32); g.quadraticCurveTo(34, 34, 32, 64); g.quadraticCurveTo(30, 34, 0, 32); g.quadraticCurveTo(30, 30, 32, 0); g.fill(); });
    const sq = mk(8, 8, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 8, 8); });
    const T = (c) => PIXI.Texture.from(c);
    F.tex = {
      grain: T(grain), star: T(star), sq: T(sq),
      glow: T(radial(128, [[0, "rgba(255,255,255,1)"], [0.4, "rgba(255,255,255,.35)"], [1, "rgba(255,255,255,0)"]])),
      vign: T(radial(256, [[0, "rgba(0,0,0,0)"], [0.3, "rgba(0,0,0,0)"], [0.75, "rgba(0,0,0,.72)"], [1, "rgba(0,0,0,.9)"]])),
      light: T(radial(256, [[0, "rgba(0,0,0,1)"], [0.3, "rgba(0,0,0,.96)"], [0.55, "rgba(0,0,0,.62)"], [0.8, "rgba(0,0,0,.18)"], [1, "rgba(0,0,0,0)"]])),
    };
    F.tex.grain.baseTexture.wrapMode = PIXI.WRAP_MODES.REPEAT;
  };

  /* subdivide a closed polygon and jitter each vertex: hand-cut scissor edges */
  F.jit = (pts, amt = 1.6, sub = 1) => {
    const out = [];
    for (let i = 0; i < pts.length; i += 2) {
      const x = pts[i], y = pts[i + 1], nx = pts[(i + 2) % pts.length], ny = pts[(i + 3) % pts.length];
      out.push(x + (rnd() - 0.5) * amt * 2, y + (rnd() - 0.5) * amt * 2);
      for (let s = 1; s <= sub; s++) { const t = s / (sub + 1); out.push(x + (nx - x) * t + (rnd() - 0.5) * amt, y + (ny - y) * t + (rnd() - 0.5) * amt); }
    }
    return out;
  };
  F.ngon = (rx, ry, n = 28, wob = 0.03) => {
    const p = []; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, k = 1 + (rnd() - 0.5) * wob * 2; p.push(Math.cos(a) * rx * k, Math.sin(a) * ry * k); } return p;
  };
  F.rectPts = (w, h) => [-w / 2, -h / 2, w / 2, -h / 2, w / 2, h / 2, -w / 2, h / 2];

  /* A paper piece: soft stacked shadows + textured, tinted fill + faint cut edge. Returns a Container. */
  F.piece = (pts, color, o = {}) => {
    const c = new PIXI.Container(), jit = o.jitter === undefined ? 1.4 : o.jitter;
    const p = o.raw ? pts : F.jit(pts, jit, o.sub === undefined ? 1 : o.sub);
    if (o.shadow !== 0) {
      const k = o.shadow || 1, sh = new PIXI.Graphics();
      [[3, 5, 0.2], [6, 10, 0.13], [10, 16, 0.08]].forEach(([dx, dy, a]) => { sh.beginFill(0x000000, a); sh.drawPolygon(p.map((v, i) => v + (i % 2 ? dy : dx) * k)); sh.endFill(); });
      sh.qaOver = "soft cut-paper shadow"; c.addChild(sh); c.shadow = sh;
    }
    const g = new PIXI.Graphics();
    g.lineStyle(o.edge === 0 ? 0 : 1.2, 0x000000, 0.22);
    g.beginTextureFill({ texture: F.tex.grain, color, alpha: o.alpha === undefined ? 1 : o.alpha });
    g.drawPolygon(p); g.endFill();
    c.addChild(g); c.body = g; c.pts = p; c.color = color;
    return c;
  };
  F.rectP = (w, h, color, o = {}) => F.piece(F.rectPts(w, h), color, o);
  F.ellP = (rx, ry, color, o = {}) => F.piece(F.ngon(rx, ry, o.n || 30, o.wob === undefined ? 0.012 : o.wob), color, { jitter: 0.5, sub: 0, ...o });
  F.polyP = (pts, color, o = {}) => F.piece(pts, color, o);

  F.txt = (s, size, color, o = {}) => {
    const t = new PIXI.Text(s, {
      fontFamily: o.font || '"Londrina Solid", "Arial Black", Impact, sans-serif', fontWeight: o.weight || "900", fontSize: size,
      fill: color, letterSpacing: o.ls || 0, align: o.align || "left", wordWrap: !!o.wrap, wordWrapWidth: o.wrap || 0, lineHeight: o.lh || 0,
    });
    t.resolution = F.res();
    if (o.center) t.anchor.set(0.5);
    return t;
  };
  /* shrink a text so it fits maxW */
  F.fit = (t, maxW) => { if (t.width > maxW) t.scale.set(maxW / t.width * t.scale.x); return t; };

  /* A paper card with a heading label and optional body text. Origin = centre. */
  F.card = (w, h, o = {}) => {
    const c = new PIXI.Container(), base = F.rectP(w, h, o.color === undefined ? F.pal.paper : o.color, { jitter: 1.8, sub: 2 });
    c.addChild(base); c.base = base; c.w = w; c.h = h;
    return c;
  };
  F.sprite = (tex, x, y, o = {}) => {
    const s = new PIXI.Sprite(tex); s.anchor.set(0.5); s.position.set(x, y);
    if (o.tint !== undefined) s.tint = o.tint; if (o.add) s.blendMode = PIXI.BLEND_MODES.ADD;
    if (o.alpha !== undefined) s.alpha = o.alpha; if (o.scale) s.scale.set(o.scale);
    return s;
  };
  /* "laid down" entrance: slide + rotate to rest with overshoot */
  F.lay = (tl, obj, at, from = {}, dur = 0.6) => {
    const x = obj.x, y = obj.y, r = obj.rotation; obj.restY = y; /* where it comes to rest (layout code reads this) */
    obj.alpha = 0; obj.position.set(x + (from.x || 0), y + (from.y === undefined ? -40 : from.y)); obj.rotation = r + (from.r === undefined ? -0.12 : from.r);
    tl.set(obj, { alpha: 1 }, at);
    tl.to(obj, { x, y, rotation: r, duration: dur, ease: from.ease || "back.out(1.5)" }, at);
    return obj;
  };
})();
