/* Result: the share card. A spoiler-free grid per slot (right or wrong, never which option), the strikes used, a copyable
   share text, the countdown to the next daily case (local midnight), and Replay. The victim's portrait appears here. */
(function () {
  const pal = F.pal, I = () => pal.ink, TYPE = () => F.font.type;
  let S;

  /* "Whodunit #id", one square per slot, strikes used. Spoiler free: it says how many were right, never what the answers were. */
  const shareText = (res) => `Whodunit #${CASE.id}\n${res.marks.map((m) => (res.struck ? "⬛" : m ? "🟩" : "🟥")).join("")}\nStrikes ${res.strikes}/${res.max}`;
  const countdown = () => {
    const n = new Date(), t = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1), s = Math.max(0, Math.floor((t - n) / 1000));
    return `Next case in ${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}`;
  };

  F.scenes.result = {
    name: "result",
    start(root) {
      const L = F.L, P = L.portrait, res = F.game.view().result; F.seed(51); S = { root, res, tl: gsap.timeline() };
      F.hud({ help: true });
      const bg = new PIXI.Sprite(F.tex.sq); bg.width = 4000; bg.height = 4000; bg.position.set(-1500, -1500); bg.tint = pal.hatch; root.addChild(bg);
      const w = P ? 470 : 860, h = P ? 760 : 560, card = F.rectP(w, h, pal.paper, { jitter: 2, sub: 4, shadow: 2 }), g = new PIXI.Container(); g.position.set(L.cx, P ? 130 + h / 2 : L.cy + 10); g.rotation = -0.01; root.addChild(g); g.addChild(card);
      g.isCard = true; g.qaBody = card.body; /* the share card holds its own content */
      const head = res.solved ? "SOLVED" : res.struck ? "CASE CLOSED" : "NOT SOLVED", hc = res.solved ? pal.field2 : pal.red;
      const kick = F.txt(`WHODUNIT  #${CASE.id}`, 18, I(), { font: TYPE(), weight: "700", ls: 3 }); kick.anchor.set(0.5); kick.alpha = 0.75; kick.qaFade = true; kick.qaBox = "kick"; g.addChild(kick);
      const title = F.txt(CASE.title.toUpperCase(), 26, I(), { ls: 1 }); title.anchor.set(0.5); F.fit(title, w - 50); g.addChild(title);
      const pol = F.polaroid("victim"); pol.scale.set(P ? 0.82 : 1.2); pol.qaBox = "pol"; pol.rotation = P ? 0.04 : -0.05; g.addChild(pol); pol.rig.idle(); S.pol = pol;
      const ht = F.txt(head, P ? 78 : 96, hc, { ls: 2 }); ht.anchor.set(0.5); F.fit(ht, P ? 250 : w - 60); ht.qaBox = "head"; g.addChild(ht);
      const grid = new PIXI.Container(); grid.qaBox = "grid"; res.marks.forEach((m0, i) => { const m = !res.struck && m0, sq = F.rectP(54, 54, res.struck ? pal.night2 : m ? pal.field2 : pal.red, { jitter: 1, sub: 1, shadow: 0.8 }); sq.position.set((i - 1.5) * 84, 0); grid.addChild(sq);
        const t = F.txt(STAGE.slots[i].toUpperCase(), 14, I(), { font: TYPE(), weight: "700", wrap: 78, align: "center" }); t.anchor.set(0.5, 0); t.position.set((i - 1.5) * 84, 34); t.alpha = 0.8; t.qaFade = true; grid.addChild(t);
        const mk = new PIXI.Graphics(); mk.lineStyle(6, pal.paper, 1, 0.5); if (m) { mk.moveTo(-11, 0); mk.lineTo(-3, 9); mk.lineTo(12, -10); } else { mk.moveTo(-10, -10); mk.lineTo(10, 10); mk.moveTo(10, -10); mk.lineTo(-10, 10); } mk.position.set((i - 1.5) * 84, 0); if (!res.struck) grid.addChild(mk); });
      g.addChild(grid);
      const stk = new PIXI.Container(); stk.qaBox = "strikes"; for (let i = 0; i < res.max; i++) { const d = F.ellP(12, 12, i < res.strikes ? pal.red : pal.paper, { shadow: 0.5 }); d.position.set((i - (res.max - 1) / 2) * 34, 0); stk.addChild(d); const rg = new PIXI.Graphics(); rg.lineStyle(3, I(), 0.7); rg.drawCircle((i - (res.max - 1) / 2) * 34, 0, 12); stk.addChild(rg); }
      const sl = F.txt(`STRIKES ${res.strikes} / ${res.max}`, 16, I(), { font: TYPE(), weight: "700", ls: 2 }); sl.anchor.set(0.5, 0); sl.position.set(0, 24); sl.qaFade = true; stk.addChild(sl); g.addChild(stk);
      const cd = F.txt(countdown(), 20, I(), { font: TYPE(), weight: "700", ls: 1 }); cd.anchor.set(0.5); cd.qaBox = "cd"; cd.qaFade = true; g.addChild(cd); S.cd = cd; S.tick = setInterval(() => { cd.text = countdown(); }, 15000);
      const b1 = F.ui.button("Copy share text", { w: P ? 400 : 196, h: 60, size: 28, color: pal.paper, tap: "copy share text" }), b2 = F.ui.button("Replay", { w: P ? 400 : 196, h: 60, size: 32, tap: "replay" }); b1.qaBox = "b1"; b2.qaBox = "b2"; g.addChild(b1, b2); S.b1 = b1; S.b2 = b2;
      const fb = F.txt("", 16, I(), { font: TYPE(), weight: "700", ls: 1 }); fb.anchor.set(0.5); fb.qaBox = "fb"; fb.qaFade = true; g.addChild(fb); S.fb = fb; fb.qaAllow = ["b1", "b2"];
      kick.position.set(0, -h / 2 + 30); title.position.set(0, -h / 2 + 62);
      if (P) { pol.position.set(-120, -h / 2 + 190); ht.position.set(104, -h / 2 + 170); grid.position.set(0, -40); stk.position.set(0, 40); cd.position.set(0, 112); b1.position.set(0, h / 2 - 170); fb.position.set(0, h / 2 - 124); b2.position.set(0, h / 2 - 78); }
      else { pol.position.set(-250, 10); ht.position.set(130, -145); grid.position.set(130, -55); stk.position.set(130, 25); cd.position.set(130, 80); fb.position.set(130, 112); b1.position.set(26, 190); b2.position.set(234, 190); }
      g.alpha = 0; g.scale.set(0.8); S.tl.to(g, { alpha: 1, duration: 0.01 }).to(g.scale, { x: 1, y: 1, duration: 0.5, ease: "back.out(1.6)" }, 0); F.sfx.sting(); F.fx.confetti(L.cx, L.cy - 100, res.solved ? 80 : 20, F.fxLayer, 1);
      gsap.delayedCall(0.9, () => F.settle(true));
      /* a note for the winner (STAGE.note, data only): a paper card that slides in after the verdict. Never shown on a loss, and a case without a note has none. */
      if (res.solved && STAGE.note) S.note = gsap.delayedCall(1.8, () => F.ui.modal({ band: STAGE.note.band || "A NOTE", tag: "note card on a scrim", parts: [{ text: STAGE.note.text, size: 30, font: F.font.cut, weight: "900", align: "center" }], buttons: [{ label: "Keep it", tap: "keep note" }] }));
      F.input = { down: (x, y) => {
        if (F.ui.hit(b1, x, y)) { F.sfx.slap(); this.copy(); } else if (F.ui.hit(b2, x, y)) { F.sfx.slap(); this.replay(); }
      }, move: () => {}, up: () => {} };
      S.g = g;
    },
    copy() {
      const t = shareText(S.res), ok = (m) => { S.fb.text = m; gsap.fromTo(S.fb, { alpha: 0 }, { alpha: 0.9, duration: 0.25 }); };
      const done = (m) => { ok(m); gsap.delayedCall(0.5, () => F.settle(true)); };
      try { navigator.clipboard.writeText(t).then(() => done("Copied to the clipboard."), () => done("Copy failed. Select the result and copy it.")); } catch (e) { done("Copy failed. Select the result and copy it."); }
    },
    replay() { F.sfx.bed(false); F.newGame(); F.go("hub"); },
    stop() { S.note && S.note.kill(); clearInterval(S.tick); S.pol && S.pol.rig.kill(); F.sfx.stopVoice(); },
    qaTarget: (k) => { const b = k === "copy" ? S.b1 : S.b2, p = F.frame.toLocal(b.getGlobalPosition()); return { x: p.x, y: p.y }; },
    qaState: () => S && ({ share: shareText(S.res), countdown: S.cd.text, solved: S.res.solved }),
  };
})();
