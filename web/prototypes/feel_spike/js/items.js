/* Exhibit art (METER, DOCK) and the persistent inventory tray. */
(function () {
  const I = F.pal.ink, P = F.pal.paper;
  const items = (F.items = {});
  items.INFO = {
    METER: { no: "D", name: "Multimeter", short: "Clipped to rack three" },
    DOCK: { no: "A", name: "Torch dock", short: "Lifted by N. Ferro" },
  };

  /* about 110 tall, origin at centre */
  items.make = (id) => {
    const c = new PIXI.Container();
    if (id === "METER") {
      c.addChild(Object.assign(F.rectP(58, 80, I, { jitter: 1.2 }), { y: -4 }));
      c.addChild(Object.assign(F.rectP(42, 20, P, { shadow: 0, jitter: 0.6 }), { y: -28 }));
      const d = F.txt("0.00", 17, I, { font: "Courier Prime, monospace", weight: "700" }); d.anchor.set(0.5); d.position.set(0, -28); c.addChild(d);
      c.addChild(Object.assign(F.ellP(15, 15, P, { shadow: 0 }), { y: 8 }));
      const n = new PIXI.Graphics(); n.lineStyle(4, I); n.moveTo(0, 8); n.lineTo(8, -1); c.addChild(n);
      const w = new PIXI.Graphics(); w.lineStyle(4, I, 1); w.moveTo(-16, -44); w.bezierCurveTo(-30, -66, -22, -84, -36, -96); w.moveTo(16, -44); w.bezierCurveTo(30, -66, 22, -84, 36, -96); c.addChild(w);
      [-36, 36].forEach((x) => c.addChild(Object.assign(F.rectP(12, 18, P, { shadow: 0.5, jitter: 0.5 }), { x, y: -100, rotation: x < 0 ? -0.5 : 0.5 })));
    } else {
      c.addChild(F.rectP(70, 92, I, { jitter: 1.3 }));
      c.addChild(Object.assign(F.ellP(23, 23, P, { shadow: 0 }), { y: -14 }));
      const f = new PIXI.Graphics(); f.lineStyle(4, I); [[-8, -2, -8, -20], [0, -2, 0, -26], [8, -2, 8, -20]].forEach(([a, b, x, y]) => { f.moveTo(a, b); f.lineTo(x, y); }); c.addChild(f);
      c.addChild(Object.assign(F.rectP(46, 12, P, { shadow: 0, jitter: 0.6 }), { y: 30 }));
      c.addChild(Object.assign(F.rectP(8, 22, 0x9ab6c2, { shadow: 0, jitter: 0.4 }), { x: 22, y: -40 }));
    }
    c.itemId = id; return c;
  };

  const dashed = (g, x, y, w, h) => {
    g.lineStyle(3, I, 0.35); const seg = 10, pts = [[x, y, x + w, y], [x + w, y, x + w, y + h], [x + w, y + h, x, y + h], [x, y + h, x, y]];
    pts.forEach(([a, b, c, d]) => { const L = Math.hypot(c - a, d - b), n = Math.floor(L / seg); for (let i = 0; i < n; i += 2) { g.moveTo(a + ((c - a) * i) / n, b + ((d - b) * i) / n); g.lineTo(a + ((c - a) * (i + 1)) / n, b + ((d - b) * (i + 1)) / n); } });
  };

  const T = (F.tray = { slots: [], got: {} });
  T.build = () => {
    const had = Object.keys(T.got); T.got = {};
    if (T.root) { T.root.destroy({ children: true }); }
    const r = F.L.tray, root = (T.root = new PIXI.Container());
    root.position.set(r.x, r.y);
    const bar = F.polyP([0, 0, r.w, 0, r.w, r.h, 0, r.h], P, { jitter: 2, sub: 3 }); bar.rotation = -0.006; root.addChild(bar); root.qaBox = "tray"; root.qaBody = bar.body; root.qaAllow = ["end"];
    const lab = F.txt("EXHIBITS", 15, I, { font: '"Courier Prime", monospace', weight: "700", ls: 3 }); lab.position.set(16, r.h / 2 - 9); lab.alpha = 0.7; lab.qaFade = true; root.addChild(lab);
    const g = new PIXI.Graphics(); root.addChild(g);
    T.slots = [0.5, 0.78].map((k, i) => { const x = r.w * k, y = r.h / 2; dashed(g, x - 38, y - 38, 76, 76);
      const hit = new PIXI.Container(); hit.position.set(x, y); hit.qaTap = "tray slot"; hit.qaRect = { x: -48, y: -48, w: 96, h: 96 }; root.addChild(hit); /* the real hit area is 96 design px */ return { x: r.x + x, y: r.y + y, lx: x, ly: y, id: null, node: null }; });
    had.forEach((id) => { T.got[id] = items.make(id); T.place(id, T.got[id], false); });
    root.alpha = 0; F.uiLayer.addChild(root); T.shown = false;
  };
  T.show = () => { if (T.shown) return; T.shown = true; T.root.y += 60; gsap.to(T.root, { alpha: 1, y: F.L.tray.y, duration: 0.6, ease: "back.out(1.4)" }); };
  T.place = (id, node, anim = true) => {
    const s = T.slots[Object.keys(T.got).indexOf(id)]; if (!s) return;
    T.got[id] = node; s.id = id; s.node = node; node.visible = true; node.rotation = 0;
    if (node.parent !== T.root) T.root.addChild(node);
    if (!anim) { node.position.set(s.lx, s.ly); node.scale.set(0.52); }
  };
  /* fly an item (centred at design x,y, scale k) into the next free slot */
  T.add = (id, from, k = 1, rot = 0) => {
    const node = items.make(id); T.got[id] = node; const s = T.slots[Object.keys(T.got).indexOf(id)];
    T.root.addChild(node); node.position.set(from.x - T.root.x, from.y - T.root.y); node.scale.set(k); node.rotation = rot; s.id = id; s.node = node;
    const tl = gsap.timeline();
    tl.to(node, { duration: 0.5, ease: "power3.in", x: (node.x + s.lx) / 2, y: Math.min(node.y, s.ly) - 140, rotation: 0.4 })
      .to(node, { duration: 0.42, ease: "back.out(1.6)", x: s.lx, y: s.ly, rotation: 0, }, ">-0.05")
      .to(node.scale, { x: 0.52, y: 0.52, duration: 0.8, ease: "power2.inOut" }, 0);
    return tl;
  };
  /* leave the tray (board scene) but remember what was found, so Back can rebuild it */
  T.release = () => {
    const ids = Object.keys(T.got); if (T.root) T.root.destroy({ children: true });
    T.root = null; T.slots = []; T.got = Object.fromEntries(ids.map((i) => [i, null])); return ids;
  };
  T.slotAt = (x, y) => T.slots.find((s) => s.node && Math.hypot(x - s.x, y - s.y) < 48);
  T.home = (id) => { const s = T.slots.find((q) => q.id === id); return s; };
})();
