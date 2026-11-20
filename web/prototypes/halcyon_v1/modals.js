/* Dialogs: labelled, modal, focus-trapped, focus returns to the opener. #app is inert while one is open. */
const Modal = (() => {
  let el = null, fid = null, opener = null, locked = false, acts = [], tick = null;
  const FOC = 'button:not([disabled]), [href], input, select, [tabindex]:not([tabindex="-1"])';

  function close(force) {
    if (!el || (locked && !force)) return;
    clearInterval(tick); tick = null;
    el.remove(); el = null; S.modal = null; locked = false;
    $("#app").inert = false;
    const back = (fid && document.querySelector(`[data-fid="${fid}"]`)) || (opener && opener.isConnected ? opener : null);
    if (back && !back.disabled) back.focus();
    if (!back || document.activeElement !== back) { const m = $("#app"); m.setAttribute("tabindex", "-1"); m.focus(); }
  }

  function open(o) {
    if (S.modal) return false;
    opener = document.activeElement; fid = o.fid || (opener && opener.dataset ? opener.dataset.fid : null);
    acts = o.actions || []; locked = !!o.locked; S.modal = o.id;
    el = document.createElement("div");
    el.className = "scrim";
    el.innerHTML = `<div class="dlg ${o.cls || ""}" role="dialog" aria-modal="true" aria-labelledby="dlg-t" aria-describedby="dlg-d" tabindex="-1">
      <h2 id="dlg-t" class="dlg-t cut">${o.title}</h2><div id="dlg-d" class="dlg-d">${o.body}</div>
      <div class="acts">${acts.map((a, n) => `<button type="button" class="btn ${a.cls || ""}" data-m="${n}"${a.auto ? " data-auto" : ""}${a.pressed === undefined ? "" : ` aria-pressed="${a.pressed}"`}>${a.label}</button>`).join("")}</div></div>`;
    $("#layer").appendChild(el);
    $("#app").inert = true;
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-m]");
      if (b) { const a = acts[b.dataset.m]; if (!a) return; if (!a.fn || a.fn() !== false) close(true); return; }
      if (e.target === el && !locked) close();
    });
    el.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !locked) { e.stopPropagation(); close(); return; }
      if (e.key !== "Tab") return;
      const f = [...el.querySelectorAll(FOC)].filter((x) => x.offsetParent !== null);
      if (!f.length) { e.preventDefault(); return; }
      const first = f[0], last = f[f.length - 1], dlg = el.firstElementChild;
      if (e.shiftKey && (document.activeElement === first || document.activeElement === dlg)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    const dlg = el.firstElementChild;
    (el.querySelector("[data-auto]") || el.querySelector(".acts button") || dlg).focus({ preventScroll: true });
    dlg.scrollTop = 0;
    if (o.live) live(o.live);
    if (o.onopen) tick = o.onopen(el);
    return true;
  }
  document.addEventListener("focusin", (e) => { if (el && !el.contains(e.target)) { const t = el.querySelector("[data-auto]") || el.firstElementChild; t.focus(); } });
  return { open, close, force: () => close(true) };
})();

const Modals = {
  force: () => Modal.force(),
  verdict(o, fid) {
    const sub = (t, b, cls) => Modal.open({ id: "verdict", fid, cls, title: t, body: b, live: t, actions: [{ label: "Got it", auto: 1 }] });
    if (o.kind === "proven") {
      const p = PROVEN[o.rule.proof];
      Modal.open({ id: "verdict", fid, cls: "proven", title: esc(p.head), live: p.head + " " + p.sub,
        body: `<p class="stamp-big cut" aria-hidden="true">Proven</p><p>${esc(p.sub)}</p><div class="says">${disc(o.who)}<blockquote>${esc(p.say)}<cite>${esc(SUS[o.who].name)}</cite></blockquote></div>`,
        actions: [{ label: "Got it", auto: 1 }] });
    } else if (o.kind === "early") sub("Not yet", `<p>${esc(o.rule.early || "That fits, but you can't prove it yet. Find something else first.")}</p><p class="note">No strike.</p>`, "early");
    else if (o.kind === "again") sub("Already proven", "<p>You have already broken that one. No strike.</p>", "early");
    else sub("No contradiction", `<p>That exhibit does not contradict that statement. That is a strike.</p><p class="note">${o.left} ${o.left === 1 ? "strike" : "strikes"} left.</p>`, "miss");
  },
  picker(key) {
    if (Engine.blocked()) return;
    const who = key === "who", r = recon(key), cur = S.sheet[key];
    const items = who ? ORDER.map((w, n) => ({ v: w, h: `${disc(w)}<b>${esc(SUS[w].name)}</b>` }))
      : r.opts.map((o, n) => ({ v: n, h: `<b class="cut">${esc(o)}</b>` }));
    const actions = items.map((it) => ({ label: it.h, cls: "choice" + (cur === it.v ? " on" : ""), pressed: cur === it.v, fn: () => Engine.setSlot(key, it.v) }));
    actions.push({ label: "Clear", cls: "ghost", fn: () => Engine.setSlot(key, null) }, { label: "Close", cls: "ghost" });
    const title = who ? "Who did it?" : r.q;
    Modal.open({ id: "slot", title: esc(title), body: `<p class="note">Your case sheet. You can change it any time.</p>`, actions, cls: "pick" });
  },
  accuse() {
    const ok = Engine.filled();
    const rows = SLOTS.map((s) => { const v = S.sheet[s.key];
      const txt = v === null ? "Not filled" : s.key === "who" ? SUS[v].name : recon(s.key).opts[v];
      return `<li><span class="label">${s.label}</span><b class="cut">${esc(txt)}</b></li>`; }).join("");
    Modal.open({ id: "accuse", title: "Confirm the case sheet",
      body: `<ul class="sheet-c">${rows}</ul><p class="note">${ok ? "Once you submit, the case is closed." : "Fill all four slots before you accuse."}</p>`,
      actions: [{ label: "Submit accusation", cls: "lamp", fn: () => (ok ? (setTimeout(Engine.submit, 0), true) : false) }, { label: "Back", cls: "dark", auto: 1 }] });
  },
  result(solved, struck) {
    const m = Engine.marks(), tags = m.map((x) => (x ? "✅" : "❌")).join("");
    const share = `Whodunit #${CASE.id}\n${tags}\nStrikes ${S.strikes}/${CASE.strikes}`;
    const head = solved ? "Solved" : struck ? "Case closed" : "Not solved";
    const k = CASE.killer, who = S.sheet.who;
    const recap = RECON.map((r, n) => `<li><span class="st ${m[n] ? "ok" : "no"}">${m[n] ? "Right" : "Wrong"}</span><b class="q">${esc(r.q)}</b><span class="w">${esc(r.opts[r.a])}. ${esc(r.why)}</span></li>`).join("")
      + `<li><span class="st ${m[3] ? "ok" : "no"}">${m[3] ? "Right" : "Wrong"}</span><b class="q">Who?</b><span class="w">${m[3] ? "You named the killer." : who ? "That was not the killer." : "No one was named."}</span></li>`;
    S.result = share;
    Voice.play("confession");
    Modal.open({ id: "result", locked: true, cls: "result " + (solved ? "proven" : "miss"), title: head, live: head,
      body: `${struck ? `<p>${CASE.strikes} wrong confrontations. The case is closed on you.</p>` : ""}
        <div class="says">${disc(k)}<blockquote>${esc(CASE.BREAK)}<cite>${esc(SUS[k].name)}, confession</cite></blockquote></div>
        <ul class="recap">${recap}</ul>
        <pre class="share" aria-label="Share card">${esc(share)}</pre>
        <p class="note" id="cd"></p>`,
      actions: [{ label: "Copy result", cls: "dark", fn: () => { try { navigator.clipboard.writeText(share).then(() => live("Copied."), () => live("Copy failed.")); } catch (e) { live("Copy failed."); } return false; } },
        { label: "Play again", cls: "lamp", auto: 1, fn: () => { Engine.reset(); return false; } }],
      onopen: (root) => {
        const cd = root.querySelector("#cd"), upd = () => { const n = new Date(), t = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1), s = Math.max(0, Math.floor((t - n) / 1000));
          cd.textContent = `Next case in ${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m ${s % 60}s`; };
        upd(); return setInterval(upd, 1000); } });
  }
};
