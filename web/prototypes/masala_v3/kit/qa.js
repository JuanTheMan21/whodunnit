/* QA hooks for the harness in web/prototypes/qa. The runner drives the flow with window.__qa.step(name, ...args), aims real
   taps with window.__qa.target("scene.key"), and injects audit.js (which adds __qa.audit and __qa.snapshot).
   Scenes declare "settled" with F.settle(true) (window.__qa_settled) once their intro tweens end and they wait for input. */
(function () {
  if (!F.QA) return; /* hooks exist only under ?qa */
  const Q = (window.__qa = window.__qa || {});
  const board = () => F.scenes.board.qa, talk = () => F.scenes.talk.qaDo;
  const steps = {
    "intro.end": () => F.scenes.intro.goEnd(), /* the last chapter, settled; cues stay quiet */
    "intro.next": () => F.scenes.intro.next(), "intro.back": () => F.scenes.intro.back(),
    "intro.skip": () => F.scenes.intro.leave(),
    "intro.seek": (t) => { const s = F.scenes.intro; F.ff = true; s.tl.pause(); s.tl.time(t, false); F.ff = false; F.settle(true); },
    "search.find": (id) => F.scenes.search.qaFind(id),
    "talk.ask": (c) => talk().ask(c), "talk.stage": (id) => talk().stage(id), "talk.confront": () => talk().confront(), "talk.pick": (k) => talk().pick(k), "talk.use": (id, k) => talk().use(id, k),
    "scene.go": (n, a) => F.go(n, false, a),
    "board.open": () => F.go("board"),
    "board.chooser": (i) => board().openChooser(i),
    "board.pick": (i, k) => board().pick(i, k),
    "board.accuse": () => board().accuse(),
    "board.reveal": (id) => board().reveal(id), "board.pan": (dx, dy) => { board().pan(dx, dy); F.settle(true); },
    "help.open": () => F.help(),
    "casefile.open": () => F.caseFile.open(), "casefile.close": () => F.caseFile.cleanup(), "casefile.scrollTo": (id) => F.caseFile.qaScrollTo(id), "casefile.scroll": (v) => F.caseFile.qaScroll(v),
    "gl.lose": () => { const gl = F.app.renderer.gl, e = gl.getExtension("WEBGL_lose_context"); e && e.loseContext(); },
    "gl.restore": () => { const gl = F.app.renderer.gl, e = gl.getExtension("WEBGL_lose_context"); e && e.restoreContext(); },
    "game.fresh": () => { F.newGame(); },
  };
  Q.step = (name, ...args) => {
    if (!steps[name]) throw new Error("unknown qa step: " + name);
    Q.snapshot && Q.snapshot(); F.settle(false); return steps[name](...args);
  };
  Q.steps = Object.keys(steps);
  Q.view = () => F.game.view();
  Q.caseFile = () => F.caseFile.qaState();
  Q.intro = () => F.scenes.intro.qaState();
  Q.state = () => { const s = F.current; return s && s.qaState ? s.qaState() : null; };
  Q.voices = () => F.sfx.active();
  Q.mem = () => F.mem();
  Q.guide = () => ({ on: F.guide.on, node: !!F.guide.node || !!F.guide.fallback, step: F.guide.step() });
  Q.guideWhere = () => ({ scene: F.current && F.current.name, node: !!F.guide.node || !!F.guide.fallback, has: F.guide.ctx ? F.guide.text(F.guide.ctx) : null });
  Q.confront = () => { const c = F.current; return c && c.name === "board" ? c.qa.confront() : c && c.qaState ? { go: c.qaState().confront, cancel: c.qaState().cancel } : null; };
  Q.strings = () => F.scenes.board.qa.strings();
  /* client-px position of a scene target, e.g. "board.slot:0", "talk.tray:SAFFRON", "search.find:SAFFRON" */
  Q.target = (name) => {
    if (name.startsWith("modal.")) { const m = F.current && F.current.modal, b = m && m.buttons.find((n) => n.def.tap === name.slice(6) || n.def.label === name.slice(6)); if (!b) return null; const p = b.getGlobalPosition(); return { x: p.x + F.app.view.getBoundingClientRect().left, y: p.y + F.app.view.getBoundingClientRect().top, fy: 0 }; }
    if (name === "guide.dismiss") { const b = F.guide.node && F.guide.node.x2; if (!b) return null; const p = b.getGlobalPosition(), r = F.app.view.getBoundingClientRect(); return { x: p.x + r.left, y: p.y + r.top, fy: 0, w: b.bw * F.scale, h: b.bh * F.scale }; }
    if (name.startsWith("casefile.")) return F.caseFile.qaTarget(name.slice(9));
    const i = name.indexOf("."), sc = F.scenes[name.slice(0, i)], t = sc && sc.qaTarget && sc.qaTarget(name.slice(i + 1)); if (!t) return null;
    const c = F.toClient(t.x, t.y); return { x: c.x, y: c.y, fy: t.fy !== undefined ? F.toClient(t.x, t.fy).y : c.y };
  };
  /* touch-typed pointer drag in client px (real PointerEvents, pointerType "touch") */
  Q.drag = async (x0, y0, x1, y1, n = 12) => {
    const ev = (type, x, y, tgt) => tgt.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: "touch", isPrimary: true, clientX: x, clientY: y, bubbles: true, cancelable: true }));
    const raf = () => new Promise((r) => requestAnimationFrame(r)); ev("pointerdown", x0, y0, F.app.view); await raf();
    for (let i = 1; i <= n; i++) { ev("pointermove", x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, window); await raf(); }
    ev("pointerup", x1, y1, window);
  };
  Q.fps = (ms = 2000) => new Promise((res) => { let n = 0; const t0 = performance.now(), f = () => { n++; }; F.app.ticker.add(f); setTimeout(() => { F.app.ticker.remove(f); res(n / ((performance.now() - t0) / 1000)); }, ms); });
})();
