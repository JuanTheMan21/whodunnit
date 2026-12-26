/* The OBJECTION beat: hit-stop, flash, punch, shake, whistle, slammed banner, LIE stamp, shreds, then the suspect's voiced reaction.
   Same grammar as the feel spike. Text comes from the outcome (out.say) which came from CASE.PROVEN. */
(function () {
  const pal = F.pal, I = () => pal.ink;

  const banner = (L) => {
    const g = new PIXI.Container(), w = L.portrait ? 500 : 780, h = L.portrait ? 150 : 190;
    const pts = [-w / 2, -h / 2 + 14, w / 2 - 20, -h / 2, w / 2, h / 2 - 12, -w / 2 + 24, h / 2];
    const back = F.polyP(pts.map((v, i) => v * 1.06 + (i % 2 ? 4 : 5)), I(), { jitter: 2, sub: 3, shadow: 1.4 });
    const body = F.polyP(pts, pal.lamp, { jitter: 2, sub: 3, shadow: 0 });
    const sz = L.portrait ? 128 : 170, t = F.txt("OBJECTION!", sz, I()); t.anchor.set(0.5); F.fit(t, w - 40); t.position.set(-4, 4);
    const tsh = F.txt("OBJECTION!", sz, pal.paper); tsh.anchor.set(0.5); tsh.qaOver = "banner type shadow"; tsh.scale.copyFrom(t.scale); tsh.position.set(4, 9);
    g.addChild(back, body, tsh, t); g.rotation = -0.17; return g;
  };
  const rays = (n, len) => {
    const c = new PIXI.Container();
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, b = a + 0.17; c.addChild(F.polyP([0, 0, Math.cos(a) * len, Math.sin(a) * len, Math.cos(b) * len, Math.sin(b) * len], i % 2 ? pal.paper : pal.warm, { jitter: 1.5, sub: 0, shadow: 0, edge: 0 })); }
    return c;
  };
  /* the LIE stamp: red type in a double ruled box, the box sized from the type so the rules never cut through the letters */
  F.lieStamp = (size = 34, pad = 36) => {
    const c = new PIXI.Container(), t = F.txt("LIE", size, pal.red), w = t.width + pad, h = size * 1.15 + 8; c.bw = w; c.bh = h; c.th = h;
    t.anchor.set(0.5); t.qaTiny = true; /* stamp lettering, also shown while its card is scaled down mid-objection */ const g = new PIXI.Graphics(); g.lineStyle(Math.max(3, size / 4), pal.red, 1); g.drawRoundedRect(-w / 2, -h / 2, w, h, 5); g.lineStyle(Math.max(1.5, size / 11), pal.red, 1); g.drawRoundedRect(-w / 2 + size / 4 + 3, -h / 2 + size / 4 + 3, w - size / 2 - 6, h - size / 2 - 6, 2);
    const back = new PIXI.Graphics(); back.beginFill(pal.paper, 0.92); back.drawRoundedRect(-w / 2, -h / 2, w, h, 5); back.endFill();
    c.addChild(back, g, t); c.rotation = -0.12; return c;
  };

  /* S: { L, rig, med, cracks, stmt, q, pl:{cx,cw,qy,ay,uy,ry,size}, root }. node = the exhibit being used, slot = its tray slot. */
  F.objection = (S, out, node, slot, done) => {
    const L = S.L, P = L.portrait, rig = S.rig, T = F.tray, med = S.med, stmt = S.stmt, pl = S.pl, ov = (S.ov = new PIXI.Container()); F.fxLayer.addChild(ov);
    const by = P ? 330 : 300, bx = P ? L.cx : 400, mx0 = med.x;
    F.sfx.stab(); F.sfx.drum(); F.sfx.whistle(); F.sfx.tension(1); F.hitstop(120); F.flash(0.95); F.punch(0.085, 0.65); F.shake(18, 0.55);
    node.visible = false; F.fx.sparkle(stmt.x, stmt.y, 34);
    rig.set("cracked", 0.1, "power4.out"); rig.sweatDrip(true);
    gsap.fromTo(med, { x: mx0 - 44, rotation: -0.07 }, { x: mx0, rotation: 0, duration: 1, ease: "elastic.out(1,.35)" });
    gsap.fromTo(S.cracks, { alpha: 0 }, { alpha: 1, duration: 0.3, ease: "steps(4)" });

    const ry = rays(18, P ? 600 : 700); ry.position.set(bx, by); ry.scale.set(0.01); ov.addChild(ry);
    const bn = banner(L); bn.position.set(bx, by); bn.scale.set(3.6); bn.alpha = 0; ov.addChild(bn);
    const lie = F.lieStamp(22); lie.position.set(stmt.w / 2 - lie.bw / 2 - 14, -stmt.h / 2 + lie.th / 2 + 2); /* top-right corner of the card, clear of its words */
    if (stmt.labelText) F.fit(stmt.labelText, stmt.w - 40 - lie.bw - 14); /* a long role never runs under the stamp */
    lie.scale.set(3.4); lie.alpha = 0; stmt.addChild(lie); S.lieMark = lie; stmt.qaTell = null; /* a broken statement leaves the unbroken-look group */

    const tl = gsap.timeline();
    tl.set(bn, { alpha: 1 }, 0).to(bn.scale, { x: 1, y: 1, duration: 0.13, ease: "power4.in" }, 0)
      .call(() => { F.sfx.slap(); F.shake(12, 0.35); F.fx.confetti(bx, by, 100, F.fxLayer, 1.1); F.fx.sparkle(bx, by, 20); }, null, 0.13)
      .to(bn.scale, { x: 1.06, y: 0.94, duration: 0.07 }, 0.13).to(bn.scale, { x: 1, y: 1, duration: 0.4, ease: "elastic.out(1.4,.4)" }, 0.2)
      .to(ry.scale, { x: 1, y: 1, duration: 0.5, ease: "power4.out" }, 0.1).to(ry, { rotation: 0.35, duration: 1.7, ease: "none" }, 0.1).to(ry, { alpha: 0, duration: 0.4 }, 1.1)
      .to(bn, { x: bx - L.W, alpha: 0, rotation: -0.4, duration: 0.35, ease: "power3.in" }, 1.25);
    tl.set(lie, { alpha: 1 }, 0.75).to(lie.scale, { x: 1, y: 1, duration: 0.12, ease: "power4.in" }, 0.75)
      .call(() => { F.sfx.slap(); F.sfx.drum(); F.shake(10, 0.3); F.hitstop(50); const c = { x: stmt.x + lie.x * stmt.scale.x, y: stmt.y + lie.y * stmt.scale.y }; F.fx.confetti(c.x, c.y, 80, F.fxLayer, 1); F.fx.sparkle(c.x, c.y, 16); }, null, 0.87)
      .fromTo(stmt, { y: pl.ay + 8 }, { y: pl.ay, duration: 0.5, ease: "elastic.out(1.2,.3)" }, 0.87);
    /* the exhibit goes home */
    tl.call(() => { node.visible = true; node.rotation = 0; gsap.fromTo(node, { x: stmt.x - T.root.x, y: stmt.y - T.root.y }, { x: slot.lx, y: slot.ly, duration: 0.5, ease: "back.out(1.5)" }); gsap.to(node.scale, { x: node.base, y: node.base, duration: 0.4 }); }, null, 1.2);

    /* the suspect's reaction line, voiced */
    tl.call(() => {
      gsap.to(S.q, { y: -200, alpha: 0, rotation: -0.2, duration: 0.45, ease: "power3.in" });
      gsap.to(stmt, { y: pl.uy, duration: 0.6, ease: "back.out(1.3)" }); gsap.to(stmt.scale, { x: 0.8, y: 0.8, duration: 0.6, ease: "back.out(1.3)" });
      F.sfx.tension(0.5);
      const v = F.sfx.voice(out.voice), sus = CASE.SUS[out.who];
      const rc = (S.rc = F.fitCard(`${sus.name.toUpperCase()} · CRACKED`, out.say, pl.cw, { size: pl.size, min: 20, maxH: 156, say: true, top: 32, bottom: 14 })); rc.position.set(pl.cx, pl.ry + rc.h / 2); rc.rotation = -0.012; ov.addChild(rc); rc.qaBox = "rc"; rc.qaAllow = ["stmt", "q"];
      gsap.from(rc, { x: pl.cx - 200, alpha: 0, rotation: -0.25, duration: 0.55, ease: "back.out(1.4)" }); F.sfx.slap();
      const say = rc.say({ dur: v.dur || 5, voiced: v.played, pitch: 1.25, onWord: () => gsap.to(rig.p, { open: 1, duration: 0.07, yoyo: true, repeat: 1, onUpdate: rig.draw }), done: () => gsap.delayedCall(0.5, done) });
      S.say = say; gsap.delayedCall(0.5, () => say.tl.play());
    }, null, 1.9);
    S.objTl = tl;
  };
})();
