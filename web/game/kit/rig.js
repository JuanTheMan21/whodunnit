/* Cut-paper face rig. Origin = head centre. Expressions tween one parameter object.
   Params come from STAGE.rigs: skin, bg, outfit, coat, hair{style,color}, head{id,color}, face[], acc[], round, tweak{expression:{...}}. */
(function () {
  const shade = (c, k) => F.lerpColor(c, 0x000000, k);
  const BASE = {
    calm:    { brow: 0.04, browY: 0, browL: 0, lid: -15, lidT: 0, eye: 1, pupil: 1, px: 0, curve: 7, skew: 0, open: 0, tilt: 0, sweat: 0 },
    guarded: { brow: 0.3, browY: 4, browL: 0, lid: -5, lidT: 0.06, eye: 0.95, pupil: 1, px: 4, curve: -2, skew: 0, open: 0, tilt: 0.03, sweat: 0 },
    smug:    { brow: 0.2, browY: 2, browL: -10, lid: -4, lidT: -0.12, eye: 0.95, pupil: 1, px: 5, curve: 9, skew: -9, open: 0, tilt: 0.09, sweat: 0 },
    cracked: { brow: -0.42, browY: -9, browL: 0, lid: -17, lidT: 0, eye: 1.3, pupil: 0.55, px: 0, curve: -12, skew: 0, open: 1, tilt: -0.13, sweat: 1 },
  };
  /* the config for an id: a suspect from STAGE.rigs, or "victim" built from STAGE.victim */
  F.rigCfg = (id) => {
    if (id === "victim") { const v = STAGE.victim; if (v.rig) return { bg: F.pal.warm, tweak: {}, ...v.rig }; return { skin: v.skin, bg: F.pal.warm, outfit: v.outfit, coat: "chef", hair: { style: "none", color: 0x2a1c14 }, head: { id: "chefhat", color: v.hat }, features: ["moustachebig"], moustacheCol: v.moustache, round: 1.06, tweak: {} }; }
    return STAGE.rigs[id];
  };
  F.expr = (c, name) => ({ ...BASE[name], ...((c.tweak || {})[name] || {}) });

  F.makeRig = (id) => {
    const c = F.rigCfg(id), cat = c.species === "cat", Ct = F.rigCat, rd = c.round || 1, root = new PIXI.Container(), inner = new PIXI.Container(); root.addChild(inner);
    const P = (pts, col, op) => F.polyP(pts, col, { shadow: 0, jitter: 1.1, ...op }), I = F.pal.ink, hairCol = cat ? Ct.browCol(c) : (c.hair && c.hair.color) || I;
    const body = new PIXI.Container(); inner.addChild(body);
    if (cat) Ct.body(body, c);
    else {
      body.addChild(P([-22, 40, 22, 40, 24, 110, -24, 110], shade(c.skin, 0.12)));
      body.addChild(P([-128, 210, -120, 146, -84, 108, -30, 92, 30, 92, 84, 108, 120, 146, 128, 210], c.coat === "apron" ? F.pal.paper : c.outfit, { shadow: 0.7, sub: 2 }));
      if (c.coat === "chef") body.addChild(P([-30, 92, 0, 132, 30, 92, 18, 90, 0, 112, -18, 90], F.pal.field, { jitter: 0.6 }));
      F.rigParts.coat(body, c); F.rigParts.bodyAcc(body, c, rd);
    }
    const head = new PIXI.Container(); inner.addChild(head);
    if (cat) { Ct.head(head, c, rd); if (c.cat.headK) head.scale.set(c.cat.headK); }
    else {
      [-1, 1].forEach((s) => head.addChild(Object.assign(F.ellP(10, 15, shade(c.skin, 0.08), { shadow: 0 }), { x: s * 61 * rd, y: 6 })));
      head.addChild(F.ellP(62 * rd, 75, c.skin, { shadow: 0.6, n: 36, wob: 0.012 }));
      head.addChild(P([-5, 2, 9, 22, -6, 26], shade(c.skin, 0.14), { jitter: 0.5 }));
      F.rigParts.features(head, c, rd);
      if (c.hair) F.rigParts.hair(head, c, rd);
    }
    const eyes = [-1, 1].map((s) => {
      const e = new PIXI.Container(); e.position.set(s * (cat ? 29 : 26), cat ? -6 : -8); e.s = s; if (cat) e.scale.set(Ct.eyeK(c));
      e.white = cat ? Ct.iris(c) : F.ellP(14, 10, 0xf7f5ee, { shadow: 0, edge: 0 }); e.pup = cat ? Ct.pupil(c) : F.ellP(5.6, 5.6, I, { shadow: 0, edge: 0 }); e.lid = new PIXI.Graphics();
      e.addChild(e.white, e.pup, e.lid); head.addChild(e); return e;
    });
    const brows = [-1, 1].map((s) => { const b = F.rectP(cat ? 24 : 32, c.browH || (cat ? 7 : 8), hairCol, { shadow: 0.3, jitter: 0.7 }); b.position.set(s * (cat ? 29 : 27), -33); b.s = s; head.addChild(b); return b; });
    const mouth = new PIXI.Graphics(); mouth.position.set(0, cat ? 40 : 42); head.addChild(mouth);
    if (cat) Ct.front(head, c, rd); else { F.rigParts.lip(head, c); F.rigParts.headwear(head, c, rd); } F.rigParts.acc(head, c);
    const sweat = F.polyP([0, -16, 9, 2, 6, 10, 0, 13, -6, 10, -9, 2], 0xcfe6ee, { shadow: 0.4, jitter: 0.5 }); sweat.position.set((cat ? 78 : 56) * rd, cat ? -30 : -40); sweat.alpha = 0; head.addChild(sweat);

    const rig = { root, inner, head, body, p: { ...F.expr(c, "calm") }, blink: 0, bg: c.bg, id, cfg: c };
    rig.draw = () => {
      const p = rig.p;
      eyes.forEach((e) => {
        const bl = rig.blink; e.white.scale.set(1, p.eye); e.pup.scale.set(p.pupil); e.pup.position.set(p.px * 0.7, 1);
        e.lid.clear(); const ly = p.lid + (11 - p.lid) * bl, ty = p.lidT * 14 * e.s;
        e.lid.beginFill(c.skin); e.lid.drawPolygon([-20, cat ? -14 : -24, 20, cat ? -14 : -24, 20, ly - ty, -20, ly + ty]); e.lid.endFill();
      });
      brows.forEach((b) => { b.y = -33 + p.browY + (b.s > 0 ? p.browL : 0); b.rotation = p.brow * (b.s < 0 ? 1 : -1); });
      mouth.clear(); mouth.rotation = 0;
      if (cat) Ct.mouth(mouth, p);
      else if (p.open > 0.05) {
        mouth.beginFill(I); mouth.drawEllipse(0, 6, 17 * (0.8 + p.open * 0.3), 5 + p.open * 15); mouth.endFill();
        mouth.beginFill(F.pal.paper); mouth.drawRect(-11, -4 + (1 - p.open) * 4, 22, 5); mouth.endFill();
      } else {
        mouth.lineStyle(6, I, 1, 0.5, false); mouth.moveTo(-22, 0 - p.skew * 0.1); mouth.quadraticCurveTo(0, p.curve * 2, 22, p.skew);
        if (p.skew < -3) { mouth.lineStyle(3, I, 1); mouth.moveTo(22, p.skew); mouth.lineTo(27, p.skew - 5); }
      }
      sweat.alpha = p.sweat; head.rotation = p.tilt;
    };
    rig.set = (name, dur = 0.35, ease = "back.out(2)") => gsap.to(rig.p, { ...F.expr(c, name), duration: dur, ease, onUpdate: rig.draw, overwrite: true });
    rig.idle = () => {
      rig.breath = gsap.to(inner, { y: 3, duration: 1.9, yoyo: true, repeat: -1, ease: "sine.inOut" });
      rig.breath2 = gsap.to(inner.scale, { y: 1.012, x: 0.996, duration: 1.9, yoyo: true, repeat: -1, ease: "sine.inOut" });
      const blink = () => { rig.blinkT = gsap.timeline({ delay: F.rand(2.2, 4.8), onComplete: blink }).to(rig, { blink: 1, duration: 0.07, onUpdate: rig.draw }).to(rig, { blink: 0, duration: 0.11, onUpdate: rig.draw }); };
      blink();
      rig.sweatT = gsap.to(sweat, { y: -30, duration: 1.6, repeat: -1, ease: "sine.in", paused: true });
    };
    rig.kill = () => { [rig.breath, rig.breath2, rig.blinkT, rig.sweatT].forEach((t) => t && t.kill()); gsap.killTweensOf(rig.p); };
    rig.sweatDrip = (on) => { sweat.y = -40; if (rig.sweatT) on ? rig.sweatT.play() : rig.sweatT.pause(); };
    rig.draw();
    return rig;
  };
})();
