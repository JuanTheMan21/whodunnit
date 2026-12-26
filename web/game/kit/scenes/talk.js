/* Talk: one suspect. Medallion on top, then the question card and the voiced answer, the heard statements as small cards,
   the hand of question cards, and the exhibit tray. Confront = pick a heard statement, then tap or drag an exhibit onto it.
   Nothing here depends on what is true: every statement, chip and exhibit looks and sounds the same until a lie is proven. */
(function () {
  const pal = F.pal, I = pal.ink, TYPE = () => F.font.type, CUT = () => F.font.cut;
  let S;

  const sus = () => CASE.SUS[S.who];
  /* a delayed call belongs to the scene that made it: if that scene was left (or is being left) nothing runs */
  const later = (d, fn) => { const sc = S; return gsap.delayedCall(d, () => { if (S === sc && !F.leaving && F.current === F.scenes.talk) fn(); }); };
  const { plan, lift, mkChip, mkHand } = F.talkParts;


  const place = (n, x, y, tl, at, from) => { n.position.set(x, y); F.lay(tl, n, at, from || { x: 0, y: -30, r: -0.1 }, 0.5); };

  const showAnswer = (st, say, v) => {
    const pl = S.pl, old = S.stmt; if (S.ol) { S.ol.destroy(); S.ol = null; } if (S.bio) { S.bio.destroy({ children: true }); S.bio = null; } if (old) { old.destroy({ children: true }); S.stmt = null; }
    const c = F.fitCard(`${sus().name.toUpperCase()} · ${sus().role.toUpperCase()}`, st.line, pl.cw, { size: pl.size, min: 20, maxH: pl.AH, say, top: 32, bottom: 14 });
        c.position.set(pl.cx, pl.aTop + c.h / 2); c.qaBox = "stmt"; c.qaAllow = []; if (!F.game.view().broken[st.key]) { c.qaTell = "talk-answer"; c.qaTellKeep = true; } S.root.addChild(c); S.stmt = c; S.stmtKey = st.key; pl.ay = c.y;
    if (F.game.view().broken[st.key]) addLie(c);
    markStmt();
    return c;
  };
  /* the held answer wears a red outline (a sibling, so the card itself is built exactly like every other) */
  const markStmt = () => { if (S.ol) { S.ol.destroy(); S.ol = null; } const c = S.stmt; if (!c || !S.selS || S.stmtKey !== S.selS) return; const ol = (S.ol = new PIXI.Graphics()); ol.lineStyle(6, pal.red, 1); ol.drawRect(-c.w / 2 + 3, -c.h / 2 + 3, c.w - 6, c.h - 6); ol.position.set(c.x, c.y); ol.qaOver = "hollow selection outline"; ol.qaFade = true; S.root.addChild(ol); };
  const addLie = (c) => { const l = F.lieStamp(22); l.position.set(c.w / 2 - l.bw / 2 - 14, -c.h / 2 + l.th / 2 + 1); c.addChild(l); l.qaFade = true; l.alpha = 1; if (c.labelText) F.fit(c.labelText, c.w - 40 - l.bw - 14); /* a long role never runs under the stamp */ };

  /* every exhibit pulses alike while the scene waits; when it stops they all return to rest together */
  const pulse = (on) => { S.pulse = on; if (!on) S.T.slots.forEach((q) => { if (q.node && !S.drag) q.node.scale.set(q.node.base); }); };
  const prompt = (t) => { S.prompt.text = t; gsap.killTweensOf(S.prompt); gsap.to(S.prompt, { alpha: 0.95, duration: 0.25 }); };
  const refreshChips = () => { markStmt(); S.chips.forEach((c) => { const on = c.key === S.selS; c.sel.visible = on; if (c.by !== undefined) { gsap.to(c, { y: c.by - (on ? 10 : 0), duration: 0.25, ease: "back.out(2)" }); gsap.to(c.scale, { x: on ? 1.06 : 1, y: on ? 1.06 : 1, duration: 0.25, ease: "back.out(2)" }); } if (F.game.view().broken[c.key] && !c.lieMark) { c.qaTell = null; const l = F.lieStamp(15, 14); l.position.set(c.cw / 2 - 20, -c.h / 2 + 16); c.addChild(l); c.lieMark = l; l.qaFade = true; l.alpha = 1; } }); };

  /* the idle line: the guided first move while it runs, else a plain nudge */
  const idle = () => (Object.keys(S.asked).length ? "Tap an answer you think is a lie." : `Play a card to question ${sus().short}.`);

  F.scenes.talk = {
    name: "talk", relayout: true,
    start(root, arg) {
      F.hud({ back: true, board: true, file: true, help: true }); /* first: the column plan keeps clear of the HUD it measures */
      const L = F.L, P = L.portrait; F.seed(5); const who = (arg && arg.who) || CASE.ORDER[0], pl = plan(who);
      S = { who, root, L, pl, busy: false, selS: null, drag: null, chips: [], hand: [], stmt: null, q: null, over: false, asked: {}, pulse: false };
      F.$("#back").onclick = () => F.go("hub");
      F.$("#board").onclick = () => F.go("board", false, { from: "talk", who });
      const bg = new PIXI.Sprite(F.tex.sq); bg.width = 4000; bg.height = 4000; bg.position.set(-1500, -1500); bg.tint = pal.hatch; root.addChild(bg);
      const hatch = new PIXI.Graphics(); hatch.lineStyle(2, 0xffffff, 0.05); for (let i = -L.H; i < L.W + 80; i += 26) { hatch.moveTo(i, 0); hatch.lineTo(i + L.H, L.H); } root.addChild(hatch);
      const cone = new PIXI.Graphics(); cone.beginFill(pal.paper, 0.06); cone.drawPolygon(P ? [200, -20, 340, -20, 640, 760, -100, 760] : [300, -20, 420, -20, 760, 720, -40, 720]); cone.endFill(); cone.qaFade = true; root.addChild(cone);

      const r = pl.r, med = (S.med = new PIXI.Container()); med.position.set(pl.mx, pl.my); root.addChild(med);
      med.qaBox = "med"; med.qaRound = r + 14; med.qaTap = "medallion"; med.qaRect = { x: -r, y: -r, w: 2 * r, h: 2 * r };
      med.addChild(F.ellP(r + 14, r + 14, pal.paper, { shadow: 2, n: 52 })); med.addChild(F.ellP(r, r, F.rigCfg(who).bg, { shadow: 0, n: 52, edge: 0 }));
      const holder = new PIXI.Container(), mk = new PIXI.Graphics(); mk.beginFill(0xffffff); mk.drawCircle(0, 0, r - 2); mk.endFill(); med.addChild(mk); holder.mask = mk;
      const rig = (S.rig = F.makeRig(who)); rig.root.scale.set(r / 128); rig.root.position.set(0, -r * 0.1); holder.addChild(rig.root); med.addChild(holder); rig.idle();
      const cr = (S.cracks = new PIXI.Graphics()); cr.lineStyle(4, I, 0.9, 0.5); cr.alpha = 0; cr.qaFade = true;
      [[-0.3, -0.98, -0.42, -0.78, -0.3, -0.66, -0.46, -0.5, -0.38, -0.36], [0.98, -0.2, 0.8, -0.14, 0.82, 0.02, 0.62, 0.08, 0.66, 0.2], [-0.99, 0.15, -0.8, 0.14, -0.82, 0.3, -0.62, 0.34, -0.6, 0.5], [0.4, 0.9, 0.46, 0.74, 0.34, 0.66, 0.4, 0.52]].forEach((p) => { cr.moveTo(p[0] * r, p[1] * r); for (let i = 2; i < p.length; i += 2) cr.lineTo(p[i] * r, p[i + 1] * r); });
      med.addChild(cr); const ring = new PIXI.Graphics(); ring.lineStyle(4, I, 0.45); ring.drawCircle(0, 0, r - 1); ring.qaFade = true; med.addChild(ring);
      const tl = (S.tl = gsap.timeline());
      F.lay(tl, med, 0.1, { x: -300, y: 30, r: -0.25, ease: "back.out(1.2)" }, 0.9);
      S.strikes = F.ui.strikes(root, F.game.view().strikes, true);

      /* the hand: one card per question, always the same three */
      const gap = 10, hw = (pl.cw - 2 * gap) / 3;
      CASE.CARDS.forEach((cd, i) => { const c = mkHand(cd, hw, pl.handH); root.addChild(c); place(c, pl.cx + (i - 1) * (hw + gap), pl.hTop + c.h / 2, tl, 0.7 + i * 0.1, { x: 0, y: 60, r: 0.08 }); S.hand.push(c); });
      /* heard statements so far (a revisit starts with them already laid down) */
      const v = F.game.view(); S.chipW = hw;
      CASE.CARDS.forEach((cd, i) => { const key = who + "." + cd.id; if (v.heard[key]) { S.asked[cd.id] = true; S.hand[i].tick.visible = true; addChip(F.game.statement(key), false); } });
      const pr = (S.prompt = F.txt("", P ? 17 : 19, pal.paper, { font: TYPE(), weight: "700", ls: 1, wrap: P ? pl.cw : 430, align: "center" })); pr.anchor.set(0.5, 0); pr.position.set(P ? pl.cx : pl.mx, pl.pTop); pr.alpha = 0; pr.qaFade = true; pr.qaBox = "prompt"; root.addChild(pr);

      /* until a question is asked the answer zone holds who this is: their line and their motive (from CASE, verbatim) */
      const sp = CASE.SUS[who], bio = (S.bio = F.stackCard(pl.cw, [{ text: sp.line, size: 22, weight: "700", gap: 12 }, { text: "Motive: " + sp.why, size: 20, weight: "700" }], { label: `${sp.name.toUpperCase()} · ${sp.role.toUpperCase()}`, top: 32, bottom: 16, color: pal.warm, shadow: 1.2 }));
      bio.position.set(pl.cx, pl.qTop + bio.h / 2); bio.qaBox = "bio"; bio.qaAllow = []; root.addChild(bio); F.lay(tl, bio, 0.9, { x: 0, y: 40, r: 0.03 }, 0.5);
      F.tray.build(); F.tray.show(); S.T = F.tray;
      prompt(idle()); this.coach();
      tl.call(() => { pulse(true); }, null, 1.2);
      later(1.4, () => F.settle(true));
      F.ghostTalk && F.ghostTalk.start(S); /* the confront hint (kit/hint_talk.js) */

      S.tick = () => { if (S.T.glowG) S.T.glowG.alpha = S.glow && !S.busy ? 0.7 + 0.3 * Math.sin(performance.now() / 220) : 0; if (S.pulse && !S.busy) { const k = 1 + 0.05 * Math.sin(performance.now() / 180); S.T.slots.forEach((s) => { if (s.node && !S.drag && s !== S.staged) s.node.scale.set(s.node.base * k); }); } }; /* every exhibit pulses alike */
      F.app.ticker.add(S.tick);
      F.input = {
        down: (x, y) => this.down(x, y),
        move: (x, y) => { const d = S.drag; if (!d) return; if (Math.hypot(x - d.sx, y - d.sy) > 12) d.moved = true; if (d.moved) d.node.position.set(x - S.T.root.x, y - S.T.root.y - lift()); },
        up: (x, y) => this.up(x, y),
        cancel: () => this.cancel(),
      };
    },
    inR(n, x, y) { const l = n.toLocal({ x, y }, F.frame), w = n.cw || n.w, h = n.h; return Math.abs(l.x) <= w / 2 && Math.abs(l.y) <= h / 2; },
    down(x, y) {
      if (S.busy || S.over || S.drag) return;
      if (F.guide.hit(x, y)) return;
      if (S.cf && S.cf.on) { if (F.ui.hit(S.cf.go, x, y)) return this.confront(); if (F.ui.hit(S.cf.cancel, x, y)) return this.unstage(true); }
      const s = S.T.slotAt(x, y);
      if (s) { S.drag = { s, sx: x, sy: y, moved: false, node: s.node }; S.T.root.addChild(s.node); gsap.to(s.node.scale, { x: s.node.base * 1.5, y: s.node.base * 1.5, duration: 0.15, ease: "back.out(2)" }); return; }
      const h = S.hand.find((c) => this.inR(c, x, y)); if (h) return this.ask(CASE.CARDS.find((c) => c.id === h.cid));
      const ch = S.chips.find((c) => this.inR(c, x, y)); if (ch) return this.pick(ch.key);
    },
    /* a cancelled gesture (system swipe, notification, pointercancel) sends the exhibit home and never confronts */
    cancel() { const d = S.drag; if (!d) return; S.drag = null; S.T.home(d.node, d.s); },
    up(x, y) {
      const d = S.drag; if (!d) return; S.drag = null; const T = S.T;
      if (S.busy || S.over) return T.home(d.node, d.s);
      if (!d.moved) { gsap.to(d.node.scale, { x: d.node.base, y: d.node.base, duration: 0.15 }); return this.tapEx(d.s); }
      const chip = S.chips.find((c) => this.inR(c, x, y - lift())), med = Math.hypot(x - S.med.x, y - lift() - S.med.y) < S.pl.r + 14;
      if (chip) { this.pick(chip.key, true); this.use(d.s, chip.key); } else if (med && S.selS) this.use(d.s, S.selS); else if (y < F.L.tray.y - 24) { prompt("Drop it on one of their answers."); T.home(d.node, d.s); } else T.home(d.node, d.s);
    },
    ask(card) {
      const key = S.who + "." + card.id, pl = S.pl; S.busy = true; pulse(false); F.settle(false);
      const st = F.game.hear(key); if (!st) { S.busy = false; return; }
      if (S.bio) { S.bio.destroy({ children: true }); S.bio = null; }
      if (S.q) { S.q.destroy({ children: true }); S.q = null; }
      if (S.stmt) { S.stmt.destroy({ children: true }); S.stmt = null; }
      S.selS = null; refreshChips(); prompt("");
      const q = (S.q = F.fitCard("THE QUESTION", card.ask, pl.cw, { size: 24, min: 20, maxH: pl.QH })); q.position.set(pl.cx, pl.qTop + q.h / 2); q.qaBox = "q"; q.qaAllow = []; q.qaTell = "talk-question"; q.qaTellKeep = true; S.root.addChild(q);
      const tl = gsap.timeline(); F.lay(tl, q, 0, { x: 220, y: -160, r: 0.4 }, 0.55); tl.call(F.sfx.slap, null, 0.3);
      tl.call(() => {
        const v = F.sfx.voice(key), a = showAnswer(st, true), say = a.say({ dur: v.dur || 3.2, voiced: v.played, pitch: 0.9,
          onWord: () => gsap.to(S.rig.p, { open: 0.5, duration: 0.07, yoyo: true, repeat: 1, onUpdate: S.rig.draw }),
          done: () => { S.busy = false; pulse(true); this.heard(card, st); } });
        gsap.from(a, { x: pl.cx + 120, y: a.y + 50, rotation: 0.2, duration: 0.55, ease: "back.out(1.5)" }); S.rig.set("guarded", 0.6, "power2.out"); F.sfx.slap(); S.say = say; later(0.5, () => say.tl.play());
      }, null, 0.8);
      S.askTl = tl;
    },
    heard(card, st) {
      const i = CASE.CARDS.indexOf(card); S.asked[card.id] = true; S.hand[i].tick.visible = true;
      if (!S.chips.find((c) => c.key === st.key)) addChip(st, true);
      prompt("Pinned to the board. Tap an answer to confront it."); F.sfx.tension(0.6); this.coach();
      later(0.5, () => F.settle(true));
    },
    pick(key, quiet) {
      if (S.busy) return; const was = S.selS; S.selS = S.selS === key && !quiet ? null : key; if (S.selS !== was) this.unstage(false); refreshChips(); S.glow = !!S.selS;
      if (S.selS) { const st = F.game.statement(key); if (S.stmtKey !== key) { showAnswer(st, false); gsap.from(S.stmt, { y: S.stmt.y + 24, alpha: 0, duration: 0.3, ease: "back.out(1.4)" }); } F.guide.sel = key; } else F.guide.sel = null;
      prompt(S.selS ? "Prove it's a lie: pick an exhibit." : idle()); this.coach(); F.sfx.blip(1.2); F.settle(false); later(0.4, () => !S.busy && F.settle(true));
    },
    /* confront with exhibit slot s; key = the statement (defaults to the held one) */
    use(s, key) {
      key = key || S.selS; const T = S.T, n = s.node;
      if (S.busy || S.over) return T.home(n, s);
      if (!key) { prompt("Tap one of their answers first."); F.sfx.blip(0.7); return T.home(n, s); }
      if (S.stmtKey !== key) { S.selS = key; showAnswer(F.game.statement(key), false); }
      if (S.staged && S.staged !== s) T.home(S.staged.node, S.staged); S.staged = null; F.guide.staged = null; S.glow = false; this.showConfront(false);
      S.busy = true; pulse(false); F.settle(false); T.select(s.id); gsap.to(S.prompt, { alpha: 0, duration: 0.2 }); F.sfx.whoosh();
      const tgt = { x: S.stmt.x - T.root.x, y: S.stmt.y - T.root.y };
      gsap.to(n, { x: tgt.x, y: tgt.y, rotation: 0.3, duration: 0.3, ease: "power3.in" }); gsap.to(n.scale, { x: n.base * 1.9, y: n.base * 1.9, duration: 0.3, ease: "power3.in" });
      later(0.3, () => this.resolve(F.game.confront(key, s.id), n, s));
    },
    /* the tip card for this screen: only where its next step can be done here */
    coach() {
      F.guide.sel = S.selS; const ctx = { scene: "talk", who: S.who }, tight = !F.L.portrait && F.L.tray.y - 6 - (S.pl.hTop + S.pl.handH + 12) < 90;
      /* a short landscape screen has no free band for the card: the tip is the prompt line then (no card, so no dismiss here) */
      if (tight) { F.guide.unmount(); F.guide.root = null; F.guide.ctx = ctx; F.guide.fallback = !!F.guide.text(ctx); if (F.guide.fallback) prompt(F.guide.text(ctx)); return; }
      F.guide.fallback = false; S.pl && !F.L.portrait ? F.guide.mount(S.root, { scene: "talk", who: S.who }, S.pl.hTop + S.pl.handH + 12, false, { x: S.pl.cx, w: S.pl.cw }) : F.guide.mount(S.root, { scene: "talk", who: S.who }, F.L.tray.y - 6, true); },
    /* TAP an exhibit: it moves next to the held statement and the big CONFRONT button appears. Nothing is decided yet. */
    tapEx(s) {
      const T = S.T;
      if (S.busy || S.over) return T.home(s.node, s);
      if (!S.selS) { prompt("Tap one of their answers first."); F.sfx.blip(0.7); return T.home(s.node, s); }
      if (S.staged === s) return this.unstage(true);
      if (S.staged) T.home(S.staged.node, S.staged);
      S.staged = s; F.guide.staged = s.id; S.glow = false; T.select(s.id); S.T.root.addChild(s.node); F.sfx.whoosh();
      const n = s.node;
      n.qaTellGroup = null; gsap.to(n, { x: S.pl.cx - T.root.x, y: S.pl.cTop + S.pl.chipH / 2 - T.root.y, rotation: 0.12, duration: 0.35, ease: "back.out(1.4)" }); gsap.to(n.scale, { x: n.base * 2.1, y: n.base * 2.1, duration: 0.35, ease: "back.out(1.4)" });
      this.showConfront(true); prompt("Press CONFRONT to play it."); this.coach(); later(0.5, () => F.settle(true));
    },
    unstage(say) {
      const s = S.staged; if (!s) return; S.staged = null; F.guide.staged = null; S.T.select(null); S.glow = !!S.selS && !S.busy;
      S.T.home(s.node, s); this.showConfront(false);
      if (say) { prompt(S.selS ? "Prove it's a lie: pick an exhibit." : idle()); this.coach(); later(0.5, () => F.settle(true)); }
    },
    /* the CONFRONT row takes the place of the hand of question cards while an exhibit is held up (both at least 44pt) */
    showConfront(on) {
      if (on && !S.cf) {
        const pl = S.pl, gw = pl.cw - 140, go = F.ui.button("CONFRONT", { w: gw, h: pl.handH, size: 40, color: pal.red, tap: "confront" }), cancel = F.ui.button("Cancel", { w: 126, h: pl.handH, size: 26, color: pal.paper, tap: "cancel" });
        go.children[1].style.fill = pal.paper; go.qaTell = null; go.position.set(pl.cx - pl.cw / 2 + gw / 2, pl.hTop + pl.handH / 2); cancel.position.set(pl.cx + pl.cw / 2 - 63, pl.hTop + pl.handH / 2);
        go.qaAllow = cancel.qaAllow = []; go.qaBox = "confront"; cancel.qaBox = "cancel"; S.root.addChild(go, cancel); S.cf = { go, cancel, on: false };
      }
      if (!S.cf) return;
      S.cf.on = on; S.cf.go.visible = S.cf.cancel.visible = on; S.hand.forEach((h) => { h.visible = !on; }); S.chips.forEach((c) => { c.visible = !on; }); /* the held answer is the big card above: the exhibit takes the chip row */
      if (on) { gsap.fromTo(S.cf.go.scale, { x: 0.9, y: 0.9 }, { x: 1, y: 1, duration: 0.3, ease: "back.out(2)" }); gsap.fromTo(S.cf.cancel.scale, { x: 0.9, y: 0.9 }, { x: 1, y: 1, duration: 0.3, ease: "back.out(2)" }); }
    },
    confront() { const s = S.staged; if (s && !S.busy) { F.sfx.slap(); this.use(s, S.selS); } },
    resolve(out, n, s) {
      const T = S.T, rig = S.rig, pl = S.pl; T.select(null);
      if (out.kind === "proven") {
        S.selS = null; markStmt(); F.guide.sel = null; F.guide.tick(); S.usedEx = s.id;
        pl.uy = pl.qTop + S.stmt.h * 0.4; pl.ry = pl.qTop + S.stmt.h * 0.8 + 10;
        return F.objection(S, out, n, s, () => this.proven(out));
      }
      T.home(n, s, 0.5);
      if (out.kind === "miss") {
        F.sfx.clang(); F.hitstop(70); F.shake(8, 0.3); S.strikes.set(F.game.view().strikes, true);
        gsap.fromTo(S.stmt, { x: pl.cx - 16 }, { x: pl.cx, duration: 0.6, ease: "elastic.out(1.2,.25)" });
        rig.set("smug", 0.4); gsap.fromTo(S.med, { rotation: -0.03 }, { rotation: 0, duration: 0.7, ease: "elastic.out(1,.3)" });
        S.selS = null; refreshChips();
        if (out.lost) { S.over = true; prompt("Three strikes. The case is closed on you."); return later(1.6, () => F.go("verdict")); }
        prompt(`Not that. A strike: ${out.left} left. ${sus().short} smirks.`);
      } else prompt(out.kind === "early" ? out.hint : out.kind === "again" ? "You already broke that one. No strike." : "Nothing happened. Pick one of their answers first.");
      S.busy = false; pulse(true); later(1.0, () => F.settle(true));
    },
    proven(out) {
      if (S.proving) return; S.proving = true;
      if (S.ov) { S.ov.destroy({ children: true }); S.ov = null; S.rc = null; }
      F.sfx.sting(); F.fx.sparkle(F.L.cx, F.L.cy, 30); F.fx.confetti(F.L.cx, F.L.cy - 120, 60, F.fxLayer, 0.8);
      F.ui.modal({ band: "PROVEN", tag: "PROVEN card on a scrim", locked: true, noSettle: true,
        parts: [{ text: out.head, size: 46, font: CUT(), weight: "900", align: "center", lh: 48, gap: 14 }, { text: out.sub, size: 22, weight: "700", align: "center" }],
        buttons: [{ label: "Pin it to the board", tap: "keep going" }],
        onclose: () => { if (S.ov) { S.ov.destroy({ children: true }); S.ov = null; } if (S.rc) S.rc = null; S.rig.set("guarded", 0.5); S.rig.sweatDrip(false); gsap.to(S.cracks, { alpha: 0, duration: 0.3 }); this.after(); } });
    },
    after() {
      S.proving = false;
      const st = F.game.statement(S.stmtKey); showAnswer(st, false); if (S.q) { S.q.destroy({ children: true }); S.q = null; }
      refreshChips(); S.busy = false; pulse(true); F.tray.mark(S.usedEx); S.usedEx = null; prompt(F.allBroken() ? "That's every lie broken. Open the Board to make your accusation." : "Pinned to the board. Question them more, or go back."); F.boardReady(); this.coach(); F.settle(true);
    },
    stop() {
      F.ghostTalk && F.ghostTalk.stop(); F.app.ticker.remove(S.tick); S.rig && S.rig.kill(); S.tl && S.tl.kill(); S.askTl && S.askTl.kill(); S.say && S.say.tl.kill(); S.objTl && S.objTl.kill(); S.ov && S.ov.destroy({ children: true }); F.guide.unmount(); F.guide.root = null; S.drag = null;
      F.sfx.stopVoice(); gsap.killTweensOf(F.uiLayer); S.rig && gsap.killTweensOf(S.med);
    },
    qaTarget: (k) => {
      const [n, a] = k.split(":");
      if (n === "tray") { const s = F.tray.slots.find((q) => q.id === a); return s && { x: s.x, y: s.y }; }
      if (n === "chip") { const c = S.chips.find((q) => q.key === a); return c && { x: c.x, y: c.y }; }
      if (n === "card") { const c = S.hand.find((q) => q.cid === a); return c && { x: c.x, y: c.y }; }
      if (n === "med") return { x: S.med.x, y: S.med.y };
      if (n === "confront" || n === "cancel") { const b = S.cf && S.cf[n === "confront" ? "go" : "cancel"]; return b && S.cf.on && { x: b.x, y: b.y }; }
    },
    dbg: () => S && ({ busy: S.busy, over: S.over, who: S.who, sel: S.selS, strikes: F.game.view().strikes, asked: Object.keys(S.asked), prompt: S.prompt.text }),
    qaState: () => S && ({ busy: S.busy, selS: S.selS, staged: S.staged && S.staged.id, confront: S.cf && S.cf.on ? { w: S.cf.go.bw * F.scale, h: S.cf.go.bh * F.scale } : null, cancel: S.cf && S.cf.on ? { w: S.cf.cancel.bw * F.scale, h: S.cf.cancel.bh * F.scale } : null, coach: !!F.guide.node, chips: S.chips.map((c) => c.key), modal: !!S.modal }),
    qaDo: { ask: (id) => F.scenes.talk.ask(CASE.CARDS.find((c) => c.id === id)), pick: (k) => F.scenes.talk.pick(k), use: (id, key) => F.scenes.talk.use(F.tray.slotOf(id), key), stage: (id) => F.scenes.talk.tapEx(F.tray.slotOf(id)), confront: () => F.scenes.talk.confront() },
  };

  function addChip(st, anim) {
    const pl = S.pl, gap = 10, w = S.chipW, i = S.chips.length, c = mkChip(st, w, pl.chipH); S.root.addChild(c);
    const x = pl.cx + (CASE.CARDS.findIndex((q) => q.id === st.card) - 1) * (w + gap), y = pl.cTop + c.h / 2; c.position.set(x, y); c.by = y;
    if (anim) F.lay(gsap.timeline(), c, 0, { x: 0, y: -60, r: 0.1 }, 0.5); S.chips.push(c); void i; refreshChips();
  }
})();
