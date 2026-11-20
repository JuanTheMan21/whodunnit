/* The OBJECTION beat: hit-stop, flash, punch, shake, slammed banner, LIE stamp, shreds, then Dex's reaction. */
(function () {
  const pal = F.pal, I = pal.ink;

  const banner = (L) => {
    const g = new PIXI.Container(), w = L.portrait ? 500 : 780, h = L.portrait ? 150 : 190;
    const pts = [-w / 2, -h / 2 + 14, w / 2 - 20, -h / 2, w / 2, h / 2 - 12, -w / 2 + 24, h / 2];
    const back = F.polyP(pts.map((v, i) => v * 1.06 + (i % 2 ? 4 : 5)), I, { jitter: 2, sub: 3, shadow: 1.4 });
    const body = F.polyP(pts, pal.lamp, { jitter: 2, sub: 3, shadow: 0 });
    const t = F.txt("OBJECTION!", L.portrait ? 128 : 170, I); t.anchor.set(0.5); F.fit(t, w - 40); t.position.set(-4, 4);
    const tsh = F.txt("OBJECTION!", L.portrait ? 128 : 170, pal.paper); tsh.anchor.set(0.5); tsh.scale.copyFrom(t.scale); tsh.position.set(4, 9);
    g.addChild(back, body, tsh, t); g.rotation = -0.17; return g;
  };
  const rays = (n, len) => {
    const c = new PIXI.Container();
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, b = a + 0.17; const p = F.polyP([0, 0, Math.cos(a) * len, Math.sin(a) * len, Math.cos(b) * len, Math.sin(b) * len], i % 2 ? pal.paper : pal.warm, { jitter: 1.5, sub: 0, shadow: 0, edge: 0 }); c.addChild(p); }
    return c;
  };
  const stamp = (L, maxH) => {
    const c = new PIXI.Container(), t = F.txt("LIE", Math.min(L.portrait ? 120 : 140, 32), pal.lamp), w = t.width + 50, h = t.height * 0.9; c.bh = h; c.bw = w; c.th = t.height; c.qaFade = true; /* ink stamp rests at .95 */
    t.anchor.set(0.5); const g = new PIXI.Graphics(); g.lineStyle(10, pal.lamp, 1); g.drawRoundedRect(-w / 2, -h / 2, w, h, 6); g.lineStyle(3, pal.lamp, 1); g.drawRoundedRect(-w / 2 + 12, -h / 2 + 12, w - 24, h - 24, 3);
    const back = new PIXI.Graphics(); back.beginFill(pal.paper, 0.9); back.drawRoundedRect(-w / 2, -h / 2, w, h, 6); back.endFill();
    c.addChild(back, g, t); c.rotation = -0.15; return c;
  };

  F.objection = (S, node, slot) => {
    const L = S.L, P = L.portrait, rig = S.rig, T = F.tray, med = S.med, stmt = S.stmt, pos = S.pos;
    const ov = (S.ov = new PIXI.Container()); F.fxLayer.addChild(ov);
    const by = P ? 330 : 300, bx = P ? L.cx : 400, mx0 = med.x;

    /* the hit */
    F.sfx.stab(); F.sfx.drum(); F.sfx.tension(1); F.hitstop(120); F.flash(0.95); F.punch(0.085, 0.65); F.shake(18, 0.55);
    node.visible = false; F.fx.sparkle(stmt.x, stmt.y, 34);
    rig.set("cracked", 0.1, "power4.out"); rig.sweatDrip(true);
    gsap.fromTo(med, { x: mx0 - 44, rotation: -0.07 }, { x: mx0, rotation: 0, duration: 1, ease: "elastic.out(1,.35)" });
    gsap.fromTo(S.cracks, { alpha: 0 }, { alpha: 1, duration: 0.3, ease: "steps(4)" });

    const ry = rays(18, P ? 600 : 700); ry.position.set(bx, by); ry.scale.set(0.01); ov.addChild(ry);
    const bn = banner(L); bn.position.set(bx, by); bn.scale.set(3.6); bn.alpha = 0; ov.addChild(bn);
    const lie = stamp(L, stmt.h); lie.position.set(stmt.w / 2 - lie.bw / 2 - 14, -stmt.h / 2 + lie.th / 2 + 4); /* rests in the top-right corner, clear of his words */ lie.scale.set(3.4); lie.alpha = 0; stmt.addChild(lie);

    const tl = gsap.timeline();
    tl.set(bn, { alpha: 1 }, 0).to(bn.scale, { x: 1, y: 1, duration: 0.13, ease: "power4.in" }, 0)
      .call(() => { F.sfx.slap(); F.shake(12, 0.35); F.fx.confetti(bx, by, 100, F.fxLayer, 1.1); F.fx.sparkle(bx, by, 20); }, null, 0.13)
      .to(bn.scale, { x: 1.06, y: 0.94, duration: 0.07 }, 0.13).to(bn.scale, { x: 1, y: 1, duration: 0.4, ease: "elastic.out(1.4,.4)" }, 0.2)
      .to(ry.scale, { x: 1, y: 1, duration: 0.5, ease: "power4.out" }, 0.1).to(ry, { rotation: 0.35, duration: 1.7, ease: "none" }, 0.1).to(ry, { alpha: 0, duration: 0.4 }, 1.1)
      .to(bn, { x: bx - L.W, alpha: 0, rotation: -0.4, duration: 0.35, ease: "power3.in" }, 1.25);
    /* the LIE stamp slams onto his statement */
    tl.set(lie, { alpha: 0.95 }, 0.75).to(lie.scale, { x: 1, y: 1, duration: 0.12, ease: "power4.in" }, 0.75)
      .call(() => { F.sfx.slap(); F.sfx.drum(); F.shake(10, 0.3); F.hitstop(50); const c = F.toDesign ? { x: stmt.x + lie.x, y: stmt.y + lie.y } : stmt; F.fx.confetti(c.x, c.y, 80, F.fxLayer, 1); F.fx.sparkle(c.x, c.y, 16); }, null, 0.87)
      .fromTo(stmt, { y: pos.sy + 8 }, { y: pos.sy, duration: 0.5, ease: "elastic.out(1.2,.3)" }, 0.87);
    /* the item goes home */
    tl.call(() => { node.visible = true; node.rotation = 0; gsap.fromTo(node, { x: stmt.x - T.root.x, y: stmt.y - T.root.y }, { x: slot.lx, y: slot.ly, duration: 0.5, ease: "back.out(1.5)" }); gsap.to(node.scale, { x: 0.52, y: 0.52, duration: 0.4 }); }, null, 1.2);

    /* his reaction line, voiced */
    tl.call(() => {
      gsap.to(S.q, { y: -200, alpha: 0, rotation: -0.2, duration: 0.45, ease: "power3.in" });
      gsap.to(stmt, { y: pos.uy, duration: 0.6, ease: "back.out(1.3)" }); gsap.to(stmt.scale, { x: 0.78, y: 0.78, duration: 0.6, ease: "back.out(1.3)" });
      F.sfx.tension(0.5);
      const v = F.sfx.voice("proof.meter"), rc = (S.rc = F.fitCard(F.TALK.rl, F.TALK.say, pos.cw, { size: pos.size, say: true })); rc.position.set(pos.cx, pos.ry); rc.rotation = -0.012; ov.addChild(rc); rc.qaBox = "rc"; rc.qaAllow = ["end"];
      gsap.from(rc, { x: pos.cx - 200, alpha: 0, rotation: -0.25, duration: 0.55, ease: "back.out(1.4)" }); F.sfx.slap();
      const say = rc.say({ dur: v.dur || 5, voiced: v.played, pitch: 1.25,
        onWord: () => gsap.to(rig.p, { open: 1, duration: 0.07, yoyo: true, repeat: 1, onUpdate: rig.draw }), done: () => ending() });
      S.say = say; gsap.delayedCall(0.5, () => say.tl.play());
    }, null, 1.9);
    const ending = () => {
      S.done = true; const cw = P ? 470 : 660, g = new PIXI.Container();
      const scrim = new PIXI.Sprite(F.tex.sq); scrim.width = 4000; scrim.height = 4000; scrim.position.set(-2000, -2000); scrim.tint = I; scrim.alpha = 0; ov.addChild(scrim); gsap.to(scrim, { alpha: 0.7, duration: 0.5 });
      scrim.qaFade = true; scrim.qaScrim = true; scrim.qaOver = "modal scrim"; /* settles at 0.7 */
      const card = F.stackCard(cw, [
        { text: F.TALK.head, size: P ? 62 : 56, font: F.font.cut, weight: "900", lh: P ? 62 : 56, align: "center", gap: 14 },
        { text: F.TALK.sub, size: 17, align: "center", weight: "700", gap: 16 },
        { text: "Pin it to the board.", size: P ? 44 : 46, font: F.font.cut, weight: "900", align: "center" },
      ], { band: { h: 44, text: "PROVEN", size: 34, ls: 6 }, pad: 35, bottom: 26, shadow: 2 });
      g.addChild(card); g.position.set(L.cx, L.cy - (P ? 40 : 20)); g.qaModal = g.qaOver = "PROVEN modal on a scrim"; g.qaBox = "end"; g.qaAllow = ["stmt", "rc", "q", "med", "prompt"]; g.isCard = false; g.qaBody = card.qaBody;
      g.alpha = 0; ov.addChild(g); g.rotation = -0.04; g.scale.set(0.7);
      gsap.to(g, { alpha: 1, duration: 0.01 }); gsap.to(g.scale, { x: 1, y: 1, duration: 0.5, ease: "back.out(1.6)" }); gsap.to(g, { rotation: 0.01, duration: 0.6, ease: "back.out(2)" });
      gsap.to(F.tray.root, { alpha: 0, duration: 0.4 }); F.sfx.sting(); F.fx.sparkle(L.cx, L.cy, 30); F.fx.confetti(L.cx, L.cy - 120, 60, F.fxLayer, 0.8);
      F.state.broken["dex.where"] = "meter";
      const cta = F.$("#cta"); cta.textContent = "Open the case board →"; cta.hidden = false; cta.onclick = () => { cta.onclick = null; F.boardFrom = null; F.go("board"); };
      gsap.delayedCall(0.7, () => F.settle(true));
    };
    S.objTl = tl;
  };
})();
