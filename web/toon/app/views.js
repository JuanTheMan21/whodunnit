// What each screen of the app says. Every function takes the state and returns HTML; nothing here changes anything.
import { FLAME, GOOGLE, ICONS, STEPS, TACHE } from "./art.js";
import { against, best, career, clock, score, untilMidnight, verdict, week } from "./progress.js";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const s = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const num = (n) => n.toLocaleString("en-GB");
const button = (act, label, { id = "", kind = "main", more = "" } = {}) => `<button type="button" class="b ${kind}" data-do="${act}"${id ? ` data-id="${id}"` : ""} ${more}>${label}</button>`;
const lost = (n) => (n ? `${s(n, "candle")} lost` : "no candles lost");
/** Monty in a pool of torchlight. `size` is big, small or empty. */
const monty = (pose, size = "") => `<span class="monty ${size}"><img src="app/monty-${pose}.webp" alt="" draggable="false"></span>`;

const shot = (id, cls, wide, eager) => `<picture class="${cls}">${wide ? `<source media="(min-width: 900px), (orientation: landscape)" srcset="poster/${id}-wide.webp">` : ""}<img src="poster/${id}.webp" alt="" draggable="false"${eager ? "" : ' loading="lazy"'}></picture>`;
/** A crime scene: dark with a beam on it, or, once solved, with its lights on. */
const vista = (S, id, { wide = true, eager = true, on = Boolean(S.result(id)) } = {}) => `<span class="vista${on ? " on" : ""}">${on ? "" : shot(id, "dim", wide, eager) + shot(id, "halo", wide, eager)}${shot(id, "beam", wide, eager)}</span>`;

export const points = (r) => score(r);
export const countdown = () => untilMidnight();
export const againstLine = (how) => against(how ?? undefined);
const total = (S) => S.results.reduce((n, r) => n + score(r), 0);

export function frame() {
  const tab = (id, label) => `<button type="button" data-do="tab" data-tab="${id}" aria-current="${id === "today" ? "page" : "false"}">${ICONS[id]}<span>${label}</span></button>`;
  return `<main><section class="page" id="p-today"></section><section class="page" id="p-cases" hidden></section><section class="page" id="p-you" hidden></section></main>
    <nav id="tabs" aria-label="Main"><i class="glide"></i>${tab("today", "Today")}${tab("cases", "Cases")}${tab("you", "You")}</nav>
    <div id="door" hidden></div>
    <dialog id="sheet" aria-label="Details"></dialog><dialog id="result" aria-label="Your result"></dialog><div id="toast" role="status" popover="manual"></div>`;
}
/** What fills the screen while the rooms are being built: the same picture, lit, closing in. */
export const door = (S, id) => `${vista(S, id, { on: true })}<p>Going in<i></i><i></i><i></i></p>`;

const LINES = ["Everybody lies once. It's only polite.", "Four suspects, four lies, one moustache.", "Somebody did it. Somebody always does.", "I've brought my good hat. Shall we?", "Trust nobody. Except me, obviously.", "Mind the evidence on your way in."];
function says(S, id) {
  const r = S.result(id), run = S.run;
  if (S.beat(id) && !r) return `Your friend got ${S.beat(id)} on this one. Shall we?`;
  if (r) return score(r) >= 900 ? "Splendid work. I barely helped." : "Another one behind bars.";
  if (S.going(id)) return "There you are. Nobody has left the building.";
  if (run.length > 1 && !run.today) return `${run.length} days in a row. Let's make it ${run.length + 1}.`;
  return LINES[S.number(id) % LINES.length];
}
const line = (S, id) => `<p class="quip">${monty("hello", "small")}<span>${esc(says(S, id))}</span></p>`;
function doing(S, id) {
  const r = S.result(id);
  if (!r) {
    const on = S.going(id);
    return `<p class="tagline">${esc(S.tagline(id))}</p>${button("play", `${ICONS.play}<span>${on ? "Carry on" : "Play"}</span>`, { id })}${on ? button("again", "Start this case again", { id, kind: "text" }) : '<p class="hint">About 15 minutes, best with sound</p>'}`;
  }
  return `<p class="tagline"><strong>${num(score(r))} points.</strong> ${clock(r.secs)}, ${lost(r.lost)}.</p>${button("share", `${ICONS.share}<span>Challenge a friend</span>`, { id })}${button("again", "Play it again", { id, kind: "text" })}`;
}
function days(S) {
  const name = (n) => new Date(Date.now() - (S.now.number - n) * 864e5).toLocaleDateString("en-GB", { weekday: "narrow" });
  const said = { solved: "solved", covered: "covered by Monty", missed: "missed", today: "today, not solved yet", none: "before the first case" };
  return `<ol class="week">${week(S.solvedDays, S.now.number).map((d) => `<li class="${d.state}${d.n === S.now.number ? " now" : ""}" aria-label="${said[d.state]}"><i>${d.state === "covered" ? TACHE : FLAME}</i><span aria-hidden="true">${name(d.n)}</span></li>`).join("")}</ol>`;
}

export function today(S) {
  const id = S.now.id, r = S.result(id), run = S.run;
  return `${vista(S, id)}
    <header class="over"><p>${new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</p>
      <button type="button" class="chip${run.today ? " lit" : ""}" data-do="run" aria-label="${s(run.length, "day")} in a row">${FLAME}<b>${run.length}</b></button></header>
    <div class="stage">${line(S, id)}<h1>${esc(S.title(id))}</h1>${doing(S, id)}${r ? `<p class="hint">Next case in <time data-countdown>${countdown()}</time></p>` : ""}</div>`;
}

const tile = (S, { id, number }) => {
  const r = S.result(id), title = esc(S.title(id)), state = r ? `${num(score(r))} points` : S.going(id) ? "Half solved" : S.preview ? "Not solved" : id === S.now.id ? "Today" : `Case ${number}`;
  return `<li><button type="button" class="tile" data-do="case" data-id="${id}" aria-label="${title}, ${r ? `solved, ${score(r)} points` : S.going(id) ? "started" : "not solved yet"}">${vista(S, id, { wide: false, eager: false })}<strong>${title}</strong><span class="meta${r ? " won-it" : ""}">${r ? FLAME : ""}${state}</span></button></li>`;
};
const large = (title) => `<div class="mini" aria-hidden="true">${title}</div><h1 class="large">${title}</h1>`;
export function cases(S) {
  const all = S.album, got = all.filter((c) => S.result(c.id)).length, list = S.preview ? all : all.toReversed();
  return `<div class="column wide">${large("Cases")}<p class="lead">${got ? `${got} of ${all.length} solved.` : "Solve a case and its lights come on."} ${S.preview ? "This private preview has them all open." : ""}</p>
    <ul class="shelf">${list.map((c) => tile(S, c)).join("")}${S.preview ? "" : `<li><div class="tile"><span class="vista shut">${ICONS.lock}</span><strong>Next case</strong><span class="meta"><time data-countdown>${countdown()}</time></span></div></li>`}</ul></div>`;
}
export function caseSheet(S, id) {
  return `<div class="hero">${vista(S, id)}</div><div class="body"><h2>${esc(S.title(id))}</h2>${S.beat(id) && !S.result(id) ? line(S, id) : ""}${doing(S, id)}</div>`;
}

const row = (act, label, value = "", more = "") => `<li><button type="button" data-do="${act}" ${more}><span>${label}</span>${value ? `<em>${esc(value)}</em>` : ""}${ICONS.next}</button></li>`;
const fact = (label, value) => `<li><p><span>${label}</span><b>${value}</b></p></li>`;
export function you(S) {
  const n = S.results.length, run = S.run, all = total(S), c = career(all);
  return `<div class="column">${large("You")}
    <div class="rank">${monty(n ? "hello" : "think", "big")}<h2>${c.name}</h2>
      <div class="track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(c.part * 100)}" aria-label="Progress to the next rank"><i style="--part:${c.part}"></i></div><p>${c.next ? `${num(c.left)} points to ${c.next}` : "Monty is asking for lessons."}</p></div>
    <div class="group streak"><p><strong>${run.length ? `${s(run.length, "day")} in a row` : "No streak yet"}</strong><span>${run.length ? "Miss a day and Monty covers for you, once a week." : "Solve today's case to light the first one."}</span></p>${days(S)}</div>
    ${n ? `<ul class="group rows">${fact("Points", num(all))}${fact("Cases solved", n)}${fact("Longest streak", s(best(S.solvedDays), "day"))}</ul>` : ""}
    ${S.user ? `<ul class="group rows">${row("account", "Account", S.user.email)}</ul>` : S.online || S.preview ? `<div class="group invite"><p><strong>Keep your streak safe</strong><span>Sign in to have it on any phone.</span></p>${button("signin", "Sign in", { kind: "clear" })}</div>` : ""}
    <ul class="group rows"><li><button type="button" role="switch" aria-checked="${!S.muted}" data-do="sound"><span>Sound</span><i class="switch"></i></button></li>${row("how", "How to play")}${matchMedia("(display-mode: standalone)").matches ? "" : row("install", "Add to your home screen")}${row("privacy", "Privacy")}</ul></div>`;
}

export function result(S, r, { first, was }) {
  const p = score(r), beat = S.beat(r.id), before = career(was.reduce((n, x) => n + score(x), 0)), after = career(total(S)), up = first && after.rank > before.rank;
  return `<div class="won"><div class="lights">${vista(S, r.id, { on: false })}${monty("cheer", "stand")}</div>
    <h1 tabindex="-1" autofocus>${up ? `Promoted to ${after.name}` : verdict(p)}</h1>
    <p class="points"><b>${p}</b> points</p>
    <p class="sum">${clock(r.secs)}, ${lost(r.lost)}</p><p class="against">${beat && first ? (p > beat ? `You beat your friend's ${beat}` : p === beat ? `Level with your friend on ${beat}` : `Your friend is still ahead on ${beat}`) : first ? "" : "Your first score is the one that counts."}</p>
    ${first && r.day ? `<div class="run"><strong>${s(S.run.length, "day")} in a row</strong>${days(S)}</div>` : ""}
    <div class="act">${button("share", `${ICONS.share}<span>Challenge a friend</span>`, { id: r.id, kind: "dark", more: `data-secs="${r.secs}" data-lost="${r.lost}"` })}${!S.user && (S.online || S.preview) ? button("signin", "Save my streak", { kind: "clear" }) : ""}${button("done", "Done", { kind: "text" })}</div></div>`;
}

export const signIn = (S) => `<div class="body signin">${monty("read", "big")}<h2>Keep your streak safe</h2><p>Sign in and your score and streak follow you to any phone. You can always play without it.</p>
  ${S.online && !S.google ? "" : button("google", `${GOOGLE}<span>Continue with Google</span>`, { kind: "white" })}
  <form><label for="email">Or get a link by email</label><div><input id="email" name="email" type="email" autocomplete="email" placeholder="you@example.com" required><button class="b clear" type="submit">Send</button></div></form>
  <p class="note">No password, and no newsletters. <button type="button" class="link" data-do="privacy">What we keep</button></p></div>`;
export const sent = (email) => `<div class="body signin">${monty("write", "big")}<h2>Check your email</h2><p>We sent a sign-in link to <strong>${esc(email)}</strong>. Open it on this device. If it isn't there in a minute, look in your spam folder.</p>${button("close", "Got it")}</div>`;
export const accountSheet = (S) => `<div class="body"><h2>Account</h2><p>Signed in as <strong>${esc(S.user.email)}</strong>. Your results are saved to your account.</p>${button("signout", "Sign out", { kind: "clear" })}${button("forget", "Delete my account", { kind: "text danger" })}</div>`;
export const how = () => `<div class="body"><h2>How to play</h2><ol class="steps">
  <li>${STEPS.ask}<p><strong>Ask everyone</strong>Four suspects, three questions each. Every one of them tells exactly one lie.</p></li>
  <li>${STEPS.search}<p><strong>Search the rooms</strong>Gold stars mark the evidence, and some of it is only there to fool you.</p></li>
  <li>${STEPS.break}<p><strong>Break the lies</strong>On the case board, put what somebody said next to the thing that proves it false.</p></li>
  <li>${STEPS.name}<p><strong>Name the killer</strong>Read the body and the weapon again. Only one person fits.</p></li></ol>
  <p class="note">You start with 1,000 points. A wrong guess costs a candle and 75 points, and each minute after ten costs 10.</p></div>`;
export const privacy = () => `<div class="body prose"><h2>Privacy</h2><p><strong>Without an account,</strong> your results stay on this device. We count how many people open, start, finish and share a case, using a random number that carries no name. That number also lets us tell you how your score compares.</p><p><strong>If you sign in,</strong> we also keep your email address, whatever name your Google account shares, and your results, so they can follow you to another device.</p><p>There are no adverts, and we don't sell or pass on anything. To remove it all, open You, then Account, then Delete my account.</p></div>`;
export const installSheet = () => `<div class="body prose"><h2>Add to your home screen</h2><p><strong>On an iPhone:</strong> open this page in Safari, tap the Share button, then Add to Home Screen.</p><p><strong>On Android:</strong> open the browser's menu, then tap Add to Home screen or Install app.</p><p>It then opens full screen, like any other app.</p></div>`;
export const copySheet = (text) => `<div class="body"><h2>Copy and send</h2><p>This browser won't share for us. Press and hold to copy.</p><textarea readonly rows="5">${esc(text)}</textarea></div>`;
export const trouble = (id) => `<div class="body signin">${monty("think", "big")}<h2>The doors won't open</h2><p>The case didn't load. Check your connection and try again. Nothing you've done is lost.</p>${button("retry", "Try again", { id })}</div>`;
