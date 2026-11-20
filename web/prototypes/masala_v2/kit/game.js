/* The game session (rules instance), the guided first move, and the "?" help card. Case words all come from CASE. */
(function () {
  const KEY = "masala_guided_seen";
  const seen = () => { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } };
  const mark = () => { try { localStorage.setItem(KEY, "1"); } catch (e) { /* storage blocked: the tour may repeat */ } };
  const G = STAGE.guide;

  F.newGame = () => { F.game = Rules.create(CASE); F.seenProofs = new Set(); F.guide.sel = null; F.guide.on = !seen(); if (F.tray) { F.tray.got = []; F.tray.root = null; F.tray.slots = []; } };

  /* The one allowed hint (v1's guided first move): 3 steps on one statement x exhibit pair. Non-blocking: it only coaches. */
  F.guide = {
    on: !seen(), sel: null, pair: G,
    step() {
      const v = F.game.view();
      if (v.broken[G.s]) return 3;
      if (!v.heard[G.s]) return 0;
      return F.guide.sel === G.s ? 2 : 1;
    },
    text() {
      if (!F.guide.on) return null;
      const st = F.guide.step(), s = F.game.statement(G.s), sus = CASE.SUS[s.who].short, ex = CASE.EV[G.e].name, v = F.game.view(), room = STAGE.exhibits[G.e].room;
      if (st === 0) return `First move, 1 of 3: ask ${sus} the ${s.cardName} card.`;
      if (st === 1) return `First move, 2 of 3: tap ${sus}'s answer to hold it up.`;
      if (st === 2) return v.found.includes(G.e) ? `First move, 3 of 3: now give it the ${ex} from your tray.` : `First move, 3 of 3: you need the ${ex}. Search the ${room}.`;
      return null;
    },
    /* call after any state change: finishes the tour once its lie is broken */
    tick() { if (F.guide.on && F.game.view().broken[G.s]) { F.guide.on = false; mark(); } },
    replay() { F.guide.on = true; F.guide.sel = null; },
  };

  /* "?" : the rules, and a way to replay the guided move */
  F.help = () => {
    const sc = F.current; if (!sc || sc.modal) return;
    F.ui.modal({
      band: "HOW IT WORKS", tag: "rules card on a scrim",
      parts: [{ text: CASE.rules.head, size: 34, font: F.font.cut, weight: "900", gap: 12 }, ...CASE.rules.lines.map((t) => ({ text: t, size: 21, weight: "700", gap: 8 }))],
      buttons: [{ label: "First move", tap: "replay first move", fn: () => { F.guide.replay(); F.guide.refresh && F.guide.refresh(); } },
        { label: F.snd ? "Sound on" : "Sound off", tap: "sound", keep: true, fn: (h) => { if (F.snd) F.sfx.disable(); else F.sfx.enable(); F.syncSound && F.syncSound(); h.buttons[1].children[1].text = F.snd ? "Sound on" : "Sound off"; } }, { label: "Close", color: F.pal.paper }],
    });
  };
})();
