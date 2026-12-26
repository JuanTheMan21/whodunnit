/* Rooms from recipes: F.room.build paints a whole room (wall, floor, set dressing) from STAGE.rooms[name],
   F.room.tile paints the small map tile. Exhibit positions come from STAGE.exhibits. All data, no case names here. */
(function () {
  const R = (F.room = {});
  /* a recipe entry resolved for the current orientation: portrait takes the pp overrides */
  R.spec = (e) => { const o = F.L.portrait && e.pp ? { ...e, ...e.pp } : e; return { p: o.p, art: o.art, x: o.x * F.L.W, y: o.y * F.L.H, s: o.s }; };
  R.exhibits = (room) => Object.keys(STAGE.exhibits).filter((id) => STAGE.exhibits[id].room === room);

  R.build = (root, room, o = {}) => {
    const L = F.L, d = STAGE.rooms[room], c = new PIXI.Container(), fy = d.floorY * L.H; root.addChild(c); F.seed(23 + room.length);
    const bg = new PIXI.Sprite(F.tex.sq); bg.width = 4000; bg.height = 4000; bg.position.set(-1500, -1500); bg.tint = F.pal.night; c.addChild(bg);
    const art = o.cache ? new PIXI.Container() : c; if (o.cache) c.addChild(art); /* static set dressing is drawn once into a bitmap: the torch scene redraws every frame */
    art.addChild(F.polyP([-30, -30, L.W + 30, -30, L.W + 30, fy, -30, fy], d.wall, { jitter: 2, sub: 4, shadow: 0, edge: 0 }));
    const seams = new PIXI.Graphics(); seams.lineStyle(3, F.pal.fieldInk, 0.22); for (let x = 0; d.seams !== false && x < L.W + 80; x += L.portrait ? 90 : 160) { seams.moveTo(x, 0); seams.lineTo(x, fy); } if (d.seams !== false) { seams.lineStyle(10, F.pal.fieldInk, 0.16); seams.moveTo(0, fy - 40); seams.lineTo(L.W, fy - 40); } art.addChild(seams);
    const st = F.txt(d.stencil, L.portrait ? 54 : 78, F.pal.fieldInk, { ls: 6 }); st.alpha = 0.3; st.qaFade = true; /* painted-on wall stencil */ st.anchor.set(0.5); F.fit(st, L.W * 0.5); const at = (L.portrait && d.stencilP) || d.stencilAt; st.position.set(at[0] * L.W, at[1] * L.H); art.addChild(st);
    art.addChild(F.polyP([-30, fy, L.W + 30, fy, L.W + 30, L.H + 30, -30, L.H + 30], d.floor, { jitter: 2, sub: 4, shadow: 0, edge: 0 }));
    const tiles = new PIXI.Graphics(); tiles.lineStyle(3, 0x000000, 0.14); for (let i = -7; i <= 7; i++) { tiles.moveTo(L.cx + i * (L.W / 14) * 0.55, fy); tiles.lineTo(L.cx + i * (L.W / 12), L.H); } art.addChild(tiles);
    const nodes = {};
    d.props.forEach((e) => { const s = R.spec(e), n = F.prop(e.p, { lights: STAGE.intro.beats.lights }); n.position.set(s.x, s.y); n.scale.set(s.s); art.addChild(n); nodes[e.p] = n; });
    const reach = [];
    if (o.reach && d.reach) { /* the things in reach of everyone: set dressing only, drawn like the rest and lit by the torch the same way */
      const k = R.spec({ p: STAGE.reach.counter || "prepcounter", ...d.reach.counter }), bench = F.prop(STAGE.reach.counter || "prepcounter"); bench.position.set(k.x, k.y); bench.scale.set(k.s); art.addChild(bench);
      d.reach.items.forEach((e, i) => { const s = R.spec(e), n = F.reach(STAGE.reach.props[i], "room", 100 * s.s); n.position.set(s.x, s.y); art.addChild(n); reach.push(n); });
    }
    if (o.cache) art.cacheAsBitmap = true;
    return { root: c, floor: fy, nodes, reach };
  };

  /* the small map tile, origin centre: coloured paper, two props, no text (the caller adds the name plate) */
  R.tile = (room, w, h) => {
    const d = STAGE.rooms[room], c = new PIXI.Container();
    const back = F.rectP(w, h, F.lerpColor(d.tint, 0xffffff, 0.25), { jitter: 1.6, sub: 3, shadow: 1.4 }); c.addChild(back); c.base = back;
    c.addChild(Object.assign(F.rectP(w - 16, h * 0.28, d.floor, { shadow: 0, jitter: 1, edge: 0 }), { y: h * 0.36 - 8 }));
    d.tile.forEach((e) => { const n = F.prop(e.p, { W: w, H: h, lights: 3 }); n.position.set((e.x - 0.5) * w, (e.y - 0.5) * h - 8); n.scale.set(e.s * (w / 300)); c.addChild(n); });
    return c;
  };
})();
