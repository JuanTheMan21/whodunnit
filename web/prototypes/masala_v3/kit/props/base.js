/* Prop library: reusable cut-paper drawers keyed by id. F.props[id](o) returns a Container centred on its own middle.
   o = { W, H, P } is the room frame in design px and whether it is portrait. Used for set dressing, map tiles AND exhibit art. */
(function () {
  F.props = {};
  /* tiny builders: add a piece to a container at x, y */
  const add = (c, p, x = 0, y = 0, r = 0) => { p.position.set(x, y); if (r) p.rotation = r; c.addChild(p); return p; };
  F.pp = {
    add,
    R: (c, w, h, col, x, y, o) => add(c, F.rectP(w, h, col, o), x, y),
    E: (c, rx, ry, col, x, y, o) => add(c, F.ellP(rx, ry, col, o), x, y),
    G: (c, pts, col, x, y, o) => add(c, F.polyP(pts, col, o), x, y),
    shade: (c, k) => F.lerpColor(c, 0x000000, k),
    tint: (c, k) => F.lerpColor(c, 0xffffff, k),
    line: (c, w, col, pts, a = 1) => { const g = new PIXI.Graphics(); g.lineStyle(w, col, a, 0.5); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); c.addChild(g); return g; },
  };
  F.prop = (id, o = {}) => { const f = F.props[id]; if (!f) throw new Error("unknown prop: " + id); const c = f({ W: F.L.W, H: F.L.H, P: F.L.portrait, ...o }); c.propId = id; return c; };
})();
