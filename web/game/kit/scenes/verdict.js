/* Verdict: the accusation. The four slots are stamped one by one under a drumroll, then the slam. Then the killer cracks, the
   confession plays with its words laid down, and the reasons appear, one per slot. After three strikes the stamps are skipped
   and the killer is simply revealed. Only here, after the game is over, does any right or wrong become visible. */
(function () {
  const pal = F.pal, TYPE = () => F.font.type;
  let S;

  const slotCard = (label, text, ok, w) => {
    const c = F.stackCard(w, [{ text, size: 24, font: F.font.cut, weight: "900" }], { label: label.toUpperCase(), top: 32, bottom: 12, pad: 16, shadow: 1.2 });
    const m = new PIXI.Container(), g = new PIXI.Graphics(), col = ok ? pal.field2 : pal.red; g.lineStyle(7, col, 1, 0.5);
    if (ok) { g.moveTo(-12, 0); g.lineTo(-3, 10); g.lineTo(14, -12); } else { g.moveTo(-11, -11); g.lineTo(11, 11); g.moveTo(11, -11); g.lineTo(-11, 11); }
    m.addChild(F.ellP(20, 20, pal.paper, { shadow: 0.8 }), g); m.position.set(w / 2 - 34, 0); m.qaFade = true; c.addChild(m); c.mark = m; m.visible = false; return c;
  };

  F.scenes.verdict = {
    name: "verdict", relayout: false,
    start(root) {
      const L = F.L, P = L.portrait, res = F.game.view().result, ins = F.insets(); F.seed(41);
      S = { root, res, tl: gsap.timeline() };
      F.hud({ help: false, snd: true }); F.sfx.tension(0.9);
      const bg = new PIXI.Sprite(F.tex.sq); bg.width = 4000; bg.height = 4000; bg.position.set(-1500, -1500); bg.tint = pal.night; root.addChild(bg);
      const hatch = new PIXI.Graphics(); hatch.lineStyle(2, 0xffffff, 0.04); for (let i = -L.H; i < L.W + 80; i += 26) { hatch.moveTo(i, 0); hatch.lineTo(i + L.H, L.H); } hatch.qaFade = true; root.addChild(hatch);
      const stage = (S.stage = new PIXI.Container()); root.addChild(stage);
      const tl = S.tl, w = P ? 470 : 560, x0 = P ? L.cx : L.cx;
      const head = res.solved ? "SOLVED" : res.struck ? "CASE CLOSED" : "NOT SOLVED", sub = res.struck ? `${res.max} wrong confrontations. The case is closed on you.` : "Accused. Checking the board...";
      const names = [...F.game.recon().map((r, i) => ({ q: STAGE.slots[i], t: r.opts[F.game.view().slots[i]] })), { q: STAGE.slots[3], t: CASE.SUS[F.game.view().slots[3]] ? CASE.SUS[F.game.view().slots[3]].name : "Nobody named" }];
      const ht = F.txt(res.struck ? head : "THE ACCUSATION", P ? 54 : 60, pal.paper, { ls: 3 }); ht.anchor.set(0.5); ht.position.set(L.cx, P ? 120 : 80); F.fit(ht, L.W - 60); stage.addChild(ht);
      let t = 0.4;
      if (!res.struck) {
        const gap = 14, y0 = P ? 190 : 140, ch = 84;
        names.forEach((n, i) => {
          const c = slotCard(n.q, n.t, res.marks[i], w); c.position.set(x0, y0 + i * (ch + gap) + c.h / 2); c.rotation = (i % 2 ? 1 : -1) * 0.012; c.qaBox = "slot" + i; stage.addChild(c); F.lay(tl, c, t + i * 0.55, { x: 0, y: -50, r: 0.06 }, 0.35);
          tl.call(() => { F.sfx.drum(); F.shake(5, 0.2); }, null, t + i * 0.55 + 0.25);
          tl.call(() => { c.mark.visible = true; c.mark.scale.set(2.2); gsap.to(c.mark.scale, { x: 1, y: 1, duration: 0.12, ease: "power4.in" }); F.sfx.slap(); F.fx.puff(c.x + w / 2 - 34, c.y, stage); }, null, t + i * 0.55 + 0.5);
        });
        t += names.length * 0.55 + 0.8;
        tl.call(() => { ht.text = head; ht.style.fill = res.solved ? pal.lamp : pal.red; F.sfx.stab(); F.sfx.drum(); F.hitstop(100); F.flash(0.7); F.shake(14, 0.5); F.punch(0.07, 0.6); F.fx.confetti(L.cx, L.cy, res.solved ? 90 : 40, F.fxLayer, 1); }, null, t);
        t += 1.6;
      } else { ht.text = head; ht.style.fill = pal.red; const s = F.txt(sub, 22, pal.paper, { wrap: w, align: "center", font: F.font.body, weight: "700" }); s.anchor.set(0.5, 0); s.position.set(L.cx, ht.y + 50); stage.addChild(s); F.sfx.clang(); t = 1.6; }
      tl.call(() => this.confess(), null, t);
      F.input = { down: () => {}, move: () => {}, up: () => {} };
    },
    confess() {
      const L = F.L, P = L.portrait, res = S.res, root = S.root; S.stage.destroy({ children: true }); S.stage = null;
      const bg2 = new PIXI.Container(); root.addChild(bg2);
      const k = CASE.killer, r = P ? 56 : 150, my = P ? 112 : 330, mx = P ? L.cx : 280;
      const med = new PIXI.Container(); med.position.set(mx, my); bg2.addChild(med); med.qaBox = "killer"; med.qaRound = r + 12; med.qaAllow = [];
      med.addChild(F.ellP(r + 12, r + 12, pal.paper, { shadow: 2, n: 44 })); med.addChild(F.ellP(r, r, F.rigCfg(k).bg, { shadow: 0, n: 44, edge: 0 }));
      const holder = new PIXI.Container(), mk = new PIXI.Graphics(); mk.beginFill(0xffffff); mk.drawCircle(0, 0, r - 2); mk.endFill(); med.addChild(mk); holder.mask = mk;
      const rig = (S.rig = F.makeRig(k)); rig.root.scale.set(r / 128); rig.root.position.set(0, -r * 0.1); holder.addChild(rig.root); med.addChild(holder); rig.idle();
      rig.set(res.solved ? "cracked" : "smug", 0.4); if (res.solved) rig.sweatDrip(true);
      const lab = F.txt(CASE.SUS[k].name.toUpperCase() + (res.solved ? " · CONFESSES" : " · " + F.word("culprit")), 20, pal.paper, { font: TYPE(), weight: "700", ls: 2 }); lab.anchor.set(0.5, 0); lab.position.set(mx, my + r + 34); lab.qaBox = "klabel"; F.fit(lab, P ? 440 : 400); bg2.addChild(lab);
      const tl = (S.tl2 = gsap.timeline()); F.lay(tl, med, 0, { x: 0, y: 40, r: -0.1 }, 0.5); F.sfx.sting(); F.fx.sparkle(mx, my, 30);
      const cw = P ? 476 : 600, cx = P ? L.cx : 930, cTop = P ? my + r + 54 : Math.max(60, F.hudBottom() + 8), maxH = P ? 330 : 400;
      const bc = F.fitCard(`${CASE.SUS[k].name.toUpperCase()} · CONFESSION`, CASE.BREAK, cw, { size: 26, min: 18, maxH, say: true, top: 32, bottom: 16 }); bc.position.set(cx, cTop + bc.h / 2); bc.qaBox = "break"; bc.qaAllow = []; bg2.addChild(bc);
      F.lay(tl, bc, 0.5, { x: 0, y: 40, r: 0.04 }, 0.5);
      tl.call(() => {
        const v = F.sfx.voice("confession"), dur = v.played ? v.dur : (v.dur || 15) * 0.6;
        const say = bc.say({ dur, voiced: v.played, pitch: 0.8, onWord: () => gsap.to(rig.p, { open: 0.6, duration: 0.07, yoyo: true, repeat: 1, onUpdate: rig.draw }), done: () => this.reasons(bc, cx, cTop, cw) }); S.say = say; say.tl.play();
      }, null, 1.1);
    },
    reasons(bc, cx, cTop, cw) {
      const L = F.L, P = L.portrait, res = S.res, root = S.root, tl = (S.tl3 = gsap.timeline());
      const items = [...res.why.map((q, i) => ({ l: STAGE.slots[i].toUpperCase(), t: `${q.answer}. ${q.why}`, ok: res.marks[i] })), { l: STAGE.slots[3].toUpperCase(), t: res.marks[3] ? `${CASE.SUS[CASE.killer].name}. ${F.word("named")}` : `${CASE.SUS[CASE.killer].name} did it. You named someone else.`, ok: res.marks[3] }];
      const gw = P ? cw : (cw - 12) / 2, gx = (i) => (P ? cx : cx + (i % 2 ? 1 : -1) * (gw / 2 + 6)), size = P ? 22 : 22;
      gsap.to(bc, { x: bc.x - L.W, rotation: -0.3, duration: 0.45, ease: "power3.in", onComplete: () => bc.destroy({ children: true }) }); /* the confession is swept away; the reasons take its place */
      let y = cTop;
      const cards = items.map((it) => F.fitCard(it.l + (res.struck ? "" : it.ok ? " · RIGHT" : " · WRONG"), it.t, gw, { size, min: 16, maxH: P ? 150 : 200, top: 30, bottom: 12 }));
      const rowH = P ? 0 : Math.max(cards[0].h, cards[1].h);
      cards.forEach((c, i) => {
        if (P) { c.position.set(gx(i), y + c.h / 2); y += c.h + 8; } else { const row = Math.floor(i / 2), rh = Math.max(cards[row * 2].h, cards[row * 2 + 1].h); c.position.set(gx(i), y + row * (rowH + 10) + c.h / 2); }
        c.qaBox = "why" + i; c.qaAllow = []; root.addChild(c); F.lay(tl, c, 0.5 + i * 0.7, { x: 0, y: 30, r: 0.05 }, 0.4); tl.call(() => { F.sfx.slap(); }, null, 0.7 + i * 0.7);
      });
      tl.call(() => { F.sfx.sting(); res.solved && F.fx.confetti(F.L.cx, 120, 120, F.fxLayer, 1.2); const cta = F.$("#cta"); cta.textContent = "See the result"; cta.hidden = false; cta.onclick = () => F.go("result"); F.settle(true); }, null, items.length * 0.7 + 1.0);
    },
    stop() { S.tl && S.tl.kill(); S.tl2 && S.tl2.kill(); S.tl3 && S.tl3.kill(); S.say && S.say.tl.kill(); S.rig && S.rig.kill(); F.sfx.stopVoice(); },
    qaState: () => S && ({ solved: S.res.solved, marks: S.res.marks }),
  };
})();
