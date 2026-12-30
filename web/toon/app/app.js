// The app around the game: today's case, the album of cases, the player's rank, sign-in, results and sharing.
// The game itself (src/noel.js) is only loaded when somebody taps Play, then waits in the background when they leave.
import * as account from "./account.js";
import { card, ICONS } from "./art.js";
import { SITE } from "./config.js";
import { brag, clock, merge, streak } from "./progress.js";
import { createTorch, sky } from "./torch.js";
import * as views from "./views.js";
import { today } from "../src/today.js";

const query = new URLSearchParams(location.search);
const $ = (sel, from = document) => from.querySelector(sel);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const keep = {
  get(k, or) { try { return JSON.parse(localStorage.getItem(k)) ?? or; } catch { return or; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* a private window: it lasts until it is closed */ } },
};

async function open() {
  document.body.classList.add("shell");
  const app = $("#app"), days = await fetch("days.json").then((r) => r.json()), now = today(days);
  const challenge = { id: query.get("c"), beat: Math.min(1000, parseInt(query.get("beat"), 10) || 0) };
  const S = {
    days, now, tab: "today", user: null, online: account.online, google: false, preview: Boolean(days.open),
    results: keep.get("whodunit-results", []), muted: keep.get("whodunit-muted", false), install: null,
    /** The score a friend dared this player to beat, on the case they sent and no other. */
    beat: (id) => (id === challenge.id ? challenge.beat : 0),
    title: (id) => days.about[id]?.[0] ?? "Untitled", tagline: (id) => days.about[id]?.[1] ?? "",
    result: (id) => S.results.find((r) => r.id === id),
    going: (id) => { const s = keep.get(`whodunit-${id}-3`, null); return !S.result(id) && Boolean(s?.heard?.length || s?.found?.length); },
    get solvedDays() { return S.results.flatMap((r) => (r.day ? [r.day] : [])); },
    get run() { return streak(S.solvedDays, now.number); },
    /** Every case a player may open: all the days so far, newest first. The private preview has the lot. */
    get album() {
      const n = days.open ? days.order.length : Math.min(now.number, days.order.length);
      return Array.from({ length: n }, (_, i) => ({ id: days.order[i], number: i + 1 }));
    },
    number: (id) => days.order.indexOf(id) + 1,
  };
  let inside = false; // in the game, with the app behind it
  const known = S.album.some((c) => c.id === challenge.id);

  app.innerHTML = views.frame(S); app.dataset.tab = "today"; app.hidden = false;
  sky(`poster/${now.id}.webp`).then(({ hue, chroma }) => { app.style.setProperty("--hue", hue); app.style.setProperty("--chroma", chroma); $("meta[name=theme-color]", document).content = `oklch(0.235 ${chroma} ${hue})`; }).catch(() => null); // it keeps its usual night
  const torch = createTorch(() => (inside || $("#result").open ? null : $("#sheet[open] .hero .vista:not(.on)") ?? (S.tab === "today" && !$("#sheet").open ? $("#p-today > .vista:not(.on)") : null)), calm);
  const draw = (tab) => { $(`#p-${tab}`).innerHTML = views[tab](S); };
  const drawAll = () => ["today", "cases", "you"].forEach(draw);
  drawAll();

  /* ---------- moving about ---------- */
  const TABS = ["today", "cases", "you"];
  function show(tab) {
    if (tab === S.tab) { $(`#p-${tab}`).scrollTo({ top: 0, behavior: calm.matches ? "auto" : "smooth" }); return; }
    S.tab = tab; draw(tab);
    for (const t of TABS) { const p = $(`#p-${t}`); p.hidden = t !== tab; $(`#tabs [data-tab=${t}]`).setAttribute("aria-current", t === tab ? "page" : "false"); }
    app.dataset.tab = tab; torch.wake();
  }
  /** A sheet slides up over the page. It closes by its button, by a tap outside, by Escape or by pulling it down. */
  function sheet(name, html) {
    const d = $("#sheet"); d.dataset.name = name;
    d.innerHTML = `<div class="grab" aria-hidden="true"></div><button class="x" data-do="close" type="button" aria-label="Close">${ICONS.close}</button><div class="inner">${html}</div>`;
    if (!d.open) d.showModal();
    $(".inner", d).scrollTop = 0; torch.wake();
  }
  const close = () => { const d = $("#sheet"); if (d.open) d.close(); };
  function pull(d) {
    let y0 = null, y = 0, t0 = 0;
    d.addEventListener("pointerdown", (e) => { if (!e.target.closest(".grab, .hero") || e.target.closest("button")) return; y0 = e.clientY; y = 0; t0 = e.timeStamp; d.setPointerCapture(e.pointerId); d.style.transition = "none"; });
    d.addEventListener("pointermove", (e) => { if (y0 === null) return; y = Math.max(0, e.clientY - y0); d.style.translate = `0 ${y}px`; });
    const end = (e) => { if (y0 === null) return; const fast = y / Math.max(1, e.timeStamp - t0) > 0.6; y0 = null; d.style.transition = ""; d.style.translate = ""; if (y > 130 || (fast && y > 30)) d.close(); };
    d.addEventListener("pointerup", end); d.addEventListener("pointercancel", end);
    d.addEventListener("click", (e) => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right || e.clientY > r.bottom) d.close(); } });
  }
  pull($("#sheet")); $("#sheet").addEventListener("close", () => torch.wake());
  let toastEnds = 0;
  function toast(text) { const t = $("#toast"); t.textContent = text; if (t.matches(":popover-open")) t.hidePopover(); t.showPopover(); void t.offsetWidth; t.classList.add("up"); clearTimeout(toastEnds); toastEnds = setTimeout(() => t.classList.remove("up"), 3200); }

  /* ---------- into the game and back ---------- */
  const shell = (window.whodunit = { id: null, muted: S.muted, audio: null, game: null, solved, leave, mute(on) { S.muted = shell.muted = on; keep.set("whodunit-muted", on); } });
  let going = false;
  const openCase = (id, tile) => {
    // a page can only ever hold one case's rooms, so a second case starts from a fresh page
    if (shell.game && shell.game.id !== id) { sessionStorage.setItem("whodunit-open", id); location.reload(); return; }
    if (id === now.id && !S.preview) { show("today"); return; }
    const put = () => sheet("case", views.caseSheet(S, id)), art = tile && $(".vista", tile);
    if (!art || !document.startViewTransition || calm.matches) { put(); return; }
    // the picture in the album is the one that opens: it flies up into the sheet
    fly(art, () => { put(); return $("#sheet .hero .vista"); });
  };
  /** One picture moves from where it is to where `change` puts it. */
  function fly(from, change) {
    const d = $("#sheet"); let to = null;
    d.classList.add("swift"); from.style.viewTransitionName = "tile";
    const v = document.startViewTransition(() => { from.style.viewTransitionName = ""; to = change(); if (to) to.style.viewTransitionName = "tile"; });
    v.ready.catch(() => null); v.finished.finally(() => { if (to) to.style.viewTransitionName = ""; d.classList.remove("swift"); });
  }
  /** Closing a case sends its picture back to its place in the album, if that place can be seen. */
  function shut() {
    const hero = $("#sheet[open] .hero .vista"), home = hero && S.tab === "cases" ? $(`.tile[data-id="${$("#sheet [data-id]").dataset.id}"] .vista`) : null, r = home?.getBoundingClientRect();
    if (!r || r.bottom < 60 || r.top > innerHeight - 60 || !document.startViewTransition || calm.matches) close(); else fly(hero, () => { close(); return home; });
  }
  async function enter(id, again = false) {
    if (going) return;
    going = true;
    try { shell.audio ??= new (window.AudioContext || window.webkitAudioContext)(); shell.audio.resume(); } catch { /* no sound here; the captions carry it */ }
    account.note("play");
    const poster = $("#door"); poster.innerHTML = views.door(S, id);
    // the beam opens until the whole room is lit, and only then do we walk in
    const from = $("#sheet[open] .hero .vista") ?? $("#p-today > .vista"), to = $(".vista", poster);
    app.classList.add("opening"); await Promise.race([torch.open(), wait(380)]); // by then the light has reached the walls
    const step = () => { poster.hidden = false; void poster.offsetWidth; app.classList.add("entering"); close(); };
    // the picture on the page and the picture you walk into are the same one, growing until it is all there is
    if (document.startViewTransition && !calm.matches) {
      from.style.viewTransitionName = "place"; poster.classList.add("swift");
      const grow = document.startViewTransition(() => { from.style.viewTransitionName = ""; to.style.viewTransitionName = "place"; step(); });
      grow.ready.catch(() => null); grow.finished.finally(() => { to.style.viewTransitionName = ""; poster.classList.remove("swift"); });
    } else step();
    const least = wait(calm.matches ? 0 : 900);
    const here = shell.game?.id === id && shell.game.going && !again;
    try {
      if (!shell.game) { shell.id = id; await import("../src/noel.js"); try { sessionStorage.removeItem("whodunit-fresh"); } catch { /* fine */ } }
      await least;
      shell.game.pause(false);
      if (!here && S.going(id) && !again) { if (!(await shell.game.carryOn())) throw new Error("no answer from the server"); }
      else if (!here) shell.game.start();
    } catch (e) {
      console.warn(e); going = false; app.classList.remove("entering", "opening"); torch.reset(); poster.hidden = true;
      if (!shell.game) { // the site was updated while this page was open, so its code is gone: get the new page, once
        shell.id = null;
        try { if (!sessionStorage.getItem("whodunit-fresh")) { sessionStorage.setItem("whodunit-fresh", "1"); sessionStorage.setItem("whodunit-open", id); location.reload(); return; } } catch { /* say so instead */ }
      }
      sheet("trouble", views.trouble(id)); return;
    }
    await wait(120);
    inside = true; going = false;
    app.classList.add("away"); app.inert = true;
    try { history.pushState({ inside: true }, ""); } catch { /* the back button will simply leave the page */ }
    setTimeout(() => { if (inside) { poster.hidden = true; app.classList.remove("entering", "opening"); } }, 500);
  }
  function out() {
    if (!inside) return;
    inside = false; shell.game.pause(true); $("#door").hidden = true;
    app.inert = false; app.classList.remove("away", "entering", "opening"); drawAll(); torch.reset();
  }
  function leave() { if (!inside) return; out(); if (history.state?.inside) history.back(); }
  addEventListener("popstate", out);

  /* ---------- solved ---------- */
  async function solved({ id, secs, lost }) {
    const first = !S.result(id), was = S.results.map((r) => ({ ...r }));
    const r = first ? { id, secs: Math.round(secs), lost, day: id === now.id ? now.number : null, at: Date.now() } : S.result(id);
    const shown = first ? r : { ...r, secs: Math.round(secs), lost };
    if (first) { S.results = merge(S.results, [r]); keep.set("whodunit-results", S.results); }
    leave(); show(first && r.day ? "today" : S.tab);
    const d = $("#result"); d.innerHTML = views.result(S, shown, { first, was }); d.showModal();
    setTimeout(() => picture(shown), calm.matches ? 0 : 1500); // once the lights are up, so they come up smoothly
    if (!calm.matches) count($(".points b", d));
    if (navigator.vibrate && !calm.matches) setTimeout(() => navigator.vibrate(30), 700);
    account.note("solve");
    if (first) {
      const how = await account.finish(r), said = views.againstLine(how);
      if (said && d.open) $(".against", d).textContent = said;
      if (S.user) sync();
    }
  }
  function count(b) {
    const to = +b.textContent, t0 = performance.now() + 500, tick = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / 900)); b.textContent = Math.round(to * (1 - (1 - k) ** 4)); if (k < 1 && b.isConnected) requestAnimationFrame(tick); };
    b.setAttribute("aria-label", to); b.textContent = 0; requestAnimationFrame(tick);
  }

  /* ---------- sharing ---------- */
  let ready = null; // phones only allow sharing straight from a tap, so the picture is made beforehand
  function shareOf(r) {
    const p = views.points(r), link = new URL(window.whodunitLink ?? (SITE || location.origin + location.pathname));
    if (!window.whodunitLink) { link.searchParams.set("c", r.id); link.searchParams.set("beat", p); }
    return brag({ number: S.number(r.id), title: S.title(r.id), secs: r.secs, lost: r.lost, run: r.day === now.number ? S.run.length : 0, link: link.href });
  }
  function picture(r) {
    ready = { id: r.id, file: null };
    const mine = ready;
    card({ id: r.id, title: S.title(r.id), number: S.number(r.id), points: views.points(r), line: clock(r.secs) }).then((b) => { mine.file = new File([b], "whodunit.png", { type: "image/png" }); }).catch(() => null);
  }
  async function share(r) {
    const text = shareOf(r), file = ready?.id === r.id ? ready.file : null, touch = matchMedia("(pointer: coarse)").matches;
    account.note("share");
    try {
      if (touch && file && navigator.canShare?.({ files: [file] })) await navigator.share({ text, files: [file] });
      else if (touch && navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); toast("Copied. Paste it to a friend."); }
    } catch (e) { if (e.name !== "AbortError") sheet("copy", views.copySheet(text)); }
  }

  /* ---------- signing in ---------- */
  async function google() {
    if (S.google || !S.online || !(S.google = await account.hasGoogle())) return;
    const d = $("#sheet"); // unless they have already started on the email instead
    if (d.open && d.dataset.name === "signin" && !$("input", d)?.value) $(".inner", d).innerHTML = views.signIn(S);
  }
  async function sync() {
    try { S.results = merge(S.results, await account.sync(S.results)); keep.set("whodunit-results", S.results); drawAll(); }
    catch { toast("Couldn't reach your account. Your results are safe on this device."); }
  }
  function signedIn(user) {
    S.user = user; draw("you");
    if (user) { account.note("signin"); if ($("#sheet").dataset.name === "signin") close(); toast("Signed in. Your streak is safe."); sync(); }
  }
  async function busy(button, work, sorry) {
    button.disabled = true; button.classList.add("busy");
    try { await work(); } catch { toast(sorry); }
    button.disabled = false; button.classList.remove("busy");
  }

  const DO = {
    close: shut, tab: (b) => show(b.dataset.tab), case: (b) => openCase(b.dataset.id, b), run: () => show("you"),
    play: (b) => enter(b.dataset.id), again: (b) => enter(b.dataset.id, true),
    share: (b) => { const r = S.result(b.dataset.id); share(b.dataset.secs ? { ...r, secs: +b.dataset.secs, lost: +b.dataset.lost } : r); },
    done: () => $("#result").close(),
    how: () => sheet("how", views.how()), privacy: () => sheet("privacy", views.privacy()), install: async () => { if (S.install) { const e = S.install; S.install = null; e.prompt(); draw("you"); } else sheet("install", views.installSheet()); },
    signin: () => { if ($("#result").open) $("#result").close(); account.note("ask_signin"); sheet("signin", views.signIn(S)); google(); },
    google: (b) => (S.online ? busy(b, account.signInGoogle, "Couldn't reach Google. Try again.") : toast("Sign-in isn't switched on yet. Your results are saved on this device.")),
    sound: () => { shell.mute(!S.muted); shell.game?.mute(S.muted); draw("you"); },
    account: () => sheet("account", views.accountSheet(S)),
    signout: (b) => busy(b, async () => { await account.sync(S.results); await account.signOut(); S.results = []; keep.set("whodunit-results", []); S.user = null; close(); drawAll(); toast("Signed out. Sign in again to get your results back."); }, "Couldn't sign out. Check your connection and try again."),
    forget: (b) => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Tap again to delete everything"; return; } busy(b, async () => { await account.forget(); S.results = []; keep.set("whodunit-results", []); S.user = null; close(); drawAll(); toast("Your account and its results are gone."); }, "Couldn't delete it. Check your connection and try again."); },
    retry: (b) => { close(); enter(b.dataset.id); },
  };
  app.addEventListener("click", (e) => { const b = e.target.closest("[data-do]"); if (b && !b.disabled) DO[b.dataset.do](b); });
  const onPlay = (e) => Boolean(e.target.closest?.("[data-do=play]"));
  app.addEventListener("pointerover", (e) => torch.lean(onPlay(e))); app.addEventListener("focusin", (e) => torch.lean(onPlay(e)));
  // in the album the beam follows the mouse from picture to picture
  app.addEventListener("pointermove", (e) => { const v = e.pointerType === "mouse" && e.target.closest?.("button.tile")?.querySelector(".vista:not(.on)"); if (!v) return; const b = v.getBoundingClientRect(); v.style.setProperty("--bx", `${e.clientX - b.left}px`); v.style.setProperty("--by", `${Math.min(b.height, e.clientY - b.top)}px`); }, { passive: true });
  app.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = new FormData(e.target).get("email").trim();
    if (!S.online) { toast("Sign-in isn't switched on yet. Your results are saved on this device."); return; }
    busy($("button", e.target), async () => { await account.signInEmail(email); sheet("sent", views.sent(email)); }, "That didn't send. Check the address, or try again in a minute.");
  });
  $("#result").addEventListener("close", () => { drawAll(); torch.wake(); });
  torch.wake();
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); S.install = e; draw("you"); });
  setInterval(() => {
    if (inside || document.hidden) return;
    if (today(days).number !== now.number) { location.reload(); return; } // midnight: there is a new case
    for (const n of document.querySelectorAll("[data-countdown]")) n.textContent = views.countdown();
  }, 1000);

  account.note("visit");
  let back = null; try { back = sessionStorage.getItem("whodunit-open"); sessionStorage.removeItem("whodunit-open"); } catch { /* fine */ }
  if (back) { show("cases"); openCase(back); } else if (known && challenge.id !== now.id) openCase(challenge.id);
  try { const user = await account.start(signedIn); if (user) { S.user = user; draw("you"); if (query.has("code")) signedIn(user); else sync(); } } catch { /* offline: carry on without an account */ }
}

if (query.has("case") || query.has("bare")) import("../src/noel.js"); // the game by itself, for the tests
else open();
