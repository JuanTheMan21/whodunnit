/* Hub: a 2x2 paper diorama of the rooms (CASE.rooms, row by row) and the lineup of suspects with the marks on their hands.
   Suspects are NEVER drawn inside rooms: their position tells nothing. Tap a room to search it, a suspect to question them. */
(function () {
  const pal = F.pal, I = pal.ink, TYPE = () => F.font.type;
  let S;

  const searched = (room) => { const v = F.game.view(), ids = F.room.exhibits(room); return ids.length > 0 && ids.every((id) => v.found.includes(id)); };

  /* the marker on the room where the case began: a forensic tent (A-frame, yellow, numbered) unless STAGE.map.marker is "paw" */
  const marker = () => {
    const c = new PIXI.Container();
    if (STAGE.map.marker === "paw") { /* a paw print on a yellow disc: where the hurt one was found */
      c.addChild(F.ellP(24, 24, pal.lamp, { jitter: 0.6, shadow: 1, n: 26 }));
      c.addChild(Object.assign(F.ellP(11, 9, I, { shadow: 0, edge: 0, n: 16 }), { y: 7 }));
      [[-12, -7], [-4, -13], [4, -13], [12, -7]].forEach(([x, y]) => c.addChild(Object.assign(F.ellP(4.2, 5.2, I, { shadow: 0, edge: 0, n: 12 }), { x, y })));
      return c;
    }
    c.addChild(F.polyP([-18, 24, -12, -22, 12, -22, 18, 24], pal.lamp, { jitter: 0.8, shadow: 1 }));
    c.addChild(F.polyP([-30, 26, 30, 26, 30, 32, -30, 32], pal.ink, { jitter: 0.4, shadow: 0.5 }));
    const t = F.txt("1", 30, I); t.anchor.set(0.5); t.position.set(0, 2); c.addChild(t); return c;
  };
  F.bodyMarker = marker;
  const check = () => {
    const c = new PIXI.Container(); c.addChild(F.ellP(19, 19, pal.field2, { shadow: 1 }));
    const g = new PIXI.Graphics(); g.lineStyle(6, pal.paper, 1, 0.5); g.moveTo(-9, 1); g.lineTo(-2, 9); g.lineTo(11, -8); c.addChild(g); return c;
  };

  F.scenes.hub = {
    name: "hub", relayout: true,
    start(root) {
      const L = F.L, P = L.portrait, ins = F.insets(), v = F.game.view(); F.seed(31);
      S = { root, tiles: [], sus: [] };
      F.hud({ board: true, file: true, help: true });
      F.$("#board").onclick = () => F.go("board", false, { from: "hub" });
      const bg = new PIXI.Sprite(F.tex.sq); bg.width = 4000; bg.height = 4000; bg.position.set(-1500, -1500); bg.tint = pal.hatch; root.addChild(bg);
      const hatch = new PIXI.Graphics(); hatch.lineStyle(2, 0xffffff, 0.05); for (let i = -L.H; i < L.W + 80; i += 26) { hatch.moveTo(i, 0); hatch.lineTo(i + L.H, L.H); } hatch.qaFade = true; root.addChild(hatch);
      S.strikes = F.ui.strikes(root, v.strikes);
      const tl = (S.tl = gsap.timeline()), top = Math.max(76, F.hudBottom() + 4);

      /* the map */
      const tw = P ? 246 : 300, th = P ? 196 : 150, gx = 18, mapW = 2 * tw + gx, mx = P ? (L.W - mapW) / 2 : 40, my = top + Math.max(106, ((t) => (t ? F.ui.coach(new PIXI.Container(), t, 0, F.guide.dismiss).h + 38 : 0))(F.guide.text({ scene: "hub" })));
      const lab = F.txt(F.word("mapHead"), 16, pal.paper, { font: TYPE(), weight: "700", ls: 3 }); lab.alpha = 0.8; lab.qaFade = true; lab.position.set(mx + 4, my - 26); root.addChild(lab);
      CASE.rooms.forEach((room, i) => {
        const col = i % STAGE.map.cols, row = Math.floor(i / STAGE.map.cols), x = mx + col * (tw + gx) + tw / 2, y = my + row * (th + gx) + th / 2;
        const c = new PIXI.Container(); c.position.set(x, y); c.rotation = STAGE.map.tilt[i] || 0; root.addChild(c);
        const art = F.room.tile(room, tw, th); c.addChild(art); c.qaBody = art.base.body; art.cacheAsBitmap = true; /* static: drawn once */
        const plate = new PIXI.Container(); plate.position.set(0, th / 2 - 22); plate.addChild(F.rectP(tw - 36, 36, pal.paper, { jitter: 1, sub: 1, shadow: 0.8 }));
        const t = F.txt(room, 26, I); t.anchor.set(0.5); F.fit(t, tw - 56); plate.addChild(t); plate.isCard = true; plate.qaBody = plate.children[0].body; c.addChild(plate);
        if (room === CASE.bodyFound) { const m = marker(); m.position.set((STAGE.map.bodyMarker.dx - 0.5) * tw, (STAGE.map.bodyMarker.dy - 0.5) * th - 16); c.addChild(m); c.marker = m; }
        if (searched(room)) { const k = check(); k.position.set(-tw / 2 + 26, -th / 2 + 26); c.addChild(k); c.check = k; }
        c.qaTap = "room:" + room; c.qaRect = { x: -tw / 2, y: -th / 2, w: tw, h: th }; c.qaBox = "tile:" + room; c.room = room; c.tw = tw; c.th = th; c.qaAllow = [];
        F.lay(tl, c, 0.1 + i * 0.1, { x: 0, y: -50, r: -0.08 }, 0.5); tl.call(F.sfx.slap, null, 0.35 + i * 0.1); S.tiles.push(c);
      });

      /* the lineup */
      const k = P ? 0.8 : 1, pw = 150 * k, ph = 190 * k, ly = P ? my + 2 * th + gx + 60 + ph / 2 : 0;
      const lx = (i) => (P ? (L.W - 4 * pw - 3 * 8) / 2 + pw / 2 + i * (pw + 8) : 880 + (i % 2) * 190);
      const lyy = (i) => (P ? ly : my + 4 + ph / 2 + 24 + Math.floor(i / 2) * (ph + 30));
      const lb2 = F.txt(F.word("lineupHead"), 16, pal.paper, { font: TYPE(), weight: "700", ls: 3 }); lb2.alpha = 0.8; lb2.qaFade = true; lb2.anchor.set(P ? 0 : 0.5, 0); root.addChild(lb2);
      lb2.position.set(P ? mx + 4 : 880 + 95, P ? ly - ph / 2 - 28 : my - 26); if (!P) lb2.anchor.set(0.5, 0);
      CASE.ORDER.forEach((id, i) => {
        const pol = F.polaroid(id); pol.scale.set(k); pol.position.set(lx(i), lyy(i)); pol.rotation = (i % 2 ? 1 : -1) * 0.03; root.addChild(pol); pol.cacheAsBitmap = true; /* a still photo: drawn once */
        pol.qaTap = "sus:" + id; pol.qaRect = { x: -75, y: -95, w: 150, h: 190 }; pol.qaBox = "sus:" + id; pol.qaAllow = []; pol.sid = id; pol.pw = pw; pol.ph = ph;
        F.lay(tl, pol, 0.5 + i * 0.1, { x: 0, y: -60, r: -0.1 }, 0.5); tl.call(F.sfx.slap, null, 0.7 + i * 0.1); S.sus.push(pol);
      });

      /* counters and the one-line nudge */
      const n = Object.keys(CASE.EV).length, by = P ? ly + ph / 2 + 22 : my + 2 * th + gx + 22;
      const ct = F.stackCard(P ? 360 : 360, [{ text: `EXHIBITS FOUND  ${v.found.length} / ${n}`, size: P ? 20 : 22, font: TYPE(), weight: "700", ls: 1, align: "center" }], { top: 12, bottom: 12, pad: 12, shadow: 1 });
      ct.position.set(P ? L.cx : mx + mapW / 2, by + ct.h / 2); ct.qaBox = "counter"; root.addChild(ct); F.lay(tl, ct, 0.9, { x: 0, y: 40, r: 0.04 }, 0.4);
      const done = F.allBroken(), nt = done ? "Every lie is broken. Open the Board and make your accusation." : "Tap a room to search. Tap a suspect to talk.";
      const nudge = F.txt(nt, P ? 16 : 22, done ? pal.lamp : pal.paper, { font: TYPE(), weight: "700", ls: 0.5, wrap: P ? 560 : 640, align: "center" });
      nudge.anchor.set(0.5, 0); nudge.position.set(ct.x, ct.y + ct.h / 2 + 12); nudge.qaBox = "nudge"; nudge.visible = done || !F.guide.text({ scene: "hub" }); root.addChild(nudge);
      S.top = top; this.coach();
      tl.call(() => F.settle(true), null, 1.5);
      tl.call(() => F.boardTip("The Board is where you think it through. Every exhibit and broken lie lands there."), null, 1.6);
      F.input = { down: (x, y) => this.tap(x, y), move: () => {}, up: () => {} };
    },
    coach() {

      F.guide.mount(S.root, { scene: "hub" }, S.top + 2);
    },
    inR(n, x, y, w, h) { const l = n.toLocal({ x, y }, F.frame); return Math.abs(l.x) <= w / 2 && Math.abs(l.y) <= h / 2; },
    tap(x, y) {
      if (S.go || F.guide.hit(x, y)) return;
      const t = S.tiles.find((c) => this.inR(c, x, y, c.tw, c.th)), s = S.sus.find((c) => this.inR(c, x, y, 150, 190));
      const hit = t || s; if (!hit) return; S.go = true; F.settle(false); F.sfx.slap();
      gsap.to(hit.scale, { x: hit.scale.x * 0.94, y: hit.scale.y * 0.94, duration: 0.08, yoyo: true, repeat: 1 });
      gsap.delayedCall(0.2, () => (t ? F.go("search", false, { room: t.room }) : F.go("talk", false, { who: s.sid })));
    },
    stop() { S.tl && S.tl.kill(); F.guide.unmount(); F.guide.root = null; },
    qaTarget: (k) => {
      const [n, a] = k.split(":"), list = n === "room" ? S.tiles.filter((c) => c.room === a) : S.sus.filter((c) => c.sid === a);
      return list[0] && { x: list[0].x, y: list[0].y };
    },
    qaState: () => S && ({ tiles: S.tiles.map((c) => [c.room, !!c.check, !!c.marker]) }),
  };
})();
