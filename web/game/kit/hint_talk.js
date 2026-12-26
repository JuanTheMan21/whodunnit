/* Confront hint on the interrogation screen, where confronting actually happens. As soon as there is a heard answer
   and an exhibit in the tray (and nothing is held), a translucent copy of an exhibit lifts out of the tray, glides up
   to the row of answers, bobs twice and drifts home, with one line of words. It repeats after 6 s of idle and stops
   for good after the first CONFRONT. It never names an answer: the exhibit is random (the guide's only if it is the
   only one), the aim is the middle of the answers row, nothing is highlighted. Reduced motion: the words only.
   Off under ?qa unless the URL has "ghost", so the audit flows are unchanged. */
(function () {
  const G = (F.ghostTalk = {}), IDLE = 6000;
  let S, call, tl, node, tag, tagT, last = 0, plays = 0;
  const TAG_S = 9; /* the words stay up this long, even if the player taps */
  const WORDS = "Tap an answer, then the exhibit that proves it false, then CONFRONT.";
  const over = () => F.game.view().strikes > 0 || F.game.view().proofs.length > 0;
  const ready = () => S && !tl && !S.busy && !S.over && !S.selS && !S.staged && !S.drag && !S.proving && S.chips.length > 0 && F.tray.slots.some((s) => s.node) && !over();
  const clear = () => { tl && tl.kill(); tl = null; node && !node.destroyed && node.destroy({ children: true }); node = null; last = performance.now(); };
  const dropTag = () => { tagT && tagT.kill(); tagT = null; tag && !tag.destroyed && (gsap.killTweensOf(tag), tag.destroy({ children: true })); tag = null; };

  const play = () => {
    const filled = F.tray.slots.filter((s) => s.node), pool = filled.filter((s) => s.id !== STAGE.guide.e);
    const from = (pool.length ? pool : filled)[Math.floor(Math.random() * (pool.length || filled.length))];
    const pl = S.pl, tx = pl.cx, ty = pl.cTop - 26, L = F.L; plays++; dropTag();
    tag = F.stackCard(Math.min(L.W - 36, 470), [{ text: WORDS, size: 19, weight: "800", align: "center" }], { top: 10, bottom: 10, pad: 12, minH: 52, shadow: 1, color: F.pal.warm });
    tag.position.set(L.cx, F.L.tray.y - tag.h / 2 - 10); tag.qaFade = true; F.uiLayer.addChild(tag);
    gsap.from(tag, { alpha: 0, y: tag.y + 12, duration: 0.3 }); const tg = tag; tagT = gsap.delayedCall(TAG_S, () => gsap.to(tg, { alpha: 0, duration: 0.5, onComplete: () => tg === tag && dropTag() }));
    tl = gsap.timeline({ onComplete: clear });
    if (F.reduced()) { tl.to({}, { duration: 4.5 }); return; }
    node = F.items.make(from.id); const k = F.items.fit(node, F.L.tray.pitch - 18);
    node.position.set(from.x, from.y); node.alpha = 0; node.qaFade = true; F.uiLayer.addChild(node);
    tl.to(node, { alpha: 0.7, duration: 0.25 }, 0.1)
      .to(node.scale, { x: k * 1.6, y: k * 1.6, duration: 1.0, ease: "power2.inOut" }, 0.3)
      .to(node, { x: tx, y: ty, rotation: 0.1, duration: 1.0, ease: "power2.inOut" }, 0.3)
      .to(node, { y: ty + 16, duration: 0.24, yoyo: true, repeat: 3, ease: "sine.inOut" })
      .to(node, { x: from.x, y: from.y, alpha: 0, rotation: 0, duration: 0.7, ease: "power2.in" }, "+=0.2")
      .to(node.scale, { x: k, y: k, duration: 0.7 }, "<");
  };
  const loop = () => {
    call = gsap.delayedCall(0.5, loop);
    if (tag && (over() || (S && S.proving))) dropTag();
    if (!ready()) return;
    if (plays === 0 || (!tag && performance.now() - last > IDLE)) play();
  };
  const onPtr = () => { last = performance.now(); if (tl) clear(); };
  G.start = (scene) => {
    G.stop(); if (F.QA && !/ghost/.test(location.search)) return;
    S = scene; last = performance.now(); window.addEventListener("pointerdown", onPtr, true);
    call = gsap.delayedCall(0.8, loop);
  };
  G.stop = () => { call && call.kill(); call = null; clear(); dropTag(); window.removeEventListener("pointerdown", onPtr, true); S = null; };
  G.qa = () => ({ playing: !!tl, plays, over: over() });
})();
