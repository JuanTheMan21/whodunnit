/* The case file's sections, each a paper card laid out top-left, built from CASE (the words) and STAGE.casefile (which section shows
   which CASE.scenes entry and which narrator clip). No story words live here. Each builder returns a card { w, h, hear } where
   hear is the "hear it" button (or null); the caller scrolls them. Nothing in the file helps the player deduce anything:
   it only repeats what the intro already said and showed. */
(function () {
  const pal = F.pal, I = () => pal.ink, TYPE = () => F.font.type, CUT = () => F.font.cut, CF = (F.cfParts = {});
  const sz = () => (F.L.portrait ? 21 : 22), small = () => Math.max(20, sz() - 3), K = () => (F.L.portrait ? 0.8 : 1); /* small type and polaroids never render under 9 CSS px, even on a phone held sideways */

  /* a text node at (x, y) wrapped to w; returns it (h = its height) */
  const T = (parent, text, x, y, w, size, o = {}) => { const t = F.txt(text, size, o.color === undefined ? I() : o.color, { font: o.font || F.font.body, weight: o.weight || "700", ls: o.ls, wrap: w, align: o.align }); t.position.set(x, y); parent.addChild(t); return t; };
  const mh = (text, w, size, o = {}) => F.measure(text, size, { font: o.font || F.font.body, weight: o.weight || "700", ls: o.ls, wrap: w, align: o.align }).h;

  /* a "hear it" button: a paper chip with a play triangle (drawn, because the glyph is an emoji on some phones) */
  const hearBtn = (voice) => {
    const b = F.ui.button(STAGE.casefile.hear.toUpperCase(), { w: 200, h: Math.max(56, F.minTap()), size: 26, color: pal.warm, tap: "hear " + voice }), t = b.children[1];
    t.x += 18; const tri = F.polyP([-9, -11, 11, 0, -9, 11], I(), { shadow: 0, jitter: 0.3, edge: 0 }); tri.position.set(t.x - t.width * t.scale.x / 2 - 18, 0); b.addChild(tri);
    b.voice = voice; return b;
  };

  /* a card: band (the heading), then rows [{ h, put(node, y), gap }], then the hear button */
  const card = (w, head, rows, voice) => {
    const c = new PIXI.Container(), pad = 22, band = 40; let y = band + 16;
    const hb = voice ? hearBtn(voice) : null; if (hb) rows.push({ h: hb.bh, put: (n, yy) => { hb.position.set(pad + hb.bw / 2, yy + hb.bh / 2); n.addChild(hb); }, gap: 0 });
    const ys = rows.map((r) => { const at = y; y += r.h + (r.gap === undefined ? 12 : r.gap); return at; }), h = y + 16;
    const base = F.rectP(w, h, pal.paper, { jitter: 1.6, sub: 3, shadow: 1.2 }); base.position.set(w / 2, h / 2); c.addChild(base); c.isCard = true; c.qaBody = base.body; c.w = w; c.h = h;
    const bd = F.rectP(w, band, pal.lamp, { jitter: 1, shadow: 0, edge: 0 }); bd.position.set(w / 2, band / 2); c.addChild(bd);
    const lb = F.txt(head, 28, I(), { ls: 4 }); lb.anchor.set(0, 0.5); lb.position.set(pad, band / 2 + 1); c.addChild(lb);
    rows.forEach((r, i) => r.put(c, ys[i])); c.hear = hb; return c;
  };
  const para = (text, w, size, o = {}) => ({ h: mh(text, w, size, o), put: (n, y) => T(n, text, 22, y, w, size, o) });
  const at = (w, ref) => ({ iw: w - 44, text: F.introArt.text(ref) });

  CF.victim = (w, s) => {
    const { iw, text } = at(w, s.ref), k = F.L.portrait ? 0.9 : 1;
    return card(w, s.head, [
      { h: 190 * k, put: (n, y) => { const p = F.polaroid("victim"); p.scale.set(k); p.position.set(w / 2, y + 95 * k); p.rotation = -0.03; n.addChild(p); } },
      para(text, iw, sz()),
    ], s.voice);
  };

  /* the 2x2 map: the same tiles as the hub, with a "body found" tag and the forensic marker on the room where he was found */
  CF.map = (w, s) => {
    const iw = w - 44, g = 14, tw = (iw - g) / 2, th = tw * 0.62;
    return card(w, s.head, [{ h: 2 * th + g, put: (n, y) => {
      CASE.rooms.forEach((room, i) => {
        const col = i % STAGE.map.cols, row = Math.floor(i / STAGE.map.cols), t = new PIXI.Container(); t.position.set(22 + col * (tw + g) + tw / 2, y + row * (th + g) + th / 2); t.rotation = (STAGE.map.tilt[i] || 0) * 0.6; n.addChild(t);
        const art = F.room.tile(room, tw, th); t.addChild(art); art.cacheAsBitmap = true;
        const plate = new PIXI.Container(); plate.position.set(0, th / 2 - 20); plate.addChild(F.rectP(tw - 24, 32, pal.paper, { jitter: 1, sub: 1, shadow: 0.8 })); plate.isCard = true; plate.qaBody = plate.children[0].body;
        const pt = F.txt(room, 22, I()); pt.anchor.set(0.5); F.fit(pt, tw - 40); plate.addChild(pt); t.addChild(plate);
        if (room === CASE.bodyFound) {
          const m = F.bodyMarker(); m.scale.set(0.8); m.position.set(0, -4); t.addChild(m);
          const tag = new PIXI.Container(); tag.isCard = true; tag.position.set(0, -th / 2 + 18); const bg = F.rectP(tw - 30, 28, pal.red, { jitter: 0.8, sub: 1, shadow: 0.8 }); tag.addChild(bg); tag.qaBody = bg.body;
          const bt = F.txt(STAGE.casefile.body, 20, pal.paper, { ls: 2 }); bt.anchor.set(0.5); F.fit(bt, tw - 44); tag.addChild(bt); t.addChild(tag);
        }
      });
    } }], s.voice);
  };

  /* the crew: the scene line, then a polaroid (hands and all) beside role, line and motive for each of them */
  CF.crew = (w, s) => {
    const { iw, text } = at(w, s.ref), k = K(), tx = 22 + 150 * k + 16, cw = w - tx - 22, size = sz(), sm = small();
    const rows = [para(text, iw, size)];
    CASE.ORDER.forEach((id) => {
      const u = CASE.SUS[id], role = u.role.toUpperCase(), motive = "Motive: " + u.why, hr = mh(role, cw, sm, { font: TYPE(), ls: 1 }), hl = mh(u.line, cw, size), hm = mh(motive, cw, size, { weight: "800" });
      rows.push({ h: Math.max(190 * k, hr + hl + hm + 14), put: (n, y) => {
        const p = F.polaroid(id); p.scale.set(k); p.position.set(22 + 75 * k, y + 95 * k); p.rotation = (CASE.ORDER.indexOf(id) % 2 ? 1 : -1) * 0.03; n.addChild(p);
        T(n, role, tx, y, cw, sm, { font: TYPE(), ls: 1 }); T(n, u.line, tx, y + hr + 4, cw, size); T(n, motive, tx, y + hr + hl + 10, cw, size, { weight: "800" });
      } });
    });
    return card(w, s.head, rows, s.voice);
  };

  /* the evidence: the scene line, then the three things in reach of everyone, each drawn the same way */
  CF.evidence = (w, s) => {
    const { iw, text } = at(w, s.ref), rq = F.game.recon().find((r) => r.key === STAGE.reach.key), cw = iw / 3, size = sz() - 1, isz = 70, lh = Math.max(...rq.opts.map((o) => mh(o, cw - 10, size, { align: "center", weight: "800" })));
    return card(w, s.head, [
      para(text, iw, size + 1),
      { h: small() + 3, gap: 10, put: (n, y) => T(n, STAGE.reach.sub.toUpperCase(), 22, y, iw, small(), { font: TYPE(), ls: 2 }) },
      { h: isz + 18 + lh, put: (n, y) => STAGE.reach.props.forEach((pid, k) => {
        const x = 22 + cw * (k + 0.5), it = F.reach(pid, "file", isz); it.position.set(x, y + isz / 2); n.addChild(it);
        const t = T(n, rq.opts[k], x - cw / 2 + 5, y + isz + 18, cw - 10, size, { align: "center", weight: "800" }); t.qaTell = "reach-file-label"; t.qaTellSize = true;
      }) },
    ], s.voice);
  };

  /* the job, then the rules */
  CF.job = (w, s) => {
    const { iw, text } = at(w, s.ref), R = CASE.rules, size = sz();
    return card(w, s.head, [
      para(text, iw, size),
      { h: 4, gap: 4, put: (n, y) => { const l = F.rectP(iw, 3, I(), { shadow: 0, jitter: 0.4, edge: 0 }); l.position.set(w / 2, y + 2); l.alpha = 1; n.addChild(l); } },
      para(R.head, iw, 30, { font: CUT(), weight: "900" }),
      ...R.lines.map((l) => para(l, iw, size - 1)),
    ], s.voice);
  };
})();
