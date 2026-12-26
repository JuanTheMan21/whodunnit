/* Confront hint: players do not realise an exhibit goes against a statement. On the board, with nothing selected, a translucent copy of an
   exhibit card glides from the shelf to the middle of the statements, bobs once and fades, with one line of words. It plays on the first visit
   and again after 8 s of idle, and stops for good after the first CONFRONT (a strike or a proof). It never names an answer: the exhibit is
   random from those not yet used and not the guide's, the aim is the centre of the statements (never a row), and nothing is highlighted.
   Reduced motion: the words only. A phone's shelf may be below the fold: the copy then rises from the bottom edge. Under ?qa it stays off unless the URL also has "ghost". */
(function () {
  const G = (F.ghost = {}), IDLE = 8000;
  let B, call, tl, node, card, t0, last, playedAt, onPtr, game, plays = 0;
  const words = "Tap a statement, then tap the exhibit that proves it false, then CONFRONT.";
  const over = () => F.game.view().strikes > 0 || F.game.view().proofs.length > 0; /* the first CONFRONT has happened */
  const pos = (n) => ({ x: B.world.x + n.x * B.k, y: B.world.y + n.y * B.k });
  const visible = (p) => p.x > B.view.x && p.x < B.view.x + B.view.w && p.y > B.view.y + 24 && p.y < B.strip.top - 24;
  const ready = () => B && !tl && !B.end && !B.zoom && !B.choose && !B.sel && !B.stage && !over();

  const clear = () => { tl && tl.kill(); tl = null; [node, card].forEach((n) => n && !n.destroyed && n.destroy({ children: true })); node = card = null; playedAt = performance.now(); };
  const play = () => {
    const v = F.game.view(), src = new Set(v.proofs.map((p) => CASE.PROVEN[p].facts[0].src));
    const exs = B.items.filter((i) => i.id.startsWith("ex:") && i.id.slice(3) !== STAGE.guide.e && !src.has(i.id.slice(3)));
    const sts = B.items.filter((i) => !i.id.startsWith("ex:") && !v.broken[i.id] && visible(pos(i.node)));
    if (!exs.length || !sts.length) return false;
    plays++;
    const L = F.L, ex = exs[Math.floor(Math.random() * exs.length)], a = pos(ex.node); if (!visible(a)) { a.x = Math.max(B.view.x + 60, Math.min(B.view.x + B.view.w - 60, a.x)); a.y = B.view.y + B.view.h; } /* a shelf scrolled out of view: the copy rises from its edge */
    const ty = Math.min(a.y - 70, sts.reduce((s, i) => s + pos(i.node).y, 0) / sts.length), tx = L.cx;
    const bh = Math.max(64, F.minTap()), W = Math.min(L.W - 36, 500);
    card = F.stackCard(W, [{ text: words, size: 20, weight: "800", align: "center" }], { top: 12, bottom: 12, pad: 14, minH: bh, shadow: 1.2, color: F.pal.warm });
    card.position.set(L.cx, B.view.y + B.view.h - card.h / 2 - 6); card.qaOver = "hint banner floating over the board"; card.qaFade = true; B.root.addChild(card);
    tl = gsap.timeline({ onComplete: clear });
    tl.from(card, { alpha: 0, duration: 0.3 }, 0);
    if (F.reduced()) { tl.to({}, { duration: 4 }, 0); return true; }
    node = F.boardArt.exhibit(ex.id.slice(3)); node.scale.set(B.k); node.position.set(a.x, a.y); node.alpha = 0; node.rotation = ex.node.rotation;
    node.qaFade = true; node.qaOver = "ghost hint: a translucent copy of an exhibit card"; B.root.addChild(node);
    tl.to(node, { alpha: 0.6, duration: 0.25 }, 0).to(node, { x: tx, y: ty, rotation: -0.05, duration: 1.0, ease: "power2.inOut" }, 0.25)
      .to(node, { y: ty - 14, duration: 0.22, yoyo: true, repeat: 1, ease: "sine.inOut" }).to(node, { alpha: 0, duration: 0.4 }, "+=0.3").to({}, { duration: 1.6 });
    return true;
  };
  const loop = () => {
    call = gsap.delayedCall(1, loop); const now = performance.now();
    if (!ready()) return;
    if (plays === 0 ? now - t0 > ((B.settleAt || 1.8) + 0.8) * 1000 : now - last > IDLE && now - playedAt > IDLE) play();
  };
  G.start = (b) => {
    G.stop(); if (F.QA && !/ghost/.test(location.search)) return;
    if (F.game !== game) { game = F.game; plays = 0; } B = b; t0 = last = playedAt = performance.now();
    onPtr = () => { last = performance.now(); if (tl) clear(); }; window.addEventListener("pointerdown", onPtr, true);
    if (!over()) call = gsap.delayedCall(1, loop);
  };
  G.stop = () => { call && call.kill(); call = null; clear(); onPtr && window.removeEventListener("pointerdown", onPtr, true); onPtr = null; B = null; };
  G.qa = () => ({ playing: !!tl, over: over(), node: !!node, card: !!card, plays });
})();
