/* Case board art, all cut paper: cork speckle texture, pins, polaroids, statement cards, exhibit tiles, notes, the red string.
   Every statement card is built the same way; only a broken one carries the LIE stamp and strike. */
(function () {
  const pal = F.pal, I = pal.ink, RED = 0xc2332b;
  const A = (F.boardArt = { RED, PINS: [0xd9483a, 0x3f78c9, 0xefc24a, 0x4aa36b] });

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

  A.polaroid = (id) => {
    const cfg = F.RIG_CFG[id], c = new PIXI.Container(), paper = F.rectP(150, 190, pal.paper, { jitter: 1.4, sub: 2, shadow: 1.2 });
    c.addChild(paper); c.isCard = true; c.qaBody = paper.body;
    c.addChild(Object.assign(F.rectP(131, 131, cfg.bg, { shadow: 0, jitter: 0.7, edge: 0 }), { y: -19 }));
    const rig = F.makeRig(id), holder = new PIXI.Container(), m = new PIXI.Graphics();
    m.beginFill(0xffffff); m.drawRect(-65.5, -84.5, 131, 131); m.endFill(); c.addChild(m); holder.mask = m;
    rig.root.scale.set(0.44); rig.root.position.set(0, -27); holder.addChild(rig.root); c.addChild(holder);
    const nm = F.txt(CASE.SUS[id].name, 28, I); nm.anchor.set(0.5); nm.position.set(0, 70); F.fit(nm, 130); c.addChild(nm);
    c.rig = rig; return c;
  };

  /* A heard statement. w = card width, size = font. All identical in look, whatever the truth. */
  A.statement = (id, w, size, broken) => {
    const c = F.fitCard(CASE.CARDS[0].name.toUpperCase(), CASE.ANS[id].where.line, w, { size, min: size }), top = c.lay.rows[0].y - c.h / 2, hh = c.lay.rows[0].h;
    if (broken) {
      /* thin strike through the middle of the text block (words stay readable) and a small LIE stamp in the top-right corner, clear of the words */
      const sk = new PIXI.Graphics(); sk.lineStyle({ width: 3, color: RED, cap: PIXI.LINE_CAP.ROUND }); sk.moveTo(0, 0); sk.lineTo(w - 44, hh * 0.05); sk.position.set(-w / 2 + 22, top + hh * 0.5); c.addChild(sk); c.strike = sk;
      sk.qaOver = "deliberate thin strike-through";
      const st = new PIXI.Container(), t = F.txt("LIE", 30, pal.lamp), bw = t.width + 22, bh = t.height * 0.86;
      t.anchor.set(0.5); const g = new PIXI.Graphics(); g.beginFill(pal.paper, 0.92); g.drawRoundedRect(-bw / 2, -bh / 2, bw, bh, 4); g.endFill();
      g.lineStyle(4, pal.lamp, 1); g.drawRoundedRect(-bw / 2, -bh / 2, bw, bh, 4); g.lineStyle(1.5, pal.lamp, 1); g.drawRoundedRect(-bw / 2 + 5, -bh / 2 + 5, bw - 10, bh - 10, 2);
      st.addChild(g, t); st.position.set(w / 2 - bw / 2 - 10, -c.h / 2 + t.height / 2 + 2); st.rotation = -0.1; c.addChild(st); c.stamp = st;
    }
    return c;
  };

  A.note = (text, size = 20) => {
    const words = text.split(" "), mw = Math.max(...words.map((w) => F.measure(w, size, { font: F.font.cut, weight: "400" }).w)), w = Math.min(124, Math.max(112, Math.ceil(mw) + 22));
    return F.stackCard(w, [{ text, size, font: F.font.cut, weight: "400" }], { pad: 11, top: 20, bottom: 12, color: pal.warm, shadow: 1 });
  };

  /* an exhibit pinned on a small paper tile: art, then "D · Multimeter" */
  A.exhibit = (id) => {
    const info = F.items.INFO[id], c = F.stackCard(150, [{ text: `${info.no} · ${info.name}`, size: 17, align: "center", weight: "700" }], { top: 98, bottom: 12, pad: 10, minH: 140, shadow: 1.2 });
    const art = F.items.make(id), b = art.getLocalBounds(), k = Math.min(0.62, 80 / b.height, 120 / b.width);
    art.scale.set(k); art.position.set(-(b.x + b.width / 2) * k, -c.h / 2 + 14 + 42 - (b.y + b.height / 2) * k); c.addChild(art); c.art = art; return c;
  };

  /* A sagging rope between two world points. draw(p, whip) draws the first p of it. */
  A.string = (a, b) => {
    const g = new PIXI.Graphics(), dist = Math.hypot(b.x - a.x, b.y - a.y), sag = 34 + dist * 0.14;
    const at = (t, p, whip) => ({ x: a.x + (b.x - a.x) * t + Math.sin(t * 22 + p * 30) * whip * Math.sin(Math.PI * t) * 5, y: a.y + (b.y - a.y) * t + Math.sin(Math.PI * t) * sag });
    g.draw = (p, whip = 0) => {
      g.clear(); const n = Math.max(2, Math.ceil(40 * p));
      [[3, 5, 6, 0x000000, 0.22], [0, 0, 5, RED, 1], [-1, -1.5, 1.6, F.lerpColor(RED, 0xffffff, 0.45), 1]].forEach(([dx, dy, w, col, al]) => {
        g.lineStyle({ width: w, color: col, alpha: al, cap: PIXI.LINE_CAP.ROUND, join: PIXI.LINE_JOIN.ROUND });
        for (let i = 0; i <= n; i++) { const q = at((i / n) * p, p, whip); i ? g.lineTo(q.x + dx, q.y + dy) : g.moveTo(q.x + dx, q.y + dy); }
      });
    };
    g.end = at(1, 1, 0); return g;
  };
})();
