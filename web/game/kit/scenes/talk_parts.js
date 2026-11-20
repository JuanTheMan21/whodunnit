/* Talk layout and the small cards, split out of talk.js: the column plan (measured, the medallion shrinks first if the column would
   meet the tray), the heard-statement chips and the hand of question cards. */
(function () {
  const pal = F.pal, I = pal.ink, TYPE = () => F.font.type, CUT = () => F.font.cut;
  /* vertical blocks from measured needs; the medallion shrinks first if the column would meet the tray */
  const plan = (who) => {
    const L = F.L, P = L.portrait, tr = L.tray, mt = F.minTap(), cw = P ? 476 : 560, cx = P ? L.cx : 940, top = Math.max(70, F.hudBottom() + 4);
    const chipH = Math.max(64, mt), handH = Math.max(88, mt), QH = P ? 96 : 84, AH = P ? 156 : 132, g = P ? 10 : 8;
    let r = P ? 104 : 200, p; const rsv = who && F.guide.text({ scene: "talk", who }) ? 84 : 0; /* room for the tip card above the tray */
    for (;;) {
      const colTop = P ? top + 2 * (r + 14) + 14 : top + 6;
      p = { cw, cx, chipH, handH, r, QH, AH, size: 26, qTop: colTop, aTop: colTop + QH + g };
      p.cTop = p.aTop + AH + g; p.hTop = p.cTop + chipH + g; p.pTop = P ? p.hTop + handH + 4 : 330 + r + 26;
      if (!P || p.pTop + 34 <= tr.y - 4 - rsv || r <= 64) break; r -= 8;
    }
    p.mx = P ? L.cx : 330; p.my = P ? top + p.r + 14 : 330; p.top = top;
    return p;
  };

  /* a dragged exhibit rides 48 CSS px above a touch, so a finger never hides it (the same on every screen size) */
  const lift = () => (F.ptr.touch ? 48 / F.scale : 0);
  const chipFit = (text, w) => { let s = 24; while (s > 15 && F.measure(text, s, { font: CUT(), weight: "900" }).w > w - 16) s -= 1; return s; };

  const mkChip = (st, w, h) => {
    const size = chipFit(st.short, w), parts = [{ text: st.cardName.toUpperCase(), size: 14, font: TYPE(), weight: "700", ls: 1, align: "center", gap: 2 }, { text: st.short, size, font: CUT(), weight: "900", align: "center" }];
    const content = F.stackLayout(w, parts, { top: 0, bottom: 0, pad: 8 }).h, c = F.stackCard(w, parts, { top: Math.max(6, (h - content) / 2), bottom: 0, pad: 8, minH: h, shadow: 0.8 });
    c.children.forEach((t) => { if (t instanceof PIXI.Text && t.text === st.cardName.toUpperCase()) t.qaTiny = true; }); /* the type label on a small card is a deliberate micro label */
    c.qaTap = "chip:" + st.key; c.qaRect = { x: -w / 2, y: -c.h / 2, w, h: c.h }; c.qaBox = "chip:" + st.key; c.key = st.key; c.cw = w; c.qaTell = "chip";
    const sel = new PIXI.Graphics(); sel.lineStyle(6, pal.red, 1); sel.drawRect(-w / 2 + 3, -c.h / 2 + 3, w - 6, c.h - 6); sel.visible = false; sel.qaOver = "hollow selection outline"; sel.qaFade = true; c.addChild(sel); c.sel = sel; c.qaAllow = [];
    return c;
  };
  const mkHand = (card, w, h) => {
    const ic = F.cardIcon(card.icon, 30), c = F.stackCard(w, [{ text: card.name, size: ic ? 32 : 36, font: CUT(), weight: "900", align: "center" }], { top: ic ? 38 : Math.max(8, (h - 46) / 2), bottom: 0, pad: 8, minH: h, shadow: 1 });
    if (ic) { ic.position.set(0, -c.h / 2 + 23); ic.qaFade = true; c.addChild(ic); }
    c.qaTap = "card:" + card.id; c.qaRect = { x: -w / 2, y: -c.h / 2, w, h: c.h }; c.qaBox = "card:" + card.id; c.cid = card.id; c.cw = w; c.qaAllow = [];
    const tick = new PIXI.Graphics(); tick.lineStyle(4, I, 0.8, 0.5); tick.moveTo(w / 2 - 26, -c.h / 2 + 14); tick.lineTo(w / 2 - 20, -c.h / 2 + 20); tick.lineTo(w / 2 - 10, -c.h / 2 + 8); tick.visible = false; c.addChild(tick); c.tick = tick;
    return c;
  };
  F.talkParts = { plan, lift, chipFit, mkChip, mkHand };
})();
