/* The board: one screen. Top bar, case sheet, 4x3 crew grid, exhibit shelf, what we know, confront tray. */
const Board = (() => {
  const cracks = (w) => Object.keys(S.broken).filter((k) => k.startsWith(w + ".")).length;

  const bar = () => `<div class="bar">
    <div class="strikes" role="img" aria-label="Strikes: ${S.strikes} of ${CASE.strikes}">${Array.from({ length: CASE.strikes }, (_, i) => `<i class="dot${i < S.strikes ? " hit" : ""}"></i>`).join("")}</div>
    <b class="brand cut">Whodunit <span>#${esc(CASE.id)}</span></b><span class="sp"></span>
    <button class="ibtn" type="button" data-act="help" data-fid="help" aria-label="Replay the guided walkthrough">?</button>
    ${sndBtn()}
    <button class="btn" type="button" data-act="accuse" data-fid="accuse">Accuse</button></div>`;

  const coach = () => {
    if (!S.tut) return "";
    const st = Engine.tutStep(), d = SUS.dex.short, t = stmt(TUT.s).a;
    const txt = [`Turn ${d}'s Where card.`, `${d} says "${t.short}". Tap the ${EV[TUT.e].name} to check it.`, "Now press Confront."][st];
    return `<div class="coach" role="group" aria-label="Guided move"><span class="step cut">${st + 1} / 3</span><span class="ctx">${esc(txt)}</span>
      <button type="button" class="chip" data-act="tutskip" data-keep data-fid="tutskip">Skip tour</button></div>`;
  };

  const sheet = () => `<section aria-label="Case sheet"><h2 class="sec cut">Case sheet</h2><div class="sheet">${SLOTS.map((s) => {
    const v = S.sheet[s.key], txt = v === null ? "" : s.key === "who" ? SUS[v].short : recon(s.key).opts[v];
    return `<button type="button" class="slot${v === null ? "" : " full"}" data-act="slot" data-key="${s.key}" data-fid="slot-${s.key}" aria-label="${s.label}: ${v === null ? "empty, tap to fill" : esc(txt)}">
      <span class="label">${s.label}</span><span class="val">${v === null ? '<em>Tap to fill</em>' : esc(txt)}</span></button>`; }).join("")}</div></section>`;

  const tile = (w, c) => {
    const k = w + "." + c.id, a = ANS[w][c.id], tut = S.tut && Engine.tutStep() === 0 && k === TUT.s ? " tut-on" : "";
    if (!S.turned[k]) return `<button type="button" class="tile ask${tut}" data-act="tile" data-k="${k}" data-fid="t-${k}" aria-label="${esc(SUS[w].short)}, ${esc(c.ask)} Turn the card.">${UI[c.icon]}<b class="cut">${esc(c.name)}</b></button>`;
    const br = S.broken[k];
    return `<button type="button" class="tile entry${br ? " lie" : ""}${S.last === k ? " now" : ""}" data-act="tile" data-k="${k}" data-fid="t-${k}" aria-pressed="${S.selS === k}" aria-label="${esc(SUS[w].short)}, ${esc(c.name)}${br ? ", proven lie" : ""}: ${esc(a.line)}">
      <span class="lbl">${UI[c.icon]}${esc(c.name)}</span><span class="txt">${esc(a.line)}</span>${br ? '<span class="stamp">Lie</span>' : ""}</button>`;
  };

  const crew = () => `<section aria-label="The crew"><h2 class="sec cut">The crew</h2><div class="grid">${ORDER.map((w) => `<div class="row">
    <div class="who">${disc(w, cracks(w))}<div><b class="cut">${esc(SUS[w].name)}</b><small>${esc(SUS[w].role)}</small><span class="tag">Mark: ${esc(SUS[w].mark)}</span></div></div>
    <div class="cards">${CARDS.map((c) => tile(w, c)).join("")}</div></div>`).join("")}</div></section>`;

  const shelf = () => { const sel = S.selE && EV[S.selE];
    return `<section aria-label="Exhibits"><h2 class="sec cut">Exhibits</h2><div class="exhibits">${Object.keys(EV).map((id) => { const e = EV[id], tut = S.tut && Engine.tutStep() === 1 && id === TUT.e ? " tut-on" : "";
      return `<button type="button" class="exhibit${tut}" data-act="ev" data-id="${id}" data-fid="e-${id}" aria-pressed="${S.selE === id}"><span class="hole">${e.no}</span>${ICON[id]}<span><b class="cut">${esc(e.name)}</b><small>${esc(e.short)}</small></span></button>`; }).join("")}</div>
    <div class="evdetail">${sel ? `<b class="cut">${esc(sel.title)}</b>${esc(sel.t)}` : "Tap an exhibit to read it."}</div></section>`; };

  const know = () => `<section class="notes" aria-label="What we know"><h2 class="cut">What we know</h2>${S.proofs.length
    ? `<ol>${S.proofs.map((p) => `<li><b class="cut">${esc(PROVEN[p].head)}</b><span>${esc(PROVEN[p].sub)}</span></li>`).join("")}</ol>`
    : '<p class="empty">Nothing proven yet. Turn a card, pick an exhibit that contradicts it, then Confront.</p>'}</section>`;

  const tray = () => { const a = S.selS && stmt(S.selS), e = S.selE && EV[S.selE], ready = a && e, tut = S.tut && Engine.tutStep() === 2 ? " tut-on" : "";
    const so = S.phase !== "play" || S.strikes >= CASE.strikes;
    return `<div class="tray"><div class="pick"><span class="label">Statement</span><span class="v">${a ? `${esc(SUS[a.who].short)}, ${esc(a.c.name)}: ${esc(a.a.short)}` : "Pick a turned card"}</span>
      <span class="label">Exhibit</span><span class="v">${e ? `${e.no}. ${esc(e.name)}` : "Pick an exhibit"}</span></div>
      <button type="button" class="btn lamp${tut}" data-act="confront" data-fid="confront"${ready && !so ? "" : " disabled"}>Confront</button></div>`; };

  const rules = () => `<details class="brief"><summary>The rules</summary><p><b>${esc(CASE.rules.head)}</b></p>${CASE.rules.lines.map((l) => `<p>${esc(l)}</p>`).join("")}<p><button type="button" class="chip" data-act="intro" data-fid="replay">Replay intro</button></p></details>`;

  function render() {
    const app = $("#app"), f = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.fid : null;
    app.classList.toggle("tutoring", !!S.tut);
    app.innerHTML = `<div class="head">${bar()}${coach()}</div><main id="main" class="main">${sheet()}${crew()}${shelf()}${know()}${rules()}</main>${tray()}`;
    S.last = null;
    if (f && !S.modal) { const n = app.querySelector(`[data-fid="${f}"]`); if (n && !n.disabled) n.focus({ preventScroll: true }); }
  }
  function tutFocus() {
    const t = document.querySelector(".tut-on");
    if (t) t.scrollIntoView({ block: "center", behavior: motion() ? "smooth" : "auto" });
    const c = document.querySelector(".coach .ctx"); if (c) live(c.textContent);
  }
  function fatal(err) {
    const b = $("#boot"); b.hidden = false;
    b.innerHTML = `Case file failed<p>Something went wrong loading this case. Reload the page to try again.</p>`;
    console.warn("[halcyon] boot failed", err);
  }
  function boot() {
    try {
      if (!window.CASE) throw new Error("case.js missing");
      $("#boot").hidden = true;
      Intro.start(() => {
        S.phase = "play"; $("#app").hidden = false; render();
        if (!tutSeen()) Engine.startTut();
      });
    } catch (e) { fatal(e); }
  }
  return { render, tutFocus, boot };
})();
Board.boot();
