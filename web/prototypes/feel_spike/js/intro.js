/* Scene 1: the cinematic intro, one paused GSAP timeline. Next / tap jumps to the next beat. */
(function () {
  const pal = F.pal;
  let tl, tw, tick, A, extra = [];

  /* huge cut-out type with a hard offset shadow and a steps() reveal mask */
  const cutLine = (str, size, y, maxW, main = pal.ink, back = pal.paper) => {
    const c = new PIXI.Container(), sh = F.txt(str, size, back), t = F.txt(str, size, main);
    [sh, t].forEach((x) => x.anchor.set(0.5)); F.fit(t, maxW); sh.scale.copyFrom(t.scale); sh.position.set(7, 8);
    c.addChild(sh, t); const w = t.width + 30, h = t.height + 30, m = new PIXI.Graphics();
    m.beginFill(0xffffff); m.drawRect(0, -h / 2, w, h); m.endFill(); m.position.set(-w / 2, 0); m.scale.x = 0; c.addChild(m); c.mask = m; c.m = m; c.w = w;
    c.position.set(F.L.cx, y); return c;
  };
  const wipeIn = (tl, c, at) => tl.to(c.m.scale, { x: 1, duration: 0.55, ease: "steps(8)" }, at);
  const wipeOut = (tl, c, at) => tl.to(c.m, { x: c.m.x + c.w, duration: 0.45, ease: "steps(6)" }, at).to(c.m.scale, { x: 0, duration: 0.45, ease: "steps(6)" }, at);

  const photo = (id, k) => {
    const c = new PIXI.Container(), cfg = F.RIG_CFG[id], info = CASE_LITE[id];
    c.addChild(F.rectP(190, 240, pal.paper, { jitter: 1.6, sub: 2, shadow: 1.5 }));
    c.addChild(Object.assign(F.rectP(166, 166, cfg.bg, { shadow: 0, jitter: 0.8, edge: 0 }), { y: -24 }));
    const rig = F.makeRig(id), holder = new PIXI.Container(), m = new PIXI.Graphics();
    m.beginFill(0xffffff); m.drawRect(-83, -107, 166, 166); m.endFill(); c.addChild(m); holder.mask = m;
    rig.root.scale.set(0.56); rig.root.position.set(0, -34); holder.addChild(rig.root); c.addChild(holder); c.scale.set(k);
    const nc = new PIXI.Container(); nc.addChild(F.rectP(176, 56, pal.ink, { jitter: 1.4, sub: 2, shadow: 1.2 }));
    const nm = F.txt(info.name, 34, pal.paper); nm.anchor.set(0.5); nm.position.set(0, -8); const rl = F.txt(info.role.toUpperCase(), 13, pal.paper, { font: '"Courier Prime", monospace', weight: "700", ls: 2 }); rl.anchor.set(0.5); rl.position.set(0, 16);
    nc.addChild(nm, rl); F.fit(nm, 160);
    return { c, nc };
  };
  const CASE_LITE = { dex: { name: "Dex Okafor", role: "Engineer" }, nadia: { name: "Nadia Ferro", role: "Botanist" }, june: { name: "June Halloran", role: "Medic" }, rafe: { name: "Rafe Kowal", role: "Comms officer" } };

  F.scenes.intro = {
    name: "intro",
    start(root) {
      const L = F.L, P = L.portrait; F.seed(11);
      A = F.introArt.build(root);
      const top = new PIXI.Container(); root.addChild(top);
      tick = (dt) => { A.update(dt); }; F.app.ticker.add(tick);
      tl = gsap.timeline({ paused: true, defaults: { ease: "power2.out" } });
      const cue = (fn, at) => tl.call(F.cue(fn), null, at);

      /* 0 - Saturn and the station are laid down */
      A.stars.forEach((s, i) => { s.on = 0; tl.to(s, { on: 1, duration: 1.4 }, 0.1 + (i % 30) * 0.05); });
      const [planet, ringB, ringF] = A.parts.saturn;
      [ringB, planet, ringF].forEach((o, i) => { const x = o.x, y = o.y; o.alpha = 0; o.position.set(x - 260, y - 40); o.rotation = -0.4; tl.set(o, { alpha: 1 }, 0.25 + i * 0.12); tl.to(o, { x, y, rotation: 0, duration: 1.2, ease: "back.out(1.3)" }, 0.25 + i * 0.12); });
      cue(F.sfx.whoosh, 0.25);
      A.parts.station.forEach((o, i) => {
        const x = o.x, y = o.y, r = o.rotation, at = 1.3 + i * 0.16, dx = i % 2 ? 90 : -90;
        F.lay(tl, o, at, { x: P ? dx * 0.5 : dx, y: -70, r: (i % 2 ? 1 : -1) * 0.25 }, 0.7);
        if (i % 3 === 0) cue(F.sfx.slap, at + 0.35);
      });
      const w = A.wins; w.forEach((x) => (x.lit.alpha = 1));
      tl.fromTo(A.station, { alpha: 0 }, { alpha: 1, duration: 0.01 }, 1.28);
      tl.call(F.cue(() => F.caption("Halcyon Relay. Saturn orbit, day 212.")), null, 1.0);
      cue(() => F.sfx.voice("intro.1"), 0.6);

      /* 4 - the title is cut in */
      const lines = P ? ["The Dark", "on Halcyon", "Relay"] : ["The Dark on", "Halcyon Relay"];
      const size = P ? 150 : 170, gap = size * 0.88, y0 = P ? 360 - ((lines.length - 1) * gap) / 2 + 40 : 300;
      const tt = lines.map((s, i) => { const c = cutLine(s, size, y0 + i * gap, L.W - 70); top.addChild(c); return c; });
      tl.addLabel("title", 4.0);
      tt.forEach((c, i) => { wipeIn(tl, c, 4.0 + i * 0.34); cue(F.sfx.slap, 4.05 + i * 0.34); });
      tl.call(() => F.caption(""), null, 3.9); /* clearing is silent, so it also runs while skipping ahead */
      const tag = F.stackCard(430, [{ text: "CASE NO. 0414  ·  SATURN ORBIT", size: 16, font: F.font.type, weight: "700", ls: 1.5, align: "center" }], { top: 12, bottom: 10, pad: 14, minH: 40, shadow: 1, nowrap: true });
      tag.position.set(L.cx, y0 + lines.length * gap - 10); tag.rotation = -0.03; top.addChild(tag); F.lay(tl, tag, 5.2, { x: 0, y: 30, r: 0.05 }, 0.5);

      /* 7 - the lights go out */
      tl.addLabel("dark", 7.0);
      tt.forEach((c, i) => wipeOut(tl, c, 7.0 + i * 0.12)); tl.to(tag, { alpha: 0, duration: 0.2 }, 7.0);
      tl.call(F.cue(() => F.caption("Then the lights went out.")), null, 7.0);
      const order = [3, 4, 5, 0, 1, 2, 6, 7, 8, 9, 10, 11].filter((i) => w[i]);
      order.forEach((wi, i) => {
        const at = 7.5 + i * 0.17, win = w[wi];
        tl.set(win.lit, { alpha: 0.35 }, at).set(win.glow, { alpha: 0.2 }, at).set(win.lit, { alpha: 1 }, at + 0.05).set(win.glow, { alpha: 0.55 }, at + 0.05)
          .set(win.lit, { alpha: 0 }, at + 0.11).set(win.glow, { alpha: 0 }, at + 0.11);
        cue(F.sfx.thunk, at + 0.11);
      });
      tl.to(A.dim, { alpha: 0.86, duration: 1.4, ease: "power1.inOut" }, 9.8);
      cue(() => { F.sfx.bed(true); F.sfx.tension(0.15); }, 9.8);
      tl.to(A.beacon, { alpha: 1, duration: 0.3 }, 10.7);
      tl.call(F.cue(() => {
        extra.push(gsap.to(A.beacon.glow, { alpha: 0.3, duration: 0.55, yoyo: true, repeat: -1, ease: "sine.inOut" }));
        extra.push(gsap.fromTo(A.beacon.ping.scale, { x: 1, y: 1 }, { x: 4.5, y: 4.5, duration: 1.1, repeat: -1, ease: "power2.out" }));
        extra.push(gsap.fromTo(A.beacon.ping, { alpha: 0.9 }, { alpha: 0, duration: 1.1, repeat: -1, ease: "power2.out" }));
      }), null, 10.7);
      cue(F.sfx.hum, 10.7);

      /* 11 - push in on Hydroponics */
      tl.addLabel("push", 11.4);
      const h = A.hydro; A.world.pivot.set(h.x, h.y); A.world.position.set(h.x, h.y);
      tl.to(A.world.position, { x: L.cx, y: L.cy - (P ? 20 : 0), duration: 2.3, ease: "power3.inOut" }, 11.4);
      tl.to(A.world.scale, { x: P ? 2.6 : 3.1, y: P ? 2.6 : 3.1, duration: 2.3, ease: "power3.inOut" }, 11.4);
      tl.call(F.cue(() => F.caption("Hydroponics.")), null, 11.6);
      cue(F.sfx.whoosh, 11.5);

      /* 14 - the crew line-up: photos slap down onto a table */
      tl.addLabel("crew", 13.9);
      const crew = new PIXI.Container(); root.addChild(crew);
      const table = new PIXI.Sprite(F.tex.sq); table.width = 4000; table.height = 4000; table.position.set(-1500, -1500); table.tint = pal.hatch; crew.addChild(table); table.alpha = 0;
      const paperCloth = F.polyP([40, 40, L.W - 40, 36, L.W - 36, L.H - 40, 36, L.H - 44], pal.fieldInk, { jitter: 3, sub: 4, shadow: 1.6 }); crew.addChild(paperCloth); paperCloth.alpha = 0;
      tl.to(table, { alpha: 1, duration: 0.25, ease: "none" }, 13.9).to(paperCloth, { alpha: 1, duration: 0.01 }, 13.9);
      tl.call(() => F.caption(""), null, 13.9);
      cue(() => { F.sfx.tension(0.35); F.sfx.slap(); }, 13.95);
      const head = P ? ["Four crew.", "One killer."] : ["Four crew. One killer."], hs = P ? 86 : 110;
      const hl = head.map((s, i) => { const c = cutLine(s, hs, (P ? 126 : 100) + i * hs * 0.84, L.W - 80, pal.paper, pal.ink); crew.addChild(c); return c; });
      hl.forEach((c, i) => { wipeIn(tl, c, 14.3 + i * 0.3); });
      const ids = ["dex", "nadia", "june", "rafe"];
      ids.forEach((id, i) => {
        const k = P ? 0.94 : 1.14, px = P ? 150 + (i % 2) * 240 : L.cx + (i - 1.5) * 272, py = P ? 372 + Math.floor(i / 2) * 305 : 385, rot = (i % 2 ? 1 : -1) * F.rand(0.025, 0.06);
        const ph = photo(id, k); ph.c.position.set(px, py); ph.c.rotation = rot; ph.nc.position.set(px + (i % 2 ? 6 : -6), py + 150 * k); ph.nc.rotation = -rot * 0.8; ph.nc.scale.set(k);
        crew.addChild(ph.c, ph.nc); const at = 14.9 + i * 0.55; ph.c.alpha = 0; ph.nc.alpha = 0; ph.c.scale.set(k * 1.9); ph.c.y = py - 90;
        tl.set(ph.c, { alpha: 1 }, at).to(ph.c.scale, { x: k, y: k, duration: 0.16, ease: "power4.in" }, at).to(ph.c, { y: py, duration: 0.16, ease: "power4.in" }, at);
        tl.call(F.cue(() => { F.sfx.slap(); F.shake(7, 0.25); F.fx.puff(px, py + 90 * k, crew); }), null, at + 0.16);
        tl.set(ph.nc, { alpha: 1 }, at + 0.18).from(ph.nc, { x: ph.nc.x + (i % 2 ? 60 : -60), duration: 0.4, ease: "back.out(1.6)" }, at + 0.18);
      });
      tl.addLabel("end", 17.6);
      tl.call(() => { F.$("#cta").hidden = false; F.$("#next").hidden = true; F.settle(true); }, null, 17.7);

      /* controls */
      const labels = ["title", "dark", "push", "crew", "end"];
      const next = () => {
        const t = tl.time(), l = labels.map((n) => tl.labels[n]).find((v) => v > t + 0.2);
        if (l === undefined) return F.scenes.intro.leave();
        tw && tw.kill(); tl.pause(); F.ff = true;
        tw = tl.tweenTo(l, { duration: Math.min(0.75, 0.2 + (l - t) * 0.18), ease: "power2.inOut", onComplete: () => { F.ff = false; tl.play(); } });
      };
      F.input = { down: () => next() };
      F.$("#next").hidden = false; F.$("#skip").hidden = false;
      F.$("#next").onclick = next; F.$("#skip").onclick = () => F.scenes.intro.leave();
      const cta = F.$("#cta"); cta.textContent = "Search Hydroponics →"; cta.onclick = () => F.scenes.intro.leave();
      F.scenes.intro.next = next; F.scenes.intro.tl = tl; F.scenes.intro.labels = labels;
      tl.play(0);
    },
    leave() { if (F.scenes.intro.gone) return; F.scenes.intro.gone = true; F.go("search"); },
    stop() {
      F.scenes.intro.gone = false; F.ff = false; tw && tw.kill(); tl && tl.kill(); extra.forEach((t) => t.kill()); extra = [];
      F.app.ticker.remove(tick); F.sfx.stopVoice(); F.$("#cap").textContent = "";
    },
  };
})();
