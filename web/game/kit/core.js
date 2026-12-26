/* Core: namespace, palette, layout frame, camera, game-juice primitives, scene switching. Case-agnostic: colours come from STAGE. */
window.F = window.F || {};
(function () {
  const rmq = matchMedia("(prefers-reduced-motion: reduce)");
  F.pal = { ...STAGE.pal };
  F.reduced = () => rmq.matches;
  /* player-visible words a case may reword (STAGE.words); the defaults are neutral */
  const WORDS = { culprit: "THE CULPRIT", named: "You named the culprit.", mapHead: "THE MAP", lineupHead: "THE SUSPECTS", backToMap: "Back to the map" };
  F.word = (k) => (STAGE.words && STAGE.words[k]) || WORDS[k];
  F.QA = /[?&]qa\b/.test(location.search); /* the QA hooks (__qa, __qa_app, __spike) exist only under ?qa */
  F.snd = false;
  F.ff = false; /* true while the intro timeline fast-forwards, so cues stay quiet */
  F.cue = (fn) => () => { if (!F.ff) fn(); };
  F.rand = (a, b) => a + Math.random() * (b - a);
  F.lerpColor = (a, b, t) => {
    const ar = a >> 16, ag = (a >> 8) & 255, ab = a & 255, br = b >> 16, bg = (b >> 8) & 255, bb = b & 255;
    return ((ar + (br - ar) * t) << 16) | ((ag + (bg - ag) * t) << 8) | (ab + (bb - ab) * t) | 0;
  };
  F.$ = (s) => document.querySelector(s);
  F.esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* Design frame: portrait 540x960 or landscape 1280x720, scaled to fit the viewport (100dvh on iOS, innerHeight fallback). */
  F.vp = () => { const s = F.$("#stage"); return { w: (s && s.clientWidth) || innerWidth, h: (s && s.clientHeight) || innerHeight }; };
  F.layout = () => {
    const { w, h } = F.vp(), portrait = w < h * 0.95;
    F.L = portrait ? { W: 540, H: 960, portrait } : { W: 1280, H: 720, portrait };
    F.L.cx = F.L.W / 2; F.L.cy = F.L.H / 2;
    return F.L;
  };
  F.fitFrame = () => {
    const { w, h } = F.vp(), { W, H } = F.L;
    F.app.renderer.resize(w, h);
    F.scale = Math.min(w / W, h / H);
    F.frame.scale.set(F.scale);
    F.frame.position.set((w - W * F.scale) / 2, (h - H * F.scale) / 2);
    F.cam.pivot.set(w / 2, h / 2); F.cam.position.set(w / 2, h / 2);
    /* the exhibit tray: one 44pt-or-bigger slot per exhibit, kept clear of the home indicator */
    const n = Object.keys(CASE.EV).length, pitch = Math.max(72, F.minTap()), tw = n * pitch + 24, th = pitch + 20;
    F.L.tray = { w: tw, h: th, pitch, n, x: (W - tw) / 2, y: H - F.insets().b - th - 8 };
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
  /* "Settled" = the scene waits for input. settle(true) also waits for ambient particles (F.fx) to die out. */
  F.settle = (v = true) => {
    const tok = (F._st = (F._st || 0) + 1);
    if (!v) { window.__qa_settled = false; return; }
    const done = () => { if (tok !== F._st) return; if (F.fx && F.fx.count() > 0) setTimeout(done, 120); else window.__qa_settled = true; };
    done();
  };
  F.res = () => Math.min(3, Math.ceil((devicePixelRatio || 1) * Math.max(1, F.scale) * 1.2));
  /* memory probe: display objects under the stage and textures alive */
  F.mem = () => { let n = 0; (function w(o) { n++; (o.children || []).forEach(w); })(F.app.stage); return { nodes: n, textures: Object.keys(PIXI.utils.TextureCache).length, base: Object.keys(PIXI.utils.BaseTextureCache).length, gl: F.app.renderer.texture.managedTextures.length, tweens: gsap.globalTimeline.getChildren(true, true, true).length }; };

  F.boot = () => {
    F.layout();
    const app = (F.app = new PIXI.Application({
      width: F.vp().w, height: F.vp().h, antialias: true, background: F.pal.night, powerPreference: "high-performance",
      resolution: Math.min(devicePixelRatio || 1, 2), autoDensity: true,
    }));
    if (F.QA) window.__qa_app = app; /* QA harness hook: the PIXI.Application */
    app.renderer.plugins.accessibility && app.renderer.plugins.accessibility.destroy(); /* hit-tests are by hand */
    F.$("#stage").appendChild(app.view);
    F.cam = new PIXI.Container(); F.frame = new PIXI.Container();
    app.stage.addChild(F.cam); F.cam.addChild(F.frame);
    F.sceneLayer = new PIXI.Container(); F.uiLayer = new PIXI.Container(); F.fxLayer = new PIXI.Container();
    F.frame.addChild(F.sceneLayer, F.uiLayer, F.fxLayer);
    F.fitFrame();
    F.ptr = { x: F.vp().w / 2, y: F.vp().h / 2, touch: false, moved: 0, active: false };
    F.par = { x: 0, y: 0 };
    const upd = (e) => { F.ptr.x = e.clientX; F.ptr.y = e.clientY; F.ptr.touch = e.pointerType === "touch"; F.ptr.moved = performance.now(); };
    /* One finger at a time: the first pointer owns the gesture until it ends or is cancelled. Nothing is accepted while a scene is
       being left or the GL context is lost. "cancel" (pointercancel, leaving the window, blur) never completes a gesture. */
    const inp = (k) => (e) => {
      if (F.leaving || F.lost) { if (k === "up" || k === "cancel") { F.ptr.active = false; F.ptr.id = undefined; } return; }
      if (k === "down") { if (F.ptr.active) return; F.ptr.active = true; F.ptr.id = e.pointerId; }
      else if (F.ptr.id !== undefined && e.pointerId !== undefined && e.pointerId !== F.ptr.id) return;
      upd(e);
      const d = F.toDesign(e.clientX, e.clientY);
      if (k === "up" || k === "cancel") { F.ptr.active = false; F.ptr.id = undefined; }
      F.input && F.input[k] && F.input[k](d.x, d.y, e);
    };
    app.view.addEventListener("pointerdown", inp("down"));
    addEventListener("pointermove", inp("move"));
    addEventListener("pointerup", inp("up"));
    addEventListener("pointercancel", inp("cancel"));
    const away = () => { if (F.ptr.active) { F.ptr.active = false; F.ptr.id = undefined; F.input && F.input.cancel && F.input.cancel(F.ptr.x, F.ptr.y); } };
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
        F.fitFrame(); if (F.current && (was !== wasPortrait || F.current.relayout)) F.go(F.current.name, true, F.arg);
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
    document.addEventListener("touchend", (e) => { if (e.target.closest && e.target.closest("button")) return; /* HTML buttons keep fast repeat taps */ const t = Date.now(); if (t - last < 320 && e.cancelable) e.preventDefault(); last = t; }, { passive: false });
    document.addEventListener("touchmove", (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    document.addEventListener("dblclick", (e) => e.preventDefault());
  };
  /* WebGL context loss (iOS drops it under memory pressure): show "Tap to resume", restore on tap. */
  F.watchContext = (app) => {
    const box = F.$("#lost"), v = app.view;
    v.addEventListener("webglcontextlost", (e) => { e.preventDefault(); F.lost = true; F.lostCount = (F.lostCount || 0) + 1; box.hidden = false; });
    /* cached bitmaps and render textures come back blank: rebuild the whole scene */
    v.addEventListener("webglcontextrestored", () => { F.lost = false; box.hidden = true; if (F.current) F.go(F.current.name, true, F.arg); });
    box.addEventListener("click", () => {
      const gl = app.renderer.gl, ext = gl && gl.getExtension("WEBGL_lose_context");
      if (gl && gl.isContextLost() && ext) ext.restoreContext(); else { F.lost = false; box.hidden = true; }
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
  /* HUD buttons a scene wants: { board, back, next, skip, help, file (the case file), snd, cta } */
  F.hud = (o) => { ["board", "back", "next", "skip", "help", "file", "snd"].forEach((k) => { F.$("#" + k).hidden = !o[k]; }); F.$("#cta").hidden = !o.cta; F.$("#back").classList.remove("dock"); F.$("#cta").classList.remove("pulse"); F.boardReady(); };
  /* one lie per suspect: once every suspect's lie is broken, the Board button glows and the screens say to accuse */
  F.allBroken = () => !!F.game && F.game.view().proofs.length >= CASE.ORDER.length;
  /* once per game, on the first map screen: the Board button pops and a label under it says what the Board is for */
  F.boardTip = (text) => {
    const b = F.$("#board"); if (F.tipShown || F.QA || b.hidden) return; F.tipShown = true;
    const r = b.getBoundingClientRect(), d = document.createElement("div"), w = Math.min(240, innerWidth - 32);
    d.className = "boardtip"; d.textContent = text; d.style.width = w + "px";
    d.style.left = Math.max(16, Math.min(innerWidth - w - 16, r.left + r.width / 2 - w / 2)) + "px"; d.style.top = r.bottom + 12 + "px";
    document.body.appendChild(d); b.classList.add("pop");
    setTimeout(() => { d.classList.add("off"); b.classList.remove("pop"); setTimeout(() => d.remove(), 600); }, 6500);
  };
  F.boardReady = () => F.$("#board").classList.toggle("ready", !F.$("#board").hidden && F.allBroken());

  /* Scenes: { name, start(root, arg), stop() } registered in F.scenes. */
  F.scenes = {};
  F.go = (name, instant, arg) => new Promise((res) => {
    if (F.leaving && !instant) return res(); /* already on the way out */
    F.goCount = (F.goCount || 0) + 1;
    F.leaving = !instant; F.input = null; /* the old scene takes no more input from this moment, not 300 ms later */
    if (F.game && F.game.view().over && name !== "result" && name !== "intro") name = "verdict"; /* a finished case only leads on to its verdict and result */
    F.settle(false); window.__qa_scene = name;
    gsap.globalTimeline.clear(); F.$("#stage").style.transform = ""; F.$("#flash").style.opacity = 0; F.sfx.stopVoice();
    const w = F.$("#wipe"), swap = () => {
      F.caseFile && F.caseFile.cleanup(); if (F.current) F.current.stop && F.current.stop();
      [F.sceneLayer, F.uiLayer, F.fxLayer].forEach((l) => l.removeChildren().forEach((c) => c.destroy({ children: true })));
      F.fx.clear(); F.sfx.stopVoice();
      F.input = null; F.onResize = null; F.caption(""); F.hint(""); F.cam.scale.set(1); F.hud({});
      F.$("#cta").onclick = null; F.$("#cta").style.bottom = "";
      F.arg = arg; F.current = F.scenes[name]; F.leaving = false; F.ptr.active = false; F.ptr.id = undefined; F.current.start(F.sceneLayer, arg);
      gsap.to(w, { opacity: 0, duration: instant ? 0 : 0.4, ease: "power1.out" }); res();
    };
    if (instant) swap(); else gsap.to(w, { opacity: 1, duration: 0.3, ease: "power1.in", onComplete: swap });
  });
})();
