/* The case file: a paper dossier on a scrim that the player can reopen from the hub, a search room, a suspect or the board.
   Opening it costs nothing (no strike, no clock, no state change) and closing it returns to exactly where they were: the scene
   underneath is never rebuilt. "Replay intro" is the one exception, and it returns to the same scene with the game state intact.
   Scrolls by drag, wheel and inertia. Each section can replay its narrator clip ("hear it"). The scene's own input is parked
   while it is open (like any modal) and the HUD buttons go inert. */
(function () {
  const pal = F.pal, I = () => pal.ink, CF = (F.caseFile = {});
  let H = null, wheel = null, tick = null;
  const clampv = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  CF.cleanup = () => { if (H) H.close(true, true); };

  CF.open = () => {
    const sc = F.current; if (!sc || sc.modal || F.leaving || F.lost || H || sc.name === "intro") return;
    const L = F.L, ins = F.insets(), cfg = STAGE.casefile, U = F.ui, prev = F.input, top = Math.max(F.hudBottom() + 8, 8), bot = L.H - ins.b - 10;
    const side = F.vp().h < 460; /* a phone held sideways: the buttons move to a column beside the text, so the text keeps the height */
    const pw = side ? Math.min(L.W - 120, 1000) : Math.min(L.W - 32, L.portrait ? 508 : 660), ph = bot - top, hdr = 70, bh = Math.max(60, F.minTap()), bcol = side ? 246 : 0, foot = side ? 14 : bh + 26, vw = pw - 28 - bcol, vh = ph - hdr - foot, sw = vw - 14;
    F.settle(false); F.sfx.slap();
    const root = new PIXI.Container(); F.uiLayer.addChild(root); const scrim = U.scrim(root, 0.78);
    const g = new PIXI.Container(); g.position.set(L.cx, top + ph / 2); root.addChild(g); g.qaBox = "modal"; g.qaModal = g.qaOver = "case file dossier on a scrim";
    const base = F.rectP(pw, ph, pal.warm, { jitter: 1.8, sub: 4, shadow: 2 }); g.addChild(base); g.isCard = true; g.qaBody = base.body;
    const band = F.rectP(pw, 44, pal.lamp, { jitter: 1.2, shadow: 0, edge: 0 }); band.position.set(0, -ph / 2 + 22); g.addChild(band);
    const bt = F.txt(cfg.title, 32, I(), { ls: 5 }); bt.anchor.set(0.5); bt.position.set(0, -ph / 2 + 23); g.addChild(bt);
    const sub = F.txt(`${CASE.title.toUpperCase()} · NO. ${CASE.id}`, 20, I(), { font: F.font.type, weight: "700", ls: 1 }); sub.anchor.set(0.5); F.fit(sub, pw - 40); sub.position.set(0, -ph / 2 + 58); g.addChild(sub);

    /* the scrolling content, clipped to the viewport */
    const vx = -pw / 2 + 14, vy = -ph / 2 + hdr, clip = new PIXI.Graphics(); clip.beginFill(0xffffff); clip.drawRect(vx, vy, vw, vh); clip.endFill(); clip.alpha = 0; g.addChild(clip);
    const content = new PIXI.Container(); content.qaClip = clip; g.addChild(content); content.mask = clip;
    let y = 0; const heard = [], tops = {};
    cfg.sections.forEach((s) => { const c = F.cfParts[s.id](sw, s); c.position.set(vx + 2, vy + y); content.addChild(c); tops[s.id] = y; if (c.hear) { c.hear.qaClip = clip; heard.push({ id: s.id, node: c.hear }); } y += c.h + 18; });
    const max = Math.max(0, y - 18 - vh); const bar = F.rectP(5, 40, I(), { shadow: 0, jitter: 0.3, edge: 0 }); bar.qaFade = true; bar.alpha = max > 0 ? 0.5 : 0; g.addChild(bar);
    H = { open: true, scroll: 0, vel: 0, max, played: false, root, tops, heard };
    const set = (v) => { H.scroll = clampv(v, 0, max); content.y = -H.scroll; bar.position.set(vx + vw + 6, vy + 22 + (max ? (H.scroll / max) * (vh - 44) : 0)); };
    set(0);

    /* the buttons under the content */
    const labels = [{ label: cfg.replay, tap: cfg.replay, fn: () => replay() }, { label: "Close", tap: "Close", color: pal.paper, fn: () => H.close() }];
    const nb = labels.length, bw = side ? 230 : Math.min(250, (pw - 28 - 14 * (nb - 1)) / nb), btns = labels.map((b, i) => {
      const n = U.button(b.label, { w: bw, h: bh, size: 28, color: b.color, tap: b.tap }); n.position.set(side ? pw / 2 - 14 - bw / 2 : (i - (nb - 1) / 2) * (bw + 14), ph / 2 - bh / 2 - 14 - (side ? (nb - 1 - i) * (bh + 12) : 0)); g.addChild(n); n.def = b; return n;
    });
    const replay = () => { const r = { name: F.current.name, arg: F.arg }; H.close(true); F.go("intro", false, { returnTo: r }); };
    const hearIt = (b) => { if (!F.snd) { F.sfx.enable(); F.syncSound && F.syncSound(); } H.played = true; F.sfx.voice(b.voice); };

    g.alpha = 0; g.scale.set(0.85); g.rotation = -0.03;
    gsap.to(g, { alpha: 1, duration: 0.01 }); gsap.to(g.scale, { x: 1, y: 1, duration: 0.45, ease: "back.out(1.6)" }); gsap.to(g, { rotation: 0, duration: 0.5, ease: "back.out(2)" });
    document.body.classList.add("casefile-open");
    const view = { buttons: btns, open: true }; sc.modal = view; H.view = view;
    H.close = (quiet, noRestore) => {
      if (!H || !H.open) return; const h = H; h.open = false; H = null; document.body.classList.remove("casefile-open");
      F.app.ticker.remove(tick); F.app.view.removeEventListener("wheel", wheel); gsap.killTweensOf([g, g.scale, scrim]); if (h.played) F.sfx.stopVoice();
      if (!noRestore) F.input = prev; if (F.current && F.current.modal === view) F.current.modal = null; root.destroy({ children: true });
      if (!quiet) gsap.delayedCall(0.4, () => F.settle(true));
    };
    const local = (n, x, y2) => n.toLocal({ x, y: y2 }, F.frame);
    const inView = (x, y2) => { const l = local(g, x, y2); return l.x >= vx && l.x <= vx + vw && l.y >= vy && l.y <= vy + vh; };
    let drag = null;
    F.input = {
      down: (x, y2) => {
        const b = btns.find((n) => U.hit(n, x, y2)); if (b) { F.sfx.slap(); b.def.fn(); return; }
        const l = local(g, x, y2); if (Math.abs(l.x) > pw / 2 || Math.abs(l.y) > ph / 2) return H.close();
        if (inView(x, y2)) { drag = { sy: y2, s0: H.scroll, ly: y2, lt: performance.now(), moved: false, x, y: y2 }; H.vel = 0; }
      },
      move: (x, y2) => {
        if (!drag) return; if (!drag.moved && Math.abs(y2 - drag.sy) > 10) drag.moved = true; if (!drag.moved) return;
        const now = performance.now(), dt = Math.max(1, now - drag.lt); H.vel = H.vel * 0.6 + (((drag.ly - y2) / dt) * 16) * 0.4; drag.ly = y2; drag.lt = now; set(drag.s0 + drag.sy - y2);
      },
      up: (x, y2) => {
        const d = drag; drag = null; if (!d) return;
        if (d.moved) { if (performance.now() - d.lt > 80) H.vel = 0; H.panning = true; F.settle(false); return; }
        const hit = heard.find((q) => { const l = local(q.node, x, y2); return Math.abs(l.x) <= q.node.bw / 2 && Math.abs(l.y) <= q.node.bh / 2; });
        if (hit && inView(x, y2)) { F.sfx.slap(); hearIt(hit.node); }
      },
      cancel: () => { drag = null; H.vel = 0; },
    };
    tick = (dt) => { if (!H || drag || Math.abs(H.vel) < 0.05) { if (H && !drag) { H.vel = 0; if (H.panning) { H.panning = false; F.settle(true); } } return; } const p = H.scroll; set(H.scroll + H.vel * dt); H.vel = H.scroll === p ? 0 : H.vel * Math.pow(0.93, dt); };
    F.app.ticker.add(tick);
    wheel = (e) => { e.preventDefault(); set(H.scroll + e.deltaY / F.scale); H.panning = true; F.settle(false); };
    F.app.view.addEventListener("wheel", wheel, { passive: false });
    gsap.delayedCall(0.6, () => H && F.settle(true));
    H.set = set;
  };

  /* QA: where a section's "hear it" button is on screen (client px), the scroll position, the sections */
  CF.qaTarget = (k) => {
    const [n, id] = k.split(":"); if (!H || n !== "hear") return null; const q = H.heard.find((x) => x.id === id); if (!q) return null;
    const p = q.node.getGlobalPosition(), r = F.app.view.getBoundingClientRect(); return { x: p.x + r.left, y: p.y + r.top, fy: p.y + r.top };
  };
  CF.qaState = () => (H ? { open: true, scroll: Math.round(H.scroll), max: Math.round(H.max), sections: Object.keys(H.tops), played: H.played } : { open: false });
  CF.qaScrollTo = (id) => { if (H) { H.set(H.tops[id]); F.settle(true); } };
  CF.qaScroll = (v) => { if (H) { H.set(v); F.settle(true); } };
})();
