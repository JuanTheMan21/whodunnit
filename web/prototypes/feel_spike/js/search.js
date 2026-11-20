/* Scene 2: torch search in the dark Hydroponics room. */
(function () {
  const pal = F.pal;
  let tick, tm, tray, S;

  const foundCard = (info) => {
    const w = F.L.portrait ? 380 : 440;
    return F.stackCard(w, [
      { text: info.name, size: 46, font: F.font.cut, weight: "900", gap: 4 },
      { text: info.short, size: 17, weight: "700" },
    ], { band: { h: 38, text: "EXHIBIT FOUND", size: 30, ls: 4 }, padL: 126, pad: 22, minH: 172, bottom: 18, shadow: 1.6, deco: (c, h) => {
      const cy = -h / 2 + 38 + (h - 38) / 2 + 4, badge = F.ellP(46, 46, pal.ink, { shadow: 0.8 }); badge.position.set(-w / 2 + 66, cy); c.addChild(badge);
      const ex = F.txt("Exhibit", 15, pal.paper, { font: '"Courier Prime", monospace', weight: "700" }); ex.anchor.set(0.5); ex.position.set(badge.x, cy - 22); c.addChild(ex);
      const L = F.txt(info.no, 50, pal.paper); L.anchor.set(0.5); L.position.set(badge.x, cy + 6); c.addChild(L);
    } });
  };

  F.scenes.search = {
    name: "search",
    start(root) {
      const L = F.L, P = L.portrait, R = F.roomArt.build(root), T = F.tray;
      S = { found: {}, t: 0, last: 0, hint: false, tx: R.door.x + 90, ty: R.floor - 200, gx: 0, gy: 0, moved: false, ex: [] };
      S.rad = P ? 190 : 250; S.R = R;
      const mk = (id, o) => { const n = F.items.make(id); n.position.set(o.x, o.y); n.scale.set(o.s); root.getChildAt(0).addChild(n); const hr = (P ? 66 : 72) / o.s; n.qaTap = "exhibit " + id; n.qaRect = { x: -hr, y: -hr, w: 2 * hr, h: 2 * hr }; return { id, x: o.x, y: o.y, s: o.s, node: n, near: 0, star: null, cd: 0 }; };
      S.ex = [mk("METER", R.meter), mk("DOCK", R.dock)];
      S.gx = S.tx; S.gy = S.ty;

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

      /* inventory tray */
      T.build(); T.show(); tray = T;
      S.ex.forEach((e) => { if (T.got[e.id]) { S.found[e.id] = true; e.node.visible = false; } });
      F.sfx.bed(true); F.sfx.tension(0.3); gsap.delayedCall(1.0, () => !S.settledOnce && (S.settledOnce = true, F.settle(true)));
      F.hint(P ? "Drag your finger to sweep the torch." : "Move the torch with your pointer.");

      const pointerTarget = () => { const d = F.toDesign(F.ptr.x, F.ptr.y); S.gx = d.x; S.gy = d.y - (F.ptr.touch ? 60 : 0); };
      let pm = 0;
      tick = (dt) => {
        S.t += dt / 60;
        if (F.ptr.moved !== pm) { pm = F.ptr.moved; pointerTarget(); if (!S.moved) { S.moved = true; F.hint(""); } }
        const k = 1 - Math.exp(-dt * 0.22); S.tx += (S.gx - S.tx) * k; S.ty += (S.gy - S.ty) * k;
        const rad = S.rad * (1 + 0.028 * Math.sin(S.t * 31) + 0.02 * Math.sin(S.t * 12.3) + F.rand(-0.012, 0.012));
        light.position.set(S.tx, S.ty); light.width = light.height = rad * 2.1; beam.position.set(S.tx, S.ty); beam.width = beam.height = rad * 2.2;
        beam.alpha = 0.16 + 0.04 * Math.sin(S.t * 23);
        F.app.renderer.render(dkRoot, { renderTexture: S.rt, clear: true });
        S.hint = S.t - S.last > 8 && S.ex.some((e) => !S.found[e.id]);
        S.ex.forEach((e) => {
          if (S.found[e.id]) return;
          e.near = Math.max(0, Math.min(1, 1 - (Math.hypot(S.tx - e.x, S.ty - e.y) - 50) / 150)); e.cd -= dt / 60;
          if (e.near > 0.55 && e.cd <= 0) { e.cd = 2.4; F.sfx.glint(); }
          const pulse = 0.5 + 0.5 * Math.sin(S.t * 6);
          const a = Math.max(e.near * (0.45 + 0.35 * pulse), S.hint ? 0.35 + 0.65 * pulse : 0);
          e.star.alpha = a; e.star.rotation += 0.012 * dt; e.star.scale.set(0.55 + a * 0.5 + (S.hint ? 0.25 * pulse : 0));
        });
        if (S.hint && !S.hinted) { S.hinted = true; F.hint("Something glints in the dark. Look closer."); }
        moteUpd(dt);
      };
      F.app.ticker.add(tick);

      const pickup = (e) => {
        S.found[e.id] = true; S.last = S.t; S.hinted = false; F.hint(""); e.star.alpha = 0;
        const info = F.items.INFO[e.id], pos = { x: e.x, y: e.y };
        F.hitstop(90); F.sfx.sting(); F.fx.sparkle(e.x, e.y, 30); F.flash(0.18);
        gsap.fromTo(e.node.scale, { x: e.s * 1.35, y: e.s * 1.35 }, { x: e.s, y: e.s, duration: 0.25, ease: "back.out(3)" });
        const card = foundCard(info); card.position.set(L.cx, P ? Math.max(190, F.hudBottom() + card.h / 2 + 14) : 140); card.scale.x = 0; card.qaBox = "found"; card.rotation = -0.06; F.uiLayer.addChild(card);
        gsap.timeline()
          .to(card.scale, { x: 1, duration: 0.42, ease: "back.out(1.7)" }).to(card, { rotation: 0.02, duration: 0.42, ease: "back.out(2)" }, 0)
          .call(() => { e.node.visible = false; F.sfx.whoosh(); T.add(e.id, pos, e.s * 1.1, e.node.rotation); }, null, 0.5)
          .to(card, { y: -140, alpha: 0, duration: 0.45, ease: "power2.in", delay: 1.15 })
          .call(() => { card.destroy({ children: true }); if (!S.ex.every((q) => S.found[q.id])) F.settle(true); });
        S.settledOnce = true; F.settle(false);
        if (S.ex.every((q) => S.found[q.id])) gsap.delayedCall(2.5, () => {
          const cta = F.$("#cta"); cta.textContent = "Question Dex →"; cta.hidden = false; cta.onclick = () => { cta.onclick = null; F.go("talk"); };
          cta.style.bottom = `calc(var(--sab) + ${Math.round((F.vp().h - F.toClient(0, L.tray.y).y) + 14)}px)`; F.settle(true);
        });
      };
      F.input = {
        move: () => {},
        down: (x, y) => {
          if (F.ptr.touch) { S.gx = x; S.gy = y - 60; }
          const hr = P ? 66 : 72;
          S.ex.forEach((e) => { if (!S.found[e.id] && Math.hypot(x - e.x, y - e.y) < hr && (Math.hypot(S.tx - e.x, S.ty - e.y) < S.rad * 1.05 || S.hint)) pickup(e); });
        },
      };
      S.pickup = pickup; S.dbg = () => ({ ex: S.ex.map((e) => ({ id: e.id, found: !!S.found[e.id], ...F.toClient(e.x, e.y) })), torch: { x: S.tx, y: S.ty } });
    },
    stop() {
      F.app.ticker.remove(tick); F.onResize = null; S && S.rt && S.rt.destroy(true); gsap.killTweensOf(F.uiLayer);
      F.$("#cta").style.bottom = "";
    },
    dbg: () => S && S.dbg(),
    /* QA hooks: aim the torch at an exhibit, take it, or report where it is on screen */
    qaFind: (id) => { const e = S.ex.find((q) => q.id === id); if (e && !S.found[e.id]) { S.tx = S.gx = e.x; S.ty = S.gy = e.y; S.pickup(e); } },
    qaTarget: (k) => { const e = S.ex.find((q) => q.id === k.split(":")[1]); return e && { x: e.x, y: e.y, fy: e.y + 60 }; /* fy: where a finger must be so the torch (60 above a touch) sits on it */ },
  };
})();
