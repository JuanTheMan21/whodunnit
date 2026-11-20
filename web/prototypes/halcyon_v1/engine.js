/* State and rules. Every handler returns early when a modal is open or the phase is wrong (T23 M5).
   The case ships to the client: accepted for the prototype only (m8). */
const SUS = CASE.SUS, ORDER = CASE.ORDER, CARDS = CASE.CARDS, EV = CASE.EV, ANS = CASE.ANS, RULES = CASE.RULES, PROVEN = CASE.PROVEN, RECON = CASE.RECON;
const SLOTS = [{ key: "at", label: "Where" }, { key: "torch", label: "With what" }, { key: "mark", label: "The mark" }, { key: "who", label: "Who" }];
const TUT = { s: "dex.where", e: "METER" };
const TUT_KEY = "halcyon_v1_tutorial_seen";
const tutSeen = () => { try { return !!localStorage.getItem(TUT_KEY); } catch (e) { return false; } };
const tutMark = () => { try { localStorage.setItem(TUT_KEY, "1"); } catch (e) { /* storage blocked: tour may repeat */ } };

const fresh = () => ({ phase: "intro", modal: null, strikes: 0, turned: {}, broken: {}, proofs: [], last: null,
  sheet: { at: null, torch: null, mark: null, who: null }, selS: null, selE: null, tut: false, result: null });
const S = fresh();

const live = (t) => { const l = $("#live"); l.textContent = ""; setTimeout(() => { l.textContent = t; }, 30); };
const stmt = (k) => { const [who, card] = k.split("."); return { who, card, c: CARDS.find((x) => x.id === card), a: ANS[who][card] }; };
const recon = (key) => RECON.find((r) => r.key === key);

const Engine = {
  blocked: () => !!S.modal || S.phase !== "play",
  tutStep: () => (!S.turned[TUT.s] ? 0 : S.selE !== TUT.e ? 1 : 2),
  /* While the guided move runs only its current target takes input. */
  tutAllows(act, d = {}) {
    if (!S.tut || act === "tutskip" || act === "sound") return true;
    const st = Engine.tutStep();
    return (st === 0 && act === "tile" && d.k === TUT.s) || (st === 1 && act === "ev" && d.id === TUT.e) || (st === 2 && act === "confront");
  },
  startTut() {
    if (Engine.blocked()) return;
    S.tut = true; S.selE = null; S.selS = S.turned[TUT.s] ? TUT.s : null;
    Board.render(); Board.tutFocus();
  },
  endTut() { if (!S.tut) return; S.tut = false; tutMark(); },
  tile(k) {
    if (Engine.blocked() || !Engine.tutAllows("tile", { k })) return;
    if (!S.turned[k]) { S.turned[k] = true; S.last = k; S.selS = k; const s = stmt(k); Voice.play(`${s.who}.${s.card}`); live(`${SUS[s.who].short}: ${s.a.line}`); }
    else S.selS = S.selS === k ? null : k;
    Board.render(); if (S.tut) Board.tutFocus();
  },
  ev(id) {
    if (Engine.blocked() || !Engine.tutAllows("ev", { id })) return;
    S.selE = S.selE === id ? null : id;
    Board.render(); if (S.tut) Board.tutFocus();
  },
  setSlot(key, v) {
    if (S.phase !== "play" || S.tut) return; /* called by the picker dialog itself, which holds S.modal */
    S.sheet[key] = v; Board.render();
  },
  confront() {
    if (Engine.blocked() || S.strikes >= CASE.strikes || !Engine.tutAllows("confront")) return;
    if (!S.selS || !S.selE) return;
    const rule = RULES.find((r) => r.s === S.selS && r.e === S.selE);
    const who = stmt(S.selS).who, fid = "t-" + S.selS;
    let out;
    if (rule && !(rule.needs || []).every((n) => S.proofs.includes(n))) out = { kind: "early", rule };
    else if (rule && S.broken[rule.s]) out = { kind: "again", rule };
    else if (rule) {
      if (!S.proofs.includes(rule.proof)) S.proofs.push(rule.proof);
      for (const k of PROVEN[rule.proof].lies) S.broken[k] = true;
      Voice.play("proof." + rule.proof);
      out = { kind: "proven", rule, who };
    } else {
      S.strikes++;
      out = { kind: "miss", left: CASE.strikes - S.strikes };
    }
    Engine.endTut();
    S.selS = S.selE = null;
    Board.render();
    if (out.kind === "miss" && S.strikes >= CASE.strikes) { S.phase = "over"; Modals.result(false, true); return; }
    Modals.verdict(out, fid);
  },
  marks() {
    const m = RECON.map((r) => S.sheet[r.key] === r.a);
    m.push(S.sheet.who === CASE.killer);
    return m;
  },
  filled: () => SLOTS.every((s) => S.sheet[s.key] !== null),
  accuse() {
    if (Engine.blocked()) return;
    Modals.accuse();
  },
  submit() {
    if (Engine.blocked() || !Engine.filled()) return false;
    S.phase = "over";
    const solved = Engine.marks().every(Boolean);
    Board.render();
    Modals.result(solved, false);
  },
  replayIntro() {
    if (Engine.blocked() || S.tut) return;
    const app = $("#app");
    S.phase = "intro"; app.inert = true;
    Intro.start(() => {
      S.phase = "play"; app.inert = false; Board.render();
      const d = app.querySelector("details.brief"); if (d) d.open = true;
      const b = app.querySelector('[data-fid="replay"]'); if (b) b.focus();
    });
  },
  reset() {
    Modals.force();
    Voice.stop(); Voice.cur = null;
    Object.assign(S, fresh(), { phase: "play" });
    Board.render(); window.scrollTo(0, 0);
    live("New game. Everything reset.");
  }
};

document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act]");
  if (!el || el.closest("#stage")) return;
  const a = el.dataset.act;
  if (a === "sound") { if (!S.modal) Voice.toggle(); return; }
  if (Engine.blocked() || !Engine.tutAllows(a, el.dataset)) return;
  if (a === "tile") Engine.tile(el.dataset.k);
  else if (a === "ev") Engine.ev(el.dataset.id);
  else if (a === "confront") Engine.confront();
  else if (a === "slot") Modals.picker(el.dataset.key);
  else if (a === "accuse") Engine.accuse();
  else if (a === "intro") Engine.replayIntro();
  else if (a === "help") Engine.startTut();
  else if (a === "tutskip") { Engine.endTut(); S.selS = S.selE = null; Board.render(); }
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("#stage [data-act='sound']");
  if (b) Voice.toggle();
});
