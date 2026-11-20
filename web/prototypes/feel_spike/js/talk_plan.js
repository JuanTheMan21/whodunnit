/* Talk-screen layout from measured text. Top to bottom: medallion, question, statement, prompt, then the tray.
   If the column would run into the tray, the font steps down (min 20 on the design frame), then the medallion shrinks. */
F.talkPlan = (t) => {
  const L = F.L, P = L.portrait, cw = P ? 470 : 520, g = 20, bottom = L.tray.y - 14, MED = 14;
  const top = P ? Math.max(58, F.hudBottom() + 8) : 44, rMax = P ? 190 : 250, rMin = P ? 120 : 250, pf = { font: F.font.type, weight: "700", ls: 1, wrap: cw };
  const pH = Math.max(...t.prompts.map((s) => F.measure(s, P ? 15 : 19, pf).h)) + 4;
  const cands = [];
  for (let size = 28; size >= 20; size -= 2) for (let r = rMax; r >= rMin; r -= 10) cands.push({ size, r, cost: (28 - size) * 2 + (rMax - r) * 0.2 });
  cands.sort((a, b) => a.cost - b.cost);
  let best;
  for (const c of cands) {
    const qH = F.cardH(t.ql, t.q, cw, c.size), sH = F.cardH(t.sl, t.a, cw, c.size, { say: true }), rH = F.cardH(t.rl, t.r, cw, c.size, { say: true });
    const medB = P ? top + 2 * c.r + 2 * MED : 0, y0 = P ? medB + g : top, kS = 0.78;
    const endA = y0 + qH + g + sH + g + pH, endB = y0 + sH * kS + g + rH;
    best = { ...c, qH, sH, rH, pH, cw, cx: P ? L.cx : 960, my: P ? top + c.r + MED : 322, mx: P ? L.cx : 360, kS, fits: Math.max(endA, endB) <= bottom };
    if (best.fits) {
      /* landscape: centre the right-hand column in the free height; portrait stays flush under the medallion */
      const free = bottom - Math.max(endA, endB), y = P ? y0 : y0 + Math.max(0, free) / 2;
      Object.assign(best, { qy: y + qH / 2, sy: y + qH + g + sH / 2, py: y + qH + g + sH + 12, uy: y + (sH * kS) / 2, ry: y + sH * kS + g + rH / 2 });
      return best;
    }
  }
  const y = P ? top + 2 * best.r + 2 * MED + g : top;
  return Object.assign(best, { qy: y + best.qH / 2, sy: y + best.qH + g + best.sH / 2, py: y + best.qH + g + best.sH + 12, uy: y + (best.sH * best.kS) / 2, ry: y + best.sH * best.kS + g + best.rH / 2 });
};
