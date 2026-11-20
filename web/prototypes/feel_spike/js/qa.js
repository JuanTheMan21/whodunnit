/* QA hooks for the harness in web/prototypes/qa. The runner drives the flow with window.__qa.step(name, ...args), aims real
   taps with window.__qa.target("scene.key"), and injects audit.js (which adds __qa.audit and __qa.snapshot).
   Scenes declare "settled" with F.settle(true) (window.__qa_settled) once their intro tweens end and they wait for input. */
(function () {
  const Q = (window.__qa = window.__qa || {});
  const board = () => F.scenes.board.qa;
  const steps = {
    "intro.end": () => { const s = F.scenes.intro; F.ff = true; s.tl.pause(); s.tl.progress(1, false); F.ff = false; }, /* cues stay quiet while fast-forwarding */
    "intro.skip": () => F.scenes.intro.leave(),
    "search.find": (id) => F.scenes.search.qaFind(id),
    "talk.use": (id) => F.scenes.talk.use(F.tray.slots.find((q) => q.id === id)),
    "scene.go": (n) => F.go(n),
    "board.open": () => F.go("board"),
    /* jump straight to the board with the spike's end state (Dex questioned and broken, both exhibits found) */
    "board.seed": () => { F.state.heard["dex.where"] = true; F.state.broken["dex.where"] = "meter"; F.tray.got = { METER: null, DOCK: null }; F.go("board"); },
    "board.chooser": (i) => board().openChooser(i),
    "board.pick": (i, k) => board().pick(i, k),
    "board.accuse": () => board().accuse(),
    "board.hold": () => { window.__qa_hold = true; },
    "board.resume": () => { window.__qa_hold = false; board().resume(); },
    "board.pan": (dx, dy) => { board().pan(dx, dy); F.settle(true); },
    "gl.lose": () => { const gl = F.app.renderer.gl, e = gl.getExtension("WEBGL_lose_context"); e && e.loseContext(); },
    "gl.restore": () => { const gl = F.app.renderer.gl, e = gl.getExtension("WEBGL_lose_context"); e && e.restoreContext(); },
  };
  Q.step = (name, ...args) => {
    if (!steps[name]) throw new Error("unknown qa step: " + name);
    Q.snapshot && Q.snapshot(); F.settle(false); return steps[name](...args);
  };
  Q.steps = Object.keys(steps);
  /* client-px position of a scene target, e.g. "board.slot:0", "talk.tray:METER", "search.find:METER" */
  Q.target = (name) => {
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
