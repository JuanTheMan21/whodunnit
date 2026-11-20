/* Shared UI pieces: paper buttons, the strikes counter, the coach strip, and the modal (a paper card on a scrim).
   A modal replaces F.input while open and restores it on close; tapping the scrim dismisses it unless it is locked. */
(function () {
  const U = (F.ui = {}), I = () => F.pal.ink, TYPE = () => F.font.type;

  U.scrim = (layer, a = 0.7) => {
    const sc = new PIXI.Sprite(F.tex.sq); sc.width = sc.height = 4000; sc.position.set(-2000, -2000); sc.tint = I(); sc.alpha = 0; sc.qaFade = true; sc.qaScrim = true; sc.qaOver = "modal scrim";
    layer.addChild(sc); gsap.to(sc, { alpha: a, duration: 0.25 }); return sc;
  };

  /* A paper button, origin centre. Hit area = the button, at least 44pt. Returns the container with .rect set by U.place. */
  U.button = (label, o = {}) => {
    const h = Math.max(o.h || 64, F.minTap()), w = o.w || 220, c = new PIXI.Container();
    c.addChild(F.rectP(w, h, o.color === undefined ? F.pal.lamp : o.color, { jitter: 1.4, sub: 2, shadow: 1.2 }));
    const t = F.txt(label, o.size || 34, I(), { ls: 2, align: "center" }); t.anchor.set(0.5); F.fit(t, w - 24); c.addChild(t);
    c.isCard = true; c.qaBody = c.children[0].body; c.qaTap = o.tap || label; c.qaRect = { x: -w / 2, y: -h / 2, w, h }; c.bw = w; c.bh = h;
    return c;
  };
  U.hit = (n, x, y) => { const l = n.toLocal({ x, y }, F.frame); return Math.abs(l.x) <= n.bw / 2 && Math.abs(l.y) <= n.bh / 2; };

  /* strikes: three round tokens, a cross stamped into each one used. Top left, clear of the HUD. */
  U.strikes = (parent, used = 0, belowHud = false) => {
    const c = new PIXI.Container(), ins = F.insets(); c.position.set(18 + ins.l, belowHud ? F.hudBottom() + 4 : 14 + ins.t); parent.addChild(c);
    const lb = F.txt("STRIKES", 16, F.pal.paper, { font: TYPE(), weight: "700", ls: 2 }); lb.alpha = 0.8; lb.qaFade = true; c.addChild(lb);
    c.qaBox = "strikes"; c.dots = [];
    for (let i = 0; i < CASE.strikes; i++) {
      const d = new PIXI.Container(); d.position.set(14 + i * 38, 42); const g = new PIXI.Graphics(); g.lineStyle(3, F.pal.paper, 0.85); g.drawCircle(0, 0, 13); d.addChild(g); c.addChild(d); c.dots.push(d);
    }
    c.set = (n, anim) => c.dots.forEach((d, i) => {
      if (i >= n || d.used) return; d.used = true;
      const dot = F.ellP(13, 13, F.pal.red, { shadow: 0.5 }); d.addChild(dot);
      const x = new PIXI.Graphics(); x.lineStyle(3.5, F.pal.paper, 1, 0.5); x.moveTo(-6, -6); x.lineTo(6, 6); x.moveTo(6, -6); x.lineTo(-6, 6); d.addChild(x);
      if (anim) { dot.scale.set(2.6); dot.alpha = 0; gsap.to(dot, { alpha: 1, duration: 0.05 }); gsap.to(dot.scale, { x: 1, y: 1, duration: 0.25, ease: "power4.in" }); }
    });
    c.set(used, false); return c;
  };

  /* coach: a small tip card (paper, warm), with a 44pt dismiss at its right end. The text is fitted, never fixed.
     c.x2 is the dismiss button (its bw/bh are its hit size); the owner of the input routes taps there to F.guide.hit. */
  U.coach = (parent, text, y, dismiss, o = {}) => {
    const mt = F.minTap(), w = o.w || Math.min(F.L.W - 36, F.L.portrait ? 500 : 760), c = F.stackCard(w, [{ text, size: F.L.portrait ? 20 : 22, weight: "700" }], { top: 10, bottom: 10, padL: 16, pad: dismiss ? mt + 14 : 16, minH: mt + 12, shadow: 1, color: F.pal.warm });
    c.position.set(o.x === undefined ? F.L.cx : o.x, y + c.h / 2); c.qaBox = "coach"; c.qaTell = null; parent.addChild(c);
    if (dismiss) {
      const b = U.button("", { w: mt, h: mt, color: F.pal.paper, tap: "dismiss tip" }), x = new PIXI.Graphics(); x.lineStyle(4, I(), 1, 0.5); x.moveTo(-9, -9); x.lineTo(9, 9); x.moveTo(9, -9); x.lineTo(-9, 9);
      b.addChild(x); b.position.set(w / 2 - mt / 2 - 6, 0); c.addChild(b); c.x2 = b;
    }
    return c;
  };

  /* modal: { band, parts:[{text,size,min,...}], buttons:[{label,fn,color,keep}], dismiss, locked, deco, w, tag }
     Returns { card, close }. Font sizes step down together (not below `min`) until the card fits the free height. */
  U.modal = (o) => {
    const L = F.L, ins = F.insets(), layer = F.uiLayer, prevInput = F.input, top = Math.max(F.hudBottom() + 8, 8), bot = L.H - ins.b - 10, maxH = bot - top;
    const w = o.w || Math.min(L.W - 40, L.portrait ? 480 : 700), bh = Math.max(60, F.minTap()), nb = (o.buttons || []).length, bw = nb > 1 ? Math.min(220, (w - 44 - 14 * (nb - 1)) / nb) : Math.min(260, w - 60);
    const stack = (k) => o.parts.map((p) => ({ ...p, size: Math.max(p.min || 20, Math.round(p.size * k)) }));
    let k = 1, card;
    const mk = () => F.stackCard(w, stack(k), { band: o.band && { h: 44, text: o.band, size: 32, ls: 5 }, pad: 28, bottom: (nb ? bh + 36 : 22), shadow: 2, top: o.band ? 60 : 26 });
    card = mk(); while (card.h > maxH && k > 0.62) { card.destroy({ children: true }); k -= 0.06; card = mk(); }
    const root = new PIXI.Container(); layer.addChild(root);
    const scrim = U.scrim(root, o.scrimA || 0.7);
    const g = new PIXI.Container(); g.addChild(card); g.position.set(L.cx, Math.max(top + card.h / 2, Math.min(bot - card.h / 2, (top + bot) / 2))); root.addChild(g);
    g.qaBox = "modal"; g.qaModal = g.qaOver = o.tag || "modal paper card on a scrim"; g.qaBody = card.qaBody; g.isCard = false;
    const btns = (o.buttons || []).map((b, i) => {
      const n = U.button(b.label, { w: bw, h: bh, size: 28, color: b.color, tap: b.tap || b.label }); n.position.set((i - (nb - 1) / 2) * (bw + 14), card.h / 2 - bh / 2 - 18); card.addChild(n); n.def = b; return n;
    });
    o.deco && o.deco(card, card.h);
    g.alpha = 0; g.scale.set(0.8); g.rotation = -0.04;
    gsap.to(g, { alpha: 1, duration: 0.01 }); gsap.to(g.scale, { x: 1, y: 1, duration: 0.45, ease: "back.out(1.6)" }); gsap.to(g, { rotation: 0.005, duration: 0.5, ease: "back.out(2)" });
    const h = { card, root, g, buttons: btns, open: true };
    h.close = (quiet) => {
      if (!h.open) return; h.open = false; F.input = prevInput; if (F.current && F.current.modal === h) F.current.modal = null;
      const all = []; const walk = (n) => { all.push(n, n.scale, n.position); (n.children || []).forEach(walk); }; walk(root); gsap.killTweensOf(all); root.destroy({ children: true }); if (!quiet) o.onclose && o.onclose();
      if (!quiet && !o.noSettle) gsap.delayedCall(0.4, () => F.settle(true)); /* a modal that just closed leaves the scene waiting for input */
    };
    F.input = {
      down: (x, y) => {
        const b = btns.find((n) => U.hit(n, x, y));
        if (b) { F.sfx.slap(); if (b.def.fn) b.def.fn(h); if (!b.def.keep) h.close(); return; }
        const l = card.toLocal({ x, y }, F.frame);
        if (!o.locked && (Math.abs(l.x) > card.w / 2 || Math.abs(l.y) > card.h / 2)) h.close();
      },
      move: () => {}, up: () => {},
    };
    if (F.current) F.current.modal = h;
    F.sfx.slap(); gsap.delayedCall(0.6, () => F.settle(true));
    return h;
  };
})();
