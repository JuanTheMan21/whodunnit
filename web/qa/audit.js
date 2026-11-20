/* WHODUNIT in-page QA audit. Injected by qa_run.py; works on any Pixi app that exposes window.__qa_app (a PIXI.Application).
   window.__qa.audit() returns a findings list: [{ kind, msg }]. Tags the game puts on display objects:
     isCard = true        a paper card; text must stay inside card.qaBody (or the card) bounds
     qaBody = <DisplayObject>  the object whose bounds are the real box (excludes soft shadows)
     qaBox = "name"       participates in the pairwise overlap test; qaAllow = ["name", "prefix:*"] lists pairs that may overlap
     qaRound = <local radius>  the box is a circle, not its bounding rectangle
     qaClip = <DisplayObject>  the box is clipped to this object's bounds first (pannable content under a viewport)
     qaFade = true        deliberate partial alpha (also covers descendants)
     qaTap = "label"      tappable; qaRect = { x, y, w, h } in local space gives the real hit area
     qaPersist = true     survives scene changes on purpose
        qaOver = "reason"    may be drawn over text (strike lines, modals, scrims, FABs)
     qaModal / qaScrim    a modal needs a visible full-screen scrim and is exempt from overlap with the scene under it; qaCover = fixed overlay (strip); world.qaPan() = pan clamp; qaGroup = "name" keeps text sizes within 15%
     qaTiny = true       a deliberate micro label (type label on a small card): exempt from the 9 CSS px minimum for body text
     qaTell = "group"    objects of one group (e.g. statement cards before any proof) must be built identically: no tell between a lie and a truth
   Audit options: { partial } initial-view check; { exit: true } also require that no voice clip is still playing (scene just left);
   { tiny: false } switch off the 9 CSS px text minimum (the T33 spike predates it; a flow sets it in "audit_opts").
   Audit only in a settled state: the game sets window.__qa_settled = true once the scene waits for input. */
(function () {
  const Q = (window.__qa = window.__qa || {});
  const TOL = 4, TAP = 44;
  const kind = (o) => (o instanceof PIXI.Text ? "Text" : o instanceof PIXI.Sprite ? "Sprite" : o instanceof PIXI.Graphics ? "Graphics" : "Container");
  const where = (o) => { const ix = []; for (let p = o; p && p.parent; p = p.parent) ix.unshift(p.parent.children.indexOf(p)); return ix.slice(0, 7).join("/"); };
  const nm = (o) => o.qaBox || (typeof o.qaTap === "string" && o.qaTap) || o.qaName || (o.text !== undefined ? `Text"${String(o.text).slice(0, 28)}"` : `${kind(o)}@${where(o)}`);
  const R = (b) => ({ x: b.x, y: b.y, w: b.width, h: b.height });
  const inter = (a, b) => { const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y), x2 = Math.min(a.x + a.w, b.x + b.w), y2 = Math.min(a.y + a.h, b.y + b.h); return x2 > x && y2 > y ? { x, y, w: x2 - x, h: y2 - y } : null; };
  const attached = (o) => { let p = o; while (p.parent) p = p.parent; return p === window.__qa_app.stage; };
  const shown = (o) => { for (let p = o; p; p = p.parent) { if (!p.visible || !p.renderable || p.alpha <= 0.02) return false; } return true; };
  const faded = (o) => { for (let p = o; p; p = p.parent) if (p.qaFade) return true; return false; };
  const all = (root) => { const out = []; (function w(o) { out.push(o); (o.children || []).forEach(w); })(root); return out; };
  const off = () => { const r = window.__qa_app.view.getBoundingClientRect(); return { x: r.left, y: r.top }; };
  const rectOf = (o, useBody = true) => {
    const o0 = off(), t = useBody && o.qaBody ? o.qaBody : o; const b = t.getBounds(); return { x: b.x + o0.x, y: b.y + o0.y, w: b.width, h: b.height };
  };
  const hitRect = (o) => {
    if (!o.qaRect) return rectOf(o); o.getBounds(); const wt = o.worldTransform, q = o.qaRect, o0 = off();
    const pts = [[q.x, q.y], [q.x + q.w, q.y], [q.x, q.y + q.h], [q.x + q.w, q.y + q.h]].map(([x, y]) => wt.apply({ x, y })), xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
    return { x: Math.min(...xs) + o0.x, y: Math.min(...ys) + o0.y, w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  };
  const safe = () => { const e = document.getElementById("safe"); if (!e) return { t: 0, r: 0, b: 0, l: 0 }; const c = getComputedStyle(e); return { t: parseFloat(c.paddingTop) || 0, r: parseFloat(c.paddingRight) || 0, b: parseFloat(c.paddingBottom) || 0, l: parseFloat(c.paddingLeft) || 0 }; };
  const okPair = (a, b) => { const hit = (list, n) => (list || []).some((p) => p === n || (p.endsWith("*") && n.startsWith(p.slice(0, -1)))); return hit(a.allow, b.name) || hit(b.allow, a.name); };
  const domVisible = (e) => {
    if (!e || !e.getClientRects().length) return false; const c = getComputedStyle(e); if (c.display === "none" || c.visibility === "hidden") return false;
    for (let p = e; p; p = p.parentElement) if (parseFloat(getComputedStyle(p).opacity) <= 0.05) return false; /* faded-out ancestors hide it too */
    return true;
  };

  Q.snapshot = () => {
    const F = window.F; if (!F || !F.sceneLayer) return;
    Q._snap = { scene: window.__qa_scene, objs: [...F.sceneLayer.children, ...F.uiLayer.children, ...F.fxLayer.children] };
  };

  Q.audit = (opts = {}) => {
    const out = [], seen = new Set(), add = (kind, msg) => { const k = kind + "|" + msg; if (!seen.has(k)) { seen.add(k); out.push({ kind, msg }); } };
    const app = window.__qa_app, F = window.F, vw = innerWidth, vh = innerHeight, sf = safe();
    if (!app) return [{ kind: "setup", msg: "window.__qa_app missing" }];
    if (window.__qa_settled !== true) add("not-settled", "audit called before the scene settled");
    const nodes = all(app.stage).filter((o) => o !== app.stage), live = nodes.filter(shown);

    /* (a) text overflow: against the nearest card, and against the screen */
    live.filter((o) => o instanceof PIXI.Text && String(o.text).trim()).forEach((t) => {
      const b = rectOf(t); let c = t.parent; while (c && !c.isCard) c = c.parent;
      if (c) { const cb = rectOf(c); if (b.x < cb.x - 1.5 || b.y < cb.y - 1.5 || b.x + b.w > cb.x + cb.w + 1.5 || b.y + b.h > cb.y + cb.h + 1.5) add("text-overflow", `${nm(t)} leaves card (text ${b.w.toFixed(0)}x${b.h.toFixed(0)} @${b.x.toFixed(0)},${b.y.toFixed(0)} vs card @${cb.x.toFixed(0)},${cb.y.toFixed(0)} ${cb.w.toFixed(0)}x${cb.h.toFixed(0)})`); }
      const clip = (() => { for (let p = t; p; p = p.parent) if (p.qaClip) return p.qaClip; })();
      /* dim labels (qaFade) are exempt from the stuck-fade rule, NOT from being on screen: only a nearly invisible one may be off screen */
      const ea = (() => { let a = 1; for (let p = t; p; p = p.parent) a *= p.alpha; return a; })();
      if (!clip && (b.x < -1 || b.y < -1 || b.x + b.w > vw + 1 || b.y + b.h > vh + 1) && ea > 0.25) add("text-overflow", `${nm(t)} runs off the screen (${b.x.toFixed(0)},${b.y.toFixed(0)} ${b.w.toFixed(0)}x${b.h.toFixed(0)} in ${vw}x${vh})`);
    });

    /* (b) overlap: tagged Pixi boxes and the DOM HUD */
    const boxes = [];
    live.filter((o) => o.qaBox).forEach((o) => {
      let r; if (o.qaRound) { const b = rectOf(o, false), s = Math.abs(o.worldTransform.a); const rad = o.qaRound * s; r = { x: b.x + b.w / 2 - rad, y: b.y + b.h / 2 - rad, w: 2 * rad, h: 2 * rad, round: true }; } else r = rectOf(o);
      if (o.qaClip) { const c = inter(r, rectOf(o.qaClip, false)); if (!c) return; r = c; }
      boxes.push({ name: o.qaBox, allow: o.qaAllow, r, modal: !!o.qaModal });
    });
    const dom = [["#hud button", "hud:"], ["#cap", "cap"], ["#hint", "hint"], ["#cta", "cta"]];
    dom.forEach(([sel, pre]) => document.querySelectorAll(sel).forEach((e) => {
      if (!domVisible(e) || (!e.textContent.trim())) return; const b = e.getBoundingClientRect(); if (b.width < 1) return;
      boxes.push({ name: pre.endsWith(":") ? pre + (e.id || e.textContent.trim()) : pre, allow: [], r: { x: b.left, y: b.top, w: b.width, h: b.height }, dom: true });
    }));
    const depth = (a, b) => {
      const c = a.r.round ? a : b.r.round ? b : null, o = c === a ? b : a; if (c && o.r.round) return 0;
      if (c) { const cx = c.r.x + c.r.w / 2, cy = c.r.y + c.r.h / 2, px = Math.max(o.r.x, Math.min(cx, o.r.x + o.r.w)), py = Math.max(o.r.y, Math.min(cy, o.r.y + o.r.h)); return c.r.w / 2 - Math.hypot(cx - px, cy - py); }
      const i = inter(a.r, b.r); return i ? Math.min(i.w, i.h) : 0;
    };
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i], b = boxes[j]; if ((a.dom && b.dom && a.name === b.name) || okPair(a, b)) continue;
      if ((a.modal && !b.dom) || (b.modal && !a.dom)) continue; /* a modal sits over the scene on a scrim by design (checked by modal-no-scrim) */
      const d = depth(a, b); if (d > TOL) add("overlap", `${a.name} x ${b.name} (${d.toFixed(0)} px)`);
    }

    /* (c) stuck fades: a partial alpha that is not tagged qaFade, in a settled scene */
    live.forEach((o) => { if (o.alpha > 0.02 && o.alpha < 0.98 && !faded(o)) add("stuck-fade", `${nm(o)} alpha ${o.alpha.toFixed(2)}`); });
    ["#flash", "#wipe"].forEach((s) => { const e = document.querySelector(s); if (!e) return; const c = getComputedStyle(e); if (parseFloat(c.opacity) > 0.01) add("stuck-fade", `${s} opacity ${c.opacity}`); if (c.pointerEvents !== "none") add("stuck-fade", `${s} captures pointer events`); });

    /* (d) stale objects */
    if (app.stage.children.length !== 1) add("stale", `stage has ${app.stage.children.length} children, expected 1 (camera)`);
    if (F && F.cam && F.cam.children.length !== 1) add("stale", `camera has ${F.cam.children.length} children, expected 1 (the frame)`);
    if (F && F.frame && F.frame.children.length !== 3) add("stale", `frame has ${F.frame.children.length} layers, expected 3`);
    const sn = Q._snap; if (sn && sn.scene !== window.__qa_scene) sn.objs.forEach((o) => { if (!o.destroyed && !o.qaPersist && attached(o)) add("stale", `object from scene "${sn.scene}" still attached (${nm(o)})`); });
    /* tweens aimed at a destroyed or detached object, including its .scale / .position / .pivot points. An ObservablePoint knows
       its Transform (.scope), not its owner, so a point is live only if some attached object still owns that Transform. */
    const xf = new Set(all(app.stage).map((o) => o.transform));
    window.gsap && gsap.globalTimeline.getChildren(true, true, false).forEach((tw) => (tw.targets() || []).forEach((t) => {
      if (t instanceof PIXI.ObservablePoint) { if (t.scope && !xf.has(t.scope)) add("stale", "tween still targets a scale/position/pivot point of a destroyed or detached object"); return; }
      if (t instanceof PIXI.DisplayObject && (t.destroyed || !attached(t))) add("stale", `tween still targets a ${t.destroyed ? "destroyed" : "detached"} ${nm(t)}`);
    }));
    /* a voice clip must stop when its scene is left */
    const nv = window.__qa.voices ? window.__qa.voices() : 0;
    if (opts.exit && nv > 0) add("voice-after-exit", `${nv} voice source(s) still playing after the scene changed`);
    else if (nv > 0 && window.__qa_scene !== "intro") add("voice-at-settle", `${nv} voice source(s) still playing in a settled "${window.__qa_scene}" scene`);

    /* (e) tap target size and (f) on-screen, for Pixi hit areas and DOM buttons */
    const taps = live.filter((o) => o.qaTap).map((o) => ({ name: nm(o), r: hitRect(o), pan: !!o.qaClip }));
    document.querySelectorAll("button").forEach((e) => { if (!domVisible(e) || e.disabled) return; const b = e.getBoundingClientRect(); taps.push({ name: "button#" + (e.id || e.textContent.trim()), r: { x: b.left, y: b.top, w: b.width, h: b.height } }); });
    taps.forEach((t) => {
      if (t.r.w < TAP - 0.5 || t.r.h < TAP - 0.5) add("tap-size", `${t.name} is ${t.r.w.toFixed(0)}x${t.r.h.toFixed(0)} CSS px, needs ${TAP}x${TAP}`);
      if (t.pan) return; /* pannable content may extend past the edge; the clamp keeps it reachable */
      if (t.r.x < sf.l - 1 || t.r.y < sf.t - 1 || t.r.x + t.r.w > vw - sf.r + 1 || t.r.y + t.r.h > vh - sf.b + 1) add("off-screen", `${t.name} outside the safe viewport (${t.r.x.toFixed(0)},${t.r.y.toFixed(0)} ${t.r.w.toFixed(0)}x${t.r.h.toFixed(0)})`);
    });
    /* (h) text occlusion: paint drawn later (above) a Text that hides more than 15% of it. qaOver = "reason" exempts it (and its descendants). */
    const order = new Map(nodes.map((o, i) => [o, i])), overOk = (o) => { for (let p = o; p; p = p.parent) if (p.qaOver) return true; return false; };
    const effA = (o) => { let a = 1; for (let p = o; p; p = p.parent) a *= p.alpha; return a; };
    const coverOf = (o) => { for (let p = o; p; p = p.parent) if (p.qaCover) return p; return null; }; /* a fixed overlay hiding board text is reported by (j), not here */
    const paint = live.filter((o) => (o instanceof PIXI.Graphics || o instanceof PIXI.Sprite) && !(o instanceof PIXI.Text) && effA(o) >= 0.5 && !overOk(o)).map((o) => ({ o, r: rectOf(o, false), i: order.get(o) })).filter((p) => p.r.w > 1 && p.r.h > 1);
    live.filter((o) => o instanceof PIXI.Text && String(o.text).trim() && !overOk(o)).forEach((t) => {
      let tb = rectOf(t, false); for (let p = t; p && tb; p = p.parent) { if (p.mask && p.mask.getBounds) tb = inter(tb, rectOf(p.mask, false)); if (p.qaClip && p.qaClip.getBounds) tb = inter(tb, rectOf(p.qaClip, false)); } /* only the part that is not masked or clipped away */
      if (!tb) return; const ti = order.get(t), area = tb.w * tb.h; if (area < 1) return;

      paint.forEach((p) => { if (p.i <= ti || (coverOf(p.o) && coverOf(p.o) !== coverOf(t))) return; const x = inter(tb, p.r); if (x && (x.w * x.h) / area > 0.15) add("text-occlusion", `${nm(p.o)} covers ${Math.round(((x.w * x.h) / area) * 100)}% of ${nm(t)}`); });
    });

    /* (n) text on text: two visible texts whose boxes cross by more than 2 px each way. Shadow copies and deliberate overlays carry qaOver or qaFade. */
    const vt = live.filter((o) => o instanceof PIXI.Text && String(o.text).trim() && !overOk(o) && effA(o) >= 0.5).map((t) => { /* dim labels (qaFade) count too: faded is not hidden */
      let r = rectOf(t, false); /* only the part inside every mask and clip counts */
      for (let p = t; p && r; p = p.parent) { if (p.mask && p.mask.getBounds) r = inter(r, rectOf(p.mask, false)); if (p.qaClip && p.qaClip.getBounds) r = inter(r, rectOf(p.qaClip, false)); }
      return r && { t, r };
    }).filter(Boolean);
    for (let i = 0; i < vt.length; i++) for (let j = i + 1; j < vt.length; j++) { const x = inter(vt[i].r, vt[j].r); if (x && x.w > 2 && x.h > 2) add("text-overlap", `${nm(vt[i].t)} and ${nm(vt[j].t)} overlap by ${x.w.toFixed(0)}x${x.h.toFixed(0)} px`); }

    /* (i) modals need a scrim: a qaModal object requires a visible qaScrim object covering the viewport */
    if (live.some((o) => o.qaModal) && !live.some((o) => { if (!o.qaScrim) return false; const r = rectOf(o, false); return r.w * r.h >= 0.9 * vw * vh; })) add("modal-no-scrim", "a modal is open without a dimming scrim behind it");

    /* (j) pannable content (qaClip) must be reachable clear of the HUD, the fixed strip (qaCover) and the safe area; world.qaPan() gives the pan clamp */
    const world = live.find((o) => o.qaPan), items = live.filter((o) => o.qaClip && o.qaBox);
    if (world && items.length) {
      const hudB = Math.max(0, ...[...document.querySelectorAll("#hud button")].filter(domVisible).map((e) => e.getBoundingClientRect().bottom));
      const cover = Math.min(vh - sf.b, ...live.filter((o) => o.qaCover).map((o) => rectOf(o).y));
      const fr = { x: sf.l, y: Math.max(sf.t, hudB), w: vw - sf.l - sf.r, h: 0 }; fr.h = cover - fr.y;
      const pr = world.qaPan(), k = Math.abs(world.worldTransform.a) / Math.abs(world.scale.x), wx = world.x, wy = world.y;
      items.forEach((o) => {
        const r = rectOf(o), dx = [(pr.minX - wx) * k, (pr.maxX - wx) * k], dy = [(pr.minY - wy) * k, (pr.maxY - wy) * k];
        const okX = Math.max(fr.x - r.x, dx[0]) <= Math.min(fr.x + fr.w - r.w - r.x, dx[1]) + 1, okY = Math.max(fr.y - r.y, dy[0]) <= Math.min(fr.y + fr.h - r.h - r.y, dy[1]) + 1;
        if (!okX || !okY) add("unreachable", `${nm(o)} cannot be panned fully clear of the strip/HUD (free area ${fr.w.toFixed(0)}x${fr.h.toFixed(0)}, item ${r.w.toFixed(0)}x${r.h.toFixed(0)})`);
        if (opts.partial && r.h <= fr.h && r.x + r.w > 0 && r.x < vw && r.y + r.h > 0 && r.y < vh && (r.y < fr.y - 1 || r.y + r.h > fr.y + fr.h + 1)) add("partly-hidden", `${nm(o)} starts on screen but not clear of the strip/HUD, although it fits without panning`);
      });
    }

    /* (m) tiny text: body copy must render at 9 CSS px or more. Deliberate micro labels are static dim labels (qaFade) or qaTiny. */
    if (opts.tiny !== false) live.filter((o) => o instanceof PIXI.Text && String(o.text).trim() && !faded(o) && !o.qaTiny).forEach((t) => {
      const px = parseFloat(t.style.fontSize) * Math.abs(t.worldTransform.a); if (px < 9) add("tiny-text", `${nm(t)} renders at ${px.toFixed(1)} CSS px (min 9)`);
    });

    /* (k) text size consistency inside a qaGroup (15% tolerance) */
    const groups = {};
    live.filter((o) => o instanceof PIXI.Text && String(o.text).trim()).forEach((t) => { for (let p = t; p; p = p.parent) if (p.qaGroup) { (groups[p.qaGroup] = groups[p.qaGroup] || []).push(parseFloat(t.style.fontSize) * Math.abs(t.worldTransform.a)); break; } });
    Object.entries(groups).forEach(([g, sz]) => { const lo = Math.min(...sz), hi = Math.max(...sz); if (hi / lo > 1.15) add("text-size-mismatch", `group "${g}" text sizes range ${lo.toFixed(1)}..${hi.toFixed(1)} px`); });

    /* (l) tells: members of a qaTell group must be built identically (same fill colour, alpha, child classes) */
    const sig = (o, keep) => { const b = o.qaBody || o, gd = b.geometry && b.geometry.graphicsData ? b.geometry.graphicsData.map((d) => [d.fillStyle && d.fillStyle.color, d.fillStyle && d.fillStyle.alpha, d.lineStyle && d.lineStyle.width]) : null;
      const deep = []; (function w(n) { (n.children || []).forEach((c) => { if (c instanceof PIXI.Text) deep.push(c); else w(c); }); })(o); /* every Text inside: colour and face (size too where the group fixes it) */
      const tx = [...new Set(deep.map((c) => JSON.stringify([c.style.fill, c.style.fontFamily, c.style.fontWeight, o.qaTellSize ? c.style.fontSize : 0])))].sort();
      return JSON.stringify([gd, o.alpha, keep ? 0 : (o.children || []).map((c) => c.constructor.name), tx]); };
    const tg = {}; live.filter((o) => o.qaTell).forEach((o) => { (tg[o.qaTell] = tg[o.qaTell] || []).push(o); });
    Q._tellRef = Q._tellRef || {}; /* groups marked qaTellKeep are compared across states too (one answer card on screen at a time) */
    Object.entries(tg).forEach(([g, list]) => { const keep = list.some((o) => o.qaTellKeep); if (keep) list.forEach((o) => { const s = sig(o, true); if (Q._tellRef[g] === undefined) Q._tellRef[g] = s; else if (Q._tellRef[g] !== s) add("tell", `group "${g}" differs from its earlier look`); }); });
    Object.entries(tg).forEach(([g, list]) => { const sg = new Set(list.map((o) => sig(o, false))); if (list.length > 1 && sg.size > 1) add("tell", `group "${g}": ${list.length} objects built ${sg.size} different ways (a lie must not look different from a truth)`); });

    /* value tells: objects with qaTellVal() in one qaTellGroup (e.g. the pulse of every tray exhibit) must agree within 2% */
    const vg = {}; live.filter((o) => o.qaTellVal).forEach((o) => { (vg[o.qaTellGroup] = vg[o.qaTellGroup] || []).push(o.qaTellVal()); });
    Object.entries(vg).forEach(([g, v]) => { if (v.length > 1 && Math.max(...v) - Math.min(...v) > 0.02 * Math.max(...v)) add("tell", `group "${g}" values differ: ${v.map((x) => x.toFixed(3)).join(", ")}`); });

    /* (g) textures stay within 4096 (iOS GPU limit) */
    [...Object.values(PIXI.utils.BaseTextureCache), ...(app.renderer.texture.managedTextures || [])].forEach((b) => { if (b.realWidth > 4096 || b.realHeight > 4096) add("texture-size", `${b.realWidth}x${b.realHeight} texture exceeds 4096`); });
    return out;
  };
})();
