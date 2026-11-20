/* Core: namespace, palette, layout frame, camera, game-juice primitives, scene switching. */
window.F = window.F || {};
(function () {
  const rmq = matchMedia("(prefers-reduced-motion: reduce)");
  F.pal = {
    field: 0x86b5a6, field2: 0x6a9a8b, fieldInk: 0x17302b, night: 0x0d1c22, night2: 0x16303a,
    ink: 0x101417, paper: 0xf4f1e8, lamp: 0xee7b2f, hatch: 0x1d3a46, warm: 0xf6e3a8,
    dex: 0xd1a24a, nadia: 0x9bc28a, june: 0xe3d6c0, rafe: 0x7d95c4,
  };
  F.reduced = () => rmq.matches;
  F.snd = false;
  F.ff = false; /* true while the intro timeline fast-forwards, so cues stay quiet */
  F.cue = (fn) => () => { if (!F.ff) fn(); };
  F.rand = (a, b) => a + Math.random() * (b - a);
  F.lerpColor = (a, b, t) => {
    const ar = a >> 16, ag = (a >> 8) & 255, ab = a & 255, br = b >> 16, bg = (b >> 8) & 255, bb = b & 255;
    return ((ar + (br - ar) * t) << 16) | ((ag + (bg - ag) * t) << 8) | (ab + (bb - ab) * t) | 0;
  };
  F.$ = (s) => document.querySelector(s);

  /* Design frame: portrait 540x960 or landscape 1280x720, scaled to fit the viewport. */
  /* Stage size: 100dvh on iOS (the URL bar moves), falling back to innerHeight. */
  F.vp = () => { const s = F.$("#stage"); return { w: (s && s.clientWidth) || innerWidth, h: (s && s.clientHeight) || innerHeight }; };
  F.layout = () => {
    const { w, h } = F.vp(), portrait = w < h * 0.95;
    F.L = portrait ? { W: 540, H: 960, portrait } : { W: 1280, H: 720, portrait };
    F.L.cx = F.L.W / 2; F.L.cy = F.L.H / 2;
    F.L.tray = portrait ? { x: 60, y: 846, w: 420, h: 96 } : { x: 430, y: 602, w: 420, h: 96 }; F.L.tray.y0 = F.L.tray.y;
    return F.L;
  };

  F.fitFrame = () => {
    const { w, h } = F.vp(), { W, H } = F.L;
    F.app.renderer.resize(w, h);
    F.scale = Math.min(w / W, h / H);
    F.frame.scale.set(F.scale);
    F.frame.position.set((w - W * F.scale) / 2, (h - H * F.scale) / 2);
    F.cam.pivot.set(w / 2, h / 2); F.cam.position.set(w / 2, h / 2);
    /* keep the tray clear of the home indicator */
    const t = F.L.tray; t.y0 = t.y0 || t.y; t.y = Math.min(t.y0, H - F.insets().b - t.h - 8);
  };
  F.toDesign = (cx, cy) => {
    const r = F.app.view.getBoundingClientRect();
    return { x: (cx - r.left - F.frame.x) / F.scale, y: (cy - r.top - F.frame.y) / F.scale };
  };
  F.toClient = (x, y) => {
    const r = F.app.view.getBoundingClientRect();
    return { x: r.left + F.frame.x + x * F.scale, y: r.top + F.frame.y + y * F.scale };
  };
  /* Safe-area insets in client px (probe element, because env() cannot be read from script) and in design units. */
  F.safe = () => { const cs = getComputedStyle(F.$("#safe")); return { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 }; };
  F.insets = () => { const s = F.safe(), k = F.scale, { w, h } = F.vp(), f = F.frame; return { t: Math.max(0, s.t - f.y) / k, b: Math.max(0, s.b - (h - f.y - F.L.H * k)) / k, l: Math.max(0, s.l - f.x) / k, r: Math.max(0, s.r - (w - f.x - F.L.W * k)) / k }; };
  F.hudBottom = () => { const r = F.$("#hud").getBoundingClientRect(); return Math.max(0, (r.bottom - F.frame.y) / F.scale); };
  F.minTap = () => Math.ceil(46 / F.scale); /* design units that equal 44 CSS px, plus slack */
  /* "Settled" = the scene waits for input. A settle(true) also waits for ambient particles (F.fx) to die out. */
  F.settle = (v = true) => {
    const tok = (F._st = (F._st || 0) + 1);
    if (!v) { window.__qa_settled = false; return; }
    const done = () => { if (tok !== F._st) return; if (F.fx && F.fx.count() > 0) setTimeout(done, 120); else window.__qa_settled = true; };
    done();
  };
  F.freshState = () => ({ heard: {}, broken: {}, slots: [null, null, null, null], found: [], stringShown: false });
  F.state = F.freshState();
  F.res = () => Math.min(3, Math.ceil((devicePixelRatio || 1) * Math.max(1, F.scale) * 1.2));

  F.boot = () => {
    F.layout();
    const app = (F.app = new PIXI.Application({
      width: F.vp().w, height: F.vp().h, antialias: true, background: F.pal.night, powerPreference: "high-performance",
      resolution: Math.min(devicePixelRatio || 1, 2), autoDensity: true,
    }));
    window.__qa_app = app; /* QA harness hook: the PIXI.Application */
    /* the game hit-tests by hand; Pixi's accessibility plugin would only add a hidden touch-hook button off-screen */
    app.renderer.plugins.accessibility && app.renderer.plugins.accessibility.destroy();
    F.$("#stage").appendChild(app.view);
    F.cam = new PIXI.Container(); F.frame = new PIXI.Container();
    app.stage.addChild(F.cam); F.cam.addChild(F.frame);
    F.sceneLayer = new PIXI.Container(); F.uiLayer = new PIXI.Container(); F.fxLayer = new PIXI.Container();
    F.frame.addChild(F.sceneLayer, F.uiLayer, F.fxLayer);
    F.fitFrame();
    /* pointer state, in client px and design units */
    F.ptr = { x: F.vp().w / 2, y: F.vp().h / 2, touch: false, moved: 0, active: false };
    F.par = { x: 0, y: 0 };
    const upd = (e) => {
      F.ptr.x = e.clientX; F.ptr.y = e.clientY; F.ptr.touch = e.pointerType === "touch"; F.ptr.moved = performance.now();
    };
    const inp = (k) => (e) => {
      upd(e);
      const d = F.toDesign(e.clientX, e.clientY);
      if (k === "down") F.ptr.active = true;
      if (k === "up") F.ptr.active = false;
      F.input && F.input[k] && F.input[k](d.x, d.y, e);
    };
    app.view.addEventListener("pointerdown", inp("down"));
    addEventListener("pointermove", inp("move"));
    addEventListener("pointerup", inp("up"));
    addEventListener("pointercancel", inp("up"));
    /* pointer left the window (or the tab lost focus) mid-drag: end the gesture so nothing stays held */
    const away = (e) => { if (F.ptr.active) inp("up")(e.clientX === undefined ? { clientX: F.ptr.x, clientY: F.ptr.y } : e); };
    document.documentElement.addEventListener("pointerleave", away); addEventListener("blur", away);
    F.hardenTouch(); F.watchContext(app);
    app.ticker.add(() => {
      const nx = (F.ptr.x / F.vp().w - 0.5) * 2, ny = (F.ptr.y / F.vp().h - 0.5) * 2;
      F.par.x += (nx - F.par.x) * 0.06; F.par.y += (ny - F.par.y) * 0.06;
    });
    let wasPortrait = F.L.portrait, t;
    const relayout = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        const was = wasPortrait; F.layout(); wasPortrait = F.L.portrait;
        F.fitFrame(); if (F.current && (was !== wasPortrait || F.current.relayout)) F.go(F.current.name, true);
        F.onResize && F.onResize();
      }, 80);
    };
    addEventListener("resize", relayout); addEventListener("orientationchange", relayout);
    window.visualViewport && visualViewport.addEventListener("resize", relayout);
  };

  /* iOS Safari: no double-tap zoom, no pinch zoom, no rubber-band. CSS touch-action: none does most of it; these cover the rest. */
  F.hardenTouch = () => {
    let last = 0;
    ["gesturestart", "gesturechange", "gestureend"].forEach((n) => document.addEventListener(n, (e) => e.preventDefault(), { passive: false }));
    document.addEventListener("touchend", (e) => { const t = Date.now(); if (t - last < 320 && e.cancelable) e.preventDefault(); last = t; }, { passive: false });
    document.addEventListener("touchmove", (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    document.addEventListener("dblclick", (e) => e.preventDefault());
  };
  /* WebGL context loss (iOS drops it under memory pressure): show "Tap to resume", restore on tap. */
  F.watchContext = (app) => {
    const box = F.$("#lost"), v = app.view;
    v.addEventListener("webglcontextlost", (e) => { e.preventDefault(); box.hidden = false; });
    v.addEventListener("webglcontextrestored", () => { box.hidden = true; });
    box.addEventListener("click", () => {
      const gl = app.renderer.gl, ext = gl && gl.getExtension("WEBGL_lose_context");
      if (gl && gl.isContextLost() && ext) ext.restoreContext(); else box.hidden = true;
    });
  };

  /* Game juice */
  F.hitstop = (ms) => {
    const g = gsap.globalTimeline; if (F.frozen) return;
    F.frozen = true; g.paused(true);
    setTimeout(() => { F.frozen = false; g.paused(false); }, F.reduced() ? Math.min(ms, 40) : ms);
  };
  F.shake = (amp, dur = 0.45) => {
    if (F.reduced()) return;
    const el = F.$("#stage"), o = { p: 0 };
    gsap.killTweensOf(el);
    gsap.to(o, { p: 1, duration: dur, ease: "none", onUpdate() {
      const k = (1 - o.p) * (1 - o.p) * amp;
      el.style.transform = `translate(${F.rand(-k, k)}px,${F.rand(-k, k)}px)`;
    }, onComplete() { el.style.transform = ""; } });
  };
  F.flash = (a = 0.9) => {
    if (F.reduced()) return;
    const el = F.$("#flash"); gsap.killTweensOf(el); gsap.fromTo(el, { opacity: a }, { opacity: 0, duration: 0.32, ease: "power2.out" });
  };
  F.punch = (amt = 0.07, dur = 0.5) => {
    const k = F.reduced() ? Math.min(amt, 0.025) : amt;
    gsap.killTweensOf(F.cam.scale);
    gsap.fromTo(F.cam.scale, { x: 1 + k, y: 1 + k }, { x: 1, y: 1, duration: F.reduced() ? 0.9 : dur, ease: "elastic.out(1,.55)" });
  };
  F.caption = (t) => { const el = F.$("#cap"); if (!t) return el.classList.remove("on"); el.textContent = t; el.classList.add("on"); };
  F.hint = (t) => { const el = F.$("#hint"); if (!t) return el.classList.remove("on"); el.textContent = t; el.classList.add("on"); };

  /* Scenes: { name, start(root), stop() } registered in F.scenes. */
  F.scenes = {};
  F.go = (name, instant) => new Promise((res) => {
    F.settle(false); window.__qa_scene = name;
    gsap.globalTimeline.clear(); F.$("#stage").style.transform = ""; F.$("#flash").style.opacity = 0; F.sfx.stopVoice();
    const w = F.$("#wipe"), swap = () => {
      if (F.current) F.current.stop && F.current.stop();
      F.sceneLayer.removeChildren().forEach((c) => c.destroy({ children: true }));
      F.input = null; F.caption(""); F.hint(""); F.cam.scale.set(1);
      F.$("#cta").hidden = true; F.$("#next").hidden = true; F.$("#skip").hidden = true; F.$("#board").hidden = true; F.$("#back").hidden = true;
      F.current = F.scenes[name]; F.current.start(F.sceneLayer);
      gsap.to(w, { opacity: 0, duration: instant ? 0 : 0.4, ease: "power1.out" }); res();
    };
    if (instant) swap(); else gsap.to(w, { opacity: 1, duration: 0.3, ease: "power1.in", onComplete: swap });
  });
})();
