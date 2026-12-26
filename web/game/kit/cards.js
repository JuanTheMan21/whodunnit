/* Text on paper: measure first, build the card from the measured height. Also the word-by-word "say" reveal.
   Nothing here uses a fixed card height; callers can ask for a height (F.cardH) before anything is drawn. */
(function () {
  const BODY = '"Archivo", "Helvetica Neue", Arial, sans-serif', TYPE = '"Courier Prime", monospace', CUT = '"Londrina Solid", "Arial Black", Impact, sans-serif';
  F.font = { body: BODY, type: TYPE, cut: CUT };
  const sty = (size, o = {}) => new PIXI.TextStyle({
    fontFamily: o.font || BODY, fontWeight: o.weight || "800", fontSize: size, letterSpacing: o.ls || 0,
    wordWrap: !!o.wrap, wordWrapWidth: o.wrap || 0, lineHeight: o.lh || 0, align: o.align || "left",
  });
  F.measure = (text, size, o = {}) => { const m = PIXI.TextMetrics.measureText(text, sty(size, o)); return { w: m.width, h: m.height, lines: m.lines.length }; };

  /* greedy word flow, the same rule the reveal uses: { items:[{w,x,y}], h } */
  F.flow = (text, size, maxW, o = {}) => {
    const sp = size * 0.32, lh = size * 1.3, items = []; let x = 0, y = 0;
    text.split(" ").forEach((w) => {
      const ww = PIXI.TextMetrics.measureText(w, sty(size, o)).width;
      if (x + ww > maxW && x > 0) { x = 0; y += lh; }
      items.push({ w, x, y }); x += ww + sp;
    });
    return { items, h: y + lh, lh, sp };
  };

  /* Words lay down one by one, timed to the voice clip (or soft blips when sound is off). Reports its height up front. */
  F.say = (parent, text, o) => {
    const fl = F.flow(text, o.size, o.maxW), c = new PIXI.Container(), tl = gsap.timeline({ paused: true }), nodes = [];
    parent.addChild(c); c.position.set(o.x, o.y); c.h = fl.h;
    fl.items.forEach((it) => { const t = F.txt(it.w, o.size, o.color || F.pal.ink, { font: BODY, weight: "800" }); t.position.set(it.x, it.y); t.alpha = 0; c.addChild(t); nodes.push(t); });
    const wt = fl.items.map((i) => i.w.length + 2), tot = wt.reduce((a, b) => a + b, 0), dur = (o.dur || fl.items.length * 0.34) * 0.92; let acc = 0;
    nodes.forEach((t, i) => {
      const at = (acc / tot) * dur; acc += wt[i]; const oy = t.y;
      tl.set(t, { alpha: 1 }, at).fromTo(t, { y: oy + 14 }, { y: oy, duration: 0.32, ease: "back.out(2)" }, at);
      tl.call(() => { if (!o.voiced) F.sfx.blip(o.pitch || 1); o.onWord && o.onWord(i); }, null, at);
    });
    tl.call(() => o.done && o.done(), null, dur + 0.35);
    return { c, tl, nodes, h: fl.h };
  };

  /* Vertical stack of text parts: [{ text, size, font, weight, color, ls, lh, align, gap, say }]. Pure measuring. */
  F.stackLayout = (w, parts, o = {}) => {
    const pad = o.pad === undefined ? 22 : o.pad, padL = o.padL === undefined ? pad : o.padL, iw = w - padL - pad;
    let y = o.top !== undefined ? o.top : o.band ? o.band.h + 16 : o.label ? 42 : pad;
    const rows = parts.map((p, i) => {
      const h = p.say ? F.flow(p.text, p.size, iw, p).h : F.measure(p.text, p.size, { ...p, wrap: iw }).h, r = { y, h };
      y += h + (i < parts.length - 1 ? (p.gap === undefined ? 8 : p.gap) : 0); return r;
    });
    return { rows, iw, padL, h: Math.max(o.minH || 0, y + (o.bottom === undefined ? 20 : o.bottom)) };
  };
  F.cardH = (label, text, w, size, o = {}) => F.stackLayout(w, [{ text, size, say: o.say }], { label, ...o }).h;

  /* A paper card whose height comes from its text. Origin = centre. card.say(opts) reveals the part marked say:true. */
  F.stackCard = (w, parts, o = {}) => {
    const lay = F.stackLayout(w, parts, o), h = lay.h, c = new PIXI.Container(), I = F.pal.ink;
    const base = F.rectP(w, h, o.color === undefined ? F.pal.paper : o.color, { jitter: 1.8, sub: 3, shadow: o.shadow === undefined ? 1.6 : o.shadow });
    c.addChild(base); c.w = w; c.h = h; c.isCard = true; c.qaBody = base.body; c.lay = lay;
    if (o.band) {
      c.addChild(Object.assign(F.rectP(w, o.band.h, F.pal.lamp, { jitter: 1.2, shadow: 0, edge: 0 }), { y: -h / 2 + o.band.h / 2 }));
      const lb = F.txt(o.band.text, o.band.size || 30, I, { ls: o.band.ls || 4 }); lb.anchor.set(0.5); lb.position.set(0, -h / 2 + o.band.h / 2 + 1); c.addChild(lb);
    }
    if (o.label) { const l = F.txt(o.label, 13, I, { font: TYPE, weight: "700", ls: 2 }); F.fit(l, w - 40); l.alpha = 0.7; l.qaFade = true; /* a long role shrinks to the card */ /* static dim label, not a fade */ l.position.set(-w / 2 + 20, -h / 2 + 12); c.addChild(l); c.labelText = l; }
    let si = -1;
    parts.forEach((p, i) => {
      if (p.say) { si = i; return; }
      const t = F.txt(p.text, p.size, p.color === undefined ? I : p.color, { font: p.font || BODY, weight: p.weight || "800", ls: p.ls, lh: p.lh, align: p.align, wrap: lay.iw });
      if (p.align === "center") { t.anchor.set(0.5, 0); t.x = -w / 2 + lay.padL + lay.iw / 2; } else t.x = -w / 2 + lay.padL;
      t.y = -h / 2 + lay.rows[i].y; c.addChild(t);
    });
    if (si >= 0) c.say = (so) => F.say(c, parts[si].text, { ...so, x: -w / 2 + lay.padL, y: -h / 2 + lay.rows[si].y, maxW: lay.iw, size: parts[si].size });
    o.deco && o.deco(c, h);
    return c;
  };

  /* Label + body text. Shrinks the font in steps (to o.min, default 20) until the card fits o.maxH. */
  F.fitCard = (label, text, w, o = {}) => {
    const min = o.min || 20, maxH = o.maxH || 1e9; let size = o.size || 28;
    const mk = (s) => [{ text, size: s, say: o.say, color: o.color }];
    while (size > min && F.stackLayout(w, mk(size), { label, ...o }).h > maxH) size -= 2;
    const c = F.stackCard(w, mk(size), { label, ...o }); c.size = size; c.fits = c.h <= maxH; return c;
  };
})();
