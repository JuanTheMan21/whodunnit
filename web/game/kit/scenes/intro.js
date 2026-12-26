/* The cold open, one paused GSAP timeline in chapters (STAGE.intro.chapters, one narrator clip each). v2: the PLAYER paces it.
   Each chapter plays its animation and narration, then the timeline STOPS at the chapter's settled end state: its text stays on
   screen, a pulsing Next appears, and nothing ever advances by itself. A tap on the stage only fast-forwards the chapter that is
   playing; Back returns to the previous chapter; Skip sits in the corner. The chapters:
   lights clack on, ON AIR glows, the contestants' photos slap down, the pan flares and smoke billows, ON AIR snaps off, black;
   the camera pushes in on the judging table and the case title is cut in; then the crew, the exhibits and the job.
   Every line of CASE.scenes is shown as a caption card (the reconstruction options live there). */
(function () {
  const pal = F.pal, IA = F.introArt;
  let tl, tw, S;
  const hide = (tl, o, at) => tl.set(o, { visible: false }, at);

  /* QA: is a (visible, opaque) Text that starts with this needle on screen? A chapter's text must stay up for as long as the player wants. */
  const showsText = (o, needle) => o.visible !== false && o.alpha > 0.02 && ((o instanceof PIXI.Text && o.text.includes(needle)) || (o.children || []).some((c) => showsText(c, needle)));

  F.scenes.intro = {
    name: "intro",
    start(root, arg) {
      const L = F.L, P = L.portrait, cfg = STAGE.intro, ch = cfg.chapters, B = cfg.beats; F.seed(11);
      arg = F.arg = arg || {}; /* arg.ch survives a relayout; arg.returnTo = { name, arg } is where "Replay intro" came from */
      S = { root, ch: 0, state: "playing", ret: arg.returnTo }; F.hud({ skip: true, snd: true });
      const len = ch.map((c) => (F.snd ? Math.max(c.min, F.sfx.dur(c.voice) + 0.9) : c.min)), at = []; len.reduce((a, l, i) => { at[i] = a; return a + l; }, 0); const total = len.reduce((a, b) => a + b, 0);
      tl = gsap.timeline({ paused: true, defaults: { ease: "power2.out" } });
      const cue = (fn, t) => tl.call(F.cue(fn), null, t);
      const world = new PIXI.Container(); root.addChild(world); const R = F.room.build(world, cfg.set), set = R.root, N = R.nodes;
      const layer = () => { const x = new PIXI.Container(); root.addChild(x); return x; };
      const photos = layer(), smoke = layer(); photos.qaOver = "photos are laid over the set on purpose"; smoke.qaOver = "smoke covers the set on purpose"; const black = new PIXI.Sprite(F.tex.sq), spot = F.sprite(F.tex.vign, L.cx, L.cy, { scale: 1 });
      black.width = black.height = 4000; black.position.set(-1500, -1500); black.tint = pal.ink; black.visible = false; black.qaOver = "the cut to black"; root.addChild(black);
      spot.width = L.W * 2.2; spot.height = L.H * 2.2; spot.visible = false; spot.qaFade = true; spot.qaOver = "spotlight vignette"; root.addChild(spot);
      const crew = layer(), ev = layer(), jb = layer(), mid = layer(), top = layer(); /* captions and the title sit above every chapter */
      const lamp = N[cfg.lights], sign = N[cfg.sign], pan = N[cfg.flare], tb = N[cfg.focus], vcfg = cfg.victim, bir = N[vcfg.at]; /* the set pieces this case's intro plays with: each one is optional except the focus and the victim anchor */
      if (lamp) lamp.lamps.forEach((l, i) => lamp.setOn(i, false)); if (sign) sign.setOn(false);

      /* chapter 0: the set is laid down, lights clack on, ON AIR glows, photos slap, smoke, black */
      F.lay(tl, set, 0.1, { x: 0, y: -140, r: 0 }, 0.8); cue(F.sfx.whoosh, 0.15);
      if (lamp) lamp.lamps.forEach((l, i) => { const t = 1.3 + i * 0.32; tl.set(l.lens, { alpha: 1 }, t).set(l.beam, { alpha: 1 }, t); cue(F.sfx.clack, t); });
      if (sign) tl.set(sign.lit, { alpha: 1 }, 3.4).set(sign.glow, { alpha: 0.5 }, 3.4).set(sign.text, { alpha: 1 }, 3.4); cue(() => { F.sfx.hum(); F.sfx.bed(true); F.sfx.tension(0.2); }, 3.4);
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
      if (pan) { const fl = IA.flare(pan.x, pan.y - 60 * pan.scale.x, P ? 0.9 : 1.3); fl.scale.set(0.01); fl.visible = false; smoke.addChild(fl);
      tl.set(fl, { visible: true }, 8.4).to(fl.scale, { x: 1, y: 1, duration: 0.18, ease: "back.out(3)" }, 8.4).set(fl, { visible: false }, 9.0); cue(() => { F.sfx.sizzle(1.5); F.flash(0.7); F.punch(0.05, 0.5); }, 8.4); }
      else cue(() => { F.flash(0.5); F.punch(0.04, 0.4); }, 8.4); /* no flare in this set: the beat is a flash */
      for (let i = 0; pan && i < B.puffs; i++) {
        const p = IA.puff(F.rand(90, 140) * (P ? 0.8 : 1.1)), a = (i / B.puffs) * 6.283, d = i < 4 ? 20 : F.rand(80, 360), tx = i < 4 ? pan.x : L.cx + Math.cos(a) * d * (P ? 1 : 2.2), ty2 = i < 4 ? pan.y - 80 : L.cy + Math.sin(a) * d * (P ? 1.9 : 1.2), t = 8.6 + i * 0.12;
        p.position.set(pan.x, pan.y - 60); p.scale.set(0.05); p.visible = false; smoke.addChild(p);
        tl.set(p, { visible: true }, t).to(p, { x: tx, y: ty2, duration: 0.9, ease: "power2.out" }, t).to(p.scale, { x: 1, y: 1, duration: 0.9, ease: "back.out(1.3)" }, t);
      }
      cue(F.sfx.whoosh, 8.8);
      cap(IA.caption(ch[0].text.map(IA.text).join("\n\n"), "c0b"), 8.4, at[1]); /* both lines of the chapter stay up while it waits */
      if (sign) tl.set(sign.lit, { alpha: 0.25 }, 10.5).set(sign.glow, { alpha: 0 }, 10.5).set(sign.text, { alpha: 0.55 }, 10.5);
      if (lamp && cfg.lightsOut) lamp.lamps.forEach((l, i) => tl.set(l.lens, { alpha: 0.2 }, 10.5 - i * 0.05).set(l.beam, { alpha: 0 }, 10.5 - i * 0.05)); /* the lamps themselves go out */
      cue(() => { F.sfx.thunk(); F.shake(10, 0.3); F.sfx.bed(false); }, 10.5);
      tl.set(black, { visible: true }, 10.75); hide(tl, photos, 10.75); hide(tl, smoke, 10.75);

      /* chapter 1: push in on the judging table, then the case title is cut in */
      const t1 = at[1], vic = F.prop(vcfg.prop); vic.position.set(bir.x, bir.y + vcfg.dy * bir.scale.x); vic.scale.set(bir.scale.x * vcfg.s); vic.visible = false; world.addChild(vic);
      world.qaClip = world; /* the camera crops the set on purpose */
      const zoom = cfg.zoom ? cfg.zoom[P ? "p" : "l"] : P ? 1.8 : 1.9, tcx = tb.x, tcy = tb.y - 40 * tb.scale.x, sy = cfg.focusY ? cfg.focusY[P ? "p" : "l"] : L.cy - (P ? 60 : 40);
      if (lamp) lamp.lamps.forEach((l, i) => tl.set(l.beam, { alpha: 0 }, t1));
      tl.set(world.pivot, { x: tcx, y: tcy }, t1).set(world.position, { x: tcx, y: tcy }, t1).set(vic, { visible: true }, t1).set(black, { visible: false }, t1).set(spot, { visible: true }, t1).set(spot.position, { x: L.cx, y: sy }, t1);
      tl.set(spot, { alpha: 1 }, t1); cue(() => { F.sfx.tension(0.35); F.sfx.bed(true); F.sfx.whoosh(); }, t1 + 0.2);
      tl.to(world.position, { x: L.cx, y: sy, duration: len[1] - 2.2, ease: "power3.inOut" }, t1 + 0.2).to(world.scale, { x: zoom, y: zoom, duration: len[1] - 2.2, ease: "power3.inOut" }, t1 + 0.2);
      cap(IA.caption(IA.text(ch[1].text[0]), "c1"), t1 + 0.8, at[2]);
      const tt2 = tit.map((s, i) => { const c = IA.cutLine(s, ts * 0.8, (P ? 182 : 130) + i * gap * 0.8, L.W - 70, pal.ink, pal.paper); mid.addChild(c); return c; }), te = t1 + len[1] - 2.6;
      tt2.forEach((c, i) => { IA.wipeIn(tl, c, te + i * 0.3); cue(F.sfx.slap, te + 0.05 + i * 0.3); IA.wipeOut(tl, c, at[2] + i * 0.1); }); cue(() => { F.sfx.sting(); F.shake(8, 0.3); }, te + 0.2);

      /* chapter 2: the crew, with a red ring round the hands */
      const bg = new PIXI.Sprite(F.tex.sq), t2 = at[2]; bg.width = bg.height = 4000; bg.position.set(-1500, -1500); bg.tint = pal.hatch; crew.addChild(bg); crew.visible = false; tl.set(crew, { visible: true }, t2); hide(tl, world, t2); hide(tl, spot, t2);
      cue(() => { F.sfx.slap(); F.sfx.tension(0.45); }, t2);
      ids.forEach((id, i) => {
        const kk = P ? 0.92 : 1.1, x = P ? L.cx + (i % 2 ? 1 : -1) * 130 : L.cx + (i - 1.5) * 250, y = P ? 230 + Math.floor(i / 2) * 215 : 240, pol = F.polaroid(id), r = IA.ring(58 * 0.62 + 22, 30); pol.position.set(x, y); pol.scale.set(kk); pol.rotation = (i % 2 ? 1 : -1) * 0.035; crew.addChild(pol);
        r.position.set(x, y + 22 * kk); r.scale.set(kk); r.visible = false; crew.addChild(r); const t = t2 + 0.3 + i * 0.4; F.lay(tl, pol, t, { x: 0, y: -90, r: 0.1 }, 0.4); cue(F.sfx.slap, t + 0.3); tl.set(r, { visible: true }, t2 + 2.2 + i * 0.25);
      });
      cap(IA.caption(IA.text(ch[2].text[0]), "c2"), t2 + 0.5, at[3]); hide(tl, crew, at[3]);

      /* chapter 3: the six exhibits, then a counter where the three things in reach of everyone are laid down as the narrator names them */
      const t3 = at[3], keys = Object.keys(CASE.EV); ev.visible = false; tl.set(ev, { visible: true }, t3); const evb = new PIXI.Sprite(F.tex.sq); evb.width = evb.height = 4000; evb.position.set(-1500, -1500); evb.tint = pal.hatch; ev.addChild(evb);
      const rc = STAGE.reach, rq = F.game.recon().find((r) => r.key === rc.key), etx = IA.text(ch[3].text[0]).toLowerCase(), vd = F.sfx.dur(ch[3].voice), exL = new PIXI.Container(); ev.addChild(exL);
      const nameAt = (k) => { const i = etx.indexOf(rq.opts[k].toLowerCase()); return t3 + 0.3 + vd * (i < 0 ? (k + 1) / (rq.opts.length + 1) : i / etx.length); }, exAt = (() => { const i = etx.indexOf("exhibits"); return Math.max(nameAt(2) + 1.2, i < 0 ? nameAt(2) + 2.5 : t3 + 0.3 + vd * (i / etx.length) - 0.4); })(), wL = new PIXI.Container();
      /* on a phone the two rows of exhibit tiles shrink to stay above the caption, however long its text is */
      const cm = IA.caption(IA.text(ch[3].text[0]), "c3m"), capTopE = cm.y - cm.h / 2, y0 = Math.max(F.hudBottom() + 14, 30) + 32, kx = P ? Math.min(1.05, (capTopE - 12 - y0 - 12) / (2 * 161)) : 1.1, tight = P && 250 + 200 + 85 > capTopE - 12; /* the old rows end at y 535 */ cm.destroy({ children: true });
      keys.forEach((id, i) => { const c = F.boardArt.exhibit(id), x = P ? L.cx + ((i % 3) - 1) * 170 : L.cx + (i - 2.5) * 200, y = tight ? y0 + 80.5 * kx + Math.floor(i / 3) * (161 * kx + 12) : P ? 250 + Math.floor(i / 3) * 200 : 270; c.position.set(x, y); c.rotation = (i % 2 ? 1 : -1) * 0.03; c.scale.set(P ? kx : 1.1); exL.addChild(c); c.visible = false; tl.set(c, { visible: true }, exAt + i * 0.3); F.lay(tl, c, exAt + i * 0.3, { x: 0, y: -80, r: 0.1 }, 0.4); cue(F.sfx.slap, exAt + 0.25 + i * 0.3); });
      /* the six exhibits are laid down when the narrator reaches them, after the weapons counter is cleared away */
      cue(F.sfx.whoosh, exAt - 0.5); ev.addChild(wL); tl.to(wL, { y: -260, rotation: 0.12, duration: 0.4, ease: "power3.in" }, exAt - 0.5); hide(tl, wL, exAt - 0.05);
      /* the three labels are one height (the tallest), with the words centred, so none looks different from the others */
      const lw = P ? 150 : 220, lsz = P ? 20 : 26, lo = { top: 8, bottom: 8, pad: 8, shadow: 1 }, lh = Math.max(...rq.opts.map((o) => F.stackLayout(lw, [{ text: o, size: lsz, align: "center", weight: "800" }], lo).h));
      const mkLabel = (o) => { const c = F.stackCard(lw, [{ text: o, size: lsz, align: "center", weight: "800" }], { ...lo, minH: lh }), t = c.children[c.children.length - 1]; t.y += (lh - c.lay.h) / 2; return c; };
      /* the counter sits between the progress ticks and the caption, whatever the screen: props and labels shrink together to fit */
      const c3 = IA.caption(IA.text(ch[3].text[0]), "c3"), capTop = c3.y - c3.h / 2, tkyTop = Math.max(F.hudBottom() + 14, 30) + 22, bench = F.prop(rc.counter || "prepcounter"), gx0 = P ? 165 : 270;
      let cs = P ? 1.25 : 1.9, isz = P ? 130 : 170, by = Math.min(P ? 490 : 340, capTop - 12 - lh / 2 - 46 * cs);
      const fit = Math.min(1, (by - tkyTop) / isz); cs *= fit; isz *= fit; by = Math.min(P ? 490 : 340, capTop - 12 - lh / 2 - 46 * cs); const gx = Math.min(gx0, Math.max(gx0 * fit, lw + 12));
      bench.scale.set(cs); bench.position.set(L.cx, by + 40 * cs); bench.qaOver = "the counter lies under the things on it"; wL.addChild(bench); F.lay(tl, bench, t3 + 0.3, { x: 0, y: 90, r: 0 }, 0.5);
      rc.props.forEach((pid, k) => {
        const x = L.cx + (k - 1) * gx, td = nameAt(k) - 0.15, it = F.reach(pid, "intro", isz), lb = mkLabel(rq.opts[k]);
        it.position.set(x, by - isz * 0.5 + 14); lb.position.set(x, by + 46 * cs); lb.qaBox = "reach-label:" + k; lb.qaTell = "reach-label"; lb.qaTellSize = true; wL.addChild(it, lb);
        F.lay(tl, it, td, { x: 0, y: -190, r: 0.12, ease: "power4.in" }, 0.26); cue(() => { F.sfx.thunk(); F.shake(5, 0.2); }, td + 0.26);
        F.lay(tl, lb, td + 0.34, { x: 0, y: -30, r: 0.05 }, 0.3); cue(F.sfx.slap, td + 0.4);
      });
      cap(c3, t3 + 0.5, at[4]); hide(tl, ev, at[4]);

      /* chapter 4: the job, and the four empty slots */
      const t4 = at[4]; jb.visible = false; tl.set(jb, { visible: true }, t4); const jbb = new PIXI.Sprite(F.tex.sq); jbb.width = jbb.height = 4000; jbb.position.set(-1500, -1500); jbb.tint = pal.hatch; jb.addChild(jbb);
      STAGE.slots.forEach((nm, i) => { const c = F.stackCard(P ? 210 : 250, [{ text: nm, size: 40, font: F.font.cut, weight: "900", align: "center" }], { label: String(i + 1) + " OF 4", top: 40, bottom: 18, shadow: 1.2 }), x = P ? L.cx + (i % 2 ? 1 : -1) * 120 : L.cx + (i - 1.5) * 280, y = P ? 230 + Math.floor(i / 2) * 170 : 270; c.position.set(x, y); c.rotation = (i % 2 ? 1 : -1) * 0.03; jb.addChild(c); F.lay(tl, c, t4 + 0.3 + i * 0.3, { x: 0, y: -80, r: 0.1 }, 0.4); cue(F.sfx.slap, t4 + 0.55 + i * 0.3); });
      cap(IA.caption(IA.text(ch[4].text[0]), "c4"), t4 + 0.5, total + 5);

      /* the voice for each chapter */
      ch.forEach((c, i) => cue(() => F.sfx.voice(c.voice), at[i] + 0.3));

      /* progress: five paper ticks (done, current, to come), kept clear of the HUD */
      const ticks = [], tky = Math.max(F.hudBottom() + 14, 30);
      ch.forEach((c, i) => { const t = new PIXI.Container(); t.position.set(L.cx + (i - 2) * 46, tky); [pal.paper, pal.lamp, pal.fieldInk].forEach((col, k) => { const p = F.rectP(36, 12, col, { jitter: 0.8, sub: 1, shadow: 0.7 }); p.visible = false; t.addChild(p); t["s" + k] = p; }); t.qaBox = "tick:" + i; top.addChild(t); ticks.push(t); });
      S.ticks = ticks; const paint = () => ticks.forEach((t, i) => { t.s0.visible = i < S.ch; t.s1.visible = i === S.ch; t.s2.visible = i > S.ch; });

      /* the chapter machine: playing -> settled (waits) -> next. Nothing here ever advances on its own. */
      const end = ch.map((c, i) => (i < ch.length - 1 ? at[i + 1] : total) - 0.01), last = ch.length - 1, cta = F.$("#cta"), back = F.$("#back");
      S.at = at; S.end = end; S.last = last;
      const chrome = () => { paint(); back.hidden = S.ch === 0; back.classList.add("dock"); arg.ch = S.ch; };
      const settle = (i) => { S.ch = i; S.state = "settled"; F.ff = false; chrome(); cta.textContent = i === last ? "Start the case" : "Next"; cta.hidden = false; cta.classList.add("pulse"); F.settle(true); };
      const play = (i) => { S.ch = i; S.state = "playing"; chrome(); cta.hidden = true; cta.classList.remove("pulse"); F.settle(false); tw && tw.kill(); tw = tl.tweenTo(end[i], { duration: Math.max(0.01, end[i] - tl.time()), ease: "none", onComplete: () => settle(i) }); };
      const ff = () => { if (S.state !== "playing") return; S.state = "ff"; tw && tw.kill(); F.ff = true; F.sfx.stopVoice(); tw = tl.tweenTo(end[S.ch], { duration: 0.5, ease: "power2.inOut", onComplete: () => settle(S.ch) }); };
      const jump = (i) => { tw && tw.kill(); F.sfx.stopVoice(); F.ff = true; tl.time(end[i], false); settle(i); };
      this.next = () => { if (S.state !== "settled") return; F.sfx.stopVoice(); if (S.ch === last) this.leave(); else play(S.ch + 1); };
      this.back = () => { if (S.ch > 0) { cta.hidden = true; jump(S.ch - 1); } };
      this.goEnd = () => jump(last);
      F.input = { down: () => ff(), move: () => {}, up: () => {} };
      cta.onclick = this.next; back.onclick = this.back; F.$("#skip").onclick = () => this.leave();
      this.tl = tl; this.total = total; this.at = at; S.world = world;
      if (arg.ch > 0) jump(arg.ch); else play(0);
    },
    leave() { if (F.scenes.intro.gone) return; F.scenes.intro.gone = true; const r = S && S.ret; F.go(r ? r.name : "hub", false, r && r.arg); },
    qaState: () => S && ({ chapter: S.ch, state: S.state, time: +tl.time().toFixed(2), cta: !F.$("#cta").hidden, ctaText: F.$("#cta").textContent, back: !F.$("#back").hidden, span: [+S.at[S.ch].toFixed(2), +S.end[S.ch].toFixed(2)], text: showsText(S.root, IA.text(STAGE.intro.chapters[S.ch].text[0]).slice(0, 24)), ticks: S.ticks.map((t) => (t.s0.visible ? "done" : t.s1.visible ? "now" : "next")) }),
    stop() { F.scenes.intro.gone = false; F.ff = false; tw && tw.kill(); tl && tl.kill(); F.sfx.stopVoice(); F.$("#cap").textContent = ""; F.$("#cta").classList.remove("pulse"); },
  };
})();
