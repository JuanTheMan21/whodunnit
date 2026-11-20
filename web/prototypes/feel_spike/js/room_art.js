/* Hydroponics, cut from paper: wall, floor, racks with plants, grow lamps, a ladder at rack three, the door. */
(function () {
  const pal = F.pal;
  const LEAF = [0x9bc28a, 0x7fae72, 0x6e9d62, 0x8fbf7e], POLLEN = 0xa58ad0, METAL = 0x2a3d44, WALL = 0x5f8f80;

  const leaf = (len, wid, col) => F.polyP([0, 0, len * 0.3, -wid * 0.85, len, -wid * 0.05, len * 0.35, wid * 0.55], col, { jitter: 0.8, sub: 1, shadow: 0.5 });
  const plants = (x, y, w, n) => {
    const c = new PIXI.Container(); c.position.set(x, y);
    for (let i = 0; i < n; i++) {
      const l = leaf(F.rand(26, 48), F.rand(10, 17), LEAF[i % 4]); l.position.set(((i + 0.5) / n - 0.5) * w, 0); l.rotation = -Math.PI / 2 + F.rand(-0.9, 0.9); c.addChild(l);
      if (i % 3 === 1) { const p = F.ellP(4.5, 4.5, POLLEN, { shadow: 0.3 }); p.position.set(l.x + Math.cos(l.rotation) * 40, l.y + Math.sin(l.rotation) * 40); c.addChild(p); }
    }
    return c;
  };

  F.roomArt = {};
  F.roomArt.build = (root) => {
    const L = F.L, P = L.portrait, c = new PIXI.Container(); root.addChild(c); F.seed(23);
    const R = P
      ? { floor: 700, racks: [205, 320, 435], rw: 96, top: 240, door: { x: 52, w: 84, h: 440 }, dock: { x: 123, y: 512, s: 0.62 }, meter: { x: 435, y: 470, s: 0.62 }, ladder: 505, lamp: 160 }
      : { floor: 548, racks: [440, 690, 940], rw: 190, top: 130, door: { x: 150, w: 150, h: 380 }, dock: { x: 300, y: 420, s: 1 }, meter: { x: 940, y: 372, s: 1 }, ladder: 1100, lamp: 90 };
    const bg = new PIXI.Sprite(F.tex.sq); bg.width = 4000; bg.height = 4000; bg.position.set(-1500, -1500); bg.tint = pal.night; c.addChild(bg);
    const wall = F.polyP([-30, -30, L.W + 30, -30, L.W + 30, R.floor, -30, R.floor], WALL, { jitter: 2, sub: 4, shadow: 0, edge: 0 }); c.addChild(wall);
    const seams = new PIXI.Graphics(); seams.lineStyle(3, pal.fieldInk, 0.28); for (let x = 0; x < L.W + 80; x += P ? 90 : 160) { seams.moveTo(x, 0); seams.lineTo(x, R.floor); } seams.lineStyle(10, pal.fieldInk, 0.18); seams.moveTo(0, R.floor - 70); seams.lineTo(L.W, R.floor - 70); c.addChild(seams);
    const stencil = F.txt("HYDROPONICS", P ? 58 : 84, pal.fieldInk, { ls: 6 }); stencil.alpha = 0.32; stencil.qaFade = true; /* painted-on wall stencil */ stencil.anchor.set(0.5); stencil.position.set(L.cx, P ? 70 : 50); c.addChild(stencil);
    c.addChild(F.polyP([-30, R.floor, L.W + 30, R.floor, L.W + 30, L.H + 30, -30, L.H + 30], pal.fieldInk, { jitter: 2, sub: 4, shadow: 0, edge: 0 }));
    const mist = new PIXI.Graphics(); mist.beginFill(pal.paper, 0.1); for (let i = 0; i < 5; i++) mist.drawEllipse(L.W * (0.12 + i * 0.2), R.floor + 36 + (i % 2) * 24, L.W * 0.09, 7); mist.endFill(); c.addChild(mist);

    /* door */
    const d = R.door, door = new PIXI.Container(); door.position.set(d.x, R.floor - d.h / 2);
    door.addChild(F.rectP(d.w, d.h, METAL, { jitter: 1.5, sub: 3, shadow: 1.5 }));
    door.addChild(Object.assign(F.rectP(d.w * 0.7, d.h * 0.3, 0x16303a, { shadow: 0, edge: 0 }), { y: -d.h * 0.22 }));
    door.addChild(Object.assign(F.rectP(10, 36, pal.paper, { shadow: 0.5 }), { x: d.w * 0.3, y: 20 }));
    c.addChild(door);

    /* racks */
    R.racks.forEach((x, i) => {
      const rack = new PIXI.Container(); rack.position.set(x, 0); c.addChild(rack); const h = R.floor - R.top;
      [-1, 1].forEach((s) => rack.addChild(Object.assign(F.rectP(10, h, METAL, { jitter: 0.9, shadow: 1 }), { x: s * (R.rw / 2), y: R.top + h / 2 })));
      for (let k = 0; k < 4; k++) {
        const sy = R.top + 36 + k * (h - 56) / 3.4;
        rack.addChild(Object.assign(F.rectP(R.rw + 14, 9, 0x3d5a62, { jitter: 0.8, shadow: 1 }), { y: sy }));
        rack.addChild(Object.assign(F.rectP(R.rw - 16, 14, 0x23353b, { jitter: 0.8, shadow: 0.6 }), { y: sy - 11 }));
        rack.addChild(plants(0, sy - 16, R.rw - 26, P ? 5 : 9));
      }
      const badge = F.ellP(17, 17, pal.paper, { shadow: 0.8 }); badge.position.set(0, R.top - 26); rack.addChild(badge);
      const n = F.txt(String(i + 1), 26, pal.ink); n.anchor.set(0.5); n.position.copyFrom(badge.position); rack.addChild(n);
      const lamp = new PIXI.Container(); lamp.position.set(0, R.lamp);
      const wire = new PIXI.Graphics(); wire.lineStyle(3, pal.ink, 0.8); wire.moveTo(0, -R.lamp); wire.lineTo(0, -8); lamp.addChild(wire);
      lamp.addChild(F.polyP([-R.rw * 0.55, 14, -R.rw * 0.3, -10, R.rw * 0.3, -10, R.rw * 0.55, 14], 0x9aa7a3, { jitter: 1, shadow: 1.2 }));
      lamp.addChild(Object.assign(F.rectP(R.rw * 0.9, 6, 0x5b6d6a, { shadow: 0, edge: 0 }), { y: 14 })); rack.addChild(lamp);
      rack.addChild(badge, n); /* the rack number stays above the lamp (it was hidden on wide layouts) */
    });

    /* ladder at rack three */
    const lad = new PIXI.Container(), lh = R.floor - R.top - (P ? 20 : 0); lad.position.set(R.ladder, R.floor - lh / 2 - 2); lad.rotation = P ? 0.07 : 0.08;
    [-1, 1].forEach((s) => lad.addChild(Object.assign(F.rectP(8, lh, 0xd9cfae, { jitter: 0.9, shadow: 1.2 }), { x: s * (P ? 16 : 24) })));
    for (let y = -lh / 2 + 24; y < lh / 2 - 10; y += 38) lad.addChild(Object.assign(F.rectP(P ? 40 : 56, 7, 0xe9dfbe, { jitter: 0.6, shadow: 0.8 }), { y }));
    c.addChild(lad);
    R.root = c; return R;
  };
})();
