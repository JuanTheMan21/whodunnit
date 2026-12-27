// A world pack is a new place and a new cast, written as data: rooms, things built from simple solids, people, gestures.
// This file is its checker. Pure logic: `node src/pack.js FILE.json` prints { problems: [...] }.
export const SHAPES = ["box", "ball", "cylinder", "cone", "ring", "dome"];
export const COLOURS = ["ink", "cream", "chilli", "turmeric", "teal", "pink", "sky", "leaf", "brown", "steel", "white", "navy", "plum"];
export const SKINS = ["skinA", "skinB", "skinC"];
export const EXTRAS = ["hat", "tache", "bandana", "bun", "quiff", "cap", "headset", "glasses", "earrings", "bigNose", "beard", "muffler", "lashes", "stubble", "apron", "belt", "scarf", "tie", "chefhat", "chain"];
const HATS = ["hat", "bandana", "bun", "quiff", "cap", "chefhat"];
export const ROOM = { wide: 5, deep: 3, high: 3 };
export const LIMITS = { rooms: 3, things: [8, 14], parts: [2, 14], suspects: 4, perRoom: [3, 6], gestures: [3, 4], wear: [0, 6] };

const num = (v) => typeof v === "number" && Number.isFinite(v);
const triple = (v) => Array.isArray(v) && v.length === 3 && v.every(num);

/** The box a part fills, turned corners included: [[low x, y, z], [high x, y, z]]. */
export function extent(p) {
  const [w, h, d] = p.size, [ax, ay, az] = (p.turn ?? [0, 0, 0]).map((a) => (a * Math.PI) / 180), lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    let [x, y, z] = [(sx * w) / 2, (sy * h) / 2, (sz * d) / 2];
    [x, y] = [x * Math.cos(az) - y * Math.sin(az), x * Math.sin(az) + y * Math.cos(az)];
    [x, z] = [x * Math.cos(ay) + z * Math.sin(ay), -x * Math.sin(ay) + z * Math.cos(ay)];
    [y, z] = [y * Math.cos(ax) - z * Math.sin(ax), y * Math.sin(ax) + z * Math.cos(ax)];
    [x, y, z].forEach((v, i) => { lo[i] = Math.min(lo[i], v + p.at[i]); hi[i] = Math.max(hi[i], v + p.at[i]); });
  }
  return [lo, hi];
}
const touch = (a, b, slack = 0.03) => [0, 1, 2].every((i) => a[0][i] <= b[1][i] + slack && b[0][i] <= a[1][i] + slack);
export const sizeOf = (parts) => parts.map(extent).reduce(([l, h], [a, b]) => [l.map((v, i) => Math.min(v, a[i])), h.map((v, i) => Math.max(v, b[i]))]);

function checkParts(name, parts, [least, most], say, grounded = true) {
  if (!Array.isArray(parts) || parts.length < least || parts.length > most) { say(`${name} needs ${least} to ${most} parts`); return false; }
  const before = say.count();
  parts.forEach((p, i) => {
    const w = `${name}, part ${i}`;
    if (!SHAPES.includes(p?.shape)) say(`${w}: shape "${p?.shape}" does not exist`);
    if (!COLOURS.includes(p?.color)) say(`${w}: colour "${p?.color}" does not exist`);
    if (!triple(p?.size) || p.size.some((v) => v < 0.01 || v > 5)) say(`${w}: size must be three numbers from 0.01 to 5`);
    if (!triple(p?.at)) say(`${w}: "at" must be three numbers`);
    if (p?.turn !== undefined && !triple(p.turn)) say(`${w}: "turn" must be three numbers of degrees`);
  });
  if (say.count() > before) return false;
  if (!grounded) return true;
  // everything must hold together and stand on the floor: flood out from the parts that touch the ground
  const boxes = parts.map(extent), held = new Set(boxes.flatMap((b, i) => (b[0][1] < 0.04 ? [i] : [])));
  for (let grew = true; grew;) { grew = false; boxes.forEach((b, i) => { if (!held.has(i) && [...held].some((j) => touch(b, boxes[j]))) { held.add(i); grew = true; } }); }
  boxes.forEach((b, i) => { if (!held.has(i)) say(`${name}, part ${i} (${parts[i].shape}) floats: it touches nothing that stands on the floor`); if (b[0][1] < -0.12) say(`${name}, part ${i} sinks ${(-b[0][1]).toFixed(2)} into the floor`); });
  return true;
}

export function findProblems(P) {
  const out = [], say = Object.assign((m) => { out.push(m); }, { count: () => out.length }), sound = {};
  const things = Object.entries(P.things ?? {}), rooms = P.rooms ?? [], people = Object.entries(P.suspects ?? {});
  if (!P.name) say("the world needs a name");
  if (things.length < LIMITS.things[0] || things.length > LIMITS.things[1]) say(`things: write ${LIMITS.things.join(" to ")}, not ${things.length}`);
  for (const [id, t] of things) {
    if (!["furniture", "prop"].includes(t.kind)) say(`${id}: kind must be furniture or prop`);
    if (!checkParts(id, t.parts, LIMITS.parts, say)) continue;
    const [lo, hi] = sizeOf(t.parts), size = hi.map((v, i) => v - lo[i]);
    sound[id] = [lo, hi];
    if (size[0] > 2.6 || size[2] > 1.7 || hi[1] > ROOM.high) say(`${id} is too big: ${size.map((v) => v.toFixed(1)).join(" x ")}, the limit is 2.6 wide, 3 high, 1.7 deep`);
    if (t.kind === "prop" && Math.max(...size) < 0.3) say(`${id} is too small to see or tap: make it at least 0.3 across`);
    if (Math.abs(lo[0] + hi[0]) > 0.7 || Math.abs(lo[2] + hi[2]) > 0.7) say(`${id} is not centred on x 0, z 0`);
    if (new Set(t.parts.map((p) => p.color)).size < 2) say(`${id} is all one colour: use at least two`);
  }
  if (things.filter(([, t]) => t.kind === "prop").length < 3) say("write at least 3 props that could be a weapon or a clue");
  if (rooms.length !== LIMITS.rooms) say(`write exactly ${LIMITS.rooms} rooms`);
  for (const r of rooms) {
    const items = r.items ?? [], put = [];
    if (!r.name || r.name.length > 14) say(`room "${r.name}": the name must be 1 to 14 letters, to fit its button`);
    for (const c of [r.wall, r.floor?.[0], r.floor?.[1]]) if (!COLOURS.includes(c)) say(`${r.name}: colour "${c}" does not exist`);
    if (r.wall === r.floor?.[0]) say(`${r.name}: the wall and floor are the same colour`);
    if (items.length < LIMITS.perRoom[0] || items.length > LIMITS.perRoom[1]) say(`${r.name}: place ${LIMITS.perRoom.join(" to ")} things, not ${items.length}`);
    for (const it of items) {
      if (!P.things?.[it.thing]) { say(`${r.name} uses "${it.thing}", which is not in things`); continue; }
      if (!num(it.x) || !num(it.z)) { say(`${r.name}, ${it.thing}: x and z must be numbers`); continue; }
      const s = sound[it.thing]; if (!s) continue;
      const b = [[s[0][0] + it.x, s[0][2] + it.z], [s[1][0] + it.x, s[1][2] + it.z]];
      if (b[0][0] < -ROOM.wide / 2 - 0.05 || b[1][0] > ROOM.wide / 2 + 0.05 || b[0][1] < -ROOM.deep / 2 - 0.05 || b[1][1] > ROOM.deep / 2 + 0.05) say(`${r.name}: ${it.thing} pokes out of the room (x from -2.5 to 2.5, z from -1.5 at the back wall to 1.5)`);
      for (const [other, o] of put) if (b[0][0] < o[1][0] - 0.05 && o[0][0] < b[1][0] - 0.05 && b[0][1] < o[1][1] - 0.05 && o[0][1] < b[1][1] - 0.05) say(`${r.name}: ${it.thing} and ${other} overlap`);
      put.push([it.thing, b]);
      if (P.things[it.thing].kind === "furniture" && b[1][1] > 0.35) say(`${r.name}: ${it.thing} blocks the way: keep the front half clear (nothing past z 0.35)`);
    }
  }
  for (const [id] of things) if (!rooms.some((r) => (r.items ?? []).some((i) => i.thing === id))) say(`${id} is never placed in a room`);
  if (people.length !== LIMITS.suspects) say(`write exactly ${LIMITS.suspects} suspects`);
  const looks = new Map();
  for (const [id, p] of people) {
    if (!p.name || !p.job) say(`${id} needs a name and a job`);
    if (!num(p.tall) || p.tall < 0.8 || p.tall > 1.3) say(`${id}: tall must be from 0.8 to 1.3`);
    if (!triple(p.head) || p.head.some((v) => v < 0.26 || v > 0.44)) say(`${id}: head must be three numbers from 0.26 to 0.44`);
    if (!SKINS.includes(p.skin)) say(`${id}: skin "${p.skin}" does not exist`);
    for (const k of ["coat", "legs", "shoes"]) if (!COLOURS.includes(p[k]) && !SKINS.includes(p[k])) say(`${id}: ${k} colour "${p[k]}" does not exist`);
    const b = p.body;
    if (!Array.isArray(b) || b.length < 3 || b.length > 6 || !b.every((q) => Array.isArray(q) && q.length === 2 && q.every(num))) say(`${id}: body must be 3 to 6 [radius, height] rings`);
    else {
      if (b[0][1] !== 0 || b.some((q, i) => i && q[1] <= b[i - 1][1])) say(`${id}: body rings must start at height 0 and climb`);
      if (b.some(([r]) => r < 0.1 || r > 0.6) || b.at(-1)[0] > 0.24 || b.at(-1)[1] < 0.5 || b.at(-1)[1] > 0.95) say(`${id}: rings must be 0.1 to 0.6 wide, the neck at most 0.24, at height 0.5 to 0.95`);
    }
    for (const e of p.extras ?? []) if (!EXTRAS.includes(e)) say(`${id}: extra "${e}" does not exist`);
    if ((p.extras ?? []).filter((e) => HATS.includes(e)).length > 1) say(`${id} wears two hats or hairstyles at once`);
    if (p.wear !== undefined && checkParts(`${id}'s wear`, p.wear, LIMITS.wear, say, false)) for (const [i, w] of p.wear.entries()) if (Math.hypot(...w.at) > 0.85 || Math.max(...w.size) > 1) say(`${id}'s wear, part ${i} is too big or too far from the head`);
    const g = p.gestures;
    if (!Array.isArray(g) || g.length < 3 || g.length > 4) say(`${id} needs 3 or 4 gestures`);
    else g.forEach((q, i) => {
      if (!["left", "right"].every((k) => triple(q[k]))) return say(`${id}, gesture ${i}: left and right must be three numbers`);
      for (const k of ["left", "right"]) { const [o, u, f] = q[k]; if (o < 0 || o > 0.75 || u < -0.5 || u > 0.5 || f < 0 || f > 0.6) say(`${id}, gesture ${i}: the ${k} hand is out of reach`); else if (o < 0.3 && f < 0.28 && u > -0.4) say(`${id}, gesture ${i}: the ${k} hand is inside the body: move it forward to 0.35 or out to 0.35`); }
      for (const k of ["lean", "twist", "tilt"]) if (q[k] !== undefined && (!num(q[k]) || Math.abs(q[k]) > 0.25)) say(`${id}, gesture ${i}: ${k} must be from -0.25 to 0.25`);
    });
    const key = `${p.coat}`; if (looks.has(key)) say(`${id} and ${looks.get(key)} wear the same colour: players tell people apart by it`); looks.set(key, id);
  }
  return out;
}

if (typeof process !== "undefined" && process.argv?.[1]?.endsWith("pack.js") && process.argv[2]) {
  const { readFileSync } = await import("node:fs");
  let problems;
  try { problems = findProblems(JSON.parse(readFileSync(process.argv[2], "utf8"))); } catch (e) { problems = [`the pack has the wrong shape: ${e.message}`]; }
  console.log(JSON.stringify({ problems }));
}
