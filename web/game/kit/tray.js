/* Exhibit art (from STAGE.exhibits[id].art, a prop id) and the persistent inventory tray: one slot per exhibit in the case.
   Nothing about the tray depends on which exhibit is right: all slots look and pulse the same. */
(function () {
  const I = () => F.pal.ink, P = () => F.pal.paper;
  const items = (F.items = {});
  items.make = (id) => { const c = F.prop(STAGE.exhibits[id].art); c.itemId = id; return c; };
  /* scale a node to fit a square box and centre its bounds on (0,0) */
  items.fit = (node, box) => {
    node.scale.set(1); node.position.set(0, 0); const b = node.getLocalBounds(), k = Math.min(box / b.width, box / b.height);
    node.scale.set(k); node.pivot.set(b.x + b.width / 2, b.y + b.height / 2); return k;
  };

  const dashed = (g, x, y, w, h) => {
    g.lineStyle(3, I(), 0.35); const seg = 10, pts = [[x, y, x + w, y], [x + w, y, x + w, y + h], [x + w, y + h, x, y + h], [x, y + h, x, y]];
    pts.forEach(([a, b, c, d]) => { const L = Math.hypot(c - a, d - b), n = Math.floor(L / seg); for (let i = 0; i < n; i += 2) { g.moveTo(a + ((c - a) * i) / n, b + ((d - b) * i) / n); g.lineTo(a + ((c - a) * (i + 1)) / n, b + ((d - b) * (i + 1)) / n); } });
  };

  /* every exhibit in the tray must pulse the same: the audit compares this ratio across slots */
  const tell = (n) => { n.qaTellGroup = "tray-pulse"; n.qaTellVal = () => n.scale.x / n.base; };
  const T = (F.tray = { slots: [], got: [], sel: null });
  const BOX = () => F.L.tray.pitch - 18;
  T.build = (found = F.game.view().found) => {
    if (T.root) T.root.destroy({ children: true });
    const r = F.L.tray, root = (T.root = new PIXI.Container());
    root.position.set(r.x, r.y);
    const bar = F.polyP([0, 0, r.w, 0, r.w, r.h, 0, r.h], P(), { jitter: 2, sub: 3 }); bar.rotation = -0.004; root.addChild(bar); root.qaBox = "tray"; root.qaBody = bar.body; root.qaAllow = ["end"];
    const g = new PIXI.Graphics(); g.qaFade = true; /* faint dashes */ root.addChild(g);
    T.ring = new PIXI.Graphics(); root.addChild(T.ring);
    /* a red outline round the whole tray: it glows while a statement is held and an exhibit is wanted */
    const gl = (T.glowG = new PIXI.Graphics()); gl.lineStyle(6, F.pal.red, 1); gl.drawRect(-3, -3, r.w + 6, r.h + 6); gl.alpha = 0; gl.qaFade = true; gl.qaOver = "hollow glow outline"; root.addChild(gl);
    T.slots = Array.from({ length: r.n }, (_, i) => {
      const x = 12 + r.pitch * (i + 0.5), y = r.h / 2; dashed(g, x - BOX() / 2, y - BOX() / 2, BOX(), BOX());
      const hit = new PIXI.Container(); hit.position.set(x, y); hit.qaTap = "tray slot"; hit.qaRect = { x: -r.pitch / 2, y: -r.pitch / 2, w: r.pitch, h: r.pitch }; hit.visible = false; root.addChild(hit);
      return { x: r.x + x, y: r.y + y, lx: x, ly: y, id: null, node: null, hit };
    });
    T.got = [];
    found.forEach((id) => { T.got.push(id); const n = items.make(id); items.fit(n, BOX()); T.place(id, n); });
    root.alpha = 0; F.uiLayer.addChild(root); T.shown = false; T.sel = null; T.mark();
  };
  T.show = () => { if (T.shown) return; T.shown = true; T.root.y += 60; gsap.to(T.root, { alpha: 1, y: F.L.tray.y, duration: 0.6, ease: "back.out(1.4)" }); };
  T.place = (id, node) => {
    const s = T.slots[T.got.indexOf(id)]; if (!s) return;
    s.id = id; s.node = node; s.hit.visible = true; node.position.set(s.lx, s.ly); node.rotation = 0; node.base = node.scale.x; tell(node);
    if (node.parent !== T.root) T.root.addChild(node);
  };
  /* fly a new exhibit (centred at design x,y, scale k) into the next free slot */
  T.add = (id, from, k = 1, rot = 0) => {
    if (T.got.includes(id)) return null;
    T.got.push(id); const node = items.make(id), s = T.slots[T.got.length - 1], tk = items.fit(node, BOX()); s.id = id; s.node = node; s.hit.visible = true; node.base = tk; tell(node);
    T.root.addChild(node); node.scale.set(k); node.rotation = rot; node.pivot.set(0, 0); const b = node.getLocalBounds(); node.pivot.set(b.x + b.width / 2, b.y + b.height / 2);
    node.position.set(from.x - T.root.x, from.y - T.root.y);
    const tl = gsap.timeline();
    tl.to(node, { duration: 0.5, ease: "power3.in", x: (node.x + s.lx) / 2, y: Math.min(node.y, s.ly) - 140, rotation: 0.4 })
      .to(node, { duration: 0.42, ease: "back.out(1.6)", x: s.lx, y: s.ly, rotation: 0 }, ">-0.05")
      .to(node.scale, { x: tk, y: tk, duration: 0.8, ease: "power2.inOut" }, 0);
    return tl;
  };
  /* highlight one exhibit as picked. The same ring for every exhibit. */
  T.select = (id) => {
    T.sel = id; const g = T.ring; g.clear(); if (!id) return;
    const s = T.slots.find((q) => q.id === id); if (!s) return;
    g.lineStyle(5, I(), 1); g.drawRoundedRect(s.lx - F.L.tray.pitch / 2 + 3, s.ly - F.L.tray.pitch / 2 + 3, F.L.tray.pitch - 6, F.L.tray.pitch - 6, 6);
  };
  /* exhibits that already broke a lie are crossed out and dimmed (still in the tray; reusing one is never a strike for being used) */
  /* the ids come from the confront the player just won (talk.js), never from the answer data */
  T.mark = (id) => {
    if (T.usedFor !== F.game) { T.usedFor = F.game; T.used = new Set(); }
    if (id) T.used.add(id);
    T.slots.forEach((s) => {
      if (!s.node || s.used || !T.used.has(s.id)) return;
      s.used = true; s.node.alpha = 0.45; const h = BOX() / 2 - 6, x = new PIXI.Graphics(); x.qaFade = true; x.qaOver = "used-exhibit cross";
      x.lineStyle(6, F.pal.red, 0.9); x.moveTo(-h, -h); x.lineTo(h, h); x.moveTo(h, -h); x.lineTo(-h, h); x.position.set(s.lx, s.ly); T.root.addChild(x); s.cross = x;
    });
  };
  T.slotAt = (x, y) => T.slots.find((s) => s.node && Math.abs(x - s.x) < F.L.tray.pitch / 2 && Math.abs(y - s.y) < F.L.tray.pitch / 2);
  T.slotOf = (id) => T.slots.find((q) => q.id === id);
  T.home = (n, s, dur = 0.4) => { n.qaTellGroup = "tray-pulse"; gsap.to(n, { x: s.lx, y: s.ly, rotation: 0, duration: dur, ease: "back.out(1.5)" }); gsap.to(n.scale, { x: n.base, y: n.base, duration: 0.3 }); };
})();
