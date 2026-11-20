/* The game session (rules instance), the guided first move, and the "?" help card. Case words all come from CASE. */
(function () {
  const KEY = "masala_guided_seen";
  const seen = () => { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } };
  const mark = () => { try { localStorage.setItem(KEY, "1"); } catch (e) { /* storage blocked: the tour may repeat */ } };
  const G = STAGE.guide;

  F.newGame = () => { F.game = Rules.create(CASE); F.seenProofs = new Set(); F.guide.sel = null; F.guide.staged = null; F.guide.unmount(); F.guide.on = !seen(); if (F.tray) { F.tray.got = []; F.tray.root = null; F.tray.slots = []; } };

  /* The one allowed hint (v1 guided first move), now a small coach card that shows ONLY on a screen where its next step can be done:
     ask: the talk screen of that suspect · find: the hub (pick the room) and that room · pick / stage / confront: the talk screen and the board.
     ctx = { scene, who, room }. The card has its own dismiss (44pt): dismissing turns the tour off for good ("?" replays it). */
  F.guide = {
    on: !seen(), sel: null, staged: null, pair: G, node: null,
    step() {
      const v = F.game.view();
      if (v.broken[G.s]) return 5;
      if (!v.heard[G.s]) return 0;
      if (!v.found.includes(G.e)) return 1;
      if (F.guide.sel !== G.s) return 2;
      return F.guide.staged === G.e ? 4 : 3;
    },
    /* the words for the current step, or null when this screen is not where the step can be done */
    text(ctx) {
      if (!F.guide.on || !ctx) return null;
      const st = F.guide.step(), s = F.game.statement(G.s), sus = CASE.SUS[s.who].short, ex = CASE.EV[G.e].name, room = STAGE.exhibits[G.e].room, play = ctx.scene === "talk" || ctx.scene === "board";
      if (st === 0) return ctx.scene === "talk" && ctx.who === s.who ? `Start here: ask ${sus} the ${s.cardName} card.` : null;
      if (st === 1) return ctx.scene === "hub" ? `Search the ${room} for something that breaks ${sus}'s answer.` : ctx.scene === "search" && ctx.room === room ? "Sweep the torch. Something here proves a lie." : null;
      if (!play || (ctx.scene === "talk" && ctx.who !== s.who)) return null;
      if (st === 2) return `Tap ${sus}'s ${s.cardName} answer. It's a lie.`;
      if (st === 3) return `Now tap the ${ex} in your tray.`;
      if (st === 4) return "Press CONFRONT.";
      return null;
    },
    /* draw the card for this screen (idempotent: replaces the old one). y = top of the card in design units. Returns the node or null. */
    mount(root, ctx, y, fromBottom, opts) {
      F.guide.unmount(); F.guide.ctx = ctx; F.guide.root = root; F.guide.y = y; F.guide.fromBottom = fromBottom; F.guide.opts = opts;
      const t = F.guide.text(ctx); if (!t) return null;
      const n = (F.guide.node = F.ui.coach(root, t, y, F.guide.dismiss, opts)); if (fromBottom) n.y = y - n.h / 2; return n;
    },
    unmount() { F.guide.fallback = false; if (F.guide.node) { F.guide.node.destroy({ children: true }); F.guide.node = null; } },
    /* re-evaluate after any state change */
    refresh() { if (F.guide.root && F.guide.root.parent) F.guide.mount(F.guide.root, F.guide.ctx, F.guide.y, F.guide.fromBottom, F.guide.opts); },
    dismiss() { F.guide.on = false; mark(); F.guide.unmount(); F.sfx.blip && F.sfx.blip(0.8); gsap.delayedCall(0.3, () => F.settle(true)); },
    /* a scene asks first: true = the tap was the card's dismiss and is used up */
    hit(x, y) { const n = F.guide.node; if (!n || !n.x2) return false; const l = n.x2.toLocal({ x, y }, F.frame); if (Math.abs(l.x) <= n.x2.bw / 2 && Math.abs(l.y) <= n.x2.bh / 2) { F.guide.dismiss(); return true; } return false; },
    /* call after any state change: finishes the tour once its lie is broken */
    tick() { if (F.guide.on && F.game.view().broken[G.s]) { F.guide.on = false; mark(); F.guide.unmount(); } },
    replay() { F.guide.on = true; F.guide.sel = null; F.guide.staged = null; },
  };

  /* "?" : the rules, and a way to replay the guided move */
  F.help = () => {
    const sc = F.current; if (!sc || sc.modal) return;
    F.ui.modal({
      band: "HOW IT WORKS", tag: "rules card on a scrim",
      parts: [{ text: CASE.rules.head, size: 34, font: F.font.cut, weight: "900", gap: 12 }, ...CASE.rules.lines.map((t) => ({ text: t, size: 21, weight: "700", gap: 8 }))],
      buttons: [{ label: "First move", tap: "replay first move", fn: () => { F.guide.replay(); F.guide.refresh(); } },
        { label: F.snd ? "Sound on" : "Sound off", tap: "sound", keep: true, fn: (h) => { if (F.snd) F.sfx.disable(); else F.sfx.enable(); F.syncSound && F.syncSound(); h.buttons[1].children[1].text = F.snd ? "Sound on" : "Sound off"; } }, { label: "Close", color: F.pal.paper }],
    });
  };
})();
