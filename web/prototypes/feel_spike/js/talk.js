/* Scene 3: interrogate Dex. Question card, voiced answer, strikes, and the exhibit challenge.
   Layout comes from F.talkPlan (measured text), never from fixed card heights. */
(function () {
  const pal = F.pal, I = pal.ink, TYPE = F.font.type, SUS = CASE.SUS.dex;
  const DATA = {
    q: CASE.CARDS[0].ask, a: CASE.ANS.dex.where.line, say: CASE.PROVEN.meter.say, head: CASE.PROVEN.meter.head, sub: CASE.PROVEN.meter.sub,
    ql: "THE QUESTION", sl: `${SUS.name.toUpperCase()} · ${SUS.role.toUpperCase()}`, rl: `${SUS.name.toUpperCase()} · CRACKED`,
  };
  F.TALK = DATA;
  let S, tick;

  F.scenes.talk = {
    name: "talk",
    start(root) {
      const L = F.L, P = L.portrait, T = F.tray; F.seed(5);
      const pl = F.talkPlan({ ...DATA, r: DATA.say, prompts: ["Tap or drag an exhibit at Dex.", "Hold up an exhibit. Tap one, or drag it onto Dex.", "Not that. Strike 3. Dex smirks."] });
      S = { strikes: 0, ready: false, done: false, root, L, pos: { ...pl, uy: pl.uy, size: pl.size } };
      const bg = new PIXI.Sprite(F.tex.sq); bg.width = 4000; bg.height = 4000; bg.position.set(-1500, -1500); bg.tint = pal.hatch; root.addChild(bg);
      const hatch = new PIXI.Graphics(); hatch.lineStyle(2, 0xffffff, 0.05); for (let i = -L.H; i < L.W + 80; i += 26) { hatch.moveTo(i, 0); hatch.lineTo(i + L.H, L.H); } root.addChild(hatch);
      const cone = new PIXI.Graphics(); cone.beginFill(pal.paper, 0.06); cone.drawPolygon(P ? [200, -20, 340, -20, 640, 760, -100, 760] : [300, -20, 420, -20, 760, 720, -40, 720]); cone.endFill(); root.addChild(cone);

      /* medallion with Dex */
      const r = pl.r, med = (S.med = new PIXI.Container()); med.position.set(pl.mx, pl.my); root.addChild(med);
      med.qaBox = "med"; med.qaRound = r + 14; med.qaAllow = ["end", "cta"]; /* circle (qaRound): bbox corners are empty. The PROVEN card and the board button overlay it under a scrim. */
      med.addChild(F.ellP(r + 14, r + 14, pal.paper, { shadow: 2, n: 52 })); med.addChild(F.ellP(r, r, pal.dex, { shadow: 0, n: 52, edge: 0 }));
      const holder = new PIXI.Container(), mk = new PIXI.Graphics(); mk.beginFill(0xffffff); mk.drawCircle(0, 0, r - 2); mk.endFill(); med.addChild(mk); holder.mask = mk;
      const rig = (S.rig = F.makeRig("dex")); rig.root.scale.set(r / 128); rig.root.position.set(0, -r * 0.1); holder.addChild(rig.root); med.addChild(holder); rig.idle();
      const cr = (S.cracks = new PIXI.Graphics()); cr.lineStyle(4, I, 0.9, 0.5); cr.alpha = 0;
      [[-0.3, -0.98, -0.42, -0.78, -0.3, -0.66, -0.46, -0.5, -0.38, -0.36], [0.98, -0.2, 0.8, -0.14, 0.82, 0.02, 0.62, 0.08, 0.66, 0.2], [-0.99, 0.15, -0.8, 0.14, -0.82, 0.3, -0.62, 0.34, -0.6, 0.5], [0.4, 0.9, 0.46, 0.74, 0.34, 0.66, 0.4, 0.52]].forEach((p) => { cr.moveTo(p[0] * r, p[1] * r); for (let i = 2; i < p.length; i += 2) cr.lineTo(p[i] * r, p[i + 1] * r); });
      med.addChild(cr); const ring = new PIXI.Graphics(); ring.lineStyle(4, I, 0.45); ring.drawCircle(0, 0, r - 1); med.addChild(ring);
      F.lay(S.mtl = gsap.timeline(), med, 0.1, { x: -300, y: 30, r: -0.25, ease: "back.out(1.2)" }, 0.9);

      /* strikes */
      S.dots = [0, 1, 2].map((i) => { const d = new PIXI.Container(); d.position.set((P ? 40 : 60) + i * 38, P ? 44 : 52); const g = new PIXI.Graphics(); g.lineStyle(3, pal.paper, 0.8); g.drawCircle(0, 0, 13); d.addChild(g); root.addChild(d); return d; });
      const sl = F.txt("STRIKES", 12, pal.paper, { font: TYPE, weight: "700", ls: 2 }); sl.alpha = 0.7; sl.qaFade = true; sl.position.set(P ? 22 : 42, P ? 66 : 74); root.addChild(sl);

      /* cards, sized from their text */
      const { cw, cx, size } = pl;
      const qc = (S.q = F.fitCard(DATA.ql, DATA.q, cw, { size })); qc.position.set(cx, pl.qy); qc.rotation = -0.02; root.addChild(qc); qc.qaBox = "q"; qc.qaAllow = ["end"];
      const q0 = { x: qc.x, y: qc.y }; qc.alpha = 0; qc.position.set(q0.x + 260, q0.y - 220); qc.rotation = 0.5;
      const sc = (S.stmt = F.fitCard(DATA.sl, DATA.a, cw, { size, say: true })); sc.position.set(cx, pl.sy); sc.rotation = 0.012; sc.alpha = 0; root.addChild(sc); sc.qaBox = "stmt"; sc.qaAllow = ["end"];
      const prompt = (S.prompt = F.txt("", P ? 15 : 19, pal.paper, { font: TYPE, weight: "700", ls: 1, wrap: cw })); prompt.anchor.set(0.5, 0); prompt.position.set(cx, pl.py); prompt.alpha = 0; prompt.qaFade = true; prompt.qaBox = "prompt"; root.addChild(prompt);

      const tl = (S.tl = gsap.timeline());
      tl.set(qc, { alpha: 1 }, 0.9).to(qc, { x: q0.x, y: q0.y, rotation: -0.02, duration: 0.7, ease: "back.out(1.5)" }, 0.9).call(F.sfx.slap, null, 1.25);
      tl.call(() => { F.sfx.tension(0.55); }, null, 1.2);
      tl.call(() => this.answer(), null, 2.0);

      T.build(); T.show();
      S.drag = null;
      F.input = {
        down: (x, y) => { if (!S.ready) return; const s = T.slotAt(x, y); if (s) { S.drag = { s, sx: x, sy: y, moved: false, node: s.node }; T.root.addChild(s.node); gsap.to(s.node.scale, { x: 0.8, y: 0.8, duration: 0.15, ease: "back.out(2)" }); } },
        move: (x, y) => { const d = S.drag; if (!d) return; if (Math.hypot(x - d.sx, y - d.sy) > 12) d.moved = true; if (d.moved) d.node.position.set(x - T.root.x, y - T.root.y - (F.ptr.touch ? 48 : 0)); },
        up: (x, y) => { const d = S.drag; if (!d) return; S.drag = null; const hit = !d.moved || y < L.tray.y - 24; if (hit) this.use(d.s); else this.back(d.s); },
      };
      tick = () => { if (S.pulse && S.ready) { const k = 0.52 + 0.05 * Math.sin(performance.now() / 180); T.slots.forEach((s) => { if (s.node && !S.drag) s.node.scale.set(k); }); } };
      F.app.ticker.add(tick);
    },
    answer() {
      const { rig, stmt, pos } = S, v = F.sfx.voice("dex.where");
      gsap.to(stmt, { alpha: 1, duration: 0.01 }); gsap.from(stmt, { x: pos.cx + 120, y: pos.sy + 50, rotation: 0.2, duration: 0.55, ease: "back.out(1.5)" });
      rig.set("guarded", 0.6, "power2.out"); F.sfx.slap();
      const say = stmt.say({ dur: v.dur || 3.2, voiced: v.played, pitch: 0.9,
        onWord: () => { gsap.to(rig.p, { open: 0.5, duration: 0.07, yoyo: true, repeat: 1, onUpdate: rig.draw }); },
        done: () => {
          S.ready = true; S.pulse = true; F.state.heard["dex.where"] = true; F.$("#board").hidden = false;
          S.prompt.text = F.L.portrait ? "Tap or drag an exhibit at Dex." : "Hold up an exhibit. Tap one, or drag it onto Dex."; gsap.to(S.prompt, { alpha: 0.95, duration: 0.5 }); F.sfx.tension(0.7);
          gsap.delayedCall(0.6, () => F.settle(true));
        } });
      S.say = say; gsap.delayedCall(0.55, () => say.tl.play());
    },
    back(s) { const n = s.node; gsap.to(n, { x: s.lx, y: s.ly, duration: 0.4, ease: "back.out(1.6)" }); gsap.to(n.scale, { x: 0.52, y: 0.52, duration: 0.3 }); },
    use(s) {
      F.settle(false); S.ready = false; S.pulse = false; const T = F.tray, n = s.node, id = s.id, tgt = { x: S.stmt.x - T.root.x, y: S.stmt.y - T.root.y };
      gsap.to(S.prompt, { alpha: 0, duration: 0.2 }); F.sfx.whoosh();
      gsap.to(n, { x: tgt.x, y: tgt.y, rotation: 0.3, duration: 0.3, ease: "power3.in" }); gsap.to(n.scale, { x: 1.05, y: 1.05, duration: 0.3, ease: "power3.in" });
      gsap.delayedCall(0.3, () => { if (id === "METER") F.objection(S, n, s); else this.wrong(s); });
    },
    wrong(s) {
      const n = s.node, i = S.strikes++, { stmt, rig } = S; F.sfx.strike(); F.hitstop(70); F.shake(8, 0.3);
      gsap.fromTo(stmt, { x: S.pos.cx - 16 }, { x: S.pos.cx, duration: 0.6, ease: "elastic.out(1.2,.25)" });
      const d = S.dots[i % 3], dot = F.ellP(13, 13, I, { shadow: 0.5 }); dot.scale.set(2.6); dot.alpha = 0; d.addChild(dot);
      gsap.to(dot, { alpha: 1, duration: 0.05 }); gsap.to(dot.scale, { x: 1, y: 1, duration: 0.25, ease: "power4.in" });
      const x = new PIXI.Graphics(); x.lineStyle(3.5, pal.paper, 1, 0.5); x.moveTo(-6, -6); x.lineTo(6, 6); x.moveTo(6, -6); x.lineTo(-6, 6); d.addChild(x);
      rig.set("smug", 0.4); gsap.fromTo(S.med, { rotation: -0.03 }, { rotation: 0, duration: 0.7, ease: "elastic.out(1,.3)" });
      S.prompt.text = "Not that. Strike " + (i + 1) + ". Dex smirks."; gsap.to(S.prompt, { alpha: 0.95, duration: 0.2 });
      gsap.delayedCall(0.2, () => { gsap.to(n, { x: s.lx, y: s.ly, rotation: 0, duration: 0.5, ease: "back.out(1.4)" }); gsap.to(n.scale, { x: 0.52, y: 0.52, duration: 0.4 }); });
      gsap.delayedCall(1.1, () => { S.ready = true; S.pulse = true; F.settle(true); });
    },
    stop() { F.app.ticker.remove(tick); S.rig && S.rig.kill(); S.tl && S.tl.kill(); S.say && S.say.tl.kill(); S.objTl && S.objTl.kill(); S.ov && S.ov.destroy({ children: true }); F.sfx.stopVoice(); gsap.killTweensOf(F.uiLayer); },
    dbg: () => S && ({ ready: S.ready, strikes: S.strikes, done: S.done, slots: F.tray.slots.map((s) => ({ id: s.id, ...F.toClient(s.x, s.y) })), dex: F.toClient(S.med.x, S.med.y) }),
    qaTarget: (k) => { const s = F.tray.slots.find((q) => q.id === k.split(":")[1]); return s && { x: s.x, y: s.y }; },
  };
})();
