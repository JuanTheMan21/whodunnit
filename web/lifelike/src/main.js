// Station Two: ties the stage, the actor, the rules and the interface together.
import * as THREE from "three";
import { createActor } from "./actor.js";
import { createCamera, moveTorch, pickAt } from "./camera.js";
import { createInspector } from "./inspect.js";
import { createGame } from "./rules.js";
import { createSound } from "./sound.js";
import { loadStage } from "./stage.js";

const $ = (id) => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const slice = await fetch("case/slice.json").then((r) => r.json());
const lips = await fetch("assets/voice/lipsync.json").then((r) => r.json());
let game = createGame(slice);
let mode = "load";

/* ---------- interface helpers ---------- */
function el(tag, props = {}, ...kids) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids.filter((k) => k !== null));
  return node;
}
const button = (text, onclick, className = "") => el("button", { type: "button", textContent: text, onclick, className });

function panel(...kids) {
  $("panel").replaceChildren(...kids.filter(Boolean));
  placeSubtitle();
}
function placeSubtitle() {
  const box = $("panel").getBoundingClientRect();
  document.body.style.setProperty("--say-at", `${box.height ? innerHeight - box.top + 14 : 40}px`);
}
function subtitle(text) { $("say").textContent = text; }
function setMode(next) { mode = document.body.dataset.mode = next; }
function strikes() { $("strikes").textContent = `Strikes ${game.strikes} of ${slice.strikes}`; }

$("intro").textContent = slice.intro;
$("goal").textContent = slice.goal;
strikes();

/* ---------- stage ---------- */
const renderer = new THREE.WebGLRenderer({ canvas: $("view"), antialias: true, powerPreference: "high-performance" });
renderer.toneMapping = THREE.AgXToneMapping;
renderer.toneMappingExposure = 1.4;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const cam = createCamera(calm);
const stage = await loadStage(renderer, "assets/", (p) => { $("start").textContent = `Loading ${Math.round(p * 100)}%`; }).catch((e) => {
  $("start").textContent = "The kitchen did not load. Refresh to try again.";
  throw e;
});
const actor = createActor(stage.emran, calm);
const inspector = createInspector(stage.exhibits);
const sound = createSound("assets/");

let ratio = Math.min(devicePixelRatio, 2);
function resize() {
  renderer.setPixelRatio(ratio);
  renderer.setSize(innerWidth, innerHeight, false);
  cam.resize(innerWidth, innerHeight);
  placeSubtitle();
}
addEventListener("resize", resize);
resize();
cam.jump();

/* ---------- speech ---------- */
let turnNo = 0;
async function speak(name, text) {
  const mine = ++turnNo;
  subtitle(text);
  const track = lips[name];
  const line = sound.say(name, track?.secs ?? 3);
  if (track) actor.speak(track, line.clock);
  await line.done;
  if (mine === turnNo) subtitle("");
  return mine === turnNo;
}
function hush() {
  turnNo += 1;
  sound.stopVoice();
  actor.hush();
  subtitle("");
}

/* ---------- looking around ---------- */
function look() {
  setMode("look");
  cam.go("look");
  const left = Object.keys(slice.exhibits).length - game.found.length;
  panel(el("div", { className: "row" }, button(left ? "Talk to Emran" : "Talk to Emran. You have all three exhibits", talk, "main")));
}

const spots = {};
function addSpot(id, label, act) {
  spots[id] = button(label, act);
  $("spots").append(spots[id]);
}
for (const [id, e] of Object.entries(slice.exhibits)) addSpot(id, e.name, () => inspect(id));
const anchor = new THREE.Vector3();
const held = {};
const LIFT = { COOKER: 0.2, PIN: 0.06, SHEET: 0.04 };
function placeSpots() {
  if (mode !== "look") return;
  for (const [id, node] of Object.entries(spots)) {
    stage.exhibits[id].getWorldPosition(anchor);
    anchor.y += LIFT[id];
    anchor.project(cam.camera);
    const hw = node.offsetWidth / 2;
    const x = THREE.MathUtils.clamp(((anchor.x + 1) / 2) * innerWidth, hw + 8, innerWidth - hw - 8);
    const y = ((1 - anchor.y) / 2) * innerHeight;
    // hold still through the camera's slight sway; follow only a real move
    const old = held[id] ?? { x: -99, y: -99, follow: true };
    const moved = Math.hypot(x - old.x, y - old.y);
    const follow = old.follow ? moved > 0.6 : moved > 6;
    if (follow) {
      node.style.transform = `translate(${Math.round(x - hw)}px, ${Math.round(y - node.offsetHeight)}px)`;
      held[id] = { x, y, follow };
    } else old.follow = false;
    node.classList.toggle("seen", game.found.includes(id));
  }
}

/* ---------- exhibits ---------- */
function inspect(id) {
  hush();
  setMode("inspect");
  cam.go(id === "PIN" ? "gap" : "inspect");
  inspector.take(id);
  sound.fx(`lift_${id.toLowerCase()}`);
  if (game.found.includes(id)) return clueCard(id);
  const e = slice.exhibits[id];
  const help = id === "PIN" ? button("Look at the gap in the powder", () => note(id), "main") : button("Turn it for me", () => inspector.showClue());
  panel(el("div", { className: "clue" }, el("h2", { textContent: e.name }), el("p", { className: "lead", textContent: `${e.look} Drag to turn it.` }), el("div", { className: "row" }, help, button("Put it back", putBack))));
}
function note(id) {
  if (game.find(id)) sound.fx("clue");
  clueCard(id);
}
function clueCard(id) {
  const e = slice.exhibits[id];
  panel(el("div", { className: "clue" }, el("h2", { textContent: e.name }), el("p", { textContent: e.clue }), button("Put it back", putBack, "main")));
}
function putBack() {
  inspector.putBack();
  sound.fx("down");
  look();
}

/* ---------- talking ---------- */
let greeted = false;
async function talk() {
  hush();
  setMode("talk");
  cam.go("talk");
  actor.setMood(game.strikes ? "guarded" : "calm");
  questions();
  if (greeted) return;
  greeted = true;
  await speak("greeting", slice.suspect.greeting);
}
function questions() {
  const rows = Object.entries(slice.statements).map(([id, s]) => {
    if (!game.heard.includes(id)) return button(s.ask, () => ask(id));
    return el("div", { className: "answer" }, el("b", { textContent: s.ask }), el("q", { textContent: s.line }), game.found.length ? button("Prove it’s a lie", () => choose(id)) : null);
  });
  const hint = game.heard.length && !game.found.length ? el("p", { className: "lead boxed", textContent: "To prove a lie you need an exhibit. Search the counter first." }) : null;
  panel(el("div", { className: "stack" }, ...rows, hint, button("Step back and look around", () => { hush(); look(); }, "plain")));
}
async function ask(id) {
  sound.fx("tap");
  const s = game.ask(id);
  actor.setMood("guarded"); // the same face for every answer, so his expression never gives the lie away
  questions();
  await speak(id, s.line);
}
function choose(id) {
  sound.fx("tap");
  hush();
  const picks = game.found.map((ex) => {
    const node = el("button", { type: "button", className: "pick", onclick: () => confront(id, ex) }, slice.exhibits[ex].name, el("span", { textContent: slice.exhibits[ex].clue }));
    node.disabled = game.tried.includes(`${id}|${ex}`);
    return node;
  });
  panel(el("div", { className: "clue" }, el("p", { textContent: `“${slice.statements[id].line}”` }), el("h2", { textContent: "Which exhibit proves that is a lie?" }), ...picks, button("Never mind", questions, "plain")));
}

async function confront(id, ex) {
  const result = game.confront(id, ex);
  strikes();
  if (result === "break") {
    actor.setMood("shaken");
    sound.fx("break");
    panel();
    cam.go("talk");
    await new Promise((r) => setTimeout(r, 900));
    await speak("break", slice.break.say);
    ending(slice.break.head, slice.break.why);
  } else if (result === "miss" || result === "closed") {
    actor.setMood("annoyed");
    sound.fx("wrong");
    if (result === "miss") questions(); else panel();
    const i = (game.strikes - 1) % slice.misses.length;
    await speak(`miss${i}`, slice.misses[i]);
    if (result === "closed") ending("Three strikes. The case is closed on you.", "One of his answers cannot be true. Check what each exhibit shows about the moment the extinguisher went off.");
  }
}
function ending(head, text) {
  setMode("end");
  panel(el("div", { className: "clue" }, el("h2", { textContent: head }), el("p", { textContent: text }), button("Play again", replay, "main")));
}
function replay() {
  hush();
  game = createGame(slice);
  greeted = false;
  actor.setMood("calm");
  strikes();
  look();
}

/* ---------- pointer: drag to look or turn, tap to pick up ---------- */
const pointer = new THREE.Vector2(0, -0.1);
let press = null;
const view = $("view");
const aimAt = (e) => pointer.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
view.addEventListener("pointerdown", (e) => {
  aimAt(e);
  press = { x: e.clientX, y: e.clientY, far: 0 };
  view.setPointerCapture(e.pointerId);
});
view.addEventListener("pointermove", (e) => {
  aimAt(e);
  if (!press) return;
  const dx = e.clientX - press.x, dy = e.clientY - press.y;
  press.far += Math.abs(dx) + Math.abs(dy);
  press.x = e.clientX;
  press.y = e.clientY;
  if (mode === "inspect") inspector.spin(dx, dy);
  else { cam.drag.yaw += dx * 0.0022; cam.drag.pitch += dy * 0.0018; }
});
view.addEventListener("pointerup", () => {
  const tap = press && press.far < 10;
  press = null;
  if (!tap || mode !== "look") return;
  const hit = pickAt(pointer, cam.camera, [...Object.values(stage.exhibits), stage.emran]);
  const id = Object.keys(stage.exhibits).find((k) => stage.exhibits[k] === hit);
  if (id) inspect(id);
  else if (hit) talk();
});
view.addEventListener("pointercancel", () => { press = null; });
addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (mode === "inspect") putBack();
  else if (mode === "talk" && game.status === "open") { hush(); look(); }
});

$("mute").onclick = () => {
  const off = sound.toggleMute();
  $("mute").textContent = off ? "Sound off" : "Sound on";
  $("mute").setAttribute("aria-pressed", String(off));
};

/* ---------- loop ---------- */
$("view").addEventListener("webglcontextlost", () => {
  hush();
  panel(el("div", { className: "clue" }, el("h2", { textContent: "The picture stopped" }), el("p", { textContent: "Your device reset its graphics. Reload to start the case again." }), button("Reload", () => location.reload(), "main")));
});
const clock = new THREE.Clock();
let slow = 0;
function frame() {
  const raw = clock.getDelta();
  const dt = Math.min(raw, 0.1);
  const t = clock.elapsedTime;
  cam.update(t, dt);
  actor.update(t, dt, cam.camera.position);
  const seen = inspector.update(dt, cam.camera);
  if (seen && mode === "inspect") note(seen);
  moveTorch(stage.torch, cam.camera, pointer, dt, mode === "look" ? 11 : mode === "load" ? 7 : mode === "inspect" ? 1.5 : 2.6, mode === "inspect");
  placeSpots();
  renderer.render(stage.scene, cam.camera);
  // weak phones: trade sharpness for smoothness
  slow = raw > 0.036 && raw < 0.5 ? slow + 1 : Math.max(0, slow - 1);
  if (slow > 45 && ratio > 1) { ratio = Math.max(1, ratio - 0.35); slow = 0; resize(); }
}
renderer.setAnimationLoop(frame);

const start = $("start");
start.disabled = false;
start.className = "main";
start.textContent = "Start";
start.focus({ preventScroll: true });
start.onclick = async () => {
  start.disabled = true;
  sound.begin();
  strikes();
  look();
  await Promise.race([sound.ready, new Promise((r) => setTimeout(r, 2500))]);
  if (mode === "look") speak("intro", slice.intro);
};
if (new URLSearchParams(location.search).has("qa")) window.qa = { game: () => game, mode: () => mode, stage, cam, actor, inspector, renderer, spots };
