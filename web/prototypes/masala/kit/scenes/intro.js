/* The cold open, one paused GSAP timeline in chapters (STAGE.intro.chapters, one narrator clip each):
   lights clack on, ON AIR glows, the contestants' photos slap down, the pan flares and smoke billows, ON AIR snaps off, black;
   the camera pushes in on the judging table and the case title is cut in; then the crew, the exhibits and the job.
   Every line of CASE.scenes is shown as a caption card (the reconstruction options live there). Next / tap jumps to the next chapter. */
(function () {
  const pal = F.pal, IA = F.introArt;
  let tl, tw, S;
  const hide = (tl, o, at) => tl.set(o, { visible: false }, at);

  F.scenes.intro = {
    name: "intro",
    start(root) {
      const L = F.L, P = L.portrait, cfg = STAGE.intro, ch = cfg.chapters, B = cfg.beats; F.seed(11);
      S = { root }; F.hud({ next: true, skip: true });
      const len = ch.map((c) => (F.snd ? Math.max(c.min, F.sfx.dur(c.voice) + 0.9) : c.min)), at = []; len.reduce((a, l, i) => { at[i] = a; return a + l; }, 0); const total = len.reduce((a, b) => a + b, 0);
      tl = gsap.timeline({ paused: true, defaults: { ease: "power2.out" } });
      const cue = (fn, t) => tl.call(F.cue(fn), null, t);
      const world = new PIXI.Container(); root.addChild(world); const R = F.room.build(world, cfg.set), set = R.root, N = R.nodes;
      const layer = () => { const x = new PIXI.Container(); root.addChild(x); return x; };
      const photos = layer(), smoke = layer(); photos.qaOver = "photos are laid over the set on purpose"; smoke.qaOver = "smoke covers the set on purpose"; const black = new PIXI.Sprite(F.tex.sq), spot = F.sprite(F.tex.vign, L.cx, L.cy, { scale: 1 });
      black.width = black.height = 4000; black.position.set(-1500, -1500); black.tint = pal.ink; black.visible = false; black.qaOver = "the cut to black"; root.addChild(black);
      spot.width = L.W * 2.2; spot.height = L.H * 2.2; spot.visible = false; spot.qaFade = true; spot.qaOver = "spotlight vignette"; root.addChild(spot);
      const crew = layer(), ev = layer(), jb = layer(), mid = layer(), top = layer(); /* captions and the title sit above every chapter */
      N.stagelights.lamps.forEach((l, i) => N.stagelights.setOn(i, false)); N.onair.setOn(false);

      /* chapter 0: the set is laid down, lights clack on, ON AIR glows, photos slap, smoke, black */
      F.lay(tl, set, 0.1, { x: 0, y: -140, r: 0 }, 0.8); cue(F.sfx.whoosh, 0.15);
      N.stagelights.lamps.forEach((l, i) => { const t = 1.3 + i * 0.32; tl.set(l.lens, { alpha: 1 }, t).set(l.beam, { alpha: 1 }, t); cue(F.sfx.clack, t); });
      tl.set(N.onair.lit, { alpha: 1 }, 3.4).set(N.onair.glow, { alpha: 0.5 }, 3.4).set(N.onair.text, { alpha: 1 }, 3.4); cue(() => { F.sfx.hum(); F.sfx.bed(true); F.sfx.tension(0.2); }, 3.4);
      const cap = (c, a, b) => { top.addChild(c); c.visible = false; tl.set(c, { visible: true }, a); F.lay(tl, c, a, { x: 0, y: 40, r: 0.02 }, 0.5); hide(tl, c, b); };
      cap(IA.caption(IA.text(ch[0].text[0]), "c0"), 0.9, 8.4);
      const tit = IA.split(IA.text(cfg.title), P ? 3 : 2), ts = P ? 112 : 150, gap = ts * 0.86, ty = (P ? 300 : 250) - ((tit.length - 1) * gap) / 2;
      const tt = tit.map((s, i) => { const c = IA.cutLine(s, ts, ty + i * gap, L.W - 70, pal.ink, pal.paper); mid.addChild(c); return c; });
      tt.forEach((c, i) => { IA.wipeIn(tl, c, 3.9 + i * 0.3); cue(F.sfx.slap, 3.95 + i * 0.3); IA.wipeOut(tl, c, 6.0 + i * 0.1); });
      const ids = CASE.ORDER, k = P ? 0.72 : 0.9, px = (i) => (P ? L.cx + (i % 2 ? 1 : -1) * 112 : L.cx + (i - 1.5) * 200), py = (i) => (P ? 270 + Math.floor(i / 2) * 170 : 300);
      ids.forEach((id, i) => {
        const pol = F.polaroid(id), t = 6.5 + i * 0.4; pol.scale.set(k * 1.9); pol.position.set(px(i), py(i) - 90); pol.rotation = (i % 2 ? 1 : -1) * 0.04; pol.visible = false; photos.addChild(pol);
        tl.set(pol, { visible: true }, t).to(pol.scale, { x: k, y: k, duration: 0.16, ease: "power4.in" }, t).to(pol, { y: py(i), duration: 0.16, ease: "power4.in" }, t);
        cue(() => { F.sfx.slap(); F.shake(7, 0.25); F.fx.puff(px(i), py(i) + 60 * k, photos); }, t + 0.16);
      });
      /* smoke: the pan flares, puffs billow out of it and cover the set */
      const pan = N.cookstation, fl = IA.flare(pan.x, pan.y - 60 * pan.scale.x, P ? 0.9 : 1.3); fl.scale.set(0.01); fl.visible = false; smoke.addChild(fl);
      tl.set(fl, { visible: true }, 8.4).to(fl.scale, { x: 1, y: 1, duration: 0.18, ease: "back.out(3)" }, 8.4).set(fl, { visible: false }, 9.0); cue(() => { F.sfx.sizzle(1.5); F.flash(0.7); F.punch(0.05, 0.5); }, 8.4);
      for (let i = 0; i < B.puffs; i++) {
        const p = IA.puff(F.rand(90, 140) * (P ? 0.8 : 1.1)), a = (i / B.puffs) * 6.283, d = i < 4 ? 20 : F.rand(80, 360), tx = i < 4 ? pan.x : L.cx + Math.cos(a) * d * (P ? 1 : 2.2), ty2 = i < 4 ? pan.y - 80 : L.cy + Math.sin(a) * d * (P ? 1.9 : 1.2), t = 8.6 + i * 0.12;
        p.position.set(pan.x, pan.y - 60); p.scale.set(0.05); p.visible = false; smoke.addChild(p);
        tl.set(p, { visible: true }, t).to(p, { x: tx, y: ty2, duration: 0.9, ease: "power2.out" }, t).to(p.scale, { x: 1, y: 1, duration: 0.9, ease: "back.out(1.3)" }, t);
      }
      cue(F.sfx.whoosh, 8.8);
      cap(IA.caption(IA.text(ch[0].text[1]), "c0b"), 8.5, at[1]);
      tl.set(N.onair.lit, { alpha: 0.25 }, 10.5).set(N.onair.glow, { alpha: 0 }, 10.5).set(N.onair.text, { alpha: 0.55 }, 10.5); cue(() => { F.sfx.thunk(); F.shake(10, 0.3); F.sfx.bed(false); }, 10.5);
      tl.set(black, { visible: true }, 10.75); hide(tl, photos, 10.75); hide(tl, smoke, 10.75);

      /* chapter 1: push in on the judging table, then the case title is cut in */
      const t1 = at[1], tb = N.judgetable, bir = N.biryani, vic = F.prop("victim"); vic.position.set(bir.x, bir.y - 12 * bir.scale.x); vic.scale.set(bir.scale.x * 0.95); vic.visible = false; world.addChild(vic);
      world.qaClip = world; /* the camera crops the set on purpose */
      const zoom = P ? 1.8 : 1.9, tcx = tb.x, tcy = tb.y - 40 * tb.scale.x, sy = L.cy - (P ? 60 : 40);
      N.stagelights.lamps.forEach((l, i) => tl.set(l.beam, { alpha: 0 }, t1));
      tl.set(world.pivot, { x: tcx, y: tcy }, t1).set(world.position, { x: tcx, y: tcy }, t1).set(vic, { visible: true }, t1).set(black, { visible: false }, t1).set(spot, { visible: true }, t1).set(spot.position, { x: L.cx, y: sy }, t1);
      tl.set(spot, { alpha: 1 }, t1); cue(() => { F.sfx.tension(0.35); F.sfx.bed(true); F.sfx.whoosh(); }, t1 + 0.2);
      tl.to(world.position, { x: L.cx, y: sy, duration: len[1] - 2.2, ease: "power3.inOut" }, t1 + 0.2).to(world.scale, { x: zoom, y: zoom, duration: len[1] - 2.2, ease: "power3.inOut" }, t1 + 0.2);
      cap(IA.caption(IA.text(ch[1].text[0]), "c1"), t1 + 0.8, at[2]);
      const tt2 = tit.map((s, i) => { const c = IA.cutLine(s, ts * 0.8, (P ? 150 : 130) + i * gap * 0.8, L.W - 70, pal.ink, pal.paper); mid.addChild(c); return c; }), te = t1 + len[1] - 2.6;
      tt2.forEach((c, i) => { IA.wipeIn(tl, c, te + i * 0.3); cue(F.sfx.slap, te + 0.05 + i * 0.3); IA.wipeOut(tl, c, at[2] + i * 0.1); }); cue(() => { F.sfx.sting(); F.shake(8, 0.3); }, te + 0.2);

      /* chapter 2: the crew, with a red ring round the hands */
      const bg = new PIXI.Sprite(F.tex.sq), t2 = at[2]; bg.width = bg.height = 4000; bg.position.set(-1500, -1500); bg.tint = pal.hatch; crew.addChild(bg); crew.visible = false; tl.set(crew, { visible: true }, t2); hide(tl, world, t2); hide(tl, spot, t2);
      cue(() => { F.sfx.slap(); F.sfx.tension(0.45); }, t2);
      ids.forEach((id, i) => {
        const kk = P ? 0.92 : 1.1, x = P ? L.cx + (i % 2 ? 1 : -1) * 130 : L.cx + (i - 1.5) * 250, y = P ? 230 + Math.floor(i / 2) * 215 : 240, pol = F.polaroid(id), r = IA.ring(58 * 0.62 + 22, 30); pol.position.set(x, y); pol.scale.set(kk); pol.rotation = (i % 2 ? 1 : -1) * 0.035; crew.addChild(pol);
        r.position.set(x, y + 22 * kk); r.scale.set(kk); r.visible = false; crew.addChild(r); const t = t2 + 0.3 + i * 0.4; F.lay(tl, pol, t, { x: 0, y: -90, r: 0.1 }, 0.4); cue(F.sfx.slap, t + 0.3); tl.set(r, { visible: true }, t2 + 2.2 + i * 0.25);
      });
      cap(IA.caption(IA.text(ch[2].text[0]), "c2"), t2 + 0.5, at[3]); hide(tl, crew, at[3]);

      /* chapter 3: the six exhibits */
      const t3 = at[3], keys = Object.keys(CASE.EV); ev.visible = false; tl.set(ev, { visible: true }, t3); const evb = new PIXI.Sprite(F.tex.sq); evb.width = evb.height = 4000; evb.position.set(-1500, -1500); evb.tint = pal.hatch; ev.addChild(evb);
      keys.forEach((id, i) => { const c = F.boardArt.exhibit(id), x = P ? L.cx + ((i % 3) - 1) * 170 : L.cx + (i - 2.5) * 200, y = P ? 250 + Math.floor(i / 3) * 200 : 270; c.position.set(x, y); c.rotation = (i % 2 ? 1 : -1) * 0.03; c.scale.set(P ? 1.05 : 1.1); ev.addChild(c); F.lay(tl, c, t3 + 0.3 + i * 0.3, { x: 0, y: -80, r: 0.1 }, 0.4); cue(F.sfx.slap, t3 + 0.55 + i * 0.3); });
      cap(IA.caption(IA.text(ch[3].text[0]), "c3"), t3 + 0.5, at[4]); hide(tl, ev, at[4]);

      /* chapter 4: the job, and the four empty slots */
      const t4 = at[4]; jb.visible = false; tl.set(jb, { visible: true }, t4); const jbb = new PIXI.Sprite(F.tex.sq); jbb.width = jbb.height = 4000; jbb.position.set(-1500, -1500); jbb.tint = pal.hatch; jb.addChild(jbb);
      STAGE.slots.forEach((nm, i) => { const c = F.stackCard(P ? 210 : 250, [{ text: nm, size: 40, font: F.font.cut, weight: "900", align: "center" }], { label: String(i + 1) + " OF 4", top: 40, bottom: 18, shadow: 1.2 }), x = P ? L.cx + (i % 2 ? 1 : -1) * 120 : L.cx + (i - 1.5) * 280, y = P ? 230 + Math.floor(i / 2) * 170 : 270; c.position.set(x, y); c.rotation = (i % 2 ? 1 : -1) * 0.03; jb.addChild(c); F.lay(tl, c, t4 + 0.3 + i * 0.3, { x: 0, y: -80, r: 0.1 }, 0.4); cue(F.sfx.slap, t4 + 0.55 + i * 0.3); });
      cap(IA.caption(IA.text(ch[4].text[0]), "c4"), t4 + 0.5, total + 5);
      tl.call(() => { F.$("#cta").hidden = false; F.$("#next").hidden = true; F.settle(true); }, null, total);

      /* the voice for each chapter, and the controls */
      ch.forEach((c, i) => cue(() => F.sfx.voice(c.voice), at[i] + 0.3));
      const labels = ch.map((c, i) => at[i]).slice(1).concat(total), voice = (i) => F.sfx.voice(ch[i].voice);
      const next = () => {
        const t = tl.time(), l = labels.find((v) => v > t + 0.2); if (l === undefined || l >= total) { tw && tw.kill(); tl.pause(); F.ff = true; tw = tl.tweenTo(total, { duration: 0.5, onComplete: () => { F.ff = false; tl.play(); } }); return; }
        tw && tw.kill(); tl.pause(); F.ff = true; F.sfx.stopVoice();
        tw = tl.tweenTo(l, { duration: Math.min(0.75, 0.2 + (l - t) * 0.1), ease: "power2.inOut", onComplete: () => { F.ff = false; tl.play(); voice(labels.indexOf(l) + 1); } });
      };
      F.input = { down: () => { if (!F.$("#cta").hidden) return; next(); } };
      F.$("#next").onclick = next; F.$("#skip").onclick = () => this.leave();
      const cta = F.$("#cta"); cta.textContent = "Start the case →"; cta.onclick = () => this.leave();
      this.tl = tl; this.total = total; this.at = at; S.world = world;
      tl.play(0);
    },
    leave() { if (F.scenes.intro.gone) return; F.scenes.intro.gone = true; F.go("hub"); },
    stop() { F.scenes.intro.gone = false; F.ff = false; tw && tw.kill(); tl && tl.kill(); F.sfx.stopVoice(); F.$("#cap").textContent = ""; },
  };
})();
