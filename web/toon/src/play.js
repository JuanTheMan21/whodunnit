// Follow the Flour: walk, look, ask, accuse, chase. The page around the daily generator and the kits.
import * as THREE from "three";
import { createActor } from "./cast.js";
import { createDay, HALF, pathGraph } from "./day.js";
import { buildSet, createKickables, createPrints, BACK, FRONT } from "./set.js";
import { createPress, drawSole, lights } from "./style.js";

const $ = (id) => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const renderer = new THREE.WebGLRenderer({ canvas: $("view"), antialias: false, powerPreference: "high-performance" });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const press = createPress(renderer);
const camera = new THREE.PerspectiveCamera(30, 1, 1, 60);
const graph = pathGraph();

let day, scene, solids, prints, kick, player, folk, mode = "title", near = null, knows = false, chances = 2, target = null;
const pos = new THREE.Vector2(0, 1.6), vel = new THREE.Vector2(), focus = new THREE.Vector3(0, 1, 0);
let aside = null, floury = 0, stepAt = 0, stepSide = 1, dashFor = 0, dashWait = 0, shake = 0;

/* ---------- sound ---------- */
let audio = null;
const clips = {};
function startSound() {
  if (audio) return;
  audio = new (window.AudioContext || window.webkitAudioContext)();
  for (const n of ["music", "clue", "wrong", "break", "tap", "step"]) fetch(`sound/${n}.mp3`).then((r) => r.arrayBuffer()).then((b) => audio.decodeAudioData(b)).then((b) => { clips[n] = b; if (n === "music") sound("music", 0.35, 1.12, true); }).catch(() => {});
}
let muted = false;
function sound(name, gain = 0.7, rate = 1, loop = false) {
  if (!audio || !clips[name] || (muted && !loop)) return;
  const s = audio.createBufferSource(), g = audio.createGain();
  s.buffer = clips[name]; s.loop = loop; s.playbackRate.value = rate; g.gain.value = gain;
  s.connect(g).connect(audio.destination);
  s.start();
}

/* ---------- a day ---------- */
function load(seed) {
  day = createDay(seed);
  scene = new THREE.Scene();
  lights(scene);
  const set = buildSet(day);
  solids = set.solids;
  scene.add(set.world);
  prints = createPrints(scene);
  prints.trail(day.trail, day.print);
  kick = createKickables(day, scene);
  player = createActor("sleuth");
  folk = day.suspects.map((s) => {
    const a = createActor(s.id, s.sole);
    a.root.position.set(s.at[0], 0, s.at[1]);
    a.info = s;
    a.wander = Math.random() * 6;
    return a;
  });
  scene.add(player.root, ...folk.map((a) => a.root));
  pos.set(Math.sign(day.spill[0]) * 1.1, 1.75);
  vel.set(0, 0);
  player.yaw = 0;
  focus.set(pos.x, 1, 0);
  knows = false; chances = day.chances; target = null; floury = 0;
  $("daynum").textContent = `Day ${seed}`;
  $("clue").hidden = true;
  goal();
}
function goal(text) {
  $("goal").textContent = text ?? (knows ? "Find whose shoes made this print." : "Somebody walked through the flour. Look at the prints.");
}

/* ---------- words ---------- */
function card(title, text, sole, ...buttons) {
  $("cardtitle").textContent = title;
  $("cardtext").textContent = text;
  $("cardsole").hidden = !sole;
  if (sole) stamp($("cardsole"), sole);
  $("cardbuttons").replaceChildren(...buttons.map(([label, act, strong]) => Object.assign(document.createElement("button"), { textContent: label, onclick: act, className: strong ? "strong" : "", type: "button" })));
  $("card").hidden = false;
  $("cardbuttons").firstChild?.focus({ preventScroll: true });
}
const hideCard = () => { $("card").hidden = true; };
function stamp(canvas, sole) {
  const g = canvas.getContext("2d");
  g.clearRect(0, 0, canvas.width, canvas.height);
  drawSole(g, sole, canvas.width / 100, "#24122b");
}
function setMode(m) { mode = document.body.dataset.mode = m; }

function readPrint() {
  sound("clue", 0.7);
  knows = true;
  stamp($("clueprint"), day.print);
  $("clue").hidden = false;
  setMode("card");
  card("A shoe print", "Fresh flour, and a clear pattern. The trail stops at a doormat, so it won't tell you who. Their shoes will.", day.print, ["Keep looking", () => { hideCard(); setMode("walk"); goal(); }, true]);
}
function besideOf(a, gap) {
  // try both sides and keep whichever the walls and furniture leave clearest
  const at = a.root.position;
  const sides = [-1, 1].map((k) => { const p = new THREE.Vector2(at.x + k * gap, at.z + 0.2); push(p, 0.34); return p; });
  const room = (p) => Math.abs(p.x - at.x) - (Math.sign(p.x) === Math.sign(at.x) ? 0 : 2) - (folk.some((f) => f !== a && Math.hypot(f.root.position.x - p.x, f.root.position.z - p.y) < 0.7) ? 0.5 : 0);
  const best = room(sides[0]) >= room(sides[1]) - 0.05 ? sides[0] : sides[1];
  return { x: best.x, z: best.y };
}
function talk(a) {
  sound("tap");
  setMode("card");
  target = a;
  // step to one side, so you never stand in front of the face you are questioning
  aside = besideOf(a, 1.15);
  a.mood = "sly";
  a.talkUntil = clock.elapsedTime + 2.6;
  const back = ["Step away", () => { a.mood = "calm"; target = null; hideCard(); setMode("walk"); }];
  card(`${a.info.name}, ${a.info.job.toLowerCase()}`, `“${a.info.line}”`, null, ["Show me your shoe", () => {
    sound("tap");
    card(`${a.info.name}'s shoe`, knows ? "Does it match the print you found?" : "Keep this in mind. You haven't looked at the prints yet.", a.info.sole, ...(knows ? [["It was you!", () => accuse(a), true]] : []), back);
  }, true], back);
}
function accuse(a) {
  hideCard();
  if (a.id === day.culprit) {
    sound("break", 0.7);
    setMode("chase");
    a.mood = "panic";
    a.act = "run";
    a.lead = 0.9;
    a.route = nearest(a.root.position, 1)[0];
    a.last = null;
    shake = 0.5;
    goal(`${a.info.name} is getting away! Catch them!`);
    return;
  }
  sound("wrong", 0.8);
  chances -= 1;
  a.mood = "calm";
  target = null;
  const out = chances <= 0;
  const guilty = folk.find((f) => f.id === day.culprit);
  setMode("card");
  card(out ? "They got away" : "Wrong shoes", out ? `It was ${guilty.info.name}. The print matched their sole.` : `${a.info.name}'s sole doesn't match the print. One more chance.`, out ? day.print : null, ...(out ? [["Try this day again", () => begin(day.seed), true], ["Another day", () => begin(day.seed + 1)]] : [["Keep looking", () => { hideCard(); setMode("walk"); }, true]]));
}
function caught(a) {
  a.act = "caught";
  aside = besideOf(a, 1.1);
  vel.set(0, 0);
  a.mood = "calm";
  player.act = "cheer";
  player.yaw = 0;
  a.yaw = 0;
  shake = 0.6;
  sound("clue", 0.9);
  setMode("won");
  goal("Case closed.");
  setTimeout(() => { if (mode === "won") card(`${a.info.name}, caught!`, "The print matched, and innocent people don't run that fast.", day.print, ["Another day", () => begin(day.seed + 1), true], ["Same day again", () => begin(day.seed)]); }, 1300);
}
function begin(seed) { hideCard(); load(seed); setMode("walk"); }

/* ---------- control ---------- */
const keys = new Set(), stick = { on: false, id: 0, x0: 0, y0: 0, x: 0, y: 0 };
addEventListener("keydown", (e) => {
  if (e.target.tagName === "BUTTON" && (e.key === "Enter" || e.key === " ")) return;
  keys.add(e.key.toLowerCase());
  if (e.key.startsWith("Arrow") || e.key === " ") e.preventDefault();
  if (e.key === "e" || e.key === "Enter") act();
  if (e.key === " ") dash();
});
addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
addEventListener("blur", () => keys.clear());
const view = $("view");
view.addEventListener("pointerdown", (e) => { Object.assign(stick, { on: true, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0 }); view.setPointerCapture(e.pointerId); });
view.addEventListener("pointermove", (e) => {
  if (!stick.on || e.pointerId !== stick.id) return;
  const dx = e.clientX - stick.x0, dy = e.clientY - stick.y0, d = Math.hypot(dx, dy), k = d > 48 ? 48 / d : 1;
  stick.x = (dx * k) / 48; stick.y = (dy * k) / 48;
  $("stick").style.cssText = `display:block;left:${stick.x0}px;top:${stick.y0}px;--x:${dx * k}px;--y:${dy * k}px`;
});
for (const n of ["pointerup", "pointercancel"]) view.addEventListener(n, (e) => { if (e.pointerId === stick.id) { stick.on = false; stick.x = stick.y = 0; $("stick").style.display = "none"; } });
function act() { if (mode === "walk" && near) near.type === "print" ? readPrint() : talk(near.who); }
function dash() { if ((mode === "walk" || mode === "chase") && dashWait <= 0) { dashFor = 0.3; dashWait = 1.1; sound("step", 0.5, 0.6); } }
$("act").onclick = act;
$("dash").onclick = dash;
$("next").onclick = () => begin(day.seed + 1);
$("mute").onclick = () => { muted = !muted; $("mute").textContent = muted ? "Sound off" : "Sound on"; if (audio) muted ? audio.suspend() : audio.resume(); };
$("start").onclick = () => { startSound(); $("title").hidden = true; setMode("walk"); };

function push(p, r) {
  for (const [x, z, w, d] of solids) {
    const cx = THREE.MathUtils.clamp(p.x, x - w, x + w), cz = THREE.MathUtils.clamp(p.y, z - d, z + d);
    const dx = p.x - cx, dz = p.y - cz, m = Math.hypot(dx, dz);
    if (m < r && m > 0) { p.x = cx + (dx / m) * r; p.y = cz + (dz / m) * r; }
    else if (m === 0) p.y = z + d + r;
  }
  p.x = THREE.MathUtils.clamp(p.x, -HALF * 2 + r, HALF * 2 - r);
  p.y = THREE.MathUtils.clamp(p.y, BACK + 1.05, FRONT - r);
}
const turn = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;
function nearest(p, n) { return Object.entries(graph.nodes).sort((a, b) => Math.hypot(a[1][0] - p.x, a[1][1] - p.z) - Math.hypot(b[1][0] - p.x, b[1][1] - p.z)).slice(0, n).map((e) => e[0]); }

function movePlayer(t, dt) {
  let x = stick.x, y = stick.y;
  if (keys.has("a") || keys.has("arrowleft")) x -= 1;
  if (keys.has("d") || keys.has("arrowright")) x += 1;
  if (keys.has("w") || keys.has("arrowup")) y -= 1;
  if (keys.has("s") || keys.has("arrowdown")) y += 1;
  const free = mode === "walk" || mode === "chase", len = Math.hypot(x, y);
  if (!free || len < 0.12) x = y = 0;
  else if (len > 1) { x /= len; y /= len; }
  dashFor -= dt; dashWait -= dt;
  const speed = dashFor > 0 ? 7.2 : mode === "chase" ? 3.9 : 2.9;
  vel.x += (x * speed - vel.x) * Math.min(1, dt * 12);
  vel.y += (y * speed - vel.y) * Math.min(1, dt * 12);
  pos.addScaledVector(vel, dt);
  for (const a of folk) if (a.act === "idle") { const dx = pos.x - a.root.position.x, dz = pos.y - a.root.position.z, m = Math.hypot(dx, dz); if (m < 0.62 && m > 0) { pos.x += (dx / m) * (0.62 - m); pos.y += (dz / m) * (0.62 - m); } }
  if (aside && (mode === "won" || (mode === "card" && target))) {
    const k = Math.min(1, dt * 7);
    pos.set(pos.x + (aside.x - pos.x) * k, pos.y + (aside.z - pos.y) * k);
    if (mode === "card") player.yaw = turn(player.yaw, Math.sign(target.root.position.x - pos.x) * 0.95, k);
  }
  push(pos, 0.34);
  const v = vel.length();
  if (mode !== "won") player.act = v < 0.25 ? "idle" : v > 3.2 ? "run" : "walk";
  if (v > 0.25) player.yaw = turn(player.yaw, Math.atan2(vel.x, vel.y), Math.min(1, dt * 11));
  else if (mode === "walk") player.yaw = turn(player.yaw, 0.25, Math.min(1, dt * 2));
  player.stride += v * dt * 0.55;
  player.root.position.set(pos.x, 0, pos.y);
  // your own shoes pick up flour too, so the floor remembers where you ran
  if (Math.hypot(pos.x - day.spill[0], pos.y - day.spill[1]) < 0.6) floury = 14;
  stepAt += v * dt;
  if (stepAt > 0.5) { stepAt = 0; stepSide *= -1; sound("step", 0.16, 0.9 + Math.random() * 0.25); if (floury > 0) { floury -= 1; prints.put(pos.x, pos.y, Math.atan2(vel.x, vel.y), stepSide, "none", true); } }
}

function moveRunaway(a, dt) {
  const p = a.root.position;
  a.lead = Math.max(0, a.lead - dt);
  const goalAt = graph.nodes[a.route], dx = goalAt[0] - p.x, dz = goalAt[1] - p.z, d = Math.hypot(dx, dz);
  if (d < 0.18) {
    // run to whichever next corner is furthest from the detective
    const next = graph.links.filter((l) => l.includes(a.route)).map((l) => (l[0] === a.route ? l[1] : l[0]));
    const score = (n) => Math.hypot(graph.nodes[n][0] - pos.x, graph.nodes[n][1] - pos.y) - (n === a.last ? 1.5 : 0);
    next.sort((m, n) => score(n) - score(m));
    a.last = a.route;
    a.route = next[0];
    return;
  }
  const v = 3.35;
  p.x += (dx / d) * v * dt; p.z += (dz / d) * v * dt;
  a.stride += v * dt * 0.55;
  a.yaw = turn(a.yaw, Math.atan2(dx, dz), Math.min(1, dt * 12));
  if (Math.random() < dt * 5) prints.put(p.x, p.z, a.yaw, Math.random() < 0.5 ? 1 : -1, a.sole);
  if (a.lead <= 0 && Math.hypot(p.x - pos.x, p.z - pos.y) < 0.72) caught(a);
}

function moveKickables(dt) {
  for (const k of kick) {
    const p = k.g.position;
    for (const [bx, bz, bv] of [[pos.x, pos.y, vel.length()], ...folk.filter((a) => a.act === "run").map((a) => [a.root.position.x, a.root.position.z, 3])]) {
      const dx = p.x - bx, dz = p.z - bz, m = Math.hypot(dx, dz);
      if (m < 0.42 && bv > 0.5 && p.y < 0.4) { k.vx = (dx / m) * bv * 1.5; k.vz = (dz / m) * bv * 1.5; k.vy = 1.2 + bv * 0.4; sound("tap", 0.5, 0.8 + Math.random() * 0.5); }
    }
    k.vy -= 11 * dt;
    p.x += k.vx * dt; p.y += k.vy * dt; p.z += k.vz * dt;
    if (p.y < 0.12) { p.y = 0.12; k.vy = k.vy < -1.4 ? -k.vy * 0.5 : 0; k.vx *= 1 - Math.min(1, dt * 2.4); k.vz *= 1 - Math.min(1, dt * 2.4); }
    const q = new THREE.Vector2(p.x, p.z);
    push(q, 0.13);
    if (Math.abs(q.x - p.x) > 1e-4) k.vx *= -0.6;
    if (Math.abs(q.y - p.z) > 1e-4) k.vz *= -0.6;
    p.x = q.x; p.z = q.y;
    k.g.rotation.x += k.vz * dt * 8; k.g.rotation.z -= k.vx * dt * 8;
  }
}

function findNear() {
  near = null;
  if (mode !== "walk") return;
  let best = 1.25;
  for (const a of folk) { const d = Math.hypot(a.root.position.x - pos.x, a.root.position.z - pos.y); if (d < best) { best = d; near = { type: "talk", who: a, label: `Talk to ${a.info.name}` }; } }
  if (!near && !knows) for (let i = 1; i < day.trail.length; i++) {
    const [ax, az] = day.trail[i - 1], [bx, bz] = day.trail[i], l2 = (bx - ax) ** 2 + (bz - az) ** 2;
    const u = THREE.MathUtils.clamp(((pos.x - ax) * (bx - ax) + (pos.y - az) * (bz - az)) / l2, 0, 1);
    if (Math.hypot(ax + u * (bx - ax) - pos.x, az + u * (bz - az) - pos.y) < 0.6) near = { type: "print", label: "Look at the prints" };
  }
}

/* ---------- camera ---------- */
function moveCamera(t, dt) {
  const tall = innerHeight > innerWidth, k = calm ? 1 : 1 - Math.exp(-dt * 4);
  let x = pos.x, y = 0.95, z = pos.y * 0.35, far = tall ? 15 : 11.4;
  if (mode === "title") { x = -1.2 + (calm ? 0 : Math.sin(t * 0.25) * 0.8); far = tall ? 17 : 12.5; y = tall ? 0.6 : 1.1; }
  if (mode === "card" && target) { x = (pos.x + target.root.position.x) / 2; z = target.root.position.z; y = tall ? 0.55 : 1.0; far = tall ? 8.8 : 6.2; if (!tall) x += 0.9; }
  if (mode === "won") { x = (pos.x + target.root.position.x) / 2; far = tall ? 9.5 : 6.4; z = pos.y; y = tall ? 0.6 : 0.85; }
  if (mode === "chase") far *= 1.08;
  x = THREE.MathUtils.clamp(x, -5.6, 5.6);
  focus.x += (x - focus.x) * k; focus.y += (y - focus.y) * k; focus.z += (z - focus.z) * k;
  camera.userData.far = (camera.userData.far ?? far) + (far - (camera.userData.far ?? far)) * k;
  const d = camera.userData.far;
  shake = Math.max(0, shake - dt);
  const s = calm ? 0 : shake * 0.12;
  camera.position.set(focus.x + Math.sin(t * 61) * s, focus.y + d * 0.44 + Math.cos(t * 53) * s, focus.z + d * 0.9);
  camera.lookAt(focus.x, focus.y, focus.z);
}

/* ---------- loop ---------- */
const clock = new THREE.Clock(), spot = new THREE.Vector3();
let ratio = Math.min(devicePixelRatio, 2), slow = 0;
function resize() {
  renderer.setPixelRatio(ratio);
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  press.resize();
}
addEventListener("resize", resize);
function step(dt, t) {
  movePlayer(t, dt);
  for (const a of folk) {
    if (a.act === "run") moveRunaway(a, dt);
    else if (a.act === "idle") {
      const d = Math.hypot(pos.x - a.root.position.x, pos.y - a.root.position.z);
      a.yaw = turn(a.yaw, a === target ? Math.sign(pos.x - a.root.position.x) * 0.45 : d < 2.4 ? Math.atan2(pos.x - a.root.position.x, pos.y - a.root.position.z) * 0.8 : Math.sin(t * 0.3 + a.wander) * 0.5, Math.min(1, dt * 4));
    }
    a.update(t, calm);
  }
  player.update(t, calm);
  moveKickables(dt);
}
function frame() {
  const raw = clock.getDelta(), dt = Math.min(raw, 0.05), t = clock.elapsedTime;
  step(dt, t);
  findNear();
  $("act").hidden = !near;
  if (near) {
    $("act").textContent = near.label;
    spot.set(pos.x, player.height + 0.75, pos.y).project(camera);
    if (innerWidth > 700) $("act").style.transform = `translate(-50%, -100%) translate(${((spot.x + 1) / 2) * innerWidth}px, ${((1 - spot.y) / 2) * innerHeight}px)`;
    else $("act").style.transform = "";
  }
  moveCamera(t, dt);
  press.print(scene, camera, t, calm);
  slow = raw > 0.034 && raw < 0.4 ? slow + 1 : Math.max(0, slow - 1);
  if (slow > 40 && ratio > 1) { ratio = Math.max(1, ratio - 0.3); slow = 0; resize(); }
}
resize();
load(Math.floor(Date.now() / 864e5) % 3650);
setMode("title");
renderer.setAnimationLoop(frame);
window.flour = { get day() { return day; }, get mode() { return mode; }, pos, load: begin, folk: () => folk, player: () => player, renderer, near: () => near };
