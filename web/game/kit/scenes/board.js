/* The case board. Cork wall, a polaroid per suspect with every statement heard from them, the exhibits found, red string for
   proven lies, and the reconstruction strip. Phones: two suspects across, drag to scroll up and down. Wide: all four across, no
   sideways pan (the design frame is the board's width). The strip stays fixed in the thumb zone.
   Difficulty rule: every statement card looks the same until a lie has been proven; the strip gives no feedback until Accuse. */
(function () {
  const pal = F.pal, I = () => pal.ink, A = F.boardArt, SB = F.boardStrip;
  let B, tick, wheel;
  const clampv = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  /* the world is drawn at scale B.k (wide screens shrink it so a whole column of cards sits above the strip) */
  const panRange = () => { const v = B.view, W = B.W * B.k, H = B.H * B.k; return { minX: W > v.w ? v.x + v.w - W : v.x + (v.w - W) / 2, maxX: W > v.w ? v.x : v.x + (v.w - W) / 2, minY: H > v.h ? v.y + v.h - H : v.y + (v.h - H) / 2, maxY: H > v.h ? v.y : v.y + (v.h - H) / 2 }; };
  const clampPan = () => { const r = panRange(), w = B.world; w.x = clampv(w.x, r.minX, r.maxX); w.y = clampv(w.y, r.minY, r.maxY); };
  const hitItem = (x, y) => { const px = (x - B.world.x) / B.k, py = (y - B.world.y) / B.k; return B.items.find((it) => Math.abs(px - it.node.x) < it.w / 2 && Math.abs(py - it.node.y) < it.h / 2); };
  const inRect = (r, x, y) => r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

  const openZoom = (it) => {
    F.settle(false); const v = B.view, area = { x: v.x, y: v.y, w: v.w, h: B.strip.top - 90 - v.y }; let w = Math.min(v.w - 50, 460), size = 28, card = it.make(w, size);
    while (card.h > area.h - 20 && size > 20) { card.destroy({ children: true }); size -= 2; card = it.make(w, size); }
    const scrim = SB.scrim(B, 0.7); B.zoomLayer.addChild(card); const cx = area.x + area.w / 2, cy = area.y + area.h / 2, src = { x: B.world.x + it.node.x * B.k, y: B.world.y + it.node.y * B.k, k: (it.w * B.k) / w, r: it.node.rotation };
    card.qaBox = "zoom"; card.qaAllow = ["w:*"]; card.qaModal = card.qaOver = "zoomed card on a scrim"; card.position.set(src.x, src.y); card.scale.set(src.k); card.rotation = src.r;
    F.sfx.whoosh();
    gsap.to(card, { x: cx, y: cy, rotation: 0, duration: 0.45, ease: "back.out(1.3)" }); gsap.to(card.scale, { x: 1, y: 1, duration: 0.45, ease: "back.out(1.3)", onComplete: () => F.settle(true) });
    B.zoom = { card, scrim, src };
  };
  const closeZoom = () => {
    const z = B.zoom; if (!z) return; B.zoom = null; F.settle(false);
    gsap.to(z.scrim, { alpha: 0, duration: 0.25 }); gsap.to(z.card, { x: z.src.x, y: z.src.y, rotation: z.src.r, duration: 0.3, ease: "power3.in" });
    gsap.to(z.card.scale, { x: z.src.k, y: z.src.k, duration: 0.3, ease: "power3.in", onComplete: () => { z.card.destroy({ children: true }); z.scrim.destroy(); F.settle(true); } });
  };
  /* portrait: once Accuse is up it owns a band above the strip, and the board view ends above it (it never floats over cards) */
  const fitView = () => { const fab = B.L.portrait && F.game.view().filled ? Math.max(64, F.minTap()) + 14 : 0; B.view.h = B.baseH - fab; B.clip.height = B.view.h; clampPan(); };
  const pick = (i, k) => { F.game.setSlot(i, SB.val(i, k)); SB.fill(B, i, k); fitView(); if (F.game.view().filled) SB.slam(B); gsap.delayedCall(0.8, () => F.settle(true)); };
  const accuse = () => { if (!F.game.accuse()) return; B.end = true; F.settle(false); F.go("verdict"); };
  const leave = () => { const f = B.from; if (f === "talk") F.go("talk", false, { who: B.who }); else if (f === "search") F.go("search", false, { room: B.room }); else F.go("hub"); };

  /* THE confront gesture, same as the talk screen: tap an answer (red outline), tap an exhibit, press CONFRONT. Strings are never aimed:
     they are drawn only afterwards, as the record of a proven lie. */
  const outline = (node, w, h) => { const g = new PIXI.Graphics(); g.lineStyle(6, pal.red, 1); g.drawRect(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4); g.qaOver = "hollow selection outline"; g.qaFade = true; g.position.set(node.x, node.y); g.rotation = node.rotation; node.parent.addChild(g); return g; };
  const bump = () => {};
  const clearBar = () => { if (B.bar) { B.bar.destroy({ children: true }); B.bar = null; } B.cf = null; };
  const showBar = () => {
    clearBar(); if (!B.sel) return;
    const bh = Math.max(64, F.minTap()), W = Math.min(L_W() - 36, 500), cx = F.L.cx, y = B.view.y + B.view.h - bh / 2 - 6, bar = (B.bar = new PIXI.Container()); B.root.addChild(bar);
    if (!B.stage) {
      const c = F.stackCard(W, [{ text: "Prove it’s a lie: tap an exhibit.", size: 22, weight: "800", align: "center" }], { top: 12, bottom: 12, pad: 14, minH: bh, shadow: 1.2, color: pal.warm }); c.position.set(cx, y); c.qaOver = "prompt banner floating over the board"; bar.addChild(c); return;
    }
    const gw = W - 138, go = F.ui.button("CONFRONT", { w: gw, h: bh, size: 40, color: pal.red, tap: "confront" }), cancel = F.ui.button("Cancel", { w: 126, h: bh, size: 26, color: pal.paper, tap: "cancel" });
    go.children[1].style.fill = pal.paper; go.position.set(cx - W / 2 + gw / 2, y); cancel.position.set(cx + W / 2 - 63, y); go.qaOver = cancel.qaOver = "confront row floating over the board"; bar.addChild(go, cancel); B.cf = { go, cancel };
    gsap.fromTo(go.scale, { x: 0.9, y: 0.9 }, { x: 1, y: 1, duration: 0.3, ease: "back.out(2)" });
  };
  const L_W = () => F.L.W, later = (d) => gsap.delayedCall(d, () => F.settle(true));
  const unstage = () => { if (B.stage) { B.stage.g.destroy(); bump(B.stage.node, 1); B.stage = null; F.guide.staged = null; } };
  const clearSel = () => { unstage(); if (B.sel) { B.sel.g.destroy(); bump(B.sel.node, 1); B.sel = null; } F.guide.sel = null; showBar(); F.guide.refresh(); };
  const tapItem = (it) => {
    if (it.id.startsWith("ex:")) {
      if (!B.sel) return openZoom(it);
      const same = B.stage && B.stage.id === it.id; unstage(); F.sfx.whoosh();
      if (!same) { B.stage = { id: it.id, node: it.node, g: outline(it.node, 150, it.h) }; bump(it.node, 1.06); F.guide.staged = it.id.slice(3); }
      showBar(); F.guide.refresh(); return later(0.5);
    }
    if (F.game.view().broken[it.id]) return openZoom(it);
    const same = B.sel && B.sel.id === it.id; clearSel(); F.sfx.blip(1.2);
    if (!same) { B.sel = { id: it.id, node: it.node, g: outline(it.node, it.w, it.h) }; bump(it.node, 1.05); F.guide.sel = it.id; showBar(); F.guide.refresh(); }
    later(0.5);
  };
  const confront = () => {
    if (!B.sel || !B.stage || B.end) return; const out = F.game.confront(B.sel.id, B.stage.id.slice(3)), args = { from: B.from, who: B.who, room: B.room };
    const say = (band, head, sub, fn) => F.ui.modal({ band, tag: band + " card on a scrim", locked: true, noSettle: true, parts: [{ text: head, size: 40, font: F.font.cut, weight: "900", align: "center", lh: 44, gap: 10 }, ...(sub ? [{ text: sub, size: 22, weight: "700", align: "center" }] : [])], buttons: [{ label: "OK" }], onclose: fn });
    F.settle(false); clearBar();
    if (out.kind === "proven") { F.guide.tick(); F.sfx.sting(); F.fx.sparkle(F.L.cx, F.L.cy, 30); return say("PROVEN", out.head, out.sub, () => F.go("board", false, args)); }
    if (out.kind === "miss") { F.sfx.clang(); F.shake(8, 0.3); return say("STRIKE", out.lost ? "Three strikes. The case is closed on you." : "Not that.", out.lost ? "" : `A strike: ${out.left} left.`, () => (out.lost ? F.go("verdict") : (clearSel(), F.settle(true)))); }
    say(out.kind === "early" ? "NOT YET" : "ALREADY BROKEN", out.kind === "early" ? out.hint : "You already broke that one. No strike.", "", () => { showBar(); F.settle(true); });
  };

  F.scenes.board = {
    name: "board", relayout: true,
    start(root, arg) {
      const L = F.L, P = L.portrait, v = F.game.view(); F.seed(21);
      B = { L, root, k: 1, items: [], boxes: [], v: { x: 0, y: 0 }, drag: null, W: L.W, end: false, from: arg && arg.from, who: arg && arg.who, room: arg && arg.room };
      F.hud({ back: true, file: true, help: true }); F.$("#back").onclick = leave;
      const wood = new PIXI.TilingSprite(A.cork(), 4000, 4000); wood.position.set(-2000, -2000); wood.tint = 0x6b4b30; /* the frame round the board is darker cork */ root.addChild(wood);
      const world = (B.world = new PIXI.Container()); root.addChild(world);
      const cork = new PIXI.TilingSprite(A.cork(), 4000, 4000); cork.position.set(-2000, -2000); world.addChild(cork);
      const ropes = (B.ropes = new PIXI.Container()); world.addChild(ropes);
      const tl = (B.tl = gsap.timeline()), clip = (B.clip = new PIXI.Graphics()); clip.beginFill(0xffffff); clip.drawRect(0, 0, 10, 10); clip.endFill(); clip.alpha = 0; root.addChild(clip);
      const tag = (o, name, allow, h) => { o.h = o.h || h; B.boxes.push(o); o.qaBox = "w:" + name; o.qaClip = clip; o.qaAllow = allow || []; return o; };
      const cw = P ? 222 : 284, colX = (i) => (P ? 135 + (i % 2) * 270 : 170 + i * 313), cols = {}, newProofs = [];
      let rowTop = 96, rowBottom = rowTop, t0 = 0.1, exBottom = 0;
      CASE.ORDER.forEach((id, i) => {
        if (P && i === 2) rowTop = rowBottom + 34;
        const x = colX(i), pol = tag(F.polaroid(id), "pol:" + id, [], 190), pin = A.pin(A.PINS[i]); pol.position.set(x, rowTop + 106); pol.rotation = (i % 2 ? 1 : -1) * 0.03; pin.position.set(x, rowTop + 14); world.addChild(pol, pin); pol.cacheAsBitmap = true;
        F.lay(tl, pol, t0 + i * 0.08, { x: 0, y: -60, r: -0.1 }, 0.5); F.lay(tl, pin, t0 + 0.15 + i * 0.08, { x: 0, y: -26, r: 0 }, 0.3); tl.call(F.sfx.slap, null, t0 + 0.2 + i * 0.08);
        let cur = rowTop + 216, any = false;
        CASE.CARDS.forEach((cd, k) => {
          const key = id + "." + cd.id; if (!v.heard[key]) return; any = true;
          const proof = v.broken[key], card = tag(A.statement(key, cw, 20, !!proof), "card:" + key), cp = A.pin(A.PINS[(i + k + 2) % 4]);
          card.position.set(x, cur + card.h / 2); card.rotation = ((i + k) % 2 ? -1 : 1) * 0.012; cp.position.set(x, cur + 8); world.addChild(card, cp);
          F.lay(tl, card, 0.5 + (i + k) * 0.06, { x: 0, y: -40, r: 0.06 }, 0.5); F.lay(tl, cp, 0.7 + (i + k) * 0.06, { x: 0, y: -20, r: 0 }, 0.25);
          if (!proof) card.qaTell = "board-statement"; card.qaTellSize = true; card.qaTap = "statement"; card.qaRect = { x: -cw / 2, y: -card.h / 2, w: cw, h: card.h }; cols[key] = { card, cp, x, top: cur };
          B.items.push({ id: key, node: card, w: cw, h: card.h, make: (w, size) => A.statement(key, w, size, !!proof) });
          cur += card.h + 12;
          if (proof) {
            const note = tag(A.note(CASE.PROVEN[proof].head, cw), "note:" + key); note.position.set(x, cur + note.h / 2); note.rotation = 0.015; world.addChild(note); cols[key].note = note;
            F.lay(tl, note, 0.9 + (i + k) * 0.06, { x: 30, y: -20, r: 0.2 }, 0.4); cur += note.h + 14;
          }
        });
        if (!any) { /* empty state: nothing asked yet */
          const e = new PIXI.Container(), d = new PIXI.Graphics(); d.lineStyle(3, I(), 0.45); for (let q = 0; q < cw; q += 20) { d.moveTo(-cw / 2 + q, -50); d.lineTo(-cw / 2 + q + 10, -50); d.moveTo(-cw / 2 + q, 50); d.lineTo(-cw / 2 + q + 10, 50); }
          for (let q = 0; q < 100; q += 20) { d.moveTo(-cw / 2, -50 + q); d.lineTo(-cw / 2, -40 + q); d.moveTo(cw / 2, -50 + q); d.lineTo(cw / 2, -40 + q); }
          const t = F.txt("Not asked yet", 20, I(), { font: F.font.type, weight: "700", align: "center" }); t.anchor.set(0.5); t.alpha = 0.6; t.qaFade = true; d.qaFade = true; e.addChild(d, t); e.position.set(x, cur + 50); tag(e, "empty:" + id, [], 100); world.addChild(e); cur += 116;
        }
        rowBottom = Math.max(rowBottom, cur); if (P && i < 2) rowBottom = Math.max(rowBottom, cur);
      });

      /* exhibits found: a cluster below the suspects */
      const ids = v.found, exTop = rowBottom + 34, tiles = {}, per = P ? 3 : 6, exY = (i) => exTop + 90 + Math.floor(i / per) * 180, exX = (i) => (P ? L.cx + ((i % per) - 1) * 175 : L.cx + (i - (ids.length - 1) / 2) * 175);
      const lbl = tag(F.stackCard(ids.length ? 270 : 360, [{ text: ids.length ? "EXHIBITS FOUND" : "NO EXHIBITS PINNED YET", size: 20, font: F.font.type, weight: "700", ls: 1, align: "center" }], { top: 10, bottom: 8, pad: 10, minH: 30, shadow: 0.8 }), "label", [], 30);
      lbl.position.set(L.cx, exTop + 16); world.addChild(lbl);
      ids.forEach((id, i) => {
        const tile = tag(A.exhibit(id), "ex:" + id), pin = A.pin(A.PINS[(i + 1) % 4]); tile.position.set(exX(i), exY(i) + 36); tile.rotation = (i % 2 ? 1 : -1) * 0.025; pin.position.set(tile.x, tile.y - tile.h / 2 + 8); world.addChild(tile, pin); tiles[id] = { tile, pin }; exBottom = Math.max(exBottom, tile.y + tile.h / 2);
        F.lay(tl, tile, 1.0 + i * 0.08, { x: 0, y: -50, r: 0.05 }, 0.5); F.lay(tl, pin, 1.2 + i * 0.08, { x: 0, y: -20, r: 0 }, 0.25);
        tile.qaTap = "exhibit"; tile.qaRect = { x: -75, y: -tile.h / 2, w: 150, h: tile.h }; const info = F.game.exhibit(id);
        B.items.push({ id: "ex:" + id, node: tile, w: 150, h: tile.h, make: (w, size) => F.stackCard(w, [{ text: info.title, size: Math.round(size * 1.3), font: F.font.cut, weight: "900", gap: 8 }, { text: info.t, size, weight: "700" }], { band: { h: 38, text: `EXHIBIT ${info.no}`, size: 28, ls: 4 }, pad: 24, bottom: 22, shadow: 2 }) });
      });
      B.H = Math.max(exY(Math.max(0, ids.length - 1)) + 36 + 75, exBottom) + Math.max(64, F.minTap()) + 80;

      /* ropes: exhibit tile to the statement it broke. They run behind the cards, so they never cross a word. */
      Object.keys(cols).forEach((key) => {
        const proof = v.broken[key]; if (!proof) return; const src = CASE.PROVEN[proof].facts[0].src, ex = tiles[src], c = cols[key]; if (!ex) return;
        const a = { x: ex.tile.x, y: ex.pin.y }, b = { x: c.x - cw / 2 + 12, y: c.top + 8 }, str = A.string(a, b), s1 = A.pin(A.RED), s2 = A.pin(A.RED); s1.position.set(a.x, a.y); s2.position.set(b.x, b.y);
        str.draw(1, 0); ropes.addChild(str, s1, s2);
        if (!F.seenProofs.has(proof)) { F.seenProofs.add(proof); newProofs.push({ str, s1, s2, c }); }
      });
      let at = 1.6; newProofs.forEach((n, i) => {
        const prog = { p: 0 }, t = at + i * 1.4; n.str.visible = n.s1.visible = n.s2.visible = false; n.c.card.stamp.visible = n.c.card.strike.visible = false; if (n.c.note) n.c.note.visible = false;
        tl.call(() => { n.str.visible = n.s1.visible = true; F.sfx.whoosh(); }, null, t).to(prog, { p: 1, duration: 0.6, ease: "power1.inOut", onUpdate: () => n.str.draw(prog.p, 1 - prog.p) }, t);
        tl.call(() => { n.s2.visible = true; n.s2.scale.set(2.4); gsap.to(n.s2.scale, { x: 1, y: 1, duration: 0.12, ease: "power4.in" }); F.sfx.thunk(); F.shake(6, 0.25); F.hitstop(40); }, null, t + 0.6);
        tl.call(() => { n.c.card.stamp.visible = n.c.card.strike.visible = true; const st = n.c.card.stamp; st.scale.set(2.6); gsap.to(st.scale, { x: 1, y: 1, duration: 0.12, ease: "power4.in" }); n.c.card.strike.scale.x = 0; gsap.to(n.c.card.strike.scale, { x: 1, duration: 0.25, ease: "steps(6)" }); F.sfx.slap(); F.sfx.drum(); F.shake(8, 0.3); if (n.c.note) n.c.note.visible = true; }, null, t + 0.78);
      });
      B.settleAt = newProofs.length ? at + newProofs.length * 1.4 + 0.5 : 1.8;

      const st = SB.build(B, root); SB.makeAccuse(B, root); B.zoomLayer = new PIXI.Container(); root.addChild(B.zoomLayer);
      B.view = { x: 0, y: Math.max(F.hudBottom() + 6, 72), w: L.W, h: 0 }; B.view.h = st.top - B.view.y - 4; B.baseH = B.view.h; B.world.position.set(B.view.x, B.view.y);
      B.k = P ? 1 : Math.min(1, Math.max((B.view.h - 8) / (B.H - Math.max(64, F.minTap()) - 80 + 16), 0.5 / F.scale)); world.scale.set(B.k); /* fit one column above the strip while text stays readable */
      clampPan(); B.world.qaPan = panRange; B.world.y = panRange().maxY; /* start at the top: the polaroids first */
      clip.position.set(B.view.x, B.view.y); clip.width = B.view.w; clip.height = B.view.h; if (v.filled) fitView(); world.mask = clip; /* the scroll view is real: cards slide under the HUD band, never over the buttons */
      F.lay(tl, st.root, 0.2, { x: 0, y: 120, r: 0 }, 0.5); if (v.filled) B.accuse.visible = true;
      F.guide.mount(root, { scene: "board" }, B.view.y + 4);
      F.sfx.tension(0.2); tl.call(() => F.settle(true), null, B.settleAt);

      F.input = {
        down: (x, y) => {
          if (B.end) return; if (B.zoom) return closeZoom();
          if (F.guide.hit(x, y)) return;
          if (B.cf && F.ui.hit(B.cf.go, x, y)) return confront(); if (B.cf && F.ui.hit(B.cf.cancel, x, y)) { unstage(); showBar(); F.guide.refresh(); return later(0.4); }
          const slot = B.strip.rects.findIndex((r) => inRect(r, x, y)); if (slot >= 0 && B.sel) clearSel();
          if (B.choose) { const k = B.choose.rects.findIndex((r) => inRect(r, x, y)); if (k >= 0) { const i = B.choose.i; SB.closeChooser(B, true); return pick(i, k); } if (slot >= 0) return SB.openChooser(B, slot); if (!inRect(B.choose.box, x, y)) SB.closeChooser(B); return; }
          if (slot >= 0) { F.settle(false); return SB.openChooser(B, slot); }
          if (B.accuse.visible && inRect(B.accuse.rect, x, y)) return accuse();
          B.drag = { sx: x, sy: y, wx: B.world.x, wy: B.world.y, lx: x, ly: y, lt: performance.now(), moved: false }; B.v.x = B.v.y = 0;
        },
        move: (x, y) => {
          const d = B.drag; if (!d) return; if (!d.moved && Math.hypot(x - d.sx, y - d.sy) > 12) d.moved = true; if (!d.moved) return;
          const now = performance.now(), dt = Math.max(1, now - d.lt); B.v.x = B.v.x * 0.6 + ((x - d.lx) / dt) * 16 * 0.4; B.v.y = B.v.y * 0.6 + ((y - d.ly) / dt) * 16 * 0.4; d.lx = x; d.ly = y; d.lt = now;
          B.world.x = d.wx + x - d.sx; B.world.y = d.wy + y - d.sy; clampPan();
        },
        cancel: () => { B.drag = null; B.v.x = B.v.y = 0; },
        up: (x, y) => { const d = B.drag; if (!d) return; B.drag = null; if (!d.moved) { const it = hitItem(x, y); if (it && y >= B.view.y && y < B.strip.top) tapItem(it); } else { B.panning = true; F.settle(false); if (performance.now() - d.lt > 80) B.v.x = B.v.y = 0; } },
      };
      tick = (dt) => {
        if (B.drag) return;
        if (Math.abs(B.v.x) < 0.05 && Math.abs(B.v.y) < 0.05) { if (B.panning) { B.panning = false; B.v.x = B.v.y = 0; F.settle(true); } return; }
        const px = B.world.x, py = B.world.y; B.world.x += B.v.x * dt; B.world.y += B.v.y * dt; clampPan(); const f = Math.pow(0.93, dt);
        B.v.x = B.world.x === px ? 0 : B.v.x * f; B.v.y = B.world.y === py ? 0 : B.v.y * f;
      };
      F.app.ticker.add(tick); F.ghost.start(B); /* the confront hint (kit/hint_ghost.js) */
      wheel = (e) => { e.preventDefault(); if (B.zoom || B.choose || B.end) return; B.world.x -= e.deltaX / F.scale; B.world.y -= e.deltaY / F.scale; clampPan(); };
      F.app.view.addEventListener("wheel", wheel, { passive: false });
    },
    stop() { F.ghost.stop(); F.guide.unmount(); F.guide.root = null; F.app.ticker.remove(tick); F.app.view.removeEventListener("wheel", wheel); B && B.tl && B.tl.kill(); F.sfx.stopVoice(); },
    qaTarget: (k) => {
      const [n, a] = k.split(":");
      if (n === "slot") return { x: B.strip.rects[+a].x + B.strip.sw / 2, y: B.strip.rects[+a].y + B.strip.sh / 2 };
      if (n === "opt") { const r = B.choose.rects[+a]; return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; }
      if (n === "card" || n === "ex") { const it = B.items.find((q) => q.id === k.slice(n === "card" ? 5 : 0)); return it && { x: B.world.x + it.node.x * B.k, y: B.world.y + it.node.y * B.k }; }
      if (n === "accuse") return { x: B.accuse.x, y: B.accuse.y };
      if ((n === "confront" || n === "cancel") && B.cf) { const b = B.cf[n === "confront" ? "go" : "cancel"]; return { x: b.x, y: b.y }; }
    },
    qa: { reveal: (id) => { const it = B.items.find((q) => q.id === id); if (!it) return; B.world.y = B.view.y + B.view.h / 2 - it.node.y * B.k; clampPan(); F.settle(true); }, confront: () => (B.cf ? { go: { w: B.cf.go.bw * F.scale, h: B.cf.go.bh * F.scale }, cancel: { w: B.cf.cancel.bw * F.scale, h: B.cf.cancel.bh * F.scale } } : null), strings: () => B.ropes.children.length / 3, sel: () => B.sel && B.sel.id, pick, accuse, openChooser: (i) => SB.openChooser(B, i), pan: (dx, dy) => { B.world.x += dx; B.world.y += dy; clampPan(); }, state: () => ({ boxes: B.boxes.map((n) => [n.qaBox, Math.round(n.restY === undefined ? n.y : n.restY), Math.round(n.h || 190)]), view: B.view, world: { x: B.world.x, y: B.world.y }, W: B.W, H: B.H, slots: F.game.view().slots, stat: B.items.map((q) => q.id) }) },
  };
})();
