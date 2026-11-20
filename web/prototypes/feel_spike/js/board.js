/* Scene 4: the case board. Cork wall, polaroids, heard statements, exhibits, the red string, the reconstruction strip.
   The board is larger than the screen: drag to pan (with inertia, clamped). The strip stays fixed in the thumb zone.
   Difficulty rule: every statement card looks the same until a lie has been broken. */
(function () {
  const pal = F.pal, I = pal.ink, A = F.boardArt, SB = F.boardStrip, DX = 340;
  let B, tick, wheel;
  const clampv = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  const clampPan = () => {
    const v = B.view, w = B.world;
    w.x = B.W > v.w ? clampv(w.x, v.x + v.w - B.W, v.x) : v.x + (v.w - B.W) / 2;
    w.y = B.H > v.h ? clampv(w.y, v.y + v.h - B.H, v.y) : v.y + (v.h - B.H) / 2;
  };
  const panRange = () => { const v = B.view; return { minX: B.W > v.w ? v.x + v.w - B.W : v.x + (v.w - B.W) / 2, maxX: B.W > v.w ? v.x : v.x + (v.w - B.W) / 2, minY: B.H > v.h ? v.y + v.h - B.H : v.y + (v.h - B.H) / 2, maxY: B.H > v.h ? v.y : v.y + (v.h - B.H) / 2 }; };
  /* Initial vertical pan: the position where the fewest items are cut by the strip or HUD edge, then the most are fully visible. */
  const bestPan = () => {
    const r = panRange(), v = B.view, its = B.boxes || [], sTop = -F.frame.y / F.scale, sBot = (F.vp().h - F.frame.y) / F.scale; let best = null;
    for (let y = r.maxY; y >= r.minY; y -= 4) {
      let cut = 0, full = 0;
      its.forEach((n) => { const h = n.h || 190, ny = n.restY === undefined ? n.y : n.restY, t = y + ny - h / 2 - 8, b2 = y + ny + h / 2 + 8; if (t >= v.y && b2 <= v.y + v.h) full++; else if (b2 > sTop && t < sBot) cut++; /* partly or fully on screen but not clear of the strip/HUD */ });
      if (!best || cut < best.cut || (cut === best.cut && full > best.full)) best = { y, cut, full };
    }
    if (best) B.world.y = best.y;
  };
  const hitItem = (x, y) => { const px = x - B.world.x, py = y - B.world.y; return B.items.find((it) => Math.abs(px - it.node.x) < it.w / 2 && Math.abs(py - it.node.y) < it.node.h / 2); };
  const inRect = (r, x, y) => r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

  const openZoom = (it) => {
    F.settle(false); const v = B.view, area = { x: v.x, y: v.y, w: v.w, h: B.strip.top - 90 - v.y }; let w = Math.min(v.w - 50, 460), size = 28, card = it.make(w, size);
    while (card.h > area.h - 20 && size > 20) { card.destroy({ children: true }); size -= 2; card = it.make(w, size); }
    const scrim = SB.scrim(B, 0.7); B.zoomLayer.addChild(card); const cx = area.x + area.w / 2, cy = area.y + area.h / 2, src = { x: B.world.x + it.node.x, y: B.world.y + it.node.y, k: it.w / w, r: it.node.rotation };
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

  const pick = (i, k) => { SB.fill(B, i, k); if (SB.allFilled()) SB.slam(B); gsap.delayedCall(0.8, () => F.settle(true)); };
  const accuse = () => {
    F.settle(false); B.end = true; const L = F.L, P = L.portrait; B.strip.root.visible = false; B.accuse.visible = false;
    SB.scrim(B);
    const card = F.stackCard(Math.min(470, L.W - 60), [{ text: "That's the board. Replay?", size: P ? 62 : 56, font: F.font.cut, weight: "900", align: "center", lh: P ? 62 : 56 }], { top: 34, bottom: 30, pad: 30, shadow: 2 });
    card.position.set(L.cx, L.cy - 40); card.qaBox = "end"; card.qaAllow = ["w:*", "chooser"]; card.qaModal = card.qaOver = "end card on a scrim"; B.zoomLayer.addChild(card); F.lay(gsap.timeline(), card, 0, { x: 0, y: -60, r: 0.1 }, 0.55);
    F.sfx.sting(); F.fx.sparkle(L.cx, L.cy, 30); F.fx.confetti(L.cx, L.cy - 120, 60, F.fxLayer, 0.8);
    const cta = F.$("#cta"); cta.textContent = "Replay"; cta.hidden = false; cta.onclick = () => { cta.onclick = null; F.reset(); F.go("intro"); };
    gsap.delayedCall(0.9, () => F.settle(true));
  };

  F.scenes.board = {
    name: "board", relayout: true,
    start(root) {
      const L = F.L, P = L.portrait; F.seed(21); F.state.found = F.tray.release();
      B = { L, root, items: [], v: { x: 0, y: 0 }, drag: null, W: P ? 1320 : 1700, end: false }; F.$("#back").hidden = F.boardFrom !== "talk";
      const wood = new PIXI.Sprite(F.tex.sq); wood.width = wood.height = 4000; wood.position.set(-1500, -1500); wood.tint = 0x2a1d14; root.addChild(wood);
      const world = (B.world = new PIXI.Container()); root.addChild(world);
      const cork = new PIXI.TilingSprite(A.cork(), 4000, 4000); cork.position.set(-2000, -2000); world.addChild(cork);
      const tl = (B.tl = gsap.timeline()), clip = (B.clip = new PIXI.Graphics()); clip.beginFill(0xffffff); clip.drawRect(0, 0, 10, 10); clip.endFill(); clip.alpha = 0; root.addChild(clip);
      const tag = (o, name, allow) => { (B.boxes = B.boxes || []).push(o); o.qaBox = "w:" + name; o.qaClip = clip; o.qaAllow = allow || []; return o; };
      const wide = !P, x0 = P ? 150 : 525, /* wide: the exhibit cluster sits left of the suspects, beside Dex, so the rope is short and nothing hides under the strip */ polY = P ? 190 : 125, top = polY + 117, dex = CASE.RULES.find((r) => r.s === "dex.where"), brokenId = F.state.broken[dex.s] ? dex : null;
      let bottom = 0, t0 = 0.1;

      CASE.ORDER.forEach((id, i) => {
        const x = x0 + i * DX, pol = tag(A.polaroid(id), "pol:" + id), pin = A.pin(A.PINS[i]); pol.position.set(x, polY); pol.rotation = (i % 2 ? 1 : -1) * 0.03; pin.position.set(x, polY - 92); world.addChild(pol, pin);
        F.lay(tl, pol, t0 + i * 0.11, { x: 0, y: -60, r: -0.1 }, 0.5); F.lay(tl, pin, t0 + 0.2 + i * 0.11, { x: 0, y: -26, r: 0 }, 0.3); tl.call(F.sfx.slap, null, t0 + 0.3 + i * 0.11);
        const heard = id !== "dex" || F.state.heard["dex.where"], sid = id + ".where", isBroken = !!(brokenId && brokenId.s === sid);
        if (!heard) { /* empty state: nothing asked yet */
          const e = new PIXI.Container(), d = new PIXI.Graphics(); d.lineStyle(3, I, 0.45); for (let k = 0; k < 200; k += 20) { d.moveTo(-100 + k, -60); d.lineTo(-90 + k, -60); d.moveTo(-100 + k, 60); d.lineTo(-90 + k, 60); }
          for (let k = 0; k < 120; k += 20) { d.moveTo(-100, -60 + k); d.lineTo(-100, -50 + k); d.moveTo(100, -60 + k); d.lineTo(100, -50 + k); }
          const t = F.txt("Not asked yet", 20, I, { font: F.font.type, weight: "700", align: "center" }); t.anchor.set(0.5); t.alpha = 0.6; t.qaFade = true; d.qaFade = true; e.addChild(d, t); e.position.set(x, top + 60); world.addChild(e); bottom = Math.max(bottom, top + 120); return;
        }
        const card = tag(A.statement(id, 200, 20, isBroken), "card:" + id), cp = A.pin(A.PINS[(i + 2) % 4]); card.position.set(x, top + card.h / 2); card.rotation = (i % 2 ? -1 : 1) * 0.015; cp.position.set(x, top + 8); world.addChild(card, cp);
        F.lay(tl, card, 0.6 + i * 0.1, { x: 0, y: -40, r: 0.06 }, 0.5); F.lay(tl, cp, 0.85 + i * 0.1, { x: 0, y: -20, r: 0 }, 0.25); bottom = Math.max(bottom, top + card.h);
        card.qaTap = "statement"; card.qaRect = { x: -100, y: -card.h / 2, w: 200, h: card.h };
        B.items.push({ id, node: card, w: 200, make: (w, size) => A.statement(id, w, size, isBroken && B.revealed) });
        if (isBroken) B.dexCard = { card, i };
      });

      /* exhibits found, in a separate cluster below */
      const exTop = wide ? top + 30 : bottom + 84, exX = (i) => (wide ? 290 - i * 170 : x0 + 90 + i * 170), ids = F.state.found, tiles = {};
      ids.forEach((id, i) => {
        const tile = tag(A.exhibit(id), "ex:" + id), pin = A.pin(A.PINS[(i + 1) % 4]); tile.position.set(exX(i), exTop + tile.h / 2); tile.rotation = (i % 2 ? 1 : -1) * 0.025; pin.position.set(tile.x, exTop + 8); world.addChild(tile, pin); tiles[id] = { tile, pin };
        F.lay(tl, tile, 1.0 + i * 0.12, { x: 0, y: -50, r: 0.05 }, 0.5); F.lay(tl, pin, 1.2 + i * 0.12, { x: 0, y: -20, r: 0 }, 0.25);
      });
      const lbl = tag(F.stackCard(ids.length ? 190 : 270, [{ text: ids.length ? "EXHIBITS FOUND" : "NO EXHIBITS PINNED YET", size: 15, font: F.font.type, weight: "700", ls: 2, align: "center" }], { top: 10, bottom: 8, pad: 10, minH: 30, shadow: 0.8 }), "label");
      lbl.position.set(wide ? 205 : x0 + 90 + Math.max(0, ids.length - 1) * 85, exTop + 140 + 34); world.addChild(lbl);
      B.H = Math.max(lbl.y + 30, bottom) + (wide ? 30 : Math.max(64, F.minTap()) + 54); /* portrait: room to scroll everything clear of the Accuse button above the strip */

      /* the broken lie: red string, LIE stamp, proven note */
      const ex = brokenId && tiles[brokenId.e], dc = B.dexCard;
      if (ex && dc) {
        const rest = (o) => (o.restY === undefined ? o.y : o.restY), sx = wide ? dc.card.x - 110 : dc.card.x - 40, sy = wide ? rest(dc.card) + 8 : rest(dc.card) + dc.card.h / 2 + 8, /* the rope ends at the card's edge, never over its words */ a = wide ? { x: ex.tile.x + 80, y: rest(ex.tile) - ex.tile.h / 2 + 46 } : { x: ex.pin.x, y: rest(ex.pin) }, /* wide: the rope leaves from the tile's right edge, never across the art */ str = A.string(a, { x: sx, y: sy }), land = A.pin(0xc2332b), start = A.pin(0xc2332b);
        start.position.set(a.x, a.y); land.position.set(sx, sy); world.addChild(str, start, land); const first = !F.state.stringShown, prog = { p: first ? 0 : 1 }, tS = 1.5;
        const note = A.note(CASE.PROVEN[brokenId.proof].head), np = A.pin(0xefc24a), card = dc.card; tag(note, "note"); note.position.set(card.x + 110 + note.w / 2, top + note.h / 2 + 8); note.rotation = 0.04; np.position.set(note.x, note.y - note.h / 2 + 8); world.addChild(note, np);
        const show = () => { B.revealed = true; card.stamp.visible = true; card.strike.visible = true; }; card.stamp.visible = card.strike.visible = false;
        land.visible = start.visible = !first; str.draw(prog.p, 0); if (first) { note.visible = np.visible = false; str.visible = false; } else { show(); }
        if (first) {
          tl.call(() => { str.visible = start.visible = true; F.sfx.whoosh(); }, null, tS);
          tl.to(prog, { p: 1, duration: 0.6, ease: "power1.inOut", onUpdate: () => str.draw(prog.p, 1 - prog.p) }, tS);
          tl.call(() => { window.__qa_mark = "string-mid"; if (window.__qa_hold) tl.pause(); }, null, tS + 0.3);
          tl.call(() => { land.visible = true; land.scale.set(2.4); gsap.to(land.scale, { x: 1, y: 1, duration: 0.12, ease: "power4.in" }); F.sfx.thunk(); F.shake(6, 0.25); F.hitstop(40); F.fx.sparkle(sx + world.x, sy + world.y, 14, F.fxLayer); }, null, tS + 0.6);
          tl.call(() => { show(); const st = card.stamp; st.scale.set(2.6); gsap.to(st.scale, { x: 1, y: 1, duration: 0.12, ease: "power4.in" }); card.strike.scale.x = 0; gsap.to(card.strike.scale, { x: 1, duration: 0.25, ease: "steps(6)" }); F.sfx.slap(); F.sfx.drum(); F.shake(8, 0.3); F.state.stringShown = true; }, null, tS + 0.78);
          tl.call(() => { note.visible = np.visible = true; }, null, tS + 1.3).from(note, { x: note.x + 60, y: note.y - 30, rotation: 0.4, duration: 0.5, ease: "back.out(1.5)" }, tS + 1.3).call(F.sfx.slap, null, tS + 1.45);
        }
        B.settleAt = first ? tS + 2.1 : 1.6;
      } else B.settleAt = 1.7;

      /* strip, chooser layer, Accuse */
      const st = SB.build(B, root); SB.makeAccuse(B, root); B.zoomLayer = new PIXI.Container(); root.addChild(B.zoomLayer);
      B.view = { x: 0, y: Math.max(F.hudBottom() + 6, 8), w: L.W, h: 0 }; B.view.h = st.top - B.view.y - 4; B.world.position.set(B.view.x, B.view.y);
      clampPan(); B.world.qaPan = panRange; bestPan();
      clip.position.set(B.view.x, B.view.y); clip.width = B.view.w; clip.height = B.view.h;
      F.lay(tl, st.root, 0.2, { x: 0, y: 120, r: 0 }, 0.5); if (SB.allFilled()) { B.accuse.visible = true; }
      F.sfx.tension(0.2); tl.call(() => F.settle(true), null, B.settleAt);

      F.input = {
        down: (x, y) => {
          if (B.end) return; if (B.zoom) return closeZoom();
          const slot = B.strip.rects.findIndex((r) => inRect(r, x, y));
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
        up: (x, y) => { const d = B.drag; if (!d) return; B.drag = null; if (!d.moved) { const it = hitItem(x, y); if (it && y >= B.view.y && y < B.strip.top) openZoom(it); } else { B.panning = true; F.settle(false); if (performance.now() - d.lt > 80) B.v.x = B.v.y = 0; } },
      };
      tick = (dt) => {
        if (B.drag) return;
        if (Math.abs(B.v.x) < 0.05 && Math.abs(B.v.y) < 0.05) { if (B.panning) { B.panning = false; B.v.x = B.v.y = 0; F.settle(true); } return; }
        const px = B.world.x, py = B.world.y; B.world.x += B.v.x * dt; B.world.y += B.v.y * dt; clampPan(); const f = Math.pow(0.93, dt);
        B.v.x = B.world.x === px ? 0 : B.v.x * f; B.v.y = B.world.y === py ? 0 : B.v.y * f;
      };
      F.app.ticker.add(tick);
      wheel = (e) => { e.preventDefault(); if (B.zoom || B.choose || B.end) return; B.world.x -= e.deltaX / F.scale; B.world.y -= e.deltaY / F.scale; clampPan(); };
      F.app.view.addEventListener("wheel", wheel, { passive: false });
    },
    stop() { F.app.ticker.remove(tick); F.app.view.removeEventListener("wheel", wheel); B && B.tl && B.tl.kill(); window.__qa_hold = false; F.sfx.stopVoice(); },
    qaTarget: (k) => {
      const [n, a] = k.split(":"), it = B.items.find((q) => q.id === a);
      if (n === "slot") return { x: B.strip.rects[+a].x + B.strip.sw / 2, y: B.strip.rects[+a].y + B.strip.sh / 2 };
      if (n === "opt") { const r = B.choose.rects[+a]; return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; }
      if (n === "card" && it) return { x: B.world.x + it.node.x, y: B.world.y + it.node.y };
      if (n === "accuse") return { x: B.accuse.x, y: B.accuse.y };
    },
    qa: { pick, accuse, openChooser: (i) => SB.openChooser(B, i), resume: () => B.tl.play(), pan: (dx, dy) => { B.world.x += dx; B.world.y += dy; clampPan(); }, state: () => ({ boxes: B.boxes.map((n) => [n.qaBox, Math.round(n.restY === undefined ? n.y : n.restY), Math.round(n.h || 190)]), view: B.view, world: { x: B.world.x, y: B.world.y }, W: B.W, H: B.H }) },
  };
})();
