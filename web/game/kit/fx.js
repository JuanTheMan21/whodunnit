/* Particles: sparkle bursts, paper confetti, dust. Hard-capped so the frame rate holds. */
(function () {
  const CAP = 150, parts = [];
  const fx = (F.fx = { count: () => parts.length, clear: () => { parts.length = 0; } }); /* clear: the layers are destroyed by F.go */

  fx.init = () => {
    F.app.ticker.add((dt) => {
      if (F.frozen) return;
      const k = Math.min(dt, 3);
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]; if (p.s.destroyed) { parts.splice(i, 1); continue; } p.t += k / 60;
        if (p.t >= p.life) { p.s.destroy(); parts.splice(i, 1); continue; }
        p.vy += p.g * k; p.vx *= p.drag; p.vy *= p.drag;
        p.s.x += p.vx * k; p.s.y += p.vy * k; p.s.rotation += p.vr * k;
        const u = p.t / p.life;
        if (p.flutter) p.s.scale.x = p.sx * Math.cos(p.t * p.flutter);
        p.s.alpha = u > 0.65 ? 1 - (u - 0.65) / 0.35 : 1;
        if (p.shrink) p.s.scale.set(p.sx * (1 - u * 0.8));
      }
    });
  };
  const add = (layer, s, o) => {
    if (parts.length >= CAP) { const old = parts.shift(); old.s.destroy(); }
    layer.addChild(s);
    parts.push({ s, vx: 0, vy: 0, vr: 0, g: 0, drag: 1, life: 1, t: 0, age: 0, sx: s.scale.x, ...o });
  };

  /* sparkle burst of 4-point stars and diamonds, additive */
  fx.sparkle = (x, y, n = 22, layer = F.fxLayer) => {
    n = F.reduced() ? Math.ceil(n / 2) : n;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, sp = F.rand(2, 9), s = F.sprite(F.tex.star, x, y, { add: true, tint: [0xffffff, F.pal.warm, F.pal.paper, F.pal.lamp][i % 4], scale: F.rand(0.25, 0.7) });
      add(layer, s, { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.5, vr: F.rand(-0.2, 0.2), g: 0.18, drag: 0.94, life: F.rand(0.5, 0.95), shrink: true });
    }
  };
  /* paper shreds: thin rectangles in paper, ink and lamp, with flutter */
  fx.confetti = (x, y, n = 70, layer = F.fxLayer, spread = 1) => {
    n = F.reduced() ? Math.ceil(n / 3) : n;
    const cols = [F.pal.paper, F.pal.paper, F.pal.lamp, F.pal.ink, F.pal.warm];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, sp = F.rand(3, 16) * spread, w = F.rand(8, 22), s = F.sprite(F.tex.sq, x, y, { tint: cols[i % cols.length] });
      s.width = w; s.height = F.rand(4, 9); s.rotation = Math.random() * 6.28; const sx = s.scale.x;
      add(layer, s, { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 4, vr: F.rand(-0.3, 0.3), g: 0.32, drag: 0.955, life: F.rand(0.9, 1.7), sx, flutter: F.rand(9, 18) });
    }
  };
  /* small paper puff when a photo slaps down */
  fx.puff = (x, y, layer = F.fxLayer) => {
    for (let i = 0; i < 8; i++) {
      const a = Math.PI + (i / 7) * Math.PI * 0 + F.rand(-3, 3), s = F.sprite(F.tex.glow, x, y, { tint: F.pal.paper, alpha: 0.5, scale: F.rand(0.3, 0.6) });
      add(layer, s, { vx: Math.cos(a) * F.rand(2, 5), vy: Math.sin(a) * F.rand(0.4, 2), life: 0.5, drag: 0.92 });
    }
  };

  /* ambient motes: returns an update(dt) fn; alphaFn(x,y) lets the caller gate visibility (e.g. torch beam). */
  fx.motes = (layer, n, W, H, size, tint, alphaFn) => {
    const list = [];
    for (let i = 0; i < n; i++) {
      const s = F.sprite(F.tex.glow, F.rand(0, W), F.rand(0, H), { tint, add: true, scale: F.rand(0.04, 0.1) * size });
      s.base = F.rand(0.35, 1); s.vx = F.rand(-0.15, 0.15); s.vy = F.rand(-0.25, 0.05); s.ph = Math.random() * 6; list.push(s); layer.addChild(s);
    }
    return (dt) => {
      list.forEach((s) => {
        s.x += s.vx * dt; s.y += s.vy * dt; s.ph += 0.02 * dt;
        if (s.x < -20) s.x = W + 20; if (s.x > W + 20) s.x = -20; if (s.y < -20) s.y = H + 20; if (s.y > H + 20) s.y = -20;
        s.alpha = s.base * (0.6 + 0.4 * Math.sin(s.ph)) * (alphaFn ? alphaFn(s.x, s.y) : 1);
      });
    };
  };
})();
