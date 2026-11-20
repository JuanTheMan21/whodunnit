/* Case board art, all cut paper: cork, pins, statement cards, fact notes, exhibit tiles, the red string.
   Every statement card is built the same way; only a broken one carries the LIE stamp and the strike. */
(function () {
  const pal = F.pal, I = () => pal.ink, A = (F.boardArt = { RED: pal.red, PINS: [0xd9483a, 0x3f78c9, 0xefc24a, 0x4aa36b] });

  /* cork: a 256 tile of speckles in five browns, drawn 4x so it wraps seamlessly */
  A.cork = () => {
    if (F.tex.cork) return F.tex.cork;
    const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"); let s = 41;
    const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    g.fillStyle = "#b98a5b"; g.fillRect(0, 0, 256, 256);
    const cols = ["#8a6238", "#a47443", "#d3a875", "#e2c196", "#6f4c2b"];
    for (let i = 0; i < 720; i++) {
      const x = r() * 256, y = r() * 256, rx = 0.8 + r() * 2.2, ry = rx * (0.6 + r() * 0.6); g.fillStyle = cols[i % 5]; g.globalAlpha = 0.35 + r() * 0.45;
      [[0, 0], [-256, 0], [0, -256], [-256, -256]].forEach(([ox, oy]) => { g.beginPath(); g.ellipse(x + ox, y + oy, rx, ry, r() * 3, 0, 6.283); g.fill(); });
    }
    F.tex.cork = PIXI.Texture.from(c); F.tex.cork.baseTexture.wrapMode = PIXI.WRAP_MODES.REPEAT; return F.tex.cork;
  };
  A.pin = (color) => {
    const c = new PIXI.Container(); c.addChild(F.ellP(9, 9, color, { shadow: 0.8, jitter: 0.3, n: 14, edge: 0 }));
    c.addChild(Object.assign(F.ellP(3, 3, F.lerpColor(color, 0xffffff, 0.55), { shadow: 0, edge: 0, n: 8 }), { x: -3, y: -3 })); return c;
  };

  /* A heard statement. w = card width. All identical in look, whatever the truth; only broken ones get the strike and stamp. */
  A.statement = (key, w, size, broken) => {
    const st = F.game.statement(key), c = F.fitCard(st.cardName.toUpperCase(), st.line, w, { size, min: size }), top = c.lay.rows[0].y - c.h / 2, hh = c.lay.rows[0].h;
    if (broken) {
      const sk = new PIXI.Graphics(); sk.lineStyle({ width: 3, color: A.RED, cap: PIXI.LINE_CAP.ROUND }); sk.moveTo(0, 0); sk.lineTo(w - 44, hh * 0.05); sk.position.set(-w / 2 + 22, top + hh * 0.5); c.addChild(sk); c.strike = sk;
      sk.qaOver = "deliberate thin strike-through";
      const s = F.lieStamp(22); s.position.set(w / 2 - s.bw / 2 - 10, -c.h / 2 + s.th / 2 + 2); c.addChild(s); c.stamp = s; s.qaFade = true; s.alpha = 1;
    }
    return c;
  };
  /* the fact note under a broken statement: what the exhibit proved, verbatim from CASE.PROVEN */
  A.note = (text, w) => F.stackCard(w, [{ text, size: 20, font: F.font.cut, weight: "400" }], { label: "PROVEN", pad: 14, top: 36, bottom: 12, color: pal.warm, shadow: 1 });

  /* an exhibit pinned on a small paper tile: art, then "D · Name" */
  A.exhibit = (id) => {
    const info = F.game.exhibit(id), c = F.stackCard(150, [{ text: `${info.no} · ${info.name}`, size: 20, align: "center", weight: "700" }], { top: 98, bottom: 12, pad: 8, minH: 140, shadow: 1.2 });
    const art = F.items.make(id), b = art.getLocalBounds(), k = Math.min(0.62, 80 / b.height, 120 / b.width);
    art.scale.set(k); art.position.set(-(b.x + b.width / 2) * k, -c.h / 2 + 14 + 42 - (b.y + b.height / 2) * k); c.addChild(art); c.art = art; return c;
  };

  /* A sagging rope between two world points. draw(p, whip) draws the first p of it. */
  A.string = (a, b) => {
    const g = new PIXI.Graphics(), dist = Math.hypot(b.x - a.x, b.y - a.y), sag = 34 + dist * 0.14;
    const at = (t, p, whip) => ({ x: a.x + (b.x - a.x) * t + Math.sin(t * 22 + p * 30) * whip * Math.sin(Math.PI * t) * 5, y: a.y + (b.y - a.y) * t + Math.sin(Math.PI * t) * sag });
    g.draw = (p, whip = 0) => {
      g.clear(); const n = Math.max(2, Math.ceil(40 * p));
      [[3, 5, 6, 0x000000, 0.22], [0, 0, 5, A.RED, 1], [-1, -1.5, 1.6, F.lerpColor(A.RED, 0xffffff, 0.45), 1]].forEach(([dx, dy, w, col, al]) => {
        g.lineStyle({ width: w, color: col, alpha: al, cap: PIXI.LINE_CAP.ROUND, join: PIXI.LINE_JOIN.ROUND });
        for (let i = 0; i <= n; i++) { const q = at((i / n) * p, p, whip); i ? g.lineTo(q.x + dx, q.y + dy) : g.moveTo(q.x + dx, q.y + dy); }
      });
    };
    g.end = at(1, 1, 0); return g;
  };
})();
