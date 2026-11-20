/* The reconstruction strip (4 slots, fixed at the bottom, in the thumb zone), the paper chooser and the Accuse button.
   Hard rule: NOTHING here may differ between a right and a wrong choice. Same stamp, same sound, same colours, no hints,
   and no feedback at all until Accuse. The strip only ever reads the player's own picks from F.game.view().slots. */
(function () {
  const pal = F.pal, I = () => pal.ink, TYPE = () => F.font.type;
  const SLOTS = STAGE.slots, S = (F.boardStrip = { SLOTS });
  const recon = () => F.game.recon();
  S.opts = (i) => (i < 3 ? recon()[i].opts : CASE.ORDER.map((id) => CASE.SUS[id].name));
  S.q = (i) => (i < 3 ? recon()[i].q : "Who did it?");
  /* a stored value -> the option index to display (slots 0-2 store the index, slot 3 stores a suspect id) */
  S.idx = (i, v) => (v === null || v === undefined ? null : i < 3 ? v : CASE.ORDER.indexOf(v));
  S.val = (i, k) => (i < 3 ? k : CASE.ORDER[k]);
  /* the "with what" question shows the same small picture beside each option (STAGE.reach.props, in option order); nothing marks one */
  S.icon = (i, k) => (i < 3 && recon()[i].key === STAGE.reach.key ? STAGE.reach.props[k] : null);

  /* One font size for every tag: the largest at which every option's longest word fits the tag and the wrapped text fits its height. */
  S.tagSize = (w, h) => {
    const all = SLOTS.flatMap((_, i) => S.opts(i)), f = { font: F.font.cut, weight: "900" };
    for (let size = 34; size > 12; size -= 1) {
      const ok = all.every((o) => o.split(" ").every((x) => F.measure(x, size, f).w <= w - 24) && F.measure(o, size, { ...f, wrap: w - 24, align: "center" }).h <= h - 26);
      if (ok) return size;
    }
    return 12;
  };
  /* dim scrim behind every modal (chooser, zoom); a tap on it closes the modal */
  S.scrim = (B, a = 0.7) => F.ui.scrim(B.zoomLayer, a);

  const tag = (w, h, text) => {
    const c = new PIXI.Container(), g = new PIXI.Graphics(); c.addChild(F.rectP(w, h, pal.paper, { jitter: 1.2, sub: 1, shadow: 0.7 }));
    g.lineStyle(4, I(), 1); g.drawRect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12); c.addChild(g);
    const t = F.txt(text, S.tagSize(w, h), I(), { wrap: w - 24, align: "center" }); t.anchor.set(0.5); /*FIT*/ c.addChild(t);
    c.isCard = true; c.qaGroup = "slot-tags"; c.rotation = F.rand(-0.04, 0.04); return c;
  };

  S.build = (B, parent) => {
    const L = F.L, ins = F.insets(), bw = L.portrait ? 500 : 660, gap = 8, sw = (bw - 20 - gap * 3) / 4, sh = Math.max(104, F.minTap());
    const bh = sh + 20, bx = L.cx - bw / 2, by = L.H - ins.b - 14 - bh, root = new PIXI.Container();
    const bar = F.polyP([0, 0, bw, 0, bw, bh, 0, bh], pal.paper, { jitter: 2, sub: 3 }); bar.position.set(bx, by); bar.rotation = -0.004; root.addChild(bar);
    root.qaBox = "strip"; root.qaCover = true; /* fixed overlay: board content must be pannable clear of it */ root.qaBody = bar.body; B.strip = { root, top: by, bx, by, bw, bh, sw, sh, slots: [], rects: [] };
    SLOTS.forEach((title, i) => {
      const x = bx + 10 + i * (sw + gap) + sw / 2, y = by + bh / 2, sl = new PIXI.Container(); sl.position.set(x, y); root.addChild(sl);
      const d = new PIXI.Graphics(); d.lineStyle(3, I(), 0.35); const w = sw - 10, h = sh - 8, seg = 9;
      for (let k = 0; k < w; k += seg * 2) { d.moveTo(-w / 2 + k, -h / 2); d.lineTo(-w / 2 + Math.min(k + seg, w), -h / 2); d.moveTo(-w / 2 + k, h / 2); d.lineTo(-w / 2 + Math.min(k + seg, w), h / 2); }
      for (let k = 0; k < h; k += seg * 2) { d.moveTo(-w / 2, -h / 2 + k); d.lineTo(-w / 2, -h / 2 + Math.min(k + seg, h)); d.moveTo(w / 2, -h / 2 + k); d.lineTo(w / 2, -h / 2 + Math.min(k + seg, h)); }
      d.qaFade = true; /* static faint dashes */ sl.addChild(d);
      const lb = F.txt(title.toUpperCase(), 15, I(), { font: TYPE(), weight: "700", ls: 1 }); lb.anchor.set(0.5, 0); lb.position.set(0, -h / 2 + 8); lb.alpha = 0.75; lb.qaFade = true; F.fit(lb, sw - 14); sl.addChild(lb);
      const plus = new PIXI.Graphics(); plus.lineStyle(4, I(), 0.4); plus.moveTo(-9, 14); plus.lineTo(9, 14); plus.moveTo(0, 5); plus.lineTo(0, 23); plus.qaFade = true; sl.addChild(plus); sl.plus = plus;
      sl.qaBox = "slot:" + i; sl.qaAllow = ["strip"]; sl.qaTap = "slot"; sl.qaRect = { x: -sw / 2, y: -sh / 2, w: sw, h: sh }; sl.qaBody = d;
      B.strip.slots.push(sl); B.strip.rects.push({ x: x - sw / 2, y: y - sh / 2, w: sw, h: sh });
    });
    parent.addChild(root);
    F.game.view().slots.forEach((v, i) => v !== null && S.fill(B, i, S.idx(i, v), false));
    return B.strip;
  };

  /* lay the chosen option into slot i as a stamped tag */
  S.fill = (B, i, k, anim = true) => {
    const st = B.strip, sl = st.slots[i]; if (k === null || k === undefined) return;
    if (sl.tag) sl.tag.destroy({ children: true }); sl.plus.visible = false;
    const t = (sl.tag = tag(st.sw - 10, st.sh - 8 - 24, S.opts(i)[k])); t.position.set(0, 16); /* leaves the slot title visible above the tag */ sl.addChild(t);
    if (!anim) return;
    t.alpha = 0; t.scale.set(1.7); const r = t.rotation; t.rotation = r + 0.2;
    gsap.timeline().set(t, { alpha: 1 }).to(t.scale, { x: 1, y: 1, duration: 0.12, ease: "power4.in" }, 0).to(t, { rotation: r, duration: 0.3, ease: "back.out(2)" }, 0)
      .call(() => { F.sfx.thunk(); F.shake(4, 0.2); F.fx.puff(sl.x, sl.y + 20, B.root); }, null, 0.12);
  };

  /* the paper chooser, anchored just above the strip. cols falls back to 2 when one column would not fit. */
  S.openChooser = (B, i) => {
    S.closeChooser(B, true); const scrim = S.scrim(B), st = B.strip, opts = S.opts(i), L = F.L, w = st.bw, optH = Math.max(68, F.minTap()), g = 8;
    const avail = st.top - 10 - B.view.y - 6, textH = F.cardH(SLOTS[i].toUpperCase(), S.q(i), w, 26);
    const need = (cols) => textH + 12 + Math.ceil(opts.length / cols) * (optH + g) + 14, cols = need(1) <= avail ? 1 : 2, optsH = Math.ceil(opts.length / cols) * (optH + g) - g;
    const card = F.stackCard(w, [{ text: S.q(i), size: 26 }], { label: SLOTS[i].toUpperCase(), bottom: 12 + optsH + 14, shadow: 2 }), h = card.h;
    card.qaBox = "chooser"; card.qaModal = card.qaOver = "modal paper chooser on a scrim"; card.qaAllow = ["w:*"]; /* overlays the pannable board by design */
    const ow = (card.lay.iw - g * (cols - 1)) / cols, rects = [];
    const yTop = -h / 2 + (card.lay.rows[0].y + card.lay.rows[0].h) + 12;
    opts.forEach((txt, k) => {
      const col = k % cols, row = Math.floor(k / cols), x = -w / 2 + card.lay.padL + col * (ow + g) + ow / 2, y = yTop + row * (optH + g) + optH / 2, o = new PIXI.Container();
      o.addChild(F.rectP(ow, optH, pal.paper, { jitter: 1, sub: 1, shadow: 0.5 })); const b = new PIXI.Graphics(); b.lineStyle(3, I(), 1); b.drawRect(-ow / 2 + 2, -optH / 2 + 2, ow - 4, optH - 4); o.addChild(b);
      const ic = S.icon(i, k), tw = ow - 20 - (ic ? 76 : 0), t = F.txt(txt, 32, I(), { wrap: tw, align: "center" }); t.anchor.set(0.5); F.fit(t, tw); o.addChild(t); o.isCard = true;
      if (ic) { const pic = F.reach(ic, "chooser", 46); pic.position.set(-ow / 2 + 14 + 38, -4); t.x = 38; o.addChild(pic); } o.qaGroup = "chooser-options"; o.qaBody = o.children[0].body;
      o.qaTap = "option"; o.qaRect = { x: -ow / 2, y: -optH / 2, w: ow, h: optH }; o.position.set(x, y); card.addChild(o);
      rects.push({ x: x - ow / 2, y: y - optH / 2, w: ow, h: optH });
    });
    card.position.set(L.cx, st.top - 10 - h / 2); const cx = card.x, cy = card.y; B.zoomLayer.addChild(card);
    B.choose = { i, card, scrim, rects: rects.map((r) => ({ x: r.x + cx, y: r.y + cy, w: r.w, h: r.h })), box: { x: cx - w / 2, y: cy - h / 2, w, h } };
    if (B.accuse) B.accuse.visible = false;
    F.lay(gsap.timeline(), card, 0, { x: 0, y: 70, r: 0.03 }, 0.4); F.sfx.slap();
    gsap.delayedCall(0.5, () => F.settle(true));
  };
  S.closeChooser = (B, quiet) => {
    const c = B.choose; if (!c) return; B.choose = null; c.card.destroy({ children: true }); c.scrim.destroy();
    if (B.accuse && F.game.view().filled) B.accuse.visible = true; if (!quiet) F.settle(true);
  };

  /* Accuse button: slams in once all four slots are filled */
  S.makeAccuse = (B, parent) => {
    const L = F.L, st = B.strip, h = Math.max(64, F.minTap()), w = 230, c = new PIXI.Container();
    c.addChild(F.rectP(w, h, pal.lamp, { jitter: 1.4, sub: 2, shadow: 1.2 })); const t = F.txt("ACCUSE", 44, I(), { ls: 3 }); t.anchor.set(0.5); c.addChild(t);
    c.isCard = true; c.qaBody = c.children[0].body; c.position.set(L.portrait ? L.cx : st.bx + st.bw + 24 + w / 2, L.portrait ? st.top - 14 - h / 2 : st.by + st.bh / 2); /* wide: beside the strip, so it never covers board content */ c.qaBox = "accuse"; /* floating action button: NOT exempt. It must not cover board text (the board pans clear, and in portrait it floats in the bottom padding) */ c.qaAllow = [];
    c.qaTap = "accuse"; c.qaRect = { x: -w / 2, y: -h / 2, w, h }; c.visible = false; c.rect = { x: c.x - w / 2, y: c.y - h / 2, w, h }; parent.addChild(c); B.accuse = c; return c;
  };
  S.slam = (B) => {
    const c = B.accuse; if (c.visible || B.choose) return; c.visible = true; c.alpha = 1; c.scale.set(3.2);
    gsap.to(c.scale, { x: 1, y: 1, duration: 0.14, ease: "power4.in", onComplete: () => { F.sfx.slap(); F.sfx.drum(); F.shake(9, 0.3); F.hitstop(40); F.fx.confetti(c.x, c.y, 36, F.fxLayer, 0.7); gsap.fromTo(c.scale, { x: 1.08, y: 0.92 }, { x: 1, y: 1, duration: 0.5, ease: "elastic.out(1.2,.4)" }); } });
  };
})();
