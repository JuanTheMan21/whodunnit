/* Intro art: sky, stars, Saturn, the station and its windows, foreground rocks. All cut paper. */
(function () {
  const pal = F.pal;
  F.introArt = {};
  F.introArt.build = (root) => {
    const L = F.L, A = { layers: [], wins: [], parts: { saturn: [], station: [] } };
    const world = (A.world = new PIXI.Container()); root.addChild(world);
    const layer = (depth) => { const c = new PIXI.Container(); c.depth = depth; A.layers.push(c); world.addChild(c); return c; };

    /* sky: one huge flat colour field, tinted so it can go to night */
    const sky = layer(0), bg = (A.bg = new PIXI.Sprite(F.tex.sq)); bg.width = 4000; bg.height = 4000; bg.position.set(-1500, -1500); bg.tint = pal.field; sky.addChild(bg);
    const stars = layer(0.18); A.stars = [];
    for (let i = 0; i < 90; i++) {
      const s = F.sprite(i % 5 === 0 ? F.tex.star : F.tex.glow, F.rand(-120, L.W + 120), F.rand(-120, L.H + 120), { tint: pal.paper, alpha: 0, scale: i % 5 === 0 ? F.rand(0.12, 0.25) : F.rand(0.05, 0.11) }); s.qaFade = true; /* twinkling stars */
      s.base = F.rand(0.35, 0.95); s.ph = Math.random() * 6; A.stars.push(s); stars.addChild(s);
    }

    /* Saturn: planet body, masked bands, rings behind and in front */
    const sat = layer(0.35), sc = L.portrait ? { x: 205, y: 300, r: 150 } : { x: 340, y: 330, r: 215 };
    const holder = new PIXI.Container(); holder.position.set(sc.x, sc.y); sat.addChild(holder); A.saturnPos = sc;
    const ringPts = (rx, ry, from, to) => { const p = []; for (let i = 0; i <= 24; i++) { const a = from + ((to - from) * i) / 24; p.push(Math.cos(a) * rx, Math.sin(a) * ry); } return p; };
    const ring = (front) => {
      const a0 = front ? 0 : Math.PI, a1 = a0 + Math.PI, o = ringPts(sc.r * 1.75, sc.r * 0.42, a0, a1), i = ringPts(sc.r * 1.28, sc.r * 0.28, a1, a0);
      const c = new PIXI.Container(); c.addChild(F.polyP([...o, ...i], 0xe3dcc6, { jitter: 0.9, sub: 0, shadow: 0.6 }));
      c.addChild(F.polyP([...ringPts(sc.r * 2.0, sc.r * 0.5, a0, a1), ...ringPts(sc.r * 1.85, sc.r * 0.46, a1, a0)], 0xcfc7ad, { jitter: 0.6, sub: 0, shadow: 0, edge: 0 })); c.rotation = -0.3; return c;
    };
    const ringB = ring(false), planet = new PIXI.Container(), ringF = ring(true);
    const body = F.ellP(sc.r, sc.r, 0xece4cf, { shadow: 1.6, n: 44, wob: 0.006 }), bands = new PIXI.Container();
    [[-0.55, 0.22, 0xd9ccaa], [-0.18, 0.2, 0xe4d8b6], [0.2, 0.16, 0xcdbe98], [0.52, 0.14, 0xd9ccaa]].forEach(([y, h, col]) => bands.addChild(Object.assign(F.rectP(sc.r * 2.4, sc.r * h, col, { shadow: 0, jitter: 1.5, sub: 3, edge: 0 }), { y: y * sc.r })));
    const pm = new PIXI.Graphics(); pm.beginFill(0xffffff); pm.drawPolygon(body.pts); pm.endFill(); bands.mask = pm; planet.addChild(body, bands, pm);
    planet.addChild(Object.assign(F.ellP(sc.r * 0.34, sc.r * 0.2, 0xcdbe98, { shadow: 0, edge: 0 }), { x: -sc.r * 0.35, y: sc.r * 0.12 }));
    holder.addChild(ringB, planet, ringF); A.parts.saturn = [planet, ringB, ringF]; A.saturnHolder = holder;

    /* the station, centred on (sx, sy) */
    const st = layer(0.6), S = L.portrait ? 0.74 : 1.02, sx = L.portrait ? 300 : 880, sy = L.portrait ? 650 : 395;
    const stn = (A.station = new PIXI.Container()); stn.position.set(sx, sy); stn.scale.set(S); st.addChild(stn);
    const hull = 0xddd8c6, trim = pal.fieldInk, glass = 0x25414b;
    const mod = (x, y, w, h, nwin, accent) => {
      const m = new PIXI.Container(); m.position.set(x, y); m.addChild(F.rectP(w, h, hull, { jitter: 1.6, sub: 2, shadow: 1.3 }));
      m.addChild(Object.assign(F.rectP(w, 12, accent || trim, { shadow: 0, jitter: 0.8, edge: 0 }), { y: h / 2 - 9 }));
      for (let i = 0; i < nwin; i++) {
        const wx = (i - (nwin - 1) / 2) * 30, w0 = new PIXI.Container(); w0.position.set(wx, -6);
        w0.addChild(F.rectP(20, 16, glass, { shadow: 0, jitter: 0.6, edge: 0 }));
        const lit = F.rectP(20, 16, 0xf2c14e, { shadow: 0, jitter: 0.6, edge: 0 }), glow = F.sprite(F.tex.glow, 0, 0, { tint: 0xf2c14e, add: true, scale: 0.55, alpha: 0.3 }); glow.qaFade = true; /* window glow */
        w0.addChild(lit, glow); w0.lit = lit; w0.glow = glow; m.addChild(w0); A.wins.push(w0);
      }
      stn.addChild(m); return m;
    };
    const tube = (x, y, w, h) => { const t = F.rectP(w, h, trim, { jitter: 0.8, shadow: 1 }); t.position.set(x, y); stn.addChild(t); return t; };
    const tH = tube(0, 0, 400, 20), tV = tube(0, 0, 20, 290);
    const hub = new PIXI.Container(); hub.addChild(F.ellP(46, 46, hull, { shadow: 1.4 }), Object.assign(F.ellP(30, 30, trim, { shadow: 0, edge: 0 })), Object.assign(F.ellP(12, 12, pal.paper, { shadow: 0, edge: 0 }))); stn.addChild(hub);
    const hydro = mod(195, 0, 150, 84, 4, 0x6a9a8b), comms = mod(0, -150, 112, 84, 2), galley = mod(-195, 0, 120, 84, 3), eng = mod(0, 150, 112, 84, 3, pal.ink);
    A.hydro = { x: sx + 195 * S, y: sy, mod: hydro };
    const dish = new PIXI.Graphics(); dish.lineStyle(4, trim); dish.moveTo(0, -40); dish.lineTo(0, -62); dish.beginFill(hull); dish.drawEllipse(0, -66, 22, 8); dish.endFill(); comms.addChild(dish);
    const panel = (x, y, r) => { const p = F.rectP(124, 62, pal.hatch, { jitter: 1.2, shadow: 1.4 }), g = new PIXI.Graphics(); g.lineStyle(2, pal.paper, 0.55); for (let i = -2; i <= 2; i++) { g.moveTo(i * 24, -29); g.lineTo(i * 24, 29); } g.moveTo(-58, 0); g.lineTo(58, 0); p.addChild(g); p.position.set(x, y); p.rotation = r; stn.addChild(p); return p; };
    const panels = [panel(-120, -178, -0.12), panel(120, -178, 0.12), panel(-120, 178, 0.12), panel(120, 178, -0.12)];
    A.parts.station = [tH, tV, hub, hydro, comms, galley, eng, ...panels];
    /* night dim sits over the paper; the emergency lamp sits above the dim */
    const dim = (A.dim = new PIXI.Sprite(F.tex.sq)); dim.width = 4000; dim.height = 4000; dim.position.set(-1500, -1500); dim.tint = pal.night; dim.alpha = 0; dim.qaFade = true; /* the lights-out dim settles at .86 */
    layer(0).addChild(dim);
    const ll = layer(0.6), bc = (A.beacon = new PIXI.Container()); bc.position.set(sx + 195 * S, sy - 52 * S); bc.scale.set(S); bc.alpha = 0; bc.qaFade = true; /* pulsing beacon */ ll.addChild(bc);
    bc.ping = new PIXI.Graphics(); bc.ping.lineStyle(5, pal.lamp, 1); bc.ping.drawCircle(0, 0, 14);
    bc.glow = F.sprite(F.tex.glow, 0, 0, { tint: pal.lamp, add: true, scale: 2.6 }); bc.disc = F.ellP(11, 11, pal.lamp, { shadow: 0 });
    bc.addChild(bc.glow, bc.ping, bc.disc);

    /* foreground rocks and dust: nearest depth */
    const fg = layer(1.5); fg.qaFade = true; /* ambient dust motes */
    const rock = (pts, x, y, s) => { const r = F.polyP(pts, pal.ink, { jitter: 2, sub: 2, shadow: 1.5 }); r.position.set(x, y); r.scale.set(s); fg.addChild(r); return r; };
    A.rocks = [rock([-40, 90, -30, 20, 20, -30, 90, 0, 130, 50, 120, 90], -20, L.H - 70, 1.3), rock([-90, 80, -50, 10, 10, -20, 50, 30, 80, 80], L.W + 10, L.H - 50, 1.1)];
    A.motes = F.fx.motes(fg, 26, L.W, L.H, 1.2, pal.paper, () => 0.35);
    A.update = (dt) => {
      const pf = F.reduced() ? 0.35 : 1;
      A.layers.forEach((l) => { l.x = -F.par.x * l.depth * 22 * pf; l.y = -F.par.y * l.depth * 14 * pf; });
      A.stars.forEach((s) => { s.ph += 0.03 * dt; s.alpha = s.base * (s.on || 0) * (0.65 + 0.35 * Math.sin(s.ph)); });
      A.motes(dt);
    };
    return A;
  };
})();
