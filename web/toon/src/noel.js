// The game: walk the place, question, search, break the lies on the board, accuse, chase.
// All story comes from one case file (index.html?case=NAME). This file only knows how to stage a case of that shape.
import * as THREE from "three";
import { createBoard, suspectFile } from "./board.js";
import { createActor, dressed } from "./cast.js";
import { FORMAT, QUESTIONS } from "./catalog.js";
import { FACES, OUTFITS, PEOPLE } from "./people.js";
import { createChase } from "./chase.js";
import { buildOutside, createSnow } from "./church.js";
import { problems } from "./fair.js";
import { brokenCount, isBroken } from "./file.js";
import { createFilm } from "./film.js";
import { BOUNDS, PLAN, roomsFor, solidsFor, STANDS, VICTIMS } from "./layout.js";
import { createMarks } from "./marks.js";
import { bake } from "./set.js";
import { every, MONTY, shotsFor } from "./opening.js";
import { askerFor, learn } from "./seal.js";
import { skyFor } from "./skies.js";
import { createSound } from "./sound.js";
import { buildPlace } from "./stage.js";
import { createPress, lights } from "./style.js";
import { readTime } from "./talk.js";
import { brag, streak, today } from "./today.js";
import { Ground, readInput, Walker } from "./walk.js";

const $ = (id) => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const picked = () => { try { return sessionStorage.getItem("whodunit-case"); } catch { return null; } };
const read = (f) => fetch(f).then((r) => (r.ok ? r.json() : Promise.reject(new Error(f))));
const DAYS = await read("days.json"), NOW = today(DAYS);
const name = (new URLSearchParams(location.search).get("case") ?? picked() ?? NOW.id).replace(/[^a-z0-9-]/g, "");
const [full, recorded, shared] = await Promise.all([read(`case/${name}.json`), read(`voice/${name}/words.json`).catch(() => ({})), read("voice/every/words.json").catch(() => ({}))]);
const asker = askerFor(full), C = asker.C;
const film = { shots: shotsFor(C) };
if (!full.sealed) problems(full).forEach((p) => console.error("unfair case:", p));
const ASK = Object.fromEntries(FORMAT.topics.map((t) => [t, QUESTIONS[t](C)])), ROOMS = roomsFor(C), ROOM_IDS = Object.keys(C.rooms);
const BODY = Object.keys(C.exhibits).find((e) => C.exhibits[e].kind === "body");

/* ---------- stage ---------- */
const renderer = new THREE.WebGLRenderer({ canvas: $("view"), antialias: false, powerPreference: "high-performance" });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const press = createPress(renderer), look = press.look;
const camera = new THREE.PerspectiveCamera(30, 1, 1, 70);
camera.layers.enable(1);
const inside = new THREE.Scene(), outside = new THREE.Scene();
let scene = inside;
lights(inside, 11.5); lights(outside, 9);
const spots = buildPlace(C);
const inFront = Object.values(spots.props).filter((p) => p.front).map((p) => p.group);
bake(spots.world, [...spots.flames, ...spots.smoke, ...inFront]);
inside.add(spots.world);
const winter = C.set === "church", hill = buildOutside();
bake(hill, []);
const flakes = createSnow(260, 0.045, [22, 11, 16]);
outside.add(hill, flakes);
function sky(a, b) { press.beyond(null); look.rayA.value.set(a); look.rayB.value.set(b); }
const night = () => press.beyond(skyFor(C));
night();

const player = createActor("sleuth");
const MUFFLERS = ["leaf", "chilli", "leaf", "turmeric"], IDS = Object.keys(C.suspects);
const cast = Object.fromEntries(IDS.map((id, i) => [id, createActor(id, null, winter ? { extras: ["muffler"], muffler: MUFFLERS[i] } : dressed(id, OUTFITS[C.suspects[id].outfit], FACES[id][C.suspects[id].face ?? 0]))]));
cast.victim = createActor(C.victim.look);
for (const a of [player, ...Object.values(cast)]) { a.fps = 60; a.root.rotation.order = "YXZ"; inside.add(a.root); }
const ground = new Ground(solidsFor(C), BOUNDS);
const me = new Walker(ground, 2.7, 0.8);
const floorAt = VICTIMS[ROOM_IDS.indexOf(C.scene)];

function toCrime() {
  const free = Object.fromEntries(ROOM_IDS.map((r, i) => [r, [...STANDS[i]]]));
  for (const [id, s] of Object.entries(C.suspects)) {
    const [x, z] = free[s.now].shift(), a = cast[id];
    a.root.visible = true; a.root.position.set(x, 0, z); a.act = "idle"; a.mood = "calm"; a.root.rotation.x = 0; a.quiet();
  }
  const n = cast.victim;
  n.root.visible = true; n.act = "dead"; n.yaw = Math.PI / 2; n.root.position.set(floorAt[0] + 0.8, 0.36, floorAt[1] - 0.08); n.root.rotation.x = -Math.PI / 2; n.quiet();
  player.root.visible = true;
  clearView(null);
}

/** Nothing may stand between the camera and its subject: not a person before a clue, nor a prop before a face. */
function clearView(spot, face = false) {
  for (const id of Object.keys(C.suspects)) { const p = cast[id].root.position; cast[id].root.visible = !spot || Math.abs(p.x - spot.look[0]) > 1.9 || p.z < spot.look[2]; }
  for (const g of inFront) g.visible = !face;
}

/* ---------- markers ---------- */
const marks = createMarks(inside, C, spots.props, cast);
let showMarks = true;
const todo = (id) => showMarks && (mode === "walk" || film_.on) && (C.exhibits[id] ? !state.found.includes(id) : FORMAT.topics.some((q) => !state.heard.includes(`${id}.${q}`)));
/** Arrows at the screen edges for anything still to do in this room that the camera cannot see. */
const edge = { left: null, right: null };
const roomAt = (x) => ROOM_IDS.find((r) => x >= ROOMS[r][0] && x < ROOMS[r][1]);
// an arrow that is showing stays a little longer, so it never flickers when something sits right at the edge
const reach = (side) => ($(side).hidden ? 24 : 64);
const sideOf = (x) => (x < reach("left") ? "left" : x > innerWidth - reach("right") ? "right" : null);
function edges() {
  edge.left = edge.right = null;
  if (mode === "walk") for (const t of things()) {
    if (!marks.of(t.id).visible || roomAt(t.x) !== roomAt(me.pos.x)) continue;
    const side = sideOf(onScreen(t.x, t.y, t.z)[0]);
    if (side && (!edge[side] || Math.abs(t.x - me.pos.x) < Math.abs(edge[side].x - me.pos.x))) edge[side] = t;
  }
  if (mode === "chase") { const p = cast[C.killer].root.position, side = sideOf(onScreen(p.x, 0.8, p.z)[0]); if (side) edge[side] = { runner: true }; }
  for (const side of ["left", "right"]) $(side).hidden = !edge[side];
}

/* ---------- state ---------- */
const KEY = `whodunit-${C.id}-3`;
const fresh = () => ({ heard: [], said: [], found: [], broken: {}, candles: 5, relit: 0, secs: 0 });
let state = fresh(), mode = "load", target = null, focus = null, stride = 0, shake = 0, saved = null;
try { saved = JSON.parse(localStorage.getItem(KEY)); if (!Array.isArray(saved?.said)) saved = null; } catch { saved = null; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private window: just play on */ } };
const FILM_LINES = film.shots.map((s) => s.clip);
const sound = createSound(["found", "caught", "wrong", "tap", "paper", "step", "power", "thud", "toll"], ["music", "chase"], `voice/${name}`, new Set([...Object.keys(recorded), ...Object.keys(shared)]));
sound.fetchEarly(FILM_LINES);
const setMode = (m) => { mode = document.body.dataset.mode = m; };

function hud() {
  const n = brokenCount(C, state), them = C.suspects[C.killer]?.name;
  $("goal").textContent = focus?.win ? "Case closed." : mode === "chase" ? (chase.slips ? `${them} slipped free! ${chase.slips === 1 ? "Two more grabs." : "One more grab."}` : `${them} is running! Hit Dash when you're close.`)
    : !state.heard.length && !state.found.length ? "Question everyone. Search every gold star."
    : n < FORMAT.suspects ? `${n} of 4 lies broken. ${state.found.length} of ${Object.keys(C.exhibits).length} pieces of evidence found.`
    : state.found.includes(BODY) ? "Every lie is broken. Open the board and name the killer." : `Every lie is broken. Now look at ${C.victim.name}.`;
  $("candles").replaceChildren(...Array.from({ length: 5 }, (_, i) => Object.assign(document.createElement("i"), { className: i < state.candles ? "" : "out" })));
  $("candles").setAttribute("aria-label", `${state.candles} of 5 candles left`);
  for (const b of $("rooms").children) {
    const left = Object.entries(C.exhibits).filter(([id, x]) => x.room === b.dataset.room && !state.found.includes(id)).length;
    b.lastChild.textContent = left ? ` ${left}` : "";
  }
}

/* ---------- speaking ---------- */
let speaking = null;
const secretClips = {}; // names of the recordings that would give something away, learned as they are earned
function hush() { sound.hush(); speaking = null; for (const a of Object.values(cast)) a.quiet(); }
/** One line, acted. Recorded if there is a recording; otherwise the words are mumbled at reading speed. */
async function speak(a, key, text, lying = false) {
  hush();
  const mine = (speaking = { a, key }), d = await sound.say(secretClips[key] ?? key);
  if (speaking !== mine) return;
  const secs = d || readTime(text);
  a.say(text, secs, clock.elapsedTime, lying);
  if (!d) sound.mumble(text, secs, PEOPLE[a.id]?.pitch ?? 220);
}

/* ---------- cards ---------- */
/** why: one plain sentence of proof. file: a suspect whose summary (said, really, hiding) goes on the card. */
function card({ img, title, sub = "", text, tone = "", buttons, why = "", file = null }) {
  $("cardimg").src = img; $("cardtitle").textContent = title; $("cardsub").textContent = sub; $("cardtext").textContent = text;
  $("cardwhy").textContent = why; $("cardwhy").hidden = !why;
  $("cardfile").replaceChildren(...(file ? [suspectFile(C, state, file)] : [])); $("cardfile").hidden = !file;
  $("card").className = tone;
  $("cardbuttons").replaceChildren(...buttons.map(([label, act, kind = ""]) => { const b = Object.assign(document.createElement("button"), { type: "button", textContent: label, className: kind }); b.onclick = act; return b; }));
  $("card").hidden = false; $("card").scrollTop = 0;
  setMode("card");
  $("cardbuttons").querySelector("button")?.focus({ preventScroll: true });
}
function walkOn() { hush(); $("card").hidden = true; board.close(); focus = null; target = null; setMode("walk"); hud(); }
function openBoard(id = null) { hush(); sound.play("paper", 0.6); $("card").hidden = true; setMode("board"); board.open(state, id); }

function talk(id, said = null, again = false) {
  const s = C.suspects[id], a = cast[id], key = `${id}_${said ?? "hello"}`, broken = !!said && !!state.broken[`${id}.${said}`];
  const line = said ? s.says[said].line : s.hello, first = !state.said.includes(key);
  focus = { a, solo: false };
  // a line is performed once. After that it is only written down, unless the player asks to hear it again
  if (first) { state.said.push(key); save(); }
  if (first || again) speak(a, key, line, said === s.lie && !broken); else hush();
  card({
    img: pictures[id], title: s.name, sub: said ? ASK[said] : s.job, text: `“${line}”`, tone: broken ? "talk false" : "talk", file: isBroken(C, state, id) ? id : null,
    buttons: [
      ...FORMAT.topics.map((q) => [ASK[q], () => { const k = `${id}.${q}`; if (!state.heard.includes(k)) { state.heard.push(k); save(); } talk(id, q); }, `ask${state.heard.includes(`${id}.${q}`) ? " done" : ""}${said === q ? " now" : ""}`]),
      ...(!isBroken(C, state, id) && state.heard.some((k) => k.startsWith(id)) ? [["That's a lie", () => openBoard(id), "strong"]] : []),
      ...(!first && !again ? [["Hear it again", () => talk(id, said, true)]] : []),
      ["Leave", walkOn],
    ],
  });
}
function search(id) {
  const x = C.exhibits[id], first = !state.found.includes(id);
  if (first) { state.found.push(id); save(); sound.play("found", 0.7); } else sound.play("paper", 0.5);
  focus = { spot: spots.props[id] };
  card({ img: pictures[id], title: x.name, sub: x.kind === "weapon" ? "Could this be the weapon?" : first ? "Added to your case board" : "On your case board", text: x.text, tone: "find", buttons: [["Keep looking", walkOn, "strong"], ["Open the board", () => openBoard()]] });
}
/** Ask who knows. If the line drops, nothing is lost and nothing is charged. */
async function wait(question, img) {
  board.close(); setMode("card"); card({ img, title: "One moment", text: "Monty strokes his moustache.", buttons: [] });
  try { return await question; }
  catch { card({ img, title: "No answer", text: "The line to headquarters has dropped. Nothing was lost. Try that again.", tone: "miss", buttons: [["Back to the board", () => openBoard(), "strong"], ["Keep looking", walkOn]] }); return null; }
}
async function put(key, exhibit) {
  const [id] = key.split("."), s = C.suspects[id], a = cast[id];
  focus = { a, solo: true };
  const got = await wait(asker.test(key, exhibit), pictures[id]);
  if (!got) return;
  const { verdict } = got;
  learn(C, exhibit, got); if (got.clip) secretClips[`${id}_caught`] = got.clip;
  if (verdict === "breaks") {
    state.broken[key] = exhibit;
    save(); sound.play("caught", 0.8); shake = 0.5; a.mood = "panic"; a.jolt(clock.elapsedTime); comic("CAUGHT!");
    setTimeout(() => { a.mood = "calm"; }, 1300);
    card({ img: pictures[id], title: "Lie broken", sub: s.name, why: C.exhibits[exhibit].so, text: `“${s.caught}”`, tone: "broken", file: id, buttons: [["Back to the board", () => openBoard(id), "strong"], ["Keep looking", walkOn]] });
    setTimeout(() => { if (mode === "card" && focus?.a === a) speak(a, `${id}_caught`, s.caught); }, 900);
  } else if (verdict === "near") {
    sound.play("tap", 0.6);
    card({ img: pictures[id], title: "Not quite", sub: "No candle lost", text: got.hint, tone: "near", buttons: [["Back to the board", () => openBoard(id), "strong"], ["Keep looking", walkOn]] });
  } else {
    speak(a, `${id}_miss`, s.miss);
    miss(`“${s.miss}”`, id);
  }
  hud();
}
function miss(text, id) {
  sound.play("wrong", 0.8);
  state.candles -= 1;
  const dark = state.candles <= 0;
  if (dark) { state.candles = 5; state.relit += 1; }
  save(); hud();
  card({
    img: pictures[id], title: dark ? "The candles are out" : "That doesn't hold up", sub: dark ? "" : `${state.candles} of 5 candles left`,
    text: dark ? "Nobody can blame you for guessing in the dark. Light five more, and keep everything you've found." : text, tone: "miss",
    buttons: [[dark ? "Light them again" : "Back to the board", () => openBoard(), "strong"], ["Keep looking", walkOn]],
  });
}
/** answer: { who, how: an exhibit, why: the suspect whose secret it is } */
async function accuse(answer) {
  const got = await wait(asker.accuse(answer), pictures[BODY]);
  if (!got) return;
  const { right } = got;
  learn(C, null, got); if (got.clip) secretClips.confession = got.clip;
  if (right < 3) { focus = { spot: spots.props[BODY] }; miss(right ? `${right} of your 3 answers ${right === 1 ? "fits" : "fit"} the evidence. Go through the board again.` : "None of that fits the evidence.", BODY); return; }
  const a = cast[C.killer];
  focus = { a, solo: true }; a.mood = "panic"; a.jolt(clock.elapsedTime); shake = 0.5; sound.song("chase"); sound.play("caught", 0.8); comic("AHA!");
  card({ img: pictures[C.killer], title: `${C.suspects[C.killer].name} makes a run for it!`, text: "The doors are shut. They can't get far. You'll give chase by yourself. Steer to cut them off, and hit Dash when you're close.", tone: "broken", buttons: [["After them!", startChase, "strong"]] });
}

/* ---------- the chase ---------- */
const chase = createChase({
  ground, me, sound, stick: () => input.get(), lean: (o, w) => lean(o, w),
  onSlip() { shake = 0.35; sound.play("wrong", 0.5, 1.5); comic("WHOOPS!"); hud(); },
  onCaught: () => nab(cast[C.killer]),
});
function startChase() { hush(); $("card").hidden = true; focus = null; setMode("chase"); chase.start(cast[C.killer]); hud(); }
function nab(a) {
  setMode("nabbed"); sound.song(null); sound.play("caught", 0.9); shake = 0.6; comic("GOTCHA!");
  a.act = "caught"; a.mood = "calm"; a.yaw = 0; a.lean = 0;
  const sides = [-1, 1].map((k) => ground.push({ x: a.root.position.x + k * 1.1, y: a.root.position.z + 0.15 }));
  const best = sides.sort((p, q) => Math.abs(q.x - a.root.position.x) - Math.abs(p.x - a.root.position.x))[0];
  me.stop(); me.vel = { x: 0, y: 0 }; me.pos = { ...best }; me.yaw = 0; player.act = "cheer"; player.lean = 0;
  focus = { a, solo: false, win: true };
  hud();
  setTimeout(() => {
    sound.song("music"); speak(a, "confession", C.ending.confession);
    card({ img: pictures[a.id], title: "Caught!", sub: C.suspects[a.id].name, text: `“${C.ending.confession}”`, tone: "broken", buttons: [["Close the case", closeCase, "strong"]] });
  }, 1500);
}
/** Solved days, kept on this device. Only today's case counts towards a streak. */
const solved = () => { try { return JSON.parse(localStorage.getItem("whodunit-days")) ?? []; } catch { return []; } };
function run() { return streak(solved(), NOW.number); }
function mark() { if (name !== NOW.id || solved().includes(NOW.number)) return; try { localStorage.setItem("whodunit-days", JSON.stringify([...solved(), NOW.number])); } catch { /* private window */ } }
async function share(lost) {
  const text = brag({ number: name === NOW.id ? NOW.number : 0, title: C.title, secs: state.secs, lost, run: name === NOW.id ? run() : 0, link: location.origin + location.pathname });
  const b = [...$("cardbuttons").children].find((x) => x.textContent === "Share");
  try { if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); b.textContent = "Copied"; } }
  catch (e) { if (e.name !== "AbortError") b.textContent = "Couldn't share"; }
}
function closeCase() {
  mark();
  const m = Math.floor(state.secs / 60), s = Math.floor(state.secs % 60), lost = 5 - state.candles + state.relit * 5;
  hush(); sound.play("toll", 0.6); sound.say(every(MONTY.end)); player.act = "tip";
  card({ img: pictures[BODY], title: "Case closed", sub: `${m} min ${s} s, ${lost ? `${lost} candle${lost > 1 ? "s" : ""} lost` : "no candles lost"}`, text: C.ending.explain, why: `Monty: “${MONTY.end}”`, tone: "near", buttons: [["Share", () => share(lost), "strong"], ["Play again", () => { state = fresh(); save(); begin(); }], ["Watch the opening", () => { state = fresh(); save(); opening(); }]] });
}

/* ---------- moving ---------- */
const lean = (old, w) => old + (THREE.MathUtils.clamp(-(w.turn ?? 0) * w.speed * 0.05, -0.2, 0.2) - old) * 0.2;
const tmp = new THREE.Vector3();
const onScreen = (x, y, z) => { tmp.set(x, y, z).project(camera); return [((tmp.x + 1) / 2) * innerWidth, ((1 - tmp.y) / 2) * innerHeight]; };
const ray = new THREE.Raycaster(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
function things() {
  return [
    ...Object.keys(C.suspects).map((id) => { const p = cast[id].root.position; return { id, kind: "talk", x: p.x, y: cast[id].height * 0.55, z: p.z, label: `Talk to ${C.suspects[id].name}`, size: 62 }; }),
    ...Object.entries(spots.props).map(([id, p]) => ({ id, kind: "search", x: p.look[0], y: p.look[1], z: p.look[2], go: p.at, label: state.found.includes(id) ? "Look again" : "Search here", size: state.found.includes(id) ? 34 : 58 })),
  ];
}
function placeFor(thing) {
  if (thing.go) return thing.go;
  // stand beside them on whichever side is closer and clear, never in front of their face
  const sides = [-1, 1].map((k) => { const p = ground.push({ x: thing.x + k * 1.12, y: thing.z + 0.28 }); return { p: [p.x, p.y], far: Math.hypot(p.x - me.pos.x, p.y - me.pos.y) + (Math.abs(p.x - thing.x) < 0.9 ? 9 : 0) }; });
  return sides.sort((a, b) => a.far - b.far)[0].p;
}
function goTo(thing) { target = thing; me.go(placeFor(thing)); sound.play("tap", 0.35); }
function onTap(sx, sy) {
  if (film_.on) return; // only the Skip button skips
  if (mode === "chase") {
    const p = cast[C.killer].root.position, [x, y] = onScreen(p.x, 0.8, p.z);
    chase.hunt(Math.hypot(x - sx, y - sy) < 95);
    if (chase.hunting) return;
  }
  if (mode !== "walk" && mode !== "chase") return;
  if (mode === "walk") {
    const hit = things().map((t) => { const [x, y] = onScreen(t.x, t.y, t.z), k = marks.of(t.id), m = k.visible ? onScreen(...k.position.toArray()) : [1e9, 1e9]; return { t, d: Math.min(Math.hypot(x - sx, (y - sy) * 0.75), Math.hypot(m[0] - sx, m[1] - sy)) / t.size }; }).sort((a, b) => a.d - b.d)[0];
    if (hit.d < 1) { goTo(hit.t); return; }
  }
  ray.setFromCamera(new THREE.Vector2((sx / innerWidth) * 2 - 1, 1 - (sy / innerHeight) * 2), camera);
  if (!ray.ray.intersectPlane(floor, tmp)) return;
  target = null; me.go([tmp.x, tmp.z]);
  const end = me.route.at(-1);
  if (end) marks.ping(...end);
}
function useTarget(t) { me.stop(); t.kind === "talk" ? talk(t.id) : search(t.id); }
function nearest() {
  return things().map((t) => ({ t, d: t.kind === "talk" ? Math.hypot(t.x - me.pos.x, t.z - me.pos.y) : Math.hypot(t.go[0] - me.pos.x, t.go[1] - me.pos.y) + (state.found.includes(t.id) ? 0.25 : 0) })).filter((q) => q.d < (q.t.kind === "talk" ? 1.7 : 1.05)).sort((a, b) => a.d - b.d)[0]?.t ?? null;
}
let near = null;
function action() {
  if (mode === "chase") { chase.dash(); return true; }
  if (mode === "walk" && near) { useTarget(near); return true; }
  return false;
}
const input = readInput($("view"), {
  onTap,
  onKey(k) {
    if (film_.on && k === "escape") { film_.skip(); return true; }
    if (k === "escape") { if (mode === "board" || (mode === "card" && !chase.runner)) { walkOn(); return true; } return false; }
    if (k === "b" || k === "tab") { if (mode === "walk") { openBoard(); return true; } return false; }
    return k === "e" || k === "enter" || k === " " ? action() : false;
  },
  onStick(s, dx, dy) { $("stick").style.cssText = s && (mode === "walk" || mode === "chase") ? `display:block;left:${s.x0}px;top:${s.y0}px;--x:${dx}px;--y:${dy}px` : ""; },
});

function movePlayer(dt) {
  const free = mode === "walk" || mode === "chase", stick = free ? input.get() : null;
  if (stick) { target = null; chase.hunt(false); }
  if (!free && !film_.on) me.stop();
  me.boost = chase.pace(dt, stick, mode === "chase");
  const went = me.move(dt, stick);
  // people politely shuffle: you slide round them rather than bumping to a stop
  if (free) for (const id of Object.keys(C.suspects)) { const p = cast[id].root.position, dx = me.pos.x - p.x, dz = me.pos.y - p.z, m = Math.hypot(dx, dz); if (cast[id].act === "idle" && m < 0.55 && m > 0) { me.pos.x += (dx / m) * (0.55 - m) * 0.35; me.pos.y += (dz / m) * (0.55 - m) * 0.35; } }
  me.settle(dt);
  if (mode === "walk" && target && !me.route.length) { const t = target; target = null; useTarget(t); }
  const v = me.speed;
  if (mode !== "nabbed" && !focus?.win && player.act !== "tip") player.act = v < 0.35 ? "idle" : v > 3.9 ? "run" : "walk";
  if (focus?.a && !focus.win && !focus.solo) me.yaw = turn(me.yaw, Math.sign(focus.a.root.position.x - me.pos.x) * 0.95, dt * 8);
  if (focus?.spot && mode === "card") me.yaw = turn(me.yaw, Math.atan2(focus.spot.look[0] - me.pos.x, focus.spot.look[2] - me.pos.y) * 0.75, dt * 8);
  player.yaw = me.yaw; player.lean = lean(player.lean, me);
  player.stride += went * 0.55; player.root.position.set(me.pos.x, 0, me.pos.y);
  stride += went;
  if (stride > 0.72 && free) { stride = 0; sound.play("step", 0.22, 0.9 + Math.random() * 0.3); }
}
const turn = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * Math.min(k, 1);
function moveCast(t, dt) {
  for (const id of Object.keys(C.suspects)) {
    const a = cast[id];
    if (a.act !== "idle" || film_.on) continue;
    const dx = me.pos.x - a.root.position.x, dz = me.pos.y - a.root.position.z, d = Math.hypot(dx, dz);
    a.yaw = turn(a.yaw, focus?.a === a ? (focus.solo ? 0.12 : Math.sign(dx) * 0.5) : d < 2.6 ? Math.atan2(dx, dz) * 0.7 : Math.sin(t * 0.3 + a.root.id) * 0.4, dt * 5);
  }
}

/* ---------- camera ---------- */
const eye = { x: 0, y: 1, z: 0, far: 12, tilt: 0.3, swing: 0 };
function view(x, y, z, far, tilt, swing) { Object.assign(eye, { x, y, z, far, tilt, swing }); }
function follow(dt) {
  const tall = innerHeight > innerWidth, squat = innerHeight < 480;
  let want, pace = 5;
  if (focus?.a) {
    const p = focus.a.root.position, mid = focus.solo ? p.x : (p.x + me.pos.x) / 2, h = focus.a.act === "caught" ? 0.75 : focus.a.height * 0.6;
    want = tall ? [mid, h - 0.75, p.z, focus.solo ? 7.6 : 9.4, 0.12, 0] : [mid + (focus.solo ? 1.1 : 1.35), h, p.z, focus.solo ? 5.2 : 6.6, 0.12, 0];
    if (focus.win && mode === "nabbed") want = [mid, 0.85, p.z, tall ? 9.5 : 6.2, 0.16, 0];
  } else if (focus?.spot) {
    const [x, y, z] = focus.spot.look, s = focus.spot.size;
    want = tall ? [x, y - s * 0.55, z, s * 4.6, 0.16, 0] : [x + s * 0.55, y, z, s * 2.9, 0.16, 0];
  } else {
    const ahead = THREE.MathUtils.clamp(me.vel.x * 0.3, -1.2, 1.2), reach = tall ? 1.1 : squat ? 5.2 : 4.6;
    const x = THREE.MathUtils.clamp(me.pos.x + ahead, BOUNDS.left + reach, BOUNDS.right - reach);
    want = [x, tall ? 1.35 : 1.45, -0.55 + me.pos.y * 0.22, (tall ? 14 : 11.3) * (mode === "chase" ? 1.08 : 1), 0.33, 0];
    pace = mode === "chase" ? 7 : 4.2;
  }
  const k = 1 - Math.exp(-dt * pace);
  ["x", "y", "z", "far", "tilt", "swing"].forEach((n, i) => { eye[n] += (want[i] - eye[n]) * k; });
}
function aim(t, dt) {
  shake = Math.max(0, shake - dt);
  const s = calm ? 0 : shake * 0.14, { x, y, z, far, tilt, swing } = eye;
  camera.position.set(x + far * Math.sin(swing) * Math.cos(tilt) + Math.sin(t * 61) * s, y + far * Math.sin(tilt) + Math.cos(t * 53) * s, z + far * Math.cos(swing) * Math.cos(tilt));
  camera.lookAt(x, y, z);
}

/* ---------- pictures for the case file, taken on the real set ---------- */
const pictures = {};
function snap(w, h, shot) {
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix(); press.resize();
  view(...shot); aim(0, 0); camera.updateMatrixWorld();
  renderer.shadowMap.needsUpdate = true;
  press.print(scene, camera, eye.far);
  return $("view").toDataURL("image/jpeg", 0.88);
}
function takePictures() {
  const people = new THREE.Scene(); lights(people, 4);
  scene = people;
  for (const id of Object.keys(C.suspects)) {
    const a = cast[id]; sky(...PEOPLE[id].back); people.add(a.root); a.root.position.set(0, 0, 0); a.yaw = 0.3; a.act = "idle"; a.update(1, true);
    pictures[id] = snap(260, 260, [0, a.height - 0.5, 0, 2.7, 0.02, 0]);
    inside.add(a.root);
  }
  night(); scene = inside; toCrime(); showMarks = false; player.root.visible = false;
  for (const a of Object.values(cast)) a.update(2, true);
  for (const [id, p] of Object.entries(spots.props)) { clearView(p); pictures[id] = snap(360, 270, [...p.look, p.size * 2.15, 0.2, 0.12]); }
  clearView(null);
  const snow = winter && Object.keys(C.exhibits).find((e) => C.exhibits[e].closed && C.exhibits[e].prop === "door");
  if (snow) { scene = outside; flakes.visible = false; pictures[snow] = snap(360, 270, [0.3, 0.9, 0.6, 7.2, 0.22, 0.2]); flakes.visible = true; }
  scene = inside; showMarks = true;
}

/* ---------- film ---------- */
const board = createBoard(C, $("board"), { pictures, ask: ASK, onTest: put, onAccuse: accuse, onNudge: async () => { try { return (await asker.nudge()).nudge ?? "Read the body and the weapons once more."; } catch { return "Monty can't be reached. Check your connection."; } }, onClose: walkOn, tap: () => sound.play("tap", 0.4) });
const film_ = createFilm(film, C, {
  cast, player, press: look, sound, props: spots.props, floor: floorAt, now: () => clock.elapsedTime, toCrime, clear: clearView,
  setScene(n) { scene = n === "out" && winter ? outside : inside; },
  markers(on) { showMarks = on; },
  shake(n) { shake = n; },
  demo(to) { toCrime(); me.go(to); marks.ping(...to); },
}, view, {
  caption(text, how) { $("caption").textContent = text; $("caption").className = how ? "how" : ""; },
  sticker(who, job) { $("sticker").hidden = !who; $("stickername").textContent = who; $("stickername").style.zoom = Math.min(1, 6 / (who.length || 1)); $("stickerjob").textContent = job; if (who) { $("sticker").style.animation = "none"; void $("sticker").offsetWidth; $("sticker").style.animation = ""; } },
  lesson(kind) { $("lesson").hidden = kind !== "lie"; $("lists").hidden = kind !== "lists"; if (kind === "lie") this.step(0); },
  step(k) { $("lesson").dataset.step = k < 0.3 ? 1 : k < 0.52 ? 2 : k < 0.74 ? 3 : 4; },
});
function opening() {
  $("title").hidden = true; $("card").hidden = true; board.close(); focus = null; target = null; chase.stop();
  setMode("film"); sound.song("music"); film_.black();
  Object.assign(me, new Walker(ground, 3.3, 1.2));
  // never start the picture before its voices are ready
  Promise.race([sound.preload(FILM_LINES), new Promise((r) => setTimeout(r, 5000))]).then(() => { if (mode === "film" && !film_.on) film_.play(begin); });
}
function begin() {
  scene = inside; focus = null; target = null; chase.stop(); showMarks = true; inRoom = null;
  toCrime(); Object.assign(me, new Walker(ground, 2.7, 0.8));
  player.act = "idle"; $("title").hidden = true;
  Object.assign(eye, { x: 2, y: 1.4, z: -0.5, far: 9, tilt: 0.3, swing: 0 });
  sound.song("music");
  walkOn();
}
document.title = `${C.title}: a Whodunit`;
$("titlename").textContent = C.title; $("titletext").textContent = C.tagline;
$("skip").onclick = () => film_.skip();
$("act").onclick = action;
$("openboard").onclick = () => openBoard();
for (const side of ["left", "right"]) $(side).onclick = () => { if (edge[side]?.runner) chase.hunt(true); else if (edge[side]) goTo(edge[side]); };
let muted = false;
$("mute").onclick = () => { muted = !muted; sound.mute(muted); $("mute").textContent = muted ? "Sound off" : "Sound on"; };
$("rooms").replaceChildren(...Object.entries(C.rooms).map(([id, label], i) => { const b = document.createElement("button"); b.type = "button"; b.dataset.room = id; b.append(label, document.createElement("b")); b.onclick = () => { target = null; chase.hunt(false); me.go([PLAN[i].centre, 1.2]); sound.play("tap", 0.4); }; return b; }));
$("start").onclick = () => { sound.start(); state = fresh(); save(); opening(); };
$("resume").onclick = async () => {
  sound.start();
  // the page forgets what it earned when it closes, so ask again for each lie already broken
  try { for (const [key, e] of Object.entries(saved.broken)) { const got = await asker.test(key, e); learn(C, e, got); if (got.clip) secretClips[`${key.split(".")[0]}_caught`] = got.clip; } }
  catch { $("resume").textContent = "No connection. Try again"; return; }
  state = saved; begin();
};
const other = name === NOW.id ? NOW.before : NOW.id;
$("other").hidden = !other; $("other").textContent = other === NOW.id ? "Today's case" : "Yesterday's case";
if (name === NOW.id) $("day").textContent = `Case ${NOW.number}, ${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long" })}${run() > 1 ? `. ${run()} days in a row` : ""}`;
const visit = (id) => { try { sessionStorage.setItem("whodunit-case", id); } catch { /* the address still says it */ } const to = new URL(location.href); if (to.searchParams.has("case")) { to.searchParams.set("case", id); location.href = to.href; } else location.reload(); };
$("other").onclick = () => visit(other);
if (DAYS.titles) { // only the private preview lists every case
  $("pick").append(...Object.entries(DAYS.titles).map(([id, title]) => new Option(title, id, false, id === name)));
  $("pickbox").hidden = false; $("pick").onchange = () => visit($("pick").value);
}
$("resume").hidden = !(saved && (saved.heard.length || saved.found.length));
document.addEventListener("visibilitychange", () => sound.pause(document.hidden));

/* ---------- which room is this ---------- */
let inRoom = null;
function roomName() {
  if (mode !== "walk" && mode !== "chase") return;
  const r = roomAt(me.pos.x);
  if (r === inRoom) return;
  inRoom = r;
  for (const b of $("rooms").children) { b.classList.toggle("here", b.dataset.room === r); b.setAttribute("aria-current", String(b.dataset.room === r)); }
  const n = $("roomname"); n.textContent = C.rooms[r]; n.className = ""; void n.offsetWidth; n.className = "go";
}
/** A comic-book burst over the picture. */
function comic(word) { const b = $("burst"); b.lastElementChild.textContent = word; b.className = ""; void b.offsetWidth; b.className = "go"; }

/* ---------- loop ---------- */
const clock = new THREE.Clock();
let ratio = Math.min(devicePixelRatio, 2), slow = 0;
renderer.shadowMap.autoUpdate = false;
function resize() {
  renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); press.resize();
}
addEventListener("resize", resize);
function frame() {
  const raw = clock.getDelta(), dt = Math.min(raw, 0.05), t = clock.elapsedTime;
  if (mode === "title") { const tall = innerHeight > innerWidth; view((tall ? 0.7 : 0) + (calm ? 0 : Math.sin(t * 0.12) * (tall ? 0.3 : 1.2)), winter ? (tall ? 0.4 : 2.3) : 1.6, 0, tall ? 23 : 12, winter ? 0.09 : 0.25, calm ? -0.1 : Math.sin(t * 0.1) * 0.22); }
  if (["walk", "chase", "card", "board"].includes(mode) && !(mode === "card" && focus?.win)) state.secs += dt;
  if (film_.on) film_.update(dt); else if (mode !== "title") follow(dt);
  if (mode !== "title" && mode !== "board") {
    movePlayer(dt);
    if (mode === "chase") chase.update(dt);
    moveCast(t, dt);
    if (!film_.on) clearView(mode === "card" ? focus?.spot : null, !!focus?.a);
    if (focus?.solo || (focus?.spot && mode === "card")) player.root.visible = Math.hypot(me.pos.x - eye.x, me.pos.y - eye.z) > 3.4;
    else if (!film_.on) player.root.visible = true;
  }
  roomName();
  for (const a of [player, ...Object.values(cast)]) if (a.root.visible) { const talks = speaking?.a === a || (a === player && film_.speaker === "monty"); a.loud = talks ? sound.loud() : null; a.update(t, calm); }
  if (scene === outside) flakes.userData.tick(calm ? 0 : t);
  spots.flames.forEach((f, i) => f.scale.setScalar(calm ? 1 : 1 + Math.sin(t * 5 + i * 2) * 0.05));
  spots.smoke.forEach((s, i) => { const k = (t * 0.3 + i / 3) % 1; s.position.y = 0.95 + k * 1.1; s.scale.setScalar((0.5 + k) * Math.min(1, (1 - k) * 5)); });
  near = mode === "walk" && !target ? nearest() : null;
  const label = mode === "chase" ? "Dash" : near?.label;
  $("act").hidden = !label;
  if (label && $("act").textContent !== label) $("act").textContent = label;
  aim(t, dt);
  camera.updateMatrixWorld();
  marks.draw(t, dt, camera, todo, target?.id, calm);
  edges();
  renderer.shadowMap.needsUpdate = true; // every frame: a shadow one frame late shakes on everything that moves
  if (mode !== "board") press.print(scene, camera, eye.far);
  slow = raw > 0.03 && raw < 0.4 ? slow + 1 : Math.max(0, slow - 1);
  if (slow > 40 && ratio > 1) { ratio = Math.max(1, ratio - 0.35); slow = 0; resize(); }
}
takePictures();
toCrime();
scene = winter ? outside : inside;
resize();
$("loading").hidden = true;
setMode("title");
hud();
renderer.setAnimationLoop(frame);
window.noel = { get mode() { return mode; }, get state() { return state; }, me, C: full, cast, spots, film: film_, screen: onScreen, things, renderer, chase, get runner() { return chase.runner; }, get target() { return target; }, pictures };
