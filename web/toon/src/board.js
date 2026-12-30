// The case board: who was where, every answer on a slip, every exhibit as a photo, red string where one breaks the
// other. Pick a slip, pick a photo, put it to them. Also holds the final accusation.
import { FORMAT } from "./catalog.js";
import { partDrawing, woundDrawing } from "./shapes.js";
import { brokenCount, isBroken, OUTSIDE, reallyThen, secret, whereabouts } from "./file.js";

const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls ?? "", ...(text !== undefined && { textContent: text }) });
const TAG = { proven: "Proven", alone: "No proof" };

const drawing = (d) => { const i = el("i", "hits"); i.innerHTML = d; return i; };

/** The same three lines for every suspect, whatever they lied about: said, really, hiding. */
export function suspectFile(C, state, id) {
  const w = whereabouts(C, state, id), s = secret(C, state, id), box = el("dl", `file ${w.status}`);
  const row = (label, ...nodes) => { const d = el("dd"); d.append(...nodes); box.append(el("dt", "", label), d); };
  if (w.status === "claimed") row("Says", el("span", "", w.said));
  else {
    if (w.moved) row("Said", el("s", "", w.said));
    row(state.time ? `At ${C.moment}` : "Really", el("strong", "", w.really), el("span", "tag", TAG[w.status]), el("small", "", `${w.text}. ${w.note}.`));
  }
  if (state.time && w.status !== "claimed") { const t = reallyThen(C, state, id); row(`At ${state.time}`, el("strong", "", t.really), el("span", `tag ${t.status}`, TAG[t.status]), el("small", "", `${t.note}.`)); }
  if (w.status !== "claimed" || state.found.some((e) => C.exhibits[e].kind === "body")) row("Hiding", el("span", s.known ? "" : "unknown", s.text));
  return box;
}

export function createBoard(C, root, { pictures, ask, onTest, onTime, onAccuse, onNudge, onClose, tap }) {
  let slip = null, photo = null, who = null, view = "board", state = null;
  const answer = { who: null, how: null, why: null }, ids = Object.keys(C.suspects);
  const BODY = Object.keys(C.exhibits).find((e) => C.exhibits[e].kind === "body");

  /** Faces on a floor plan. They move when a lie breaks, and turn solid when something proves it. */
  function plan() {
    if (state.time) return planThen();
    const box = el("section", "plan"), at = ids.map((id) => [id, whereabouts(C, state, id)]).filter(([, w]) => w.status !== "unasked");
    const spot = (w) => (w.status === "claimed" ? w.said : w.status === "proven" ? w.really : null);
    const rooms = el("div", "planrooms");
    const cell = (label, list, cls = "") => {
      const c = el("div", `cell ${cls}`), faces = el("div", "cellfaces");
      for (const [id, w] of list) {
        const f = el("figure", w.status), i = el("img"); i.src = pictures[id]; i.alt = "";
        f.append(i, el("figcaption", "", w.status === "claimed" ? `${C.suspects[id].name} says` : C.suspects[id].name));
        if (w.status === "alone") f.append(el("small", "", w.at ? `${w.really}, no proof` : w.really));
        faces.append(f);
      }
      c.append(el("strong", "", label), faces); rooms.append(c);
    };
    box.append(el("h3", "", `Who was where at ${C.moment}`));
    for (const [r, label] of Object.entries(C.rooms)) cell(r === C.scene ? `${label} (body found)` : label, at.filter(([, w]) => spot(w) === label), r === C.scene ? "scene" : "");
    if (at.some(([, w]) => spot(w) === OUTSIDE)) cell(OUTSIDE, at.filter(([, w]) => spot(w) === OUTSIDE));
    cell("Nothing proves where", at.filter(([, w]) => w.status === "alone"), "noalibi");
    box.append(rooms, ...whenAsked());
    return box;
  }
  /** The watch may be wrong. The player says when it really happened, and the floor plan moves to that minute. */
  function whenAsked() {
    const times = C.exhibits[BODY].times;
    if (!times || !state.found.includes(BODY)) return [];
    const box = el("div", "when"), row = el("div", "times"), said = el("p", "", `The watch stopped at ${C.moment}. Is that when ${C.victim.name} really died? Read the ticket on the strap, then choose.`);
    for (const t of times) {
      const b = el("button", "", t); b.type = "button"; b.dataset.time = t;
      b.onclick = async () => { tap(); b.disabled = true; const right = await onTime(t); if (right) return draw(); b.disabled = false; said.textContent = right === null ? "The line to headquarters has dropped. Try that again." : "That doesn't fit the ticket. Which way is a fast watch wrong?"; };
      row.append(b);
    }
    box.append(said, row); return [box];
  }
  function planThen() {
    const box = el("section", "plan"), rooms = el("div", "planrooms"), at = ids.map((id) => [id, reallyThen(C, state, id)]);
    const cell = (label, list, cls = "") => {
      const c = el("div", `cell ${cls}`), faces = el("div", "cellfaces");
      for (const [id, w] of list) { const f = el("figure", w.status), i = el("img"); i.src = pictures[id]; i.alt = ""; f.append(i, el("figcaption", "", C.suspects[id].name)); if (w.status === "alone") f.append(el("small", "", w.note)); faces.append(f); }
      c.append(el("strong", "", label), faces); rooms.append(c);
    };
    box.append(el("h3", "", `Who was where at ${state.time}, when it really happened`));
    for (const [r, label] of Object.entries(C.rooms)) cell(r === C.scene ? `${label} (murder)` : label, at.filter(([, w]) => w.at === r), r === C.scene ? "scene" : "");
    cell("Nobody saw them", at.filter(([, w]) => w.status === "alone"), "noalibi");
    box.append(rooms);
    const wait = at.filter(([, w]) => w.status === "waiting").map(([id]) => C.suspects[id].name);
    if (wait.length) box.append(el("p", "waiting", `Not placed yet: ${wait.join(", ")}. Break their lies first.`));
    return box;
  }
  /** What the wound looks like, to hold against the three things that could have made it. */
  function wound() {
    const m = C.exhibits[BODY].mark, box = el("div", "wound"), say = el("p");
    if (!m || !state.found.includes(BODY)) return [];
    say.append(el("strong", "", "The wound"), `${m.text}. Which weapon has a part that fits?`);
    box.append(drawing(woundDrawing(m.shape)), say); return [box];
  }
  function slipButton(key) {
    const [id, t] = key.split("."), line = C.suspects[id].says[t].line, b = el("button", `slip${state.broken[key] ? " broken" : ""}${slip === key ? " on" : ""}`);
    b.type = "button"; b.dataset.key = key;
    b.append(el("small", "", ask[t]), el("span", "said", `“${line}”`));
    b.setAttribute("aria-pressed", String(slip === key));
    b.disabled = isBroken(C, state, id); // one lie each: once it is found, their other answers are true
    b.onclick = () => { tap(); slip = slip === key ? null : key; draw(); };
    return b;
  }
  function person(id) {
    const s = C.suspects[id], box = el("article", "person"), head = el("header"), img = el("img"), n = el("div");
    img.src = pictures[id]; img.alt = "";
    n.append(el("h3", "", s.name), el("p", "", isBroken(C, state, id) ? "Lie broken. The rest is true." : s.job)); head.append(img, n); box.append(head);
    if (whereabouts(C, state, id).status !== "unasked") box.append(suspectFile(C, state, id));
    const heard = FORMAT.topics.map((t) => `${id}.${t}`).filter((k) => state.heard.includes(k));
    if (heard.length) heard.forEach((k) => box.append(slipButton(k)));
    else box.append(el("p", "empty", `Not questioned yet. ${s.name} is in the ${C.rooms[s.now].toLowerCase()}.`));
    return box;
  }
  function exhibit(id) {
    const x = C.exhibits[id], b = el("button", `photo${photo === id ? " on" : ""}`), img = el("img");
    b.type = "button"; b.dataset.exhibit = id; img.src = pictures[id]; img.alt = "";
    b.append(img, el("strong", "", x.name));
    if (x.kind === "weapon") b.append(el("small", "", x.part ? `Weapon? ${x.part.text}` : "Weapon?"));
    b.setAttribute("aria-pressed", String(photo === id));
    b.onclick = () => { tap(); photo = photo === id ? null : id; draw(); };
    return b;
  }
  function footer() {
    const f = el("footer"), go = el("button", "strong"), name = slip && C.suspects[slip.split(".")[0]].name;
    go.type = "button";
    if (photo) f.append(el("p", "read", C.exhibits[photo].text));
    else f.append(el("p", "read", slip ? "Now pick the evidence that proves it false." : state.found.length ? "Pick something they said, then the evidence that breaks it." : "Search for evidence first. Gold stars mark the spots."));
    if (slip && photo) { go.textContent = `Put it to ${name}`; go.id = "test"; go.onclick = () => { const s = slip, p = photo; slip = photo = null; onTest(s, p); }; f.append(go); }
    return f;
  }
  function pick(key, question, options, faces = false) {
    const f = el("fieldset"), row = el("div", faces ? "faces" : "choices");
    f.append(el("legend", "", question));
    for (const [id, text, small, img, part] of options) {
      const b = el("button", answer[key] === id ? "on" : ""); b.type = "button"; b.dataset.pick = `${key}-${id}`;
      if (img) { const i = el("img"); i.src = img; i.alt = ""; b.append(i); }
      if (part) b.append(drawing(partDrawing(part.shape)));
      b.append(el("span", "", text)); if (small) b.append(el("small", "", small));
      b.setAttribute("aria-pressed", String(answer[key] === id));
      b.onclick = () => { tap(); answer[key] = id; draw(); };
      row.append(b);
    }
    f.append(row); return f;
  }
  function accuse() {
    const box = el("section", "accuse"), weapons = Object.entries(C.exhibits).filter(([, x]) => x.kind === "weapon");
    box.append(el("h2", "", `Who killed ${C.victim.name}?`), el("p", "rule", "Look again at the body and the real weapon. Only one person fits everything."));
    box.append(...wound(), pick("how", "What was the weapon?", weapons.map(([e, x]) => [e, x.name, x.part?.text ?? "", pictures[e], x.part])));
    box.append(pick("who", "Who did it?", ids.map((id) => [id, C.suspects[id].name, TAG[(state.time ? reallyThen : whereabouts)(C, state, id).status], pictures[id]]), true));
    box.append(pick("why", "What were they hiding?", ids.map((id) => [id, C.suspects[id].secret.text])));
    const row = el("div", "row"), back = el("button", "", "Back to the board"), go = el("button", "strong", "Accuse"), stuck = el("button", "", "I'm stuck");
    back.type = go.type = stuck.type = "button"; go.id = "accuse"; go.disabled = !(answer.who && answer.how && answer.why);
    back.onclick = () => { tap(); view = "board"; draw(); };
    go.onclick = () => onAccuse({ ...answer });
    stuck.id = "stuck"; stuck.onclick = async () => { tap(); stuck.disabled = true; box.querySelector(".rule").textContent = await onNudge(); };
    row.append(back, stuck, go); box.append(row);
    return box;
  }
  function strings() {
    const svg = root.querySelector("svg"), cork = root.querySelector(".cork");
    if (!svg || !cork) return;
    const o = cork.getBoundingClientRect();
    svg.setAttribute("width", cork.scrollWidth); svg.setAttribute("height", cork.scrollHeight);
    svg.innerHTML = Object.entries(state.broken).map(([key, ex]) => {
      const a = root.querySelector(`[data-key="${key}"]`)?.getBoundingClientRect(), b = root.querySelector(`[data-exhibit="${ex}"]`)?.getBoundingClientRect();
      if (!a || !b) return "";
      const x1 = a.right - o.left, y1 = a.top - o.top + cork.scrollTop + 13, x2 = b.left - o.left + b.width / 2, y2 = b.top - o.top + cork.scrollTop + 8;
      return `<path d="M${x1} ${y1} Q${(x1 + x2) / 2} ${Math.max(y1, y2) + 34} ${x2} ${y2}"/><circle cx="${x2}" cy="${y2}" r="6"/>`;
    }).join("");
  }
  /** What still stands between the player and an accusation, in plain words. */
  function missing() {
    const left = FORMAT.suspects - brokenCount(C, state), weapons = Object.entries(C.exhibits).filter(([e, x]) => x.kind === "weapon" && !state.found.includes(e)).length;
    if (left) return `Break ${left === 1 ? "the last lie" : `${left} more lies`} first.`;
    if (!state.found.includes(BODY)) return `Look at ${C.victim.name} first, in the ${C.rooms[C.scene].toLowerCase()}.`;
    if (C.exhibits[BODY].times && !state.time) return "Set the real time of death first, at the top of this board.";
    if (weapons) return `Find the other possible weapon${weapons === 1 ? "" : "s"} first.`;
    return null;
  }
  function draw() {
    const top = root.querySelector(".cork, .accuse")?.scrollTop ?? 0, held = { ...document.activeElement?.dataset };
    root.replaceChildren();
    const bar = el("header", "bar"), close = el("button", "", "Close"), wait = missing();
    close.type = "button"; close.id = "closeboard"; close.onclick = () => { tap(); onClose(); };
    bar.append(el("h2", "", view === "board" ? "Case board" : "The accusation"), el("p", "", `${brokenCount(C, state)} of ${ids.length} lies broken`), close);
    root.append(bar);
    const refocus = () => { const again = held.key ? `[data-key="${held.key}"]` : held.exhibit ? `[data-exhibit="${held.exhibit}"]` : held.pick ? `[data-pick="${held.pick}"]` : null; if (again) root.querySelector(again)?.focus({ preventScroll: true }); };
    if (view === "accuse") { const a = accuse(); root.append(a); a.scrollTop = held.pick ? top : 0; refocus(); return; }
    const cork = el("div", "cork"), people = el("div", "people"), wall = el("div", "wall"), grid = el("div", "grid");
    [...ids].sort((a, b) => (b === who) - (a === who)).forEach((id) => people.append(person(id)));
    Object.keys(C.exhibits).forEach((id) => grid.append(state.found.includes(id) ? exhibit(id) : Object.assign(el("div", "photo missing"), { innerHTML: "<span>?</span>" })));
    const name = el("button", "strong", "Name the killer");
    name.type = "button"; name.id = "name"; name.disabled = !!wait; name.onclick = () => { tap(); view = "accuse"; draw(); };
    wall.append(name, el("p", "empty", wait ?? "Only when you're sure. A wrong accusation costs a candle."), ...wound(), el("h3", "", "Evidence"), grid);
    cork.innerHTML = '<svg aria-hidden="true"></svg>';
    cork.append(plan(), people, wall); root.append(cork, footer());
    cork.scrollTop = top; strings(); refocus();
  }
  addEventListener("resize", () => { if (!root.hidden) strings(); });
  return {
    open(s, suspect = null) { state = s; who = suspect; slip = photo = null; view = "board"; root.hidden = false; root.replaceChildren(); draw(); root.querySelector("#closeboard").focus({ preventScroll: true }); },
    close() { root.hidden = true; },
  };
}
