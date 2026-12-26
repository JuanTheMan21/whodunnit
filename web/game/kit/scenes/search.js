/* Search: one room, in the dark, with a torch beam. Glints help you FIND exhibits (finding is not the puzzle).
   Tapping one shows the EXHIBIT FOUND card with its full text and files it in the tray. */
(function () {
  const pal = F.pal;
  let S;
  const T_Y = () => F.L.tray.y;

  F.scenes.search = {
    name: "search", relayout: true,
    start(root, arg) {
      const L = F.L, P = L.portrait, room = (arg && arg.room) || CASE.rooms[0], R = F.room.build(root, room, { cache: true, reach: true }), T = F.tray;
      F.hud({ back: true, board: true, file: true, help: true });
      F.$("#back").onclick = () => F.go("hub"); F.$("#board").onclick = () => F.go("board", false, { from: "search", room });
      S = { room, reach: R.reach, found: {}, t: 0, last: 0, hint: false, tx: L.cx, ty: L.cy, gx: L.cx, gy: L.cy, moved: false, ex: [], rad: P ? 190 : 250, modal: null };
      const hr = P ? 66 : 72;
      S.ex = F.room.exhibits(room).map((id) => {
        const sp = F.room.spec(STAGE.exhibits[id]), n = F.items.make(id); n.position.set(sp.x, sp.y); n.scale.set(sp.s); R.root.addChild(n);
        const r = hr / sp.s; n.qaBox = "exhibit:" + id; n.qaAllow = []; n.qaTap = "exhibit " + id; n.qaRect = { x: -r, y: -r, w: 2 * r, h: 2 * r };
        return { id, x: sp.x, y: sp.y, s: sp.s, node: n, near: 0, star: null, cd: 0 };
      });
      S.ex.forEach((e) => { e.star = null; });

      /* darkness: a render texture of near-black with a soft torch hole erased from it */
      const dkRoot = new PIXI.Container(), dkRect = new PIXI.Graphics(), light = new PIXI.Sprite(F.tex.light);
      light.anchor.set(0.5); light.blendMode = PIXI.BLEND_MODES.ERASE; dkRoot.addChild(dkRect, light);
      const dark = new PIXI.Sprite(); root.addChild(dark); dark.qaOver = "darkness overlay with a torch hole: hiding the room is the point";
      const makeDark = () => {
        const sc = F.scale, k = Math.max(0.35, Math.min(1, 0.55 / Math.max(1, F.app.renderer.resolution) * 1.3));
        S.vx = -F.frame.x / sc; S.vy = -F.frame.y / sc; S.vw = F.vp().w / sc; S.vh = F.vp().h / sc; S.rs = sc * k;
        S.rt && S.rt.destroy(true); S.rt = PIXI.RenderTexture.create({ width: Math.ceil(F.vp().w * k), height: Math.ceil(F.vp().h * k) });
        dark.texture = S.rt; dark.position.set(S.vx, S.vy); dark.scale.set(1 / S.rs);
        dkRoot.scale.set(S.rs); dkRoot.position.set(-S.vx * S.rs, -S.vy * S.rs);
        dkRect.clear(); dkRect.beginFill(0x04090b, 0.945); dkRect.drawRect(S.vx - 10, S.vy - 10, S.vw + 20, S.vh + 20); dkRect.endFill();
      };
      makeDark(); F.onResize = makeDark;
      const lit = new PIXI.Container(); root.addChild(lit);
      const beam = F.sprite(F.tex.glow, 0, 0, { tint: 0xffb866, add: true, alpha: 0.2 }); lit.addChild(beam);
      const motesLayer = new PIXI.Container(); lit.addChild(motesLayer); beam.qaFade = motesLayer.qaFade = true; /* torch beam and dust motes pulse on purpose */
      const beamA = (x, y) => Math.max(0, 1 - Math.hypot(x - S.tx, y - S.ty) / (S.rad * 0.95)) ** 1.4;
      const moteUpd = F.fx.motes(motesLayer, 46, L.W, L.H, 1.3, pal.warm, beamA);
      S.ex.forEach((e) => { e.star = F.sprite(F.tex.star, e.x, e.y - 6, { add: true, tint: 0xfff2c4, alpha: 0, scale: 0.7 }); lit.addChild(e.star); e.star.qaFade = true; });

      T.build(); T.show(); S.strikes = F.ui.strikes(root, F.game.view().strikes, true);
      S.ex.forEach((e) => { if (F.game.view().found.includes(e.id)) { S.found[e.id] = true; e.node.visible = false; } });
      F.sfx.bed(true); F.sfx.tension(0.3); gsap.delayedCall(1.0, () => !S.settledOnce && (S.settledOnce = true, F.settle(true)));
      const hint = (S.hintT = F.txt("", P ? 17 : 19, pal.paper, { font: F.font.type, weight: "700", ls: 1, wrap: L.W - 80, align: "center" })); hint.anchor.set(0.5, 1); hint.position.set(L.cx, T_Y() - 8); hint.qaBox = "hint"; root.addChild(hint);
      const say = (t) => { hint.text = t; };
      say(P ? "Drag your finger to sweep the torch." : "Move the torch with your pointer.");
      S.say = say; F.guide.mount(root, { scene: "search", room }, F.hudBottom() + 70);
      const pointerTarget = () => { const d = F.toDesign(F.ptr.x, F.ptr.y); S.gx = d.x; S.gy = d.y - (F.ptr.touch ? 60 : 0); };
      let pm = 0;
      S.tick = (dt) => {
        S.t += dt / 60;
        if (F.ptr.moved !== pm) { pm = F.ptr.moved; if (!S.modal) pointerTarget(); if (!S.moved) { S.moved = true; say(""); } }
        const k = 1 - Math.exp(-dt * 0.22); S.tx += (S.gx - S.tx) * k; S.ty += (S.gy - S.ty) * k;
        const rad = S.rad * (1 + 0.028 * Math.sin(S.t * 31) + 0.02 * Math.sin(S.t * 12.3) + F.rand(-0.012, 0.012));
        light.position.set(S.tx, S.ty); light.width = light.height = rad * 2.1; beam.position.set(S.tx, S.ty); beam.width = beam.height = rad * 2.2; beam.alpha = 0.16 + 0.04 * Math.sin(S.t * 23);
        F.app.renderer.render(dkRoot, { renderTexture: S.rt, clear: true });
        S.hint = S.t - S.last > 8 && S.ex.some((e) => !S.found[e.id]);
        S.ex.forEach((e) => {
          if (S.found[e.id]) return;
          e.near = Math.max(0, Math.min(1, 1 - (Math.hypot(S.tx - e.x, S.ty - e.y) - 50) / 150)); e.cd -= dt / 60;
          if (e.near > 0.55 && e.cd <= 0) { e.cd = 2.4; F.sfx.glint(); }
          const pulse = 0.5 + 0.5 * Math.sin(S.t * 6), a = Math.max(e.near * (0.45 + 0.35 * pulse), S.hint ? 0.35 + 0.65 * pulse : 0);
          e.star.alpha = a; e.star.rotation += 0.012 * dt; e.star.scale.set(0.55 + a * 0.5 + (S.hint ? 0.25 * pulse : 0));
        });
        if (S.hint && !S.hinted) { S.hinted = true; say("Something glints in the dark. Look closer."); }
        moteUpd(dt);
      };
      F.app.ticker.add(S.tick);
      F.input = {
        move: () => {},
        down: (x, y) => {
          if (S.modal || F.guide.hit(x, y)) return; if (F.ptr.touch) { S.gx = x; S.gy = y - 60; }
          S.ex.forEach((e) => { if (!S.found[e.id] && Math.hypot(x - e.x, y - e.y) < hr && (Math.hypot(S.tx - e.x, S.ty - e.y) < S.rad * 1.05 || S.hint)) this.pickup(e); });
        },
      };
    },
    pickup(e) {
      const L = F.L; S.found[e.id] = true; S.last = S.t; S.hinted = false; S.say(""); e.star.alpha = 0; F.game.find(e.id);
      const info = F.game.exhibit(e.id), pos = { x: e.x, y: e.y }, left = S.ex.filter((q) => !S.found[q.id]).length;
      F.hitstop(90); F.sfx.sting(); F.fx.sparkle(e.x, e.y, 30); F.flash(0.18); F.settle(false); S.settledOnce = true;
      gsap.fromTo(e.node.scale, { x: e.s * 1.35, y: e.s * 1.35 }, { x: e.s, y: e.s, duration: 0.25, ease: "back.out(3)" });
      const btns = left ? [{ label: "Keep searching", tap: "keep searching" }, { label: F.word("backToMap"), color: pal.paper, tap: "back to the set", fn: () => { S.leave = true; } }] : [{ label: F.word("backToMap"), tap: "back to the set", fn: () => { S.leave = true; } }];
      S.modal = F.ui.modal({ band: `EXHIBIT ${info.no} FOUND`, tag: "EXHIBIT FOUND card on a scrim", locked: true, noSettle: true, parts: [{ text: info.title, size: 40, font: F.font.cut, weight: "900", gap: 10 }, { text: info.t, size: 22, weight: "700" }], buttons: btns,
        onclose: () => {
          S.modal = null; e.node.visible = false; F.guide.refresh(); F.sfx.whoosh(); const tl = F.tray.add(e.id, pos, e.s * 1.1, e.node.rotation);
          if (S.leave) return gsap.delayedCall(0.9, () => F.go("hub"));
          tl && tl.eventCallback("onComplete", () => F.settle(true));
        } });
      this.modal = S.modal;
    },
    stop() { F.guide.unmount(); F.guide.root = null; F.app.ticker.remove(S.tick); F.onResize = null; S && S.rt && S.rt.destroy(true); gsap.killTweensOf(F.uiLayer); F.$("#cta").style.bottom = ""; },
    dbg: () => S && S.dbg && S.dbg(),
    /* QA hooks: aim the torch at an exhibit, take it, or report where it is on screen */
    qaFind: (id) => { const e = S.ex.find((q) => q.id === id); if (e && !S.found[e.id]) { S.tx = S.gx = e.x; S.ty = S.gy = e.y; F.scenes.search.pickup(e); } },
    qaTarget: (k) => { const [kind, id] = k.split(":"), e = kind === "reach" ? S.reach.find((q) => q.reachId === id) : S.ex.find((q) => q.id === id); return e && { x: e.x, y: e.y, fy: e.y + 60 }; /* fy: where a finger must be so the torch (60 above a touch) sits on it */ },
    qaState: () => S && ({ room: S.room, reach: S.reach.map((n) => [n.reachId, !!n.qaTell, S.ex.some((e) => e.id === n.reachId)]), left: S.ex.filter((q) => !S.found[q.id]).map((q) => q.id) }),
  };
})();
