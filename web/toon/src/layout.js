// The one floor plan every place shares: three rooms in a row, cut open at the front. Because it never changes, the
// walking, the camera and the slots are tested once and work for every case. Plain numbers, no 3D.
import { PROPS } from "./catalog.js";

export const BACK = -3, FRONT = 2.6;
export const BOUNDS = { left: -10.1, right: 9.1, back: -1.45, front: 2.25 };
/** Left, middle and right room: [from, to] along x, how tall the back wall is, and where the room button walks to. */
export const PLAN = [
  { from: -10.5, to: -4.5, tall: 3.3, centre: -7.5 },
  { from: -4.5, to: 4.5, tall: 4.2, centre: 0 },
  { from: 4.5, to: 9.5, tall: 5.2, centre: 7 },
];
/** Where suspects wait, two to a room at most, and where the victim lies if this is the scene. */
export const STANDS = [[[-6.7, -0.85], [-9.3, -0.7]], [[-2.75, -0.85], [0.55, -0.7]], [[8.3, -0.75], [5.0, 0.9]]];
export const VICTIMS = [[-7.6, 0.2], [2.1, 0.2], [6.55, 0.2]];
/** Free places for props in each room, best seen first. */
export const SLOTS = [
  [{ x: -6.5, z: 1.45, stand: [-7.15, 1.2], yaw: 0.2 }, { x: -9.7, z: 1.6, stand: [-9.05, 1.35], yaw: 0.3 }],
  [{ x: 0.75, z: -2.2, stand: [0.75, -1.4] }, { x: -1.3, z: 1.45, stand: [-1.3, 0.75], yaw: 0.25 }, { x: 3.2, z: 1.6, stand: [2.55, 1.35], yaw: -0.25 }],
  [{ x: 6.35, z: -2.3, stand: [6.35, -1.4] }, { x: 8.7, z: 1.6, stand: [8.05, 1.3], yaw: -0.3 }],
];
const WALLS = [[-4.5, -2.1, 0.12, 0.95], [4.5, -2.1, 0.12, 0.95]];
/** Standing things you walk around in the hand-built places. [x, z, half width, half depth] */
const STANDING = { church: [[-8.75, 0.45, 0.32, 0.3], [-5.95, -1.9, 0.5, 0.45], [5.6, -1.5, 0.35, 0.6], [2.05, -2.0, 0.6, 0.45]] };

/** Which slot each put-down prop gets: { EXHIBIT: { room index, slot } }. */
export function slotsFor(C) {
  const out = {}, used = [0, 0, 0], rooms = Object.keys(C.rooms);
  for (const [e, x] of Object.entries(C.exhibits)) if (PROPS.includes(x.prop)) { const r = rooms.indexOf(x.room); out[e] = SLOTS[r]?.[used[r]++]; }
  return out;
}
/** Everything solid in this case's place. */
export function solidsFor(C) {
  const [x, z] = VICTIMS[Object.keys(C.rooms).indexOf(C.scene)];
  return [...WALLS, ...(STANDING[C.set] ?? []), [x, z, 0.75, 0.25], ...Object.values(slotsFor(C)).filter((s) => s.z > -2).map((s) => [s.x, s.z, 0.26, 0.2])];
}
/** { room id: [from, to] } */
export const roomsFor = (C) => Object.fromEntries(Object.keys(C.rooms).map((id, i) => [id, [PLAN[i].from, PLAN[i].to]]));

/**
 * Stand furniture along a wall by its real size, so nothing ever overlaps. pieces: [{ name, left, right }], how far each
 * reaches from its middle. taken: where props already stand. wanted: names that must be there, because evidence is on
 * them. Whatever does not fit is left out, never squeezed in. Returns the pieces that fit, each with its x.
 */
export function lineUp(pieces, from, to, taken, wanted, gap = 0.16, prop = 0.42) {
  const edges = [...taken].sort((a, b) => a - b), spans = [];
  let left = from;
  for (const t of edges) { spans.push([left, t - prop]); left = t + prop; }
  spans.push([left, to]);
  const room = spans.map(([a, b]) => ({ a, free: b - a, held: [] })), out = [];
  const wide = (p) => p.left + p.right, order = [...pieces].sort((p, q) => wanted.has(q.name) - wanted.has(p.name));
  for (const p of order) {
    const spot = room.filter((r) => r.free >= wide(p) + gap).sort((r, s) => s.free - r.free)[0];
    if (spot) { spot.held.push(p); spot.free -= wide(p) + gap; }
  }
  for (const r of room) {
    const spare = (r.free + gap * r.held.length) / (r.held.length + 1);
    let x = r.a;
    for (const p of r.held.sort((p, q) => pieces.indexOf(p) - pieces.indexOf(q))) { x += spare + p.left; out.push({ ...p, x }); x += p.right; }
  }
  return out;
}
