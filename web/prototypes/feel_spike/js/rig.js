/* Cut-paper face rig. Origin = head centre. Expressions tween one parameter object. */
(function () {
  const CFG = {
    dex:   { skin: 0x8d5b3c, bg: F.pal.dex,   hair: "crop",  outfit: 0x2f6070, acc: "lamp" },
    nadia: { skin: 0xd9a784, bg: F.pal.nadia, hair: "bun",   outfit: F.pal.paper, acc: "leaf" },
    june:  { skin: 0xe8c3a0, bg: F.pal.june,  hair: "bob",   outfit: F.pal.field, acc: "cross" },
    rafe:  { skin: 0xc9936a, bg: F.pal.rafe,  hair: "spike", outfit: F.pal.night2, acc: "headset" },
  };
  F.RIG_CFG = CFG;
  const shade = (c, k) => F.lerpColor(c, 0x000000, k);
  const EXPR = {
    calm:    { brow: 0.04, browY: 0, browL: 0, lid: -15, lidT: 0, eye: 1, pupil: 1, px: 0, curve: 7, skew: 0, open: 0, tilt: 0, sweat: 0 },
    guarded: { brow: 0.3, browY: 4, browL: 0, lid: -5, lidT: 0.06, eye: 0.95, pupil: 1, px: 4, curve: -2, skew: 0, open: 0, tilt: 0.03, sweat: 0 },
    smug:    { brow: 0.2, browY: 2, browL: -10, lid: -4, lidT: -0.12, eye: 0.95, pupil: 1, px: 5, curve: 9, skew: -9, open: 0, tilt: 0.09, sweat: 0 },
    cracked: { brow: -0.42, browY: -9, browL: 0, lid: -17, lidT: 0, eye: 1.3, pupil: 0.55, px: 0, curve: -12, skew: 0, open: 1, tilt: -0.13, sweat: 1 },
  };

  F.makeRig = (id, o = {}) => {
    const c = CFG[id], root = new PIXI.Container(), inner = new PIXI.Container(); root.addChild(inner);
    const P = (pts, col, op) => F.polyP(pts, col, { shadow: 0, jitter: 1.1, ...op });
    const body = new PIXI.Container(); inner.addChild(body);
    body.addChild(P([-22, 40, 22, 40, 24, 110, -24, 110], shade(c.skin, 0.12), { shadow: 0 }));
    body.addChild(P([-128, 210, -120, 146, -84, 108, -30, 92, 30, 92, 84, 108, 120, 146, 128, 210], c.outfit, { shadow: 0.7, sub: 2 }));
    body.addChild(P([-30, 92, 0, 132, 30, 92, 18, 90, 0, 112, -18, 90], c.outfit === F.pal.paper ? F.pal.field : F.pal.paper, { shadow: 0, jitter: 0.6 }));
    if (c.acc === "cross") body.addChild(F.polyP([-8, 140, 8, 140, 8, 154, 22, 154, 22, 170, 8, 170, 8, 184, -8, 184, -8, 170, -22, 170, -22, 154, -8, 154], F.pal.paper, { shadow: 0, jitter: 0.6 }));
    if (c.acc === "lamp") { const s = new PIXI.Graphics(); s.lineStyle(7, F.pal.paper, 1); s.moveTo(-92, 126); s.lineTo(-40, 100); body.addChild(s); body.addChild(P([60, 140, 100, 140, 100, 176, 60, 176], F.pal.paper, { shadow: 0 })); }
    /* ears + head */
    const head = new PIXI.Container(); inner.addChild(head);
    [-1, 1].forEach((s) => head.addChild(Object.assign(F.ellP(10, 15, shade(c.skin, 0.08), { shadow: 0 }), { x: s * 61, y: 6 })));
    head.addChild(F.ellP(62, 75, c.skin, { shadow: 0.6, n: 36, wob: 0.012 }));
    head.addChild(P([-5, 2, 9, 22, -6, 26], shade(c.skin, 0.14), { jitter: 0.5, shadow: 0 }));
    /* hair */
    const hairArc = (rx, ry, y0, n = 9) => { const p = []; for (let i = 0; i <= n; i++) { const a = Math.PI + (i / n) * Math.PI; p.push(Math.cos(a) * rx, Math.sin(a) * ry); } return p; };
    const I = F.pal.ink;
    if (c.hair === "crop") { head.addChild(P([...hairArc(66, 80, 0, 10), 64, -26, 50, -42, 22, -40, -20, -46, -50, -40, -64, -26], I, { shadow: 0.4 }));
      head.addChild(P([-66, -56, 66, -56, 66, -46, -66, -46], F.pal.paper, { shadow: 0.3, jitter: 0.6 }));
      head.addChild(Object.assign(F.ellP(12, 12, F.pal.paper, { shadow: 0.5 }), { y: -62 })); head.addChild(Object.assign(F.ellP(5, 5, 0x9ab6c2, { shadow: 0 }), { y: -62 })); }
    if (c.hair === "bun") { head.addChild(Object.assign(F.ellP(26, 26, I, { shadow: 0.5 }), { y: -88 }));
      head.addChild(P([...hairArc(67, 80, 0, 10), 66, -10, 52, -30, 20, -48, -20, -50, -52, -30, -66, -10], I, { shadow: 0.4 })); }
    if (c.hair === "bob") head.addChild(P([...hairArc(68, 80, 0, 10), 70, 40, 52, 44, 54, -22, 20, -46, -20, -48, -54, -22, -52, 44, -70, 40], I, { shadow: 0.6 }));
    if (c.hair === "spike") { head.addChild(P([-64, -20, -60, -50, -42, -64, -34, -90, -18, -68, 0, -96, 16, -68, 36, -88, 42, -62, 62, -52, 64, -20, 46, -42, 0, -50, -46, -42], I, { shadow: 0.5, sub: 0 }));
      head.addChild(F.polyP([-70, -6, -58, -6, -58, 30, -70, 30], F.pal.paper, { shadow: 0.4, jitter: 0.5 })); head.addChild(F.polyP([58, -6, 70, -6, 70, 30, 58, 30], F.pal.paper, { shadow: 0.4, jitter: 0.5 })); }
    /* eyes */
    const eyes = [-1, 1].map((s) => {
      const e = new PIXI.Container(); e.position.set(s * 26, -8); e.s = s;
      e.white = F.ellP(14, 10, 0xf7f5ee, { shadow: 0, edge: 0 }); e.pup = F.ellP(5.6, 5.6, I, { shadow: 0, edge: 0 }); e.lid = new PIXI.Graphics();
      e.addChild(e.white, e.pup, e.lid); head.addChild(e); return e;
    });
    const brows = [-1, 1].map((s) => { const b = F.rectP(32, 8, I, { shadow: 0.3, jitter: 0.7 }); b.position.set(s * 27, -33); b.s = s; head.addChild(b); return b; });
    const mouth = new PIXI.Graphics(); mouth.position.set(0, 42); head.addChild(mouth);
    const sweat = F.polyP([0, -16, 9, 2, 6, 10, 0, 13, -6, 10, -9, 2], 0xcfe6ee, { shadow: 0.4, jitter: 0.5 }); sweat.position.set(56, -40); sweat.alpha = 0; head.addChild(sweat);

    const rig = { root, inner, head, body, p: { ...EXPR.calm }, blink: 0, bg: c.bg, id };
    const skinC = c.skin;
    rig.draw = () => {
      const p = rig.p;
      eyes.forEach((e) => {
        const bl = rig.blink; e.white.scale.set(1, p.eye); e.pup.scale.set(p.pupil); e.pup.position.set(p.px * 0.7, 1);
        e.lid.clear(); const ly = p.lid + (11 - p.lid) * bl, ty = p.lidT * 14 * e.s;
        e.lid.beginFill(skinC); e.lid.drawPolygon([-20, -24, 20, -24, 20, ly - ty, -20, ly + ty]); e.lid.endFill();
      });
      brows.forEach((b) => { b.y = -33 + p.browY + (b.s > 0 ? p.browL : 0); b.rotation = p.brow * (b.s < 0 ? 1 : -1); });
      mouth.clear(); mouth.rotation = 0;
      if (p.open > 0.05) {
        mouth.beginFill(I); mouth.drawEllipse(0, 6, 17 * (0.8 + p.open * 0.3), 5 + p.open * 15); mouth.endFill();
        mouth.beginFill(F.pal.paper); mouth.drawRect(-11, -4 + (1 - p.open) * 4, 22, 5); mouth.endFill();
      } else {
        mouth.lineStyle(6, I, 1, 0.5, false); mouth.moveTo(-22, 0 - p.skew * 0.1); mouth.quadraticCurveTo(0, p.curve * 2, 22, p.skew);
        if (p.skew < -3) { mouth.lineStyle(3, I, 1); mouth.moveTo(22, p.skew); mouth.lineTo(27, p.skew - 5); }
      }
      sweat.alpha = p.sweat; head.rotation = p.tilt;
    };
    rig.set = (name, dur = 0.35, ease = "back.out(2)") => gsap.to(rig.p, { ...EXPR[name], duration: dur, ease, onUpdate: rig.draw, overwrite: true });
    rig.idle = () => {
      rig.breath = gsap.to(inner, { y: 3, duration: 1.9, yoyo: true, repeat: -1, ease: "sine.inOut" });
      rig.breath2 = gsap.to(inner.scale, { y: 1.012, x: 0.996, duration: 1.9, yoyo: true, repeat: -1, ease: "sine.inOut" });
      const blink = () => { rig.blinkT = gsap.timeline({ delay: F.rand(2.2, 4.8), onComplete: blink }).to(rig, { blink: 1, duration: 0.07, onUpdate: rig.draw }).to(rig, { blink: 0, duration: 0.11, onUpdate: rig.draw }); };
      blink();
      rig.sweatT = gsap.to(sweat, { y: -30, duration: 1.6, repeat: -1, ease: "sine.in", paused: true });
    };
    rig.kill = () => [rig.breath, rig.breath2, rig.blinkT, rig.sweatT].forEach((t) => t && t.kill());
    rig.sweatDrip = (on) => { sweat.y = -40; if (rig.sweatT) on ? rig.sweatT.play() : rig.sweatT.pause(); };
    rig.draw();
    return rig;
  };
})();
