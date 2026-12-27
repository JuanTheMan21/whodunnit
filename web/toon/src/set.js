// The set kit. A room is a list of piece names; every piece is wonky on purpose and shares the same inks.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { FLOORS, HALF, ISLAND, random } from "./day.js";
import { drawSole, ink, outline } from "./style.js";

export const BACK = -2.9, FRONT = 2.5;
let rnd = random(1);
export const seedSet = (n) => { rnd = random(n); };

/** Lean and taper a shape a little, so nothing is ever quite square. */
function wonk(geo, amount = 1) {
  const p = geo.attributes.position;
  geo.computeBoundingBox();
  const h = geo.boundingBox.max.y - geo.boundingBox.min.y || 1;
  const lean = (rnd() - 0.5) * 0.12 * amount, taper = 1 + (rnd() - 0.35) * 0.16 * amount;
  for (let i = 0; i < p.count; i++) {
    const k = (p.getY(i) - geo.boundingBox.min.y) / h;
    p.setX(i, p.getX(i) * (1 + (taper - 1) * k) + lean * k * h);
  }
  return geo;
}
export const add = (g, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, typeof mat === "string" || typeof mat === "number" ? ink(mat) : mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
export const box = (g, w, h, d, mat, x, y, z, w2 = 1) => add(g, wonk(new RoundedBoxGeometry(w, h, d, 2, Math.min(0.09, Math.min(w, h, d) * 0.22)), w2), mat, x, y + h / 2, z);
export const spin = (g, pts, mat, x, y, z, n = 26) => add(g, new THREE.LatheGeometry(pts.map(([r, k]) => new THREE.Vector2(r, k)), n), mat, x, y, z);
export const pot = (g, x, y, z, mat = "chilli", s = 1) => { spin(g, [[0, 0], [0.2 * s, 0], [0.25 * s, 0.07 * s], [0.24 * s, 0.25 * s], [0.27 * s, 0.27 * s]], mat, x, y, z); spin(g, [[0.27 * s, 0], [0.16 * s, 0.09 * s], [0, 0.11 * s]], mat, x, y + 0.27 * s, z); add(g, new THREE.SphereGeometry(0.045 * s, 12, 10), "ink", x, y + 0.41 * s, z); };
export const jar = (g, x, y, z, color) => { const h = 0.17 + rnd() * 0.12; spin(g, [[0, 0], [0.09, 0], [0.105, 0.03], [0.1, h], [0.07, h + 0.03]], color, x, y, z, 16); spin(g, [[0.085, 0], [0.085, 0.05], [0, 0.055]], "ink", x, y + h + 0.03, z, 16); };
const SPICE = ["chilli", "turmeric", "leaf", "brown", "pink", "cream"];
const pick = (list) => list[Math.floor(rnd() * list.length)];

export const PIECES = {
  counter(g) { box(g, 1.5, 0.86, 0.7, "cream", 0, 0, 0); box(g, 1.62, 0.1, 0.8, "chilli", 0, 0.86, 0, 0.3); for (const x of [-0.37, 0.37]) { box(g, 0.6, 0.56, 0.05, "pink", x, 0.14, 0.36, 0.4); add(g, new THREE.SphereGeometry(0.04, 10, 8), "ink", x + 0.16, 0.5, 0.42); } pot(g, -0.35, 0.96, 0, "turmeric"); jar(g, 0.2, 0.96, 0.05, "teal"); jar(g, 0.48, 0.96, -0.05, "chilli"); },
  stove(g) { box(g, 1.25, 0.92, 0.72, "sky", 0, 0, 0); box(g, 0.86, 0.44, 0.06, "ink", 0, 0.16, 0.36, 0.3); box(g, 0.66, 0.2, 0.04, "turmeric", 0, 0.28, 0.39, 0.2); for (let i = 0; i < 4; i++) add(g, new THREE.CylinderGeometry(0.055, 0.055, 0.05, 16).rotateX(Math.PI / 2), "chilli", -0.39 + i * 0.26, 0.78, 0.38); pot(g, -0.26, 0.92, 0, "steel", 1.15); pot(g, 0.33, 0.92, 0.02, "chilli", 0.85); box(g, 1.35, 0.42, 0.5, "steel", 0, 1.95, -0.05, 2); box(g, 0.44, 0.7, 0.36, "steel", 0, 2.32, -0.08); },
  fridge(g) { box(g, 1.02, 1.95, 0.74, "sky", 0, 0, 0, 1.3); box(g, 0.86, 0.6, 0.06, "cream", 0.02, 1.2, 0.37, 0.6); box(g, 0.86, 0.94, 0.06, "cream", 0.01, 0.14, 0.37, 0.6); box(g, 0.06, 0.32, 0.08, "ink", -0.32, 1.3, 0.43); box(g, 0.06, 0.4, 0.08, "ink", -0.32, 0.55, 0.43); },
  sink(g) { box(g, 1.4, 0.86, 0.7, "teal", 0, 0, 0); box(g, 1.5, 0.1, 0.78, "steel", 0, 0.86, 0, 0.3); const tap = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, -0.2], [0, 0.4, -0.2], [0, 0.5, 0], [0, 0.36, 0.1]].map((p) => new THREE.Vector3(...p))), 16, 0.04, 8); add(g, tap, "steel", 0, 0.94, 0); for (let i = 0; i < 6; i++) add(g, new THREE.SphereGeometry(0.09 + rnd() * 0.08, 14, 12), "white", -0.42 + rnd() * 0.84, 0.98 + rnd() * 0.06, 0.1 + rnd() * 0.16); },
  plates(g) { box(g, 1.3, 0.8, 0.68, "brown", 0, 0, 0); let y = 0.8; for (let i = 0; i < 9; i++) { spin(g, [[0, 0], [0.18, 0], [0.31, 0.06], [0.29, 0.07], [0, 0.03]], i % 2 ? "white" : "sky", -0.22 + Math.sin(i) * 0.05, y, 0); y += 0.075; } y = 0.8; for (let i = 0; i < 5; i++) { spin(g, [[0, 0], [0.14, 0], [0.24, 0.05], [0.22, 0.06], [0, 0.03]], i % 2 ? "pink" : "white", 0.42 + Math.cos(i * 2) * 0.03, y, 0.05); y += 0.07; } },
  jars(g) { for (const [y, w] of [[0.05, 1.5], [0.72, 1.44], [1.36, 1.5], [1.95, 1.4]]) { box(g, w, 0.09, 0.44, "brown", 0, y, 0, 0.4); if (y < 1.9) for (let x = -w / 2 + 0.16; x < w / 2 - 0.1; x += 0.24 + rnd() * 0.05) jar(g, x, y + 0.09, 0.02, pick(SPICE)); } for (const x of [-0.76, 0.76]) box(g, 0.1, 2.12, 0.48, "brown", x, 0, 0, 0.4); },
  sacks(g) { for (const [x, z, s, c] of [[-0.42, 0, 1, "cream"], [0.4, -0.04, 1.12, "brown"], [0.02, 0.42, 0.78, "cream"]]) { spin(g, [[0, 0], [0.32, 0.01], [0.41, 0.16], [0.38, 0.44], [0.27, 0.6], [0.33, 0.7], [0.26, 0.69], [0.22, 0.6]].map((p) => p.map((n) => n * s)), ink(c, { key: "sack", side: THREE.DoubleSide }), x, 0, z); add(g, new THREE.SphereGeometry(0.25 * s, 18, 10), pick(["chilli", "turmeric", "leaf"]), x, 0.56 * s, z).scale.y = 0.55; } },
  crates(g) { crate(g, -0.36, 0, 0, 0.7); crate(g, 0.42, 0, 0.05, 0.62); crate(g, 0, 0.68, -0.03, 0.58); for (let i = 0; i < 4; i++) add(g, new THREE.SphereGeometry(0.11, 14, 12), "turmeric", -0.16 + (i % 2) * 0.24, 1.3 + (i > 2 ? 0.1 : 0), -0.08 + (i > 1 ? 0.16 : 0)); },
  barrel(g) { for (const [x, c] of [[-0.36, "chilli"], [0.4, "teal"]]) { spin(g, [[0, 0], [0.3, 0], [0.38, 0.25], [0.39, 0.5], [0.3, 0.88], [0.26, 0.88], [0, 0.84]], c, x, 0, 0); for (const y of [0.2, 0.66]) add(g, new THREE.TorusGeometry(y < 0.4 ? 0.375 : 0.365, 0.03, 8, 28).rotateX(Math.PI / 2), "ink", x, y, 0); } },
  sofa(g) { box(g, 1.6, 0.42, 0.72, "chilli", 0, 0.12, 0.05, 0.3); box(g, 1.62, 0.86, 0.3, "chilli", 0, 0.3, -0.28, 0.8); for (const x of [-0.82, 0.82]) box(g, 0.28, 0.72, 0.8, "chilli", x, 0.06, 0.05, 0.6); for (const x of [-0.36, 0.36]) box(g, 0.68, 0.18, 0.6, "pink", x, 0.5, 0.1, 0.4); },
  lamp(g) { spin(g, [[0, 0], [0.26, 0], [0.24, 0.06], [0.035, 0.1], [0.035, 1.5]], "ink", 0, 0, 0); spin(g, [[0.38, 0], [0.2, 0.44], [0, 0.44]], ink("turmeric", { key: "shade", side: THREE.DoubleSide }), 0, 1.42, 0); spin(g, [[0, 0], [0.2, 0], [0.2, 0.42], [0.24, 0.44], [0, 0.44]], "teal", 0.55, 0, 0.1); },
  mirror(g) { box(g, 1.3, 0.76, 0.6, "turmeric", 0, 0, 0); box(g, 1.02, 1.05, 0.1, "teal", 0, 0.9, -0.16, 0.5); box(g, 0.82, 0.84, 0.04, "sky", 0, 1.0, -0.09, 0.4); for (let i = 0; i < 4; i++) for (const x of [-0.46, 0.46]) add(g, new THREE.SphereGeometry(0.05, 12, 10), "white", x, 1.05 + i * 0.24, -0.08); jar(g, -0.4, 0.76, 0.1, "pink"); jar(g, 0.42, 0.76, 0.12, "chilli"); },
  plant(g) { spin(g, [[0, 0], [0.24, 0], [0.34, 0.5], [0.38, 0.5], [0.38, 0.58], [0, 0.55]], "chilli", 0, 0, 0); for (let i = 0; i < 9; i++) { const l = add(g, new THREE.SphereGeometry(0.36, 14, 10), i % 2 ? "leaf" : "teal", 0, 0.62, 0); l.scale.set(0.34, 1.5, 0.12); l.geometry.translate(0, 0.34, 0); l.rotation.set(0.35 + (i % 3) * 0.24, i * 0.7, 0, "YXZ"); } },
  worktop(g) { const { w, d } = ISLAND; box(g, w * 1.84, 0.78, d * 1.6, "turmeric", 0, 0, 0, 0.5); box(g, w * 2, 0.11, d * 2, "white", 0, 0.78, 0, 0.2); spin(g, [[0, 0], [0.22, 0.01], [0.34, 0.2], [0.31, 0.2], [0.2, 0.05], [0, 0.04]], "sky", -0.62, 0.89, 0); add(g, new THREE.SphereGeometry(0.22, 18, 10), "white", -0.62, 1.0, 0).scale.y = 0.6; box(g, 0.6, 0.05, 0.38, "brown", 0.5, 0.89, 0.02, 0.5); const roll = add(g, new THREE.CapsuleGeometry(0.06, 0.4, 6, 14).rotateZ(1.3), "cream", 0.5, 1.02, 0); roll.rotation.y = 0.4; },
  crateStack(g) { crate(g, -0.78, 0, 0, 0.86); crate(g, 0.1, 0, 0.02, 0.8); crate(g, 0.88, 0, -0.02, 0.7); crate(g, -0.34, 0.82, 0, 0.62); pot(g, 0.78, 0.7, 0, "teal", 0.9); },
  lowTable(g) { spin(g, [[0, 0.4], [0.02, 0.4], [0.02, 0.4]], "ink", 0, 0, 0); const top = spin(g, [[0, 0], [0.92, 0], [0.96, 0.05], [0.92, 0.1], [0, 0.1]], "turmeric", 0, 0.46, 0, 40); top.scale.set(1.25, 1, 0.52); for (const x of [-0.8, 0.8]) box(g, 0.13, 0.46, 0.3, "ink", x, 0, 0); pot(g, -0.3, 0.56, 0, "white", 0.8); spin(g, [[0, 0], [0.07, 0], [0.1, 0.13]], ink("pink", { key: "cup", side: THREE.DoubleSide }), 0.28, 0.56, 0.1, 16); box(g, 0.44, 0.04, 0.32, "chilli", 0.68, 0.56, -0.05); },
};
function crate(g, x, y, z, s) { box(g, s, s * 0.94, s, "brown", x, y, z, 0.7); for (const k of [0.12, 0.42, 0.72]) box(g, s * 1.02, s * 0.17, 0.06, "turmeric", x, y + s * k, z + s / 2, 0.3); }

export function floorTexture(a, b, kind, repeat = [4.4, 3.4]) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = a;
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = b;
  if (kind) { g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128); }
  else for (const [x, y] of [[64, 64], [192, 192]]) { g.beginPath(); g.moveTo(x, y - 52); g.lineTo(x + 52, y); g.lineTo(x, y + 52); g.lineTo(x - 52, y); g.fill(); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(...repeat);
  t.anisotropy = 4;
  return t;
}
const LOOK = {
  kitchen: { floor: [FLOORS.kitchen[0], FLOORS.kitchen[1], 1], wall: "teal", trim: "turmeric" },
  pantry: { floor: [...FLOORS.pantry, 0], wall: "turmeric", trim: "chilli" },
  green: { floor: [...FLOORS.green, 0], wall: "pink", trim: "cream" },
  dishes: { floor: [...FLOORS.dishes, 1], wall: "sky", trim: "chilli" },
};

export function buildSet(day) {
  rnd = random(day.seed + 991);
  const world = new THREE.Group(), solids = [];
  for (const room of day.rooms) {
    const look = LOOK[room.kind], g = new THREE.Group();
    g.position.x = room.x;
    world.add(g);
    const floor = add(g, new THREE.PlaneGeometry(HALF * 2, FRONT - BACK).rotateX(-Math.PI / 2), ink(0xffffff, { key: `floor-${room.kind}`, map: floorTexture(...look.floor) }), 0, 0, (FRONT + BACK) / 2);
    floor.castShadow = false;
    box(g, HALF * 2, 3.1, 0.2, look.wall, 0, 0, BACK - 0.1, 0);
    box(g, HALF * 2, 0.95, 0.08, look.trim, 0, 0, BACK + 0.02, 0);
    box(g, HALF * 2, 0.09, 0.14, "ink", 0, 0.95, BACK + 0.04, 0);
    for (let i = 0; i < 7; i++) add(g, new THREE.SphereGeometry(0.1, 14, 10), look.trim, -3 + i, 2.72 + (i % 2) * 0.12, BACK + 0.02);
    room.back.forEach((name, i) => {
      const p = new THREE.Group();
      p.position.set(-2.6 + i * 1.73, 0, BACK + 0.5);
      p.rotation.y = (rnd() - 0.5) * 0.1;
      p.scale.setScalar(0.98);
      PIECES[name](p);
      g.add(p);
    });
    const mid = new THREE.Group();
    PIECES[room.middle](mid);
    g.add(mid);
    solids.push([room.x, 0, ISLAND.w, ISLAND.d]);
  }
  // front lip, side walls and the wall between the rooms, cut away like a doll's house
  box(world, HALF * 4 + 0.5, 0.42, 0.24, "ink", 0, -0.44, FRONT + 0.05, 0);
  for (const x of [-HALF * 2 - 0.1, HALF * 2 + 0.1]) box(world, 0.2, 3.1, FRONT - BACK, "cream", x, 0, (FRONT + BACK) / 2, 0).castShadow = false;
  box(world, 0.2, 3.1, 2.75, "cream", 0, 0, BACK + 1.37, 0);
  box(world, 0.34, 2.3, 0.2, "chilli", 0, 0, -0.1, 0);
  box(world, 0.24, 0.42, 1.0, "cream", 0, 0, 2.05, 0);
  solids.push([0, BACK + 1.37, 0.12, 1.42], [0, 2.05, 0.14, 0.5]);

  const mat = add(world, new THREE.CylinderGeometry(0.52, 0.52, 0.04, 32), "leaf", day.mat[0], 0.02, day.mat[1]);
  mat.scale.z = 0.62;
  const flour = ink("white", { key: "flour" });
  for (let i = 0; i < 9; i++) { const r = i ? 0.1 + rnd() * 0.24 : 0.52, a = rnd() * 7; const f = add(world, new THREE.CylinderGeometry(r, r, 0.012, 24), flour, day.spill[0] + (i ? Math.cos(a) * 0.55 : 0), 0.008 + i * 0.0006, day.spill[1] + (i ? Math.sin(a) * 0.42 : 0)); f.castShadow = false; }
  const bag = new THREE.Group();
  spin(bag, [[0, 0], [0.2, 0.01], [0.25, 0.12], [0.22, 0.34], [0.15, 0.44], [0.2, 0.52]], ink("cream", { key: "sack", side: THREE.DoubleSide }), 0, 0, 0);
  bag.position.set(day.spill[0] + 0.3 * Math.sign(day.spill[0]), 0.2, day.spill[1] - 0.06);
  bag.rotation.z = Math.sign(day.spill[0]) * -1.35;
  world.add(bag);
  return { world, solids };
}

/** Flour footprints: a few shared textures, one small plane per step. */
export function createPrints(scene) {
  const made = {}, list = [];
  const material = (sole, own) => (made[sole + own] ??= (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    drawSole(c.getContext("2d"), sole, 1.28, "#fffaf0");
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({ map, transparent: true, opacity: own ? 0.5 : 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  })());
  const geo = new THREE.PlaneGeometry(0.46, 0.46).rotateX(-Math.PI / 2);
  const put = (x, z, yaw, side, sole, own = false) => {
    const m = new THREE.Mesh(geo, material(sole, own));
    m.position.set(x + Math.cos(yaw) * side * 0.13, 0.012, z - Math.sin(yaw) * side * 0.13);
    m.rotation.y = yaw + Math.PI;
    m.scale.setScalar(own ? 0.62 : 1);
    scene.add(m);
    list.push(m);
  };
  return {
    put,
    trail(points, sole) {
      let side = 1, left = 0.55;
      for (let i = 1; i < points.length; i++) {
        const [a, b] = [points[i - 1], points[i]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
        for (; left < len; left += 0.42) { put(a[0] + ((b[0] - a[0]) * left) / len, a[1] + ((b[1] - a[1]) * left) / len, yaw, side, sole); side *= -1; }
        left -= len;
      }
    },
    clear() { list.splice(0).forEach((m) => scene.remove(m)); },
  };
}

export function createKickables(day, scene) {
  return day.kick.map(({ kind, at }) => {
    const g = new THREE.Group();
    if (kind === "tin") { add(g, new THREE.CylinderGeometry(0.11, 0.11, 0.22, 18).rotateZ(Math.PI / 2), "steel", 0, 0, 0); add(g, new THREE.CylinderGeometry(0.114, 0.114, 0.13, 18).rotateZ(Math.PI / 2), "chilli", 0, 0, 0); }
    else add(g, new THREE.SphereGeometry(0.12, 18, 14), kind === "lemon" ? "turmeric" : "pink", 0, 0, 0).scale.set(kind === "lemon" ? 1.3 : 1, 1, 1);
    g.position.set(at[0], 0.12, at[1]);
    scene.add(g);
    return { g, vx: 0, vz: 0, vy: 0 };
  });
}

/** Melt everything that never moves into one mesh per ink. Hundreds of pieces become a dozen draws. */
export function bake(root, keep) {
  outline(root);
  root.updateMatrixWorld(true);
  const back = root.matrixWorld.clone().invert(), piles = new Map(), gone = [];
  const moves = (o) => { for (let p = o; p && p !== root; p = p.parent) if (keep.includes(p)) return true; return false; };
  root.traverse((o) => {
    if (!o.isMesh || !o.material.isMeshToonMaterial || o.isInstancedMesh || moves(o)) return;
    const key = `${o.material.uuid}|${o.castShadow}`;
    if (!piles.has(key)) piles.set(key, { mat: o.material, cast: o.castShadow, geos: [] });
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    const move = new THREE.Matrix4().multiplyMatrices(back, o.matrixWorld);
    g.applyMatrix4(move);
    for (const n of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(n)) g.deleteAttribute(n);
    g.setAttribute("part", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(o.userData.part), 1));
    g.clearGroups();
    piles.get(key).geos.push(g);
    gone.push(o);
  });
  gone.forEach((o) => { o.removeFromParent(); o.geometry.dispose(); });
  for (const { mat, cast, geos } of piles.values()) {
    const m = new THREE.Mesh(mergeGeometries(geos), mat);
    m.castShadow = cast; m.receiveShadow = true; m.userData.part = 0; // its objects keep their own numbers
    root.add(m);
  }
}
