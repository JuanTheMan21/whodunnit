// The daily generator. One seed in, one complete and solvable little case out. Pure data: no 3D, no DOM.
// The scene kit (set.js, cast.js) can draw anything this file can describe.

export const SOLES = ["star", "stripes", "dots", "waves", "heart", "checks"];
export const HALF = 3.5; // half a room's width; rooms sit side by side around x = 0
export const ISLAND = { w: 1.25, d: 0.5 }; // half sizes of the thing in the middle of each room
export const DOOR = [0, 0.85];

// two tile colours per room; flour is white, so neither may be pale (day.test.mjs checks)
export const FLOORS = { kitchen: ["#e8a03a", "#c92b1c"], pantry: ["#e2913a", "#b9541f"], green: ["#12857b", "#0d655f"], dishes: ["#5fa9b4", "#2f7f91"] };

const ROOMS = {
  kitchen: { name: "Studio Kitchen", back: ["stove", "counter", "fridge", "jars", "sink"], middle: "worktop", paint: ["teal", "cream"] },
  pantry: { name: "Spice Pantry", back: ["jars", "sacks", "crates", "barrel", "jars"], middle: "crateStack", paint: ["turmeric", "chilli"] },
  green: { name: "Green Room", back: ["sofa", "lamp", "mirror", "plant", "fridge"], middle: "lowTable", paint: ["pink", "teal"] },
  dishes: { name: "Dish Pit", back: ["sink", "plates", "sink", "barrel", "crates"], middle: "worktop", paint: ["sky", "turmeric"] },
};

const CAST = {
  emran: { name: "Emran", job: "Biryani", says: ["Flour? I cook with rice. Look at my rice.", "I have stood by this pot all night. Ask the pot."] },
  feba: { name: "Feba", job: "Desserts", says: ["Flour on the floor, so blame desserts. Every single time.", "My flour is in my bowl, where flour belongs."] },
  juan: { name: "Juan", job: "Producer", says: ["I'm live in four minutes. I don't have time to step in things.", "I was on the phone. I'm always on the phone."] },
  bob: { name: "Bob", job: "Dishwasher", says: ["Bob mops floors. Bob does not walk on them dirty.", "Wasn't me. I'd have cleaned it up after."] },
};

export function random(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const shuffle = (list, rnd) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

/** The walkable loop round each room's middle, joined at the door. Used by the trail and the runaway. */
export function pathGraph() {
  const nodes = { door: DOOR };
  const links = [];
  for (const [r, cx] of [["l", -HALF], ["r", HALF]]) {
    const near = r === "l" ? 1 : -1; // which side of the room the door is on
    nodes[`${r}_in_front`] = [cx + near * 1.9, 1.05];
    nodes[`${r}_in_back`] = [cx + near * 1.9, -1.0];
    nodes[`${r}_out_front`] = [cx - near * 1.9, 1.05];
    nodes[`${r}_out_back`] = [cx - near * 1.9, -1.0];
    links.push(["door", `${r}_in_front`], [`${r}_in_front`, `${r}_in_back`], [`${r}_in_back`, `${r}_out_back`], [`${r}_out_back`, `${r}_out_front`], [`${r}_out_front`, `${r}_in_front`]);
  }
  return { nodes, links };
}

export function createDay(seed) {
  const rnd = random(seed);
  const kinds = shuffle(Object.keys(ROOMS), rnd).slice(0, 2);
  const rooms = kinds.map((kind, i) => ({
    kind,
    name: ROOMS[kind].name,
    x: i ? HALF : -HALF,
    paint: ROOMS[kind].paint,
    back: shuffle(ROOMS[kind].back, rnd).slice(0, 4),
    middle: ROOMS[kind].middle,
  }));

  // four places to stand, two in each room, always clear of the walking loop
  const spots = rooms.flatMap((room) => shuffle([[-1.0, -1.62], [1.1, -1.62], [Math.sign(room.x) * 2.75, 0.1]], rnd).slice(0, 2).map(([dx, z]) => [room.x + dx, z]));
  const order = shuffle(Object.keys(CAST), rnd);
  const soles = shuffle(SOLES, rnd);
  const suspects = order.map((id, i) => ({ id, name: CAST[id].name, job: CAST[id].job, line: CAST[id].says[Math.floor(rnd() * 2)], sole: soles[i], at: spots[i] }));
  const culprit = suspects[Math.floor(rnd() * 4)].id;

  // flour spills in one room; the prints cross to the other and stop at a doormat, so they never point at a person
  const from = rnd() < 0.5 ? "l" : "r";
  const to = from === "l" ? "r" : "l";
  const { nodes } = pathGraph();
  const lap = rnd() < 0.5 ? ["out_front", "in_front"] : ["out_back", "in_back", "in_front"];
  const away = rnd() < 0.5 ? ["in_front", "out_front"] : ["in_front", "in_back", "out_back"];
  const trail = [...lap.map((n) => nodes[`${from}_${n}`]), DOOR, ...away.map((n) => nodes[`${to}_${n}`])];

  const kick = Array.from({ length: 7 }, () => ({ kind: ["onion", "tin", "lemon"][Math.floor(rnd() * 3)], at: [(rnd() * 2 - 1) * 6, 1.5 + rnd() * 0.6] }));
  return { seed, rooms, suspects, culprit, spill: trail[0], mat: trail.at(-1), trail, print: suspects.find((s) => s.id === culprit).sole, kick, chances: 2 };
}

/** Everything that would make a day unfair or unplayable. Empty = good to ship. */
export function problems(day) {
  const out = [];
  const guilty = day.suspects.filter((s) => s.sole === day.print);
  if (guilty.length !== 1 || guilty[0].id !== day.culprit) out.push("the print does not match exactly one suspect");
  if (new Set(day.suspects.map((s) => s.sole)).size !== 4) out.push("two suspects share a sole");
  if (new Set(day.suspects.map((s) => s.line)).size !== 4) out.push("two suspects say the same thing");
  if (Math.sign(day.spill[0]) === Math.sign(day.mat[0])) out.push("the trail never leaves the room");
  const inIsland = ([x, z]) => day.rooms.some((r) => Math.abs(x - r.x) < ISLAND.w + 0.25 && Math.abs(z) < ISLAND.d + 0.25);
  for (let i = 1; i < day.trail.length; i++) {
    const [a, b] = [day.trail[i - 1], day.trail[i]];
    for (let k = 0; k <= 20; k++) {
      const p = [a[0] + ((b[0] - a[0]) * k) / 20, a[1] + ((b[1] - a[1]) * k) / 20];
      if (inIsland(p)) { out.push("the trail goes through furniture"); break; }
      if (day.suspects.some((s) => Math.hypot(s.at[0] - p[0], s.at[1] - p[1]) < 0.55)) { out.push("the trail runs under a suspect"); break; }
    }
  }
  if (day.suspects.some((s) => inIsland(s.at))) out.push("a suspect stands inside furniture");
  return out;
}
