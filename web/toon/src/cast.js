// The cast kit. A character is a short recipe (LOOKS); the builder turns any recipe into a rubber-hose actor.
import * as THREE from "three";
import { beats, POSES, script, shapeAt } from "./talk.js";
import { ACTS } from "./acts.js";
import { BUILDS, FACES, OUTFITS, SIGNS } from "./people.js";
import { ink, outline } from "./style.js";

const WORN = [...Object.values(SIGNS), "muffler"];

/* body: [radius, height] rings from hem to neck. Everything else is colours and a list of extras. */
export const LOOKS = {
  santa: { tall: 0.95, head: [0.37, 0.35, 0.35], skin: "skinC", body: [[0.5, 0], [0.56, 0.22], [0.44, 0.52], [0.2, 0.72]], coat: "chilli", legs: "chilli", shoes: "ink", brow: 0.1, extras: ["santahat", "beard", "fur"] },
  chef: { tall: 0.98, head: [0.37, 0.33, 0.34], skin: "skinB", body: [[0.46, 0], [0.54, 0.22], [0.44, 0.5], [0.2, 0.7]], coat: "white", legs: "ink", shoes: "ink", brow: 0.08, extras: ["chefhat", "tache", "scarf"] },
  mayor: { tall: 1.0, head: [0.36, 0.33, 0.34], skin: "skinC", body: [[0.44, 0], [0.52, 0.22], [0.44, 0.5], [0.2, 0.7]], coat: "plum", legs: "ink", shoes: "brown", brow: 0.1, extras: ["quiff", "chain", "bigNose"] },
  captain: { tall: 1.04, head: [0.35, 0.33, 0.33], skin: "skinA", body: [[0.36, 0], [0.4, 0.2], [0.36, 0.5], [0.18, 0.72]], coat: "navy", legs: "white", shoes: "ink", brow: 0.09, extras: ["cap", "beard", "belt"] },
  explorer: { tall: 1.0, head: [0.35, 0.33, 0.33], skin: "skinC", body: [[0.4, 0], [0.46, 0.2], [0.4, 0.5], [0.19, 0.72]], coat: "cream", legs: "brown", shoes: "brown", brow: 0.1, extras: ["pith", "beard", "belt"] },
  astronaut: { tall: 0.98, head: [0.33, 0.32, 0.32], skin: "skinB", body: [[0.42, 0], [0.48, 0.2], [0.44, 0.5], [0.24, 0.72]], coat: "white", legs: "white", shoes: "chilli", brow: 0.08, extras: ["helmet", "pack", "chain"] },
  countess: { tall: 1.0, head: [0.34, 0.34, 0.33], skin: "skinC", body: [[0.6, 0], [0.5, 0.14], [0.24, 0.46], [0.17, 0.68]], coat: "chilli", legs: "ink", shoes: "ink", brow: 0.09, extras: ["whitehair", "ruff", "earrings", "lashes"] },
  banker: { tall: 0.96, head: [0.37, 0.33, 0.34], skin: "skinC", body: [[0.44, 0], [0.56, 0.22], [0.46, 0.5], [0.2, 0.7]], coat: "ink", legs: "brown", shoes: "ink", brow: 0.1, extras: ["tophat", "whitetache", "chain", "bigNose"] },
  diva: { tall: 1.1, head: [0.34, 0.35, 0.33], skin: "skinB", body: [[0.56, 0], [0.38, 0.12], [0.24, 0.46], [0.18, 0.72]], coat: "turmeric", legs: "ink", shoes: "chilli", brow: 0.04, extras: ["afro", "flowers", "earrings", "lashes"] },
  professor: { tall: 1.02, head: [0.35, 0.36, 0.33], skin: "skinA", body: [[0.4, 0], [0.44, 0.2], [0.36, 0.5], [0.18, 0.72]], coat: "leaf", legs: "brown", shoes: "brown", brow: 0.11, extras: ["whitehair", "glasses", "bow"] },
  critic: { tall: 1.06, head: [0.32, 0.36, 0.32], skin: "skinB", body: [[0.3, 0], [0.32, 0.2], [0.3, 0.5], [0.17, 0.74]], coat: "teal", legs: "ink", shoes: "white", brow: 0.02, extras: ["beret", "tache", "muffler"] },
  dame: { tall: 1.16, head: [0.33, 0.37, 0.33], skin: "skinC", body: [[0.62, 0], [0.56, 0.16], [0.4, 0.5], [0.17, 0.78]], coat: "plum", legs: "ink", shoes: "turmeric", brow: 0.09, extras: ["whitehair", "sunhat", "shades", "pearls"] },
  sleuth: { tall: 0.86, head: [0.4, 0.36, 0.38], skin: "skinA", body: [[0.42, 0], [0.4, 0.12], [0.3, 0.42], [0.2, 0.66]], coat: "turmeric", legs: "ink", shoes: "chilli", brow: 0.1, extras: ["hat", "tache", "belt", "scarf"] },
  emran: { tall: 1.22, head: [0.3, 0.38, 0.31], skin: "skinA", body: [[0.2, 0], [0.24, 0.2], [0.27, 0.5], [0.16, 0.76]], coat: "white", legs: "teal", shoes: "ink", brow: 0.02, extras: ["bandana", "apron", "stubble"] },
  feba: { tall: 0.94, head: [0.37, 0.34, 0.34], skin: "skinC", body: [[0.46, 0], [0.4, 0.1], [0.22, 0.4], [0.17, 0.62]], coat: "pink", legs: "skinC", shoes: "chilli", brow: 0.12, extras: ["bun", "apron", "lashes", "earrings"] },
  juan: { tall: 1.08, head: [0.33, 0.33, 0.32], skin: "skinC", body: [[0.23, 0], [0.24, 0.2], [0.29, 0.5], [0.17, 0.7]], coat: "chilli", legs: "ink", shoes: "white", brow: 0.09, extras: ["quiff", "headset", "tie", "glasses"] },
  bob: { tall: 0.98, head: [0.36, 0.31, 0.34], skin: "skinB", body: [[0.4, 0], [0.5, 0.2], [0.46, 0.46], [0.2, 0.68]], coat: "sky", legs: "brown", shoes: "ink", gloves: "turmeric", brow: 0.05, extras: ["cap", "apron", "bigNose"] },
  nia: { tall: 0.9, head: [0.36, 0.34, 0.34], skin: "skinB", body: [[0.26, 0], [0.27, 0.18], [0.23, 0.42], [0.16, 0.62]], coat: "leaf", legs: "ink", shoes: "white", brow: 0.03, extras: ["afro", "earrings", "lashes"] },
  otto: { tall: 1.14, head: [0.33, 0.33, 0.33], skin: "skinC", body: [[0.42, 0], [0.54, 0.24], [0.52, 0.6], [0.22, 0.84]], coat: "sky", legs: "navy", shoes: "brown", brow: 0.13, extras: ["redbeard", "bigNose"] },
  meera: { tall: 1.12, head: [0.31, 0.36, 0.32], skin: "skinA", body: [[0.36, 0], [0.3, 0.14], [0.2, 0.46], [0.16, 0.72]], coat: "plum", legs: "plum", shoes: "turmeric", brow: 0.06, extras: ["bob", "glasses", "lashes"] },
  gus: { tall: 0.88, head: [0.38, 0.33, 0.35], skin: "skinC", body: [[0.38, 0], [0.46, 0.2], [0.38, 0.44], [0.2, 0.62]], coat: "brown", legs: "ink", shoes: "ink", brow: 0.12, extras: ["whitehair", "whitetache", "bigNose"] },
};
const LOW_HATS = ["bandana", "cap", "bobble", "chefhat", "sailorhat", "santahat", "strawhat", "tophat", "pith", "beret", "mask", "visor", "sunhat"];
/** What people have on their heads. A costume's hat takes its place. */
const HEADGEAR = ["bandana", "cap"], UNDER_HAT = { afro: "curls", quiff: "crop", bun: "crop" }, CLOTHES = ["apron", "tie", "belt", "headset"];
/** How one suspect of a case is dressed: the costume, then whatever sets them apart from the other three. */
export function costume(id, s) {
  const o = OUTFITS[s.outfit];
  return dressed(id, o && { ...o, coat: s.coat ?? o.coat, hat: s.bare ? null : o.hat, body: BUILDS[s.build] ?? o.body, extras: s.wear ? [...o.extras.filter((e) => !WORN.includes(e)), ...s.wear] : o.extras }, FACES[id][s.face ?? 0]);
}
/** A recipe for somebody in a costume from people.js. Hair stays, hats and aprons change. */
export function dressed(id, outfit, face = null) {
  if (!outfit) return {};
  const { coat, legs, shoes, hat, extras, body } = outfit, own = [...(face ? face.extras : LOOKS[id].extras)].filter((e) => !CLOTHES.includes(e) && !(hat && HEADGEAR.includes(e))).map((e) => (hat && UNDER_HAT[e]) || e);
  return { ...(body && { body }), coat, legs: legs === "skinB" && face ? face.skin : legs, shoes, gloves: undefined, ...(face && { skin: face.skin, hair: face.hair, tall: face.tall ?? LOOKS[id].tall, brow: face.brow ?? LOOKS[id].brow }), only: [...own, ...(hat ? [hat] : []), ...extras] };
}
const UP = new THREE.Vector3(0, 1, 0);

const ball = (r, mat, sx = 1, sy = 1, sz = 1) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), mat);
  m.scale.set(sx, sy, sz);
  return m;
};
const at = (mesh, x, y, z, parent) => { mesh.position.set(x, y, z); parent.add(mesh); return mesh; };
const lathe = (pts, mat, n = 28) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n), mat);
const curveLathe = (pts, mat) => lathe(new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(16).map((p) => [Math.max(p.x, 0.001), p.y]), mat);

/** How far the coat reaches from the middle at a height, so clothes sit on the body and never in it. */
function girth(L, y) {
  L.outline ??= new THREE.SplineCurve([[0.001, 0], ...L.body].map(([r, h]) => new THREE.Vector2(r, h))).getPoints(90);
  return Math.max(...L.outline.filter((p) => Math.abs(p.y - y) < 0.035).map((p) => p.x), L.body.at(-1)[0]);
}
const band = (L, from, to, out) => Array.from({ length: 7 }, (_, i) => { const y = from + ((to - from) * i) / 6; return [girth(L, y) + out, y]; });

/** A bendy limb: one tube whose rings are moved every drawing. */
class Hose {
  constructor(r, mat, parent) {
    this.r = r;
    this.mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 10, 9, true), mat);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    this.curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3());
    parent.add(this.mesh);
  }
  set(a, bend, b) {
    this.curve.v0.copy(a); this.curve.v1.copy(bend); this.curve.v2.copy(b);
    const pos = this.mesh.geometry.attributes.position, p = new THREE.Vector3(), t = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3();
    for (let ring = 0; ring <= 9; ring++) {
      this.curve.getPoint(ring / 9, p);
      this.curve.getTangent(ring / 9, t);
      // carry the first ring's direction along the limb, so the tube never twists or pinches
      if (!ring) u.crossVectors(t, Math.abs(t.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : UP).normalize();
      else u.addScaledVector(t, -u.dot(t)).normalize();
      v.crossVectors(t, u);
      for (let k = 0; k <= 10; k++) {
        const s = (k / 10) * Math.PI * 2;
        pos.setXYZ(ring * 11 + k, p.x + (u.x * Math.cos(s) + v.x * Math.sin(s)) * this.r, p.y + (u.y * Math.cos(s) + v.y * Math.sin(s)) * this.r, p.z + (u.z * Math.cos(s) + v.z * Math.sin(s)) * this.r);
      }
    }
    pos.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}

/* Mouths are flat cut-outs, swapped like printed stickers. */
function mouths(parent, z) {
  const dark = ink("ink"), tongue = ink("chilli"), white = ink("white"), set = {};
  const cut = (draw) => { const s = new THREE.Shape(); draw(s); return new THREE.ShapeGeometry(s, 12); };
  const add = (name, ...parts) => { const g = new THREE.Group(); parts.forEach(([geo, mat, dz]) => at(new THREE.Mesh(geo, mat), 0, 0, dz, g)); g.visible = false; parent.add(g); set[name] = g; };
  const smile = (w, h) => cut((s) => { s.moveTo(-w, 0); s.quadraticCurveTo(0, h * 0.25, w, 0); s.quadraticCurveTo(w * 0.7, -h, 0, -h); s.quadraticCurveTo(-w * 0.7, -h, -w, 0); });
  const oval = (w, h, y = 0) => cut((s) => { s.absellipse(0, y, w, h, 0, Math.PI * 2); });
  const line = (w, dip) => cut((s) => { s.moveTo(-w, 0); s.quadraticCurveTo(0, dip, w, 0); s.quadraticCurveTo(0, dip - 0.045, -w, 0); });
  add("shut", [line(0.1, -0.05), dark, 0]);
  add("frown", [line(0.09, 0.09), dark, 0]);
  add("grin", [smile(0.15, 0.14), dark, 0], [smile(0.115, 0.045), white, 0.006]);
  add("open", [smile(0.11, 0.17), dark, 0], [oval(0.055, 0.035, -0.115), tongue, 0.006]);
  add("oh", [oval(0.055, 0.075, -0.05), dark, 0]);
  add("scream", [oval(0.13, 0.15, -0.09), dark, 0], [oval(0.075, 0.05, -0.17), tongue, 0.006]);
  for (const g of Object.values(set)) g.position.z = z;
  return set;
}

export const EXTRAS = {
  chefhat(h, s) { const m = ink("white"); at(lathe([[s[0] * 0.86, 0], [s[0] * 0.86, 0.22]], ink("white", { key: "toque", side: THREE.DoubleSide })), 0, s[1] * 0.62, -0.02, h); for (let i = 0; i < 6; i++) at(ball(0.17, m), Math.cos(i * 1.047) * 0.18, s[1] * 0.62 + 0.3, Math.sin(i * 1.047) * 0.18 - 0.02, h); at(ball(0.2, m), 0, s[1] * 0.62 + 0.38, -0.02, h); },
  chain(_h, _s, b, L) { const top = L.body.at(-1)[1] - 0.06, drop = (a) => top - Math.max(0, Math.cos(a)) * 0.26; for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.6, y = drop(a), r = girth(L, y) + 0.03; at(ball(0.045, ink("turmeric")), Math.sin(a) * r, y, Math.cos(a) * r, b); } const y = top - 0.33; at(ball(0.09, ink("turmeric"), 1, 1, 0.4), 0, y, girth(L, y) + 0.03, b); },
  hat(h, s) { const m = ink("brown"); at(lathe([[0.001, 0.3], [0.17, 0.33], [0.27, 0.28], [0.31, 0.03], [0.34, 0]], m), 0, s[1] * 0.86, -0.05, h).rotation.x = -0.16; const brim = at(lathe([[0.28, 0.03], [0.53, 0.01], [0.52, -0.03], [0.28, 0]], ink("brown", { key: "brim", side: THREE.DoubleSide })), 0, s[1] * 0.88, -0.05, h); brim.rotation.x = -0.24; at(lathe([[0.325, 0], [0.315, 0.08]], ink("chilli", { key: "band", side: THREE.DoubleSide })), 0, s[1] * 0.92, -0.05, h).rotation.x = -0.16; },
  tache(h, s) { for (const k of [-1, 1]) { const m = at(ball(0.13, ink("ink"), 1.15, 0.5, 0.5), k * 0.12, -0.1, s[2] * 0.93, h); m.rotation.z = -k * 0.35; } },
  bandana(h, s) { const m = ink("chilli"); const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, 7, 0, 1.45), m); cap.scale.set(s[0] * 1.07, s[1] * 1.06, s[2] * 1.07); at(cap, 0, 0.05, 0, h); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.35 + (i / 11) * 0.95; const n = new THREE.Vector3(Math.sin(r) * Math.cos(a), Math.cos(r), Math.sin(r) * Math.sin(a)); const dot = at(new THREE.Mesh(new THREE.CircleGeometry(0.036, 14), ink("white")), n.x * s[0] * 1.09, 0.05 + n.y * s[1] * 1.08, n.z * s[2] * 1.09, h); dot.lookAt(dot.position.clone().add(new THREE.Vector3(n.x / s[0], n.y / s[1], n.z / s[2]))); } for (const k of [-1, 1]) { const t = at(ball(0.13, m, 0.5, 1.2, 0.3), k * 0.09 + 0.12, -0.02, -s[2] * 1.15, h); t.rotation.z = k * 0.6; } },
  bun(h, s, _b, L) { const m = ink(L.hair ?? "ink"); const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14, 0, 7, 0, 1.5), m); cap.scale.set(s[0] * 1.08, s[1] * 1.1, s[2] * 1.05); cap.rotation.x = -0.5; at(cap, 0, 0.03, -0.03, h); at(ball(0.24, m, 1.1, 0.9, 1), 0, s[1] * 1.28, -0.06, h); at(ball(0.06, ink("chilli")), 0.17, s[1] * 1.2, 0.13, h); },
  quiff(h, s, _b, L) { const m = ink(L.hair ?? "ink"); const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14, 0, 7, 0, 1.4), m); cap.scale.set(s[0] * 1.07, s[1] * 1.08, s[2] * 1.05); cap.rotation.x = -0.55; at(cap, 0, 0.03, -0.02, h); const q = at(ball(0.2, m, 1.35, 0.8, 0.9), 0.04, s[1] * 1.05, 0.16, h); q.rotation.z = 0.3; },
  cap(h, s) { const m = ink("chilli"); const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, 7, 0, 1.35), m); cap.scale.set(s[0] * 1.06, s[1] * 1.12, s[2] * 1.06); cap.rotation.x = -0.42; at(cap, 0, 0.06, -0.02, h); at(ball(0.22, m, 1.15, 0.16, 0.8), 0, 0.31, s[2] * 0.92, h).rotation.x = -0.35; },
  headset(h, s) { const m = ink("teal"); const arc = new THREE.Mesh(new THREE.TorusGeometry(s[0] * 1.13, 0.035, 8, 24, Math.PI), m); at(arc, 0, 0.04, 0, h); for (const k of [-1, 1]) at(ball(0.11, m, 0.6, 1, 1), k * s[0] * 1.08, 0, 0, h); const mic = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-s[0] * 1.1, -0.05, 0.05), new THREE.Vector3(-s[0] * 1.1, -0.24, 0.3), new THREE.Vector3(-0.14, -0.21, s[2] * 1.12)), 10, 0.016, 6), m); h.add(mic); at(ball(0.04, ink("ink")), -0.14, -0.21, s[2] * 1.12, h); },
  glasses(h, s) { for (const k of [-1, 1]) at(new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.018, 8, 24), ink("ink")), k * 0.125, 0.07, s[2] * 1.03, h); },
  earrings(h, s) { for (const k of [-1, 1]) at(ball(0.05, ink("turmeric")), k * s[0] * 1.0, -0.13, 0.02, h); },
  bigNose() {},
  santahat(h, s) { const m = ink("chilli"); const c = at(curveLathe([[s[0] * 1.02, 0], [s[0] * 0.8, 0.26], [0.13, 0.52], [0.001, 0.66]], m), 0, s[1] * 0.42, -0.02, h); c.rotation.set(-0.2, 0, -0.2); at(new THREE.Mesh(new THREE.TorusGeometry(s[0] * 0.98, 0.075, 10, 28), ink("white")), 0, s[1] * 0.45, -0.02, h).rotation.x = Math.PI / 2 - 0.2; at(ball(0.1, ink("white")), 0.17, s[1] * 0.42 + 0.63, -0.16, h); },
  beard(h, s) { const w = ink("white"); at(ball(0.26, w, 1.1, 1.25, 0.6), 0, -0.3, s[2] * 0.66, h); for (const k of [-1, 1]) { at(ball(0.15, w, 1, 1.1, 0.7), k * 0.22, -0.16, s[2] * 0.66, h); at(ball(0.11, w, 1.2, 0.55, 0.6), k * 0.1, -0.1, s[2] * 0.99, h).rotation.z = -k * 0.3; } },
  fur(_h, _s, b, L) { const w = ink("white"); at(new THREE.Mesh(new THREE.TorusGeometry(L.body[0][0] + 0.02, 0.07, 10, 30), w), 0, 0.03, 0, b).rotation.x = Math.PI / 2; at(lathe([[0.565, 0.2], [0.555, 0.3]], ink("ink", { key: "santabelt", side: THREE.DoubleSide })), 0, 0, 0, b); at(ball(0.08, ink("turmeric"), 1, 0.85, 0.3), 0, 0.25, 0.56, b); },
  muffler(_h, _s, b, L) { const m = ink(L.muffler ?? "leaf"), [r, y] = L.body.at(-1); at(new THREE.Mesh(new THREE.TorusGeometry(r + 0.03, 0.075, 10, 24), m), 0, y, 0, b).rotation.x = Math.PI / 2; const e = at(ball(0.08, m, 0.9, 2.1, 0.45), 0.1, y - 0.18, girth(L, y - 0.18) + 0.04, b); e.rotation.z = 0.15; },
  lashes(h, s) { for (const k of [-1, 1]) for (const j of [0, 1]) { const m = at(ball(0.05, ink("ink"), 0.9, 0.25, 0.25), k * (0.215 + j * 0.015), 0.19 - j * 0.055, s[2] * 0.86, h); m.rotation.z = k * (0.7 - j * 0.35); } },
  stubble() {},
  apron(_h, _s, b, L) { const m = ink("teal", { key: "apron", side: THREE.DoubleSide }); const pts = L.body.map(([r, y]) => new THREE.Vector2(r + 0.045, y)); at(new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(10).slice(1, 8), 16, -1.0, 2.0), m), 0, 0, 0, b); },
  belt(_h, _s, b, L) { const y = L.body.at(-1)[1] * 0.4; at(lathe(band(L, y - 0.04, y + 0.045, 0.02), ink("brown", { key: "belt", side: THREE.DoubleSide })), 0, 0, 0, b); at(ball(0.055, ink("cream"), 1, 1, 0.4), 0, y, girth(L, y) + 0.03, b); },
  scarf(_h, _s, b, L) { const [r, y] = L.body.at(-1); at(new THREE.Mesh(new THREE.TorusGeometry(r + 0.02, 0.07, 10, 24), ink("chilli")), 0, y - 0.01, 0, b).rotation.x = Math.PI / 2; const e = at(ball(0.07, ink("chilli"), 0.9, 1.7, 0.45), -0.1, y - 0.14, girth(L, y - 0.14) + 0.03, b); e.rotation.z = -0.2; },
  afro(h, s, _b, L) { const m = ink(L.hair ?? "ink"); at(ball(1, m, s[0] * 1.32, s[1] * 1.2, s[2] * 1.1), 0, s[1] * 0.34, -s[2] * 0.42, h); for (const k of [-1, 0, 1]) at(ball(0.13, m), k * 0.17, s[1] * 0.98, s[2] * 0.3, h); },
  /* the same hair, pressed down by a hat */
  curls(h, s, _b, L) { const m = ink(L.hair ?? "ink"); for (const k of [-1, 1]) for (const [y, z, r] of [[0.02, -0.05, 0.16], [-0.12, -0.12, 0.15], [0.14, -0.14, 0.14]]) at(ball(r, m), k * s[0] * 1.02, y, z, h); at(ball(0.3, m, 1.05, 0.95, 0.6), 0, -0.02, -s[2] * 0.8, h); },
  crop(h, s, _b, L) { const m = ink(L.hair ?? "ink"); for (const k of [-1, 1]) at(ball(0.1, m, 0.5, 1.3, 1), k * s[0] * 0.95, 0.1, -0.02, h); at(ball(0.29, m, 1, 0.9, 0.5), 0, 0.02, -s[2] * 0.75, h); },
  redbeard(h, s, _b, L) { const m = ink(L.hair ?? "chilli", { key: "beard" }); at(ball(0.27, m, 1.15, 0.95, 0.6), 0, -0.29, s[2] * 0.62, h); for (const k of [-1, 1]) at(ball(0.11, m, 1.3, 0.6, 0.6), k * 0.1, -0.1, s[2] * 0.99, h).rotation.z = -k * 0.3; const c = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, 7, 0, 1.1), m); c.scale.set(s[0] * 1.06, s[1] * 1.07, s[2] * 1.06); c.rotation.x = -0.5; at(c, 0, 0.03, -0.03, h); },
  bob(h, s, _b, L) { const m = ink(L.hair ?? "ink"), c = new THREE.Mesh(new THREE.SphereGeometry(1, 26, 14, 0, 7, 0, 1.45), m); c.scale.set(s[0] * 1.12, s[1] * 1.1, s[2] * 1.08); c.rotation.x = -0.45; at(c, 0, 0.03, -0.03, h); for (const k of [-1, 1]) at(ball(0.14, m, 0.75, 1.9, 1.1), k * s[0] * 0.98, -0.1, -0.05, h); at(ball(0.3, m, 0.95, 0.95, 0.5), 0, -0.04, -s[2] * 0.75, h); },
  whitehair(h, s) { const m = ink("white"); for (const k of [-1, 1]) for (const [y, z] of [[0.12, -0.05], [-0.02, -0.1], [0.05, -0.2]]) at(ball(0.12, m), k * s[0] * 1.02, y, z, h); },
  whitetache(h, s) { for (const k of [-1, 1]) at(ball(0.14, ink("white"), 1.3, 0.5, 0.5), k * 0.13, -0.11, s[2] * 0.95, h).rotation.z = k * 0.25; },
  /* hats sit on top of the head, above the eyebrows, whoever wears them */
  sailorhat(h, s) { const m = ink("white"); at(lathe([[s[0] * 0.86, 0], [s[0] * 0.98, 0.1], [s[0] * 0.92, 0.12], [s[0] * 0.8, 0.04]], ink("white", { key: "hat", side: THREE.DoubleSide })), 0, s[1] * 0.8, -0.05, h).rotation.x = -0.2; at(ball(s[0] * 0.8, m, 1, 0.5, 1), 0, s[1] * 0.9, -0.05, h); at(ball(0.05, ink("chilli")), 0, s[1] * 0.9 + 0.17, -0.05, h); },
  pith(h, s) { const m = ink("cream"); at(ball(s[0] * 0.92, m, 1, 0.75, 1.05), 0, s[1] * 0.86, -0.06, h); const b = at(lathe([[s[0] * 0.85, 0.02], [s[0] * 1.42, -0.05], [s[0] * 0.85, -0.02]], ink("cream", { key: "hat", side: THREE.DoubleSide })), 0, s[1] * 0.86, -0.05, h); b.rotation.x = -0.18; at(lathe([[s[0] * 0.95, 0], [s[0] * 0.92, 0.08]], ink("brown", { key: "hat", side: THREE.DoubleSide })), 0, s[1] * 0.88, -0.06, h).rotation.x = -0.15; at(ball(0.04, ink("brown")), 0, s[1] * 0.86 + s[0] * 0.7, -0.06, h); },
  strawhat(h, s) { const m = ink("turmeric", { key: "hat", side: THREE.DoubleSide }); at(lathe([[0.001, 0.24], [s[0] * 0.72, 0.2], [s[0] * 0.8, 0], [s[0] * 1.55, -0.04], [s[0] * 0.8, -0.03]], m), 0, s[1] * 0.86, -0.05, h).rotation.x = -0.18; at(lathe([[s[0] * 0.83, 0], [s[0] * 0.78, 0.08]], ink("chilli", { key: "hat", side: THREE.DoubleSide })), 0, s[1] * 0.88, -0.05, h).rotation.x = -0.18; },
  tophat(h, s) { const r = s[0] * 0.72, g = at(new THREE.Group(), 0.03, s[1] * 0.86, -0.05, h); g.rotation.set(-0.14, 0, -0.1); at(lathe([[0.001, 0.42], [r * 1.05, 0.42], [r * 0.92, 0], [r * 1.6, 0], [r * 1.6, -0.04], [r * 0.9, -0.03]], ink("ink", { key: "hat", side: THREE.DoubleSide })), 0, 0, 0, g); at(lathe([[r * 0.96, 0.03], [r * 0.98, 0.12]], ink("chilli", { key: "hat", side: THREE.DoubleSide })), 0, 0, 0, g); },
  beret(h, s) { const b = at(ball(s[0] * 1.02, ink("chilli"), 1.05, 0.34, 1), 0.07, s[1] * 0.94, -0.06, h); b.rotation.z = -0.24; at(ball(0.035, ink("chilli")), 0.1, s[1] * 0.94 + 0.13, -0.06, h); },
  partyhat(h, s) { const c = at(new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.42, 20), ink("sky")), 0.06, s[1] * 0.92 + 0.17, -0.04, h); c.rotation.z = -0.14; for (const [x, y] of [[0.03, 0.02], [-0.02, 0.14], [0.13, 0.1]]) at(ball(0.035, ink("chilli")), 0.06 + x, s[1] * 0.92 + y + 0.05, 0.1 - y * 0.35, h); at(ball(0.07, ink("turmeric")), 0.09, s[1] * 0.92 + 0.39, -0.04, h); },
  bobble(h, s) { const m = ink("chilli"), c = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, 7, 0, 1.2), m); c.scale.set(s[0] * 1.1, s[1] * 1.25, s[2] * 1.1); c.rotation.x = -0.35; at(c, 0, 0.05, -0.03, h); const r = at(new THREE.Mesh(new THREE.TorusGeometry(s[0] * 0.98, 0.055, 10, 28), ink("white")), 0, s[1] * 0.55, -0.02, h); r.rotation.x = Math.PI / 2 - 0.35; at(ball(0.1, ink("white")), 0, s[1] * 1.3 + 0.05, -0.12, h); },
  helmet(h, s) { const r = Math.max(...s) * 1.42; at(new THREE.Mesh(new THREE.TorusGeometry(r * 0.72, 0.06, 10, 30), ink("steel")), 0, -s[1] * 0.92, 0, h).rotation.x = Math.PI / 2; const g = at(new THREE.Mesh(new THREE.SphereGeometry(r, 28, 18), new THREE.MeshBasicMaterial({ color: 0xbfeaf5, transparent: true, opacity: 0.07, depthWrite: false })), 0, 0.04, 0, h); g.layers.set(1); const shine = at(new THREE.Mesh(new THREE.TorusGeometry(r * 0.86, 0.02, 6, 16, 0.8), new THREE.MeshBasicMaterial({ color: 0xffffff })), 0, 0.04, r * 0.45, h); shine.rotation.z = 0.5; shine.layers.set(1); const back = at(lathe([[r * 1.0, -0.12], [r * 1.02, 0.12]], ink("steel", { key: "rim", side: THREE.DoubleSide })), 0, 0.04, 0, h); back.rotation.x = Math.PI / 2; back.scale.set(1, 0.4, 1); back.position.z = -0.1; },
  mask(h, s) { const g = at(new THREE.Group(), 0, s[1] * 0.74, 0, h); g.rotation.x = -0.42; at(new THREE.Mesh(new THREE.TorusGeometry(s[0] * 0.98, 0.035, 8, 28), ink("ink")), 0, 0, -0.03, g).rotation.x = Math.PI / 2; const f = at(ball(0.2, ink("turmeric"), 1.45, 0.8, 0.5), 0, 0.03, s[2] * 0.86, g); at(ball(0.17, ink("sky"), 1.4, 0.68, 0.4), 0, 0, 0.065, f).scale.set(1.0, 0.98, 1.0); const t = at(new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.62, 12), ink("chilli")), s[0] * 1.2, 0.2, -0.02, g); t.rotation.z = -0.1; at(ball(0.05, ink("turmeric")), s[0] * 1.2 + 0.03, 0.52, -0.02, g); },
  visor(h, s) { const m = ink("white", { key: "visor", side: THREE.DoubleSide }), g = at(new THREE.Group(), 0, s[1] * 0.68, 0, h); g.rotation.x = -0.24; at(lathe([[s[0] * 0.98, -0.05], [s[0] * 0.95, 0.09]], m), 0, 0, -0.03, g); at(ball(s[0], ink("chilli"), 0.95, 0.1, 0.85), 0, -0.01, s[2] * 0.72, g); },
  sunhat(h, s) { const m = ink("cream", { key: "hat", side: THREE.DoubleSide }), g = at(new THREE.Group(), 0, s[1] * 0.84, -0.06, h); g.rotation.set(-0.3, 0, 0.1); at(lathe([[0.001, 0.27], [s[0] * 0.7, 0.23], [s[0] * 0.86, 0], [s[0] * 1.95, -0.07], [s[0] * 1.95, -0.1], [s[0] * 0.86, -0.04]], m), 0, 0, 0, g); at(lathe([[s[0] * 0.89, 0], [s[0] * 0.83, 0.11]], ink("teal", { key: "hat", side: THREE.DoubleSide })), 0, 0.01, 0, g); },
  shades(h, s) { for (const k of [-1, 1]) at(ball(0.135, ink("ink"), 1.05, 0.95, 0.3), k * 0.135, 0.08, s[2] * 1.02, h); at(ball(0.05, ink("ink"), 1.4, 0.4, 0.4), 0, 0.1, s[2] * 1.06, h); },
  /* clothes */
  pearls(_h, _s, b, L) { const [n, top] = L.body.at(-1); for (let i = 0; i < 13; i++) { const a = (i / 12 - 0.5) * 3, y = top - 0.05 - Math.max(0, Math.cos(a)) * 0.2, r = Math.max(n + 0.04, girth(L, y) + 0.03); at(ball(0.048, ink("white")), Math.sin(a) * r, y, Math.cos(a) * r, b); } },
  whistle(_h, _s, b, L) { const [n, top] = L.body.at(-1), low = top * 0.46, pts = []; for (let i = 0; i <= 20; i++) { const a = (i / 20 - 0.5) * 2.7, y = top - 0.03 - (top - 0.03 - low) * Math.max(0, Math.cos(a)) ** 1.6, r = Math.max(n + 0.03, girth(L, y) + 0.025); pts.push(new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r)); } b.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.02, 6), ink("ink"))); const z = girth(L, low) + 0.08; const w = at(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.09, 20), ink("turmeric")), 0, low - 0.06, z, b); w.rotation.x = Math.PI / 2; at(new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.07, 0.08), ink("turmeric")), 0.12, low - 0.02, z, b); at(ball(0.028, ink("ink")), 0, low - 0.06, z + 0.05, b); },
  moneybag(_h, _s, b, L) { const y = L.body.at(-1)[1] * 0.42, r = girth(L, y); at(lathe(band(L, y - 0.03, y + 0.035, 0.02), ink("brown", { key: "belt", side: THREE.DoubleSide })), 0, 0, 0, b); const a = 0.35, g = at(new THREE.Group(), Math.sin(a) * (r + 0.1), y - 0.06, Math.cos(a) * (r + 0.1), b); g.rotation.y = a; at(ball(0.15, ink("turmeric"), 1.05, 1, 0.7), 0, -0.02, 0, g); at(ball(0.07, ink("turmeric"), 1.2, 0.7, 0.8), 0, 0.15, 0, g); at(new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.02, 8, 16), ink("chilli")), 0, 0.105, 0, g).rotation.x = Math.PI / 2; at(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 18), ink("white")), 0, -0.02, 0.105, g).rotation.x = Math.PI / 2; },
  keys(_h, _s, b, L) {
    const y = L.body.at(-1)[1] * 0.42, r = girth(L, y), a = 0.35, g = new THREE.Group(); at(lathe(band(L, y - 0.03, y + 0.035, 0.02), ink("ink", { key: "belt", side: THREE.DoubleSide })), 0, 0, 0, b);
    at(g, Math.sin(a) * (r + 0.06), y - 0.05, Math.cos(a) * (r + 0.06), b); g.rotation.y = a; at(new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 8, 20), ink("steel")), 0, 0, 0, g);
    for (const k of [-1, 0, 1]) { const q = at(new THREE.Group(), k * 0.045, -0.07, 0.02 + (k ? 0 : 0.03), g), m = ink(k ? "turmeric" : "steel"); q.rotation.z = k * 0.42; at(new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.17, 0.025), m), 0, -0.09, 0, q); at(new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.03, 0.025), m), 0.03, -0.165, 0, q); at(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.025), m), 0.025, -0.115, 0, q); }
  },
  medal(_h, _s, b, L) { const top = L.body.at(-1)[1], y = top * 0.62, a = 0.42, r = girth(L, y) + 0.03, g = at(new THREE.Group(), Math.sin(a) * r, y, Math.cos(a) * r, b); g.rotation.y = a; for (const k of [-1, 1]) at(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.17, 0.02), ink(k > 0 ? "chilli" : "sky")), k * 0.034, 0.08, 0, g); at(new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.035, 24).rotateX(1.571), ink("turmeric")), 0, -0.07, 0.015, g); at(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 5).rotateX(1.571), ink("cream")), 0, -0.07, 0.02, g); },
  satchel(_h, _s, b, L) { const mid = L.body.at(-1)[1] * 0.52, dip = L.body.at(-1)[1] * 0.33, side = 0.8, down = (a) => mid - dip * Math.cos(a - side), pts = [];
    for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, y = down(a), r = girth(L, y) + 0.02; pts.push(new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r)); }
    b.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 56, 0.024, 6, true), ink("ink")));
    const y = down(side), r = girth(L, y) + 0.06, bag = at(new THREE.Group(), Math.sin(side) * r, y, Math.cos(side) * r, b); bag.rotation.y = side; bag.add(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.1), ink("chilli"))); at(ball(0.03, ink("turmeric")), 0, 0, 0.06, bag); },
  bow(_h, _s, b, L) { const y = L.body.at(-1)[1] - 0.06, r = girth(L, y), m = ink("chilli"); for (const k of [-1, 1]) at(ball(0.085, m, 1.15, 0.75, 0.5), k * 0.085, y, r + 0.05, b).rotation.z = k * 0.3; at(ball(0.04, ink("turmeric")), 0, y, r + 0.09, b); },
  flowers(_h, _s, b, L) { const [n, top] = L.body.at(-1); for (let i = 0; i < 11; i++) { const a = i * 0.571, y = top - 0.04 - Math.max(0, Math.cos(a)) * 0.13, r = Math.max(n + 0.07, girth(L, y) + 0.035); at(ball(0.07, ink(["pink", "turmeric", "white"][i % 3])), Math.sin(a) * r, y, Math.cos(a) * r, b); } },
  ruff(_h, _s, b, L) { const [r, y] = L.body.at(-1); for (let i = 0; i < 14; i++) { const a = i * 0.449; at(ball(0.085, ink("white"), 0.75, 0.6, 1.2), Math.sin(a) * (r + 0.08), y, Math.cos(a) * (r + 0.08), b).rotation.y = a; } },
  pack(_h, _s, b, L) { const [r, y] = L.body.at(-1), w = Math.max(...L.body.map((p) => p[0])); at(new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.46, 0.2), ink("steel")), 0, 0.42, -w * 0.95, b); const z = girth(L, y - 0.28) + 0.05; at(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 0.12), ink("ink")), 0, y - 0.28, z, b); for (const k of [-1, 1]) at(ball(0.028, ink(k > 0 ? "chilli" : "turmeric")), k * 0.055, y - 0.28, z + 0.07, b); },
  tie(_h, _s, b, L) { const top = L.body.at(-1)[1] - 0.05, m = ink("turmeric", { key: "tie", side: THREE.DoubleSide }); at(new THREE.Mesh(new THREE.LatheGeometry(band(L, top - 0.36, top, 0.03).map(([r, y]) => new THREE.Vector2(r, y)), 4, -0.17, 0.34), m), 0, 0, 0, b); at(ball(0.055, ink("turmeric"), 1.1, 0.8, 0.7), 0, top, girth(L, top) + 0.03, b); },
};

/** Small things for a hand to hold. Each is drawn round the palm. */
const HELD = {
  cloth: (g) => { const c = at(ball(0.13, ink("chilli"), 1.1, 0.5, 0.9), 0, -0.1, 0.06, g); c.rotation.z = 0.2; at(ball(0.07, ink("chilli"), 0.8, 1.5, 0.5), 0.1, -0.18, 0.06, g); },
  coins: (g) => { for (let i = 0; i < 3; i++) at(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.022, 18), ink("turmeric")), 0, -0.1 + i * 0.032, 0.1, g); },
  coin: (g) => { const c = at(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.025, 20), ink("turmeric")), 0, 0.14, 0.06, g); c.rotation.x = Math.PI / 2; },
  pen: (g) => { const p = at(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.012, 0.3, 10), ink("chilli")), -0.02, 0.02, 0.11, g); p.rotation.set(0.5, 0, -0.4); },
  pad: (g) => { const p = at(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.32), ink("white")), 0.08, 0.08, 0.1, g); p.rotation.x = 0.7; },
  book: (g) => { for (const k of [-1, 1]) { const c = at(new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.26, 0.025), ink("chilli")), 0.09 + k * 0.09, 0.12, 0.09, g); c.rotation.y = -k * 0.35; const p = at(new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.23, 0.02), ink("white")), 0.09 + k * 0.085, 0.12, 0.068, g); p.rotation.y = -k * 0.35; } },
  broom: (g) => { at(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.0, 10), ink("brown")), 0, -0.24, 0.08, g); at(lathe([[0.05, 0.2], [0.16, 0], [0.001, 0]], ink("turmeric", { key: "bristle", side: THREE.DoubleSide })), 0, -0.9, 0.08, g); },
  spoon: (g) => { at(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.36, 10), ink("brown")), 0, -0.12, 0.08, g); },
  bowl: (g) => { at(lathe([[0.001, 0], [0.1, 0.01], [0.17, 0.13], [0.15, 0.13], [0.001, 0.06]], ink("sky", { key: "bowl", side: THREE.DoubleSide })), 0.08, 0.04, 0.12, g); },
  cup: (g) => { at(lathe([[0.001, 0], [0.06, 0], [0.08, 0.13], [0.065, 0.13], [0.001, 0.08]], ink("white", { key: "cup", side: THREE.DoubleSide })), -0.02, 0.05, 0.11, g); },
  spanner: (g) => { at(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.035), ink("steel")), 0, 0.12, 0.09, g); at(new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.025, 8, 16, 4.6), ink("steel")), 0, 0.3, 0.09, g).rotation.z = 2.3; },
  letter: (g) => { const l = at(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 0.015), ink("white")), 0, 0.1, 0.09, g); l.rotation.z = 0.2; at(ball(0.025, ink("chilli")), 0, 0.1, 0.1, g); },
};

export function createActor(id, shoeSole, more = {}) {
  const L = { ...LOOKS[id], ...more, extras: more.only ?? [...LOOKS[id].extras, ...(more.extras ?? [])] }, root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group();
  const skin = ink(L.skin), leg = 0.42 * L.tall;
  root.add(body);
  body.add(curveLathe([[0.001, 0], ...L.body], ink(L.coat)));
  const neckY = L.body.at(-1)[1], s = L.head;
  at(head, 0, neckY + s[1] * 0.8, 0, body);
  head.add(ball(1, skin, ...s));
  for (const k of [-1, 1]) at(ball(0.085, skin, 0.6, 1, 0.9), k * s[0] * 1.0, 0, 0, head);
  if (L.extras.includes("stubble")) head.add(at(ball(1, ink(0x8a5233), s[0] * 1.01, s[1] * 0.6, s[2] * 1.01), 0, -s[1] * 0.42, 0.004, head));
  const nose = L.extras.includes("bigNose") ? 0.13 : 0.085;
  at(ball(nose, ink(L.skin === "skinB" ? "skinA" : "brown"), 1, 0.85, 1.2), 0, -0.02, s[2] * 1.03, head);

  // pie-cut eyes
  const eyes = [], lids = [], brows = [], brim = L.extras.some((e) => LOW_HATS.includes(e));
  for (const k of [-1, 1]) {
    const eye = at(new THREE.Group(), k * 0.12, 0.09, s[2] * 0.86, head);
    eye.add(ball(0.11, ink("white"), 0.86, 1.25, 0.45));
    const pupil = at(new THREE.Mesh(new THREE.CircleGeometry(0.058, 24, Math.PI * 0.32, Math.PI * 1.68), ink("ink")), 0, 0, 0.055, eye);
    pupil.scale.y = 1.35;
    eyes.push({ eye, pupil });
    lids.push(k);
    const brow = at(ball(0.09, ink("ink"), 1.15, brim ? 0.24 : 0.3, 0.4), k * 0.13, brim ? 0.215 : Math.min(0.26 + L.brow * 0.3, s[1] * 0.84), s[2] * (brim ? 0.9 : 0.83) + (brim ? 0.05 : 0), head);
    brows.push({ brow, k, y: brow.position.y });
  }
  const mouth = mouths(at(new THREE.Group(), 0, L.extras.includes("tache") ? -0.17 : -0.13, 0, head), s[2] * 0.99);
  for (const e of L.extras) EXTRAS[e](head, s, body, L);

  const arms = [], legs = [];
  for (const k of [-1, 1]) {
    const hand = at(new THREE.Group(), 0, 0, 0, root), glove = ink(L.gloves ?? "white");
    hand.add(ball(0.105, glove, 1, 0.95, 0.85));
    for (const f of [-1, 0, 1]) at(ball(0.052, glove, 0.85, 1.25, 0.85), f * 0.055, -0.095, 0.015, hand);
    at(ball(0.048, glove, 0.9, 1.2, 0.9), -k * 0.095, -0.02, 0.03, hand);
    arms.push({ k, hose: new Hose(0.052, ink(L.coat), root), hand });
    const foot = at(new THREE.Group(), 0, 0, 0, root);
    at(ball(0.15, ink(L.shoes), 0.85, 0.66, 1.45), 0, 0.09, 0.07, foot);
    legs.push({ k, hose: new Hose(0.06, ink(L.legs), root), foot });
  }
  // what each action holds, made once and shown when needed; the right hand has the tool, the left what it works on
  const holding = {}, widest = Math.max(...L.body.map((p) => p[0]));
  const hold = (name, side) => { if (!name || holding[name]) return; const g = at(new THREE.Group(), 0, 0, 0, arms[side].hand); HELD[name](g); outline(g, true); g.visible = false; holding[name] = g; };
  const stars = at(new THREE.Group(), 0, 0, 0, root);
  for (let i = 0; i < 5; i++) { const sh = new THREE.Shape(); for (let j = 0; j < 10; j++) { const r = j % 2 ? 0.045 : 0.1, a = (j * Math.PI) / 5; sh[j ? "lineTo" : "moveTo"](r * Math.sin(a), r * Math.cos(a)); } at(new THREE.Mesh(new THREE.ShapeGeometry(sh), ink("turmeric", { key: "star", side: THREE.DoubleSide })), Math.cos(i * 1.257) * 0.5, 0, Math.sin(i * 1.257) * 0.5, stars); }
  stars.visible = false;
  const sweat = [0, 1, 2].map((i) => { const d = at(ball(0.045, ink("sky"), 0.8, 1.35, 0.8), 0, 0, 0, head); d.userData.i = i; d.visible = false; return d; });
  outline(root, true);
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });

  const v = () => new THREE.Vector3(), A = v(), M = v(), B = v(), want = v();
  // limbs ease between poses, so starting, stopping and turning flow instead of snapping
  const ease = (o, k) => o.position.lerp(want, k);
  let drawn = -1, blink = 2, last = 0, speech = null, joltAt = -9;
  const offset = Math.random() * 9, moves = POSES[id] ?? POSES.other;
  return {
    id, root, head, sole: shoeSole, yaw: 0, act: "idle", stride: 0, mood: "calm", talkUntil: 0, height: leg + neckY + s[1] * 1.8,
    fps: 12, lean: 0, loud: null, busy: null,
    /** Get on with one of the actions in acts.js, or stop (null). */
    doing(name) {
      this.busy = ACTS[name] ?? null;
      if (this.busy) { hold(this.busy.holds, 1); hold(this.busy.also, 0); }
      for (const [n, g] of Object.entries(holding)) g.visible = !!this.busy && (n === this.busy.holds || n === this.busy.also);
    },
    /** Say these words over this many seconds: the mouth follows the letters and the hands follow the phrases. */
    say(text, secs, now, lying = false) { speech = { ...script(text, secs), from: now, lying }; this.talkUntil = now + secs; },
    quiet() { speech = null; this.talkUntil = 0; this.doing(null); },
    /** Caught out: a jump, wide eyes and flying sweat. */
    jolt(now) { joltAt = now; },
    /** Drawn in steps, like hand animation: 12 a second in the flour test, 24 in the church. */
    update(t, calm) {
      root.rotation.y = this.yaw;
      const stepped = this.fps < 30, frame = Math.floor((t + offset) * this.fps);
      if (stepped && frame === drawn) return;
      const dt = Math.min(Math.max(t - last, 0), 0.05), snap = drawn < 0 || stepped || calm;
      const soft = snap ? 1 : 1 - Math.exp(-dt * 20);
      drawn = frame; last = t;
      const T = stepped ? frame / this.fps : t + offset, run = this.act === "run", walk = this.act === "walk" || run, down = this.act === "caught";
      const ph = this.stride * (run ? 3.6 : 4.4), swing = run ? 0.42 : 0.27, talk = t < this.talkUntil;
      const now = t - (speech?.from ?? 0), beat = talk && speech ? beats(speech, now, moves) : null, nod = beat ? Math.exp(-beat.since * 7) : 0;
      const J = t - joltAt, jolt = J >= 0 && J < 0.55 ? Math.sin((J / 0.55) * Math.PI) : 0, sheepish = speech?.lying && t < this.talkUntil + 1.6 && t > speech.from + 0.4;
      const breathe = Math.sin(T * 2.6) * (calm ? 0 : 1);
      const bounce = walk ? Math.abs(Math.sin(ph)) * (run ? 0.17 : 0.1) : breathe * 0.012;
      const squash = walk ? 1 + (Math.abs(Math.sin(ph)) - 0.5) * (run ? 0.22 : 0.13) : 1 + breathe * 0.018;
      const pull = squash * (1 + jolt * 0.16 - (J > 0.55 && J < 0.75 ? 0.12 : 0) + nod * 0.02);
      body.position.y = (down ? 0.13 : leg) + bounce + jolt * 0.24;
      body.scale.set(1 / Math.sqrt(pull), pull, 1 / Math.sqrt(pull));
      body.rotation.set(run ? 0.26 : walk ? 0.1 : down ? -0.18 : beat ? beat.pose.lean * 0.9 : -jolt * 0.2, beat ? beat.pose.twist : 0, (walk ? Math.sin(ph) * 0.07 : Math.sin(T * 1.3) * 0.02) + this.lean);
      head.rotation.set(run ? -0.2 : down ? Math.sin(T * 5) * 0.12 : beat ? 0.13 * nod - 0.03 : 0, sheepish ? 0.3 : beat ? beat.pose.twist * -0.6 + Math.sin(T * 1.7) * 0.05 : 0, walk ? -Math.sin(ph) * 0.09 : down ? Math.cos(T * 5) * 0.16 : beat ? beat.pose.tilt : Math.sin(T * 1.1) * 0.04);
      const work = this.busy && this.act === "idle" && !talk && !jolt ? this.busy : null, tw = calm ? 0.6 : T;
      if (work) { const [nod, turn] = work.head(tw); head.rotation.x += nod; head.rotation.y += turn; if (work.sway) body.rotation.z += work.sway(tw); }
      const front = work ? Math.max(girth(L, neckY * 0.55), widest * 0.75) : 0, hands = work?.hands(tw);
      for (const { k, hose, foot } of legs) {
        const p = ph + (k > 0 ? 0 : Math.PI);
        want.set(k * 0.13, walk ? Math.max(0, Math.cos(p)) * swing * 0.75 : 0, walk ? Math.sin(p) * swing : down ? 0.55 : 0.02);
        ease(foot, soft);
        foot.rotation.set(walk ? -Math.cos(p) * 0.5 : down ? -1.2 : 0, k * 0.22, 0);
        A.set(k * 0.12, body.position.y + 0.06, 0);
        B.copy(foot.position).add(M.set(0, 0.12, 0));
        M.copy(A).add(B).multiplyScalar(0.5).add(new THREE.Vector3(k * 0.05, 0, walk ? 0.16 : 0.03));
        hose.set(A, M, B);
      }
      const sh = L.body.at(-2), shoulderY = body.position.y + (neckY - 0.1) * squash;
      for (const { k, hose, hand } of arms) {
        const p = ph + (k > 0 ? Math.PI : 0), x = k * (sh[0] + 0.17);
        if (run && this.mood === "panic") want.set(k * 0.42, shoulderY + 0.42 + Math.sin(T * 26 + k) * 0.12, 0.12);
        else if (walk) want.set(x, shoulderY - 0.33 + Math.abs(Math.sin(p)) * 0.12, Math.sin(p) * (run ? 0.42 : 0.3));
        else if (down) want.set(k * 0.5, 0.12, 0.1);
        else if (this.act === "dead") want.set(k * 0.62, shoulderY + 0.12, -0.05);
        else if (this.act === "tip") want.set(k > 0 ? 0.5 : x, k > 0 ? neckY * squash + 0.78 + Math.max(0, Math.sin(T * 3)) * 0.1 : shoulderY - 0.36, k > 0 ? 0.22 : 0.1); // a tip of the hat
        else if (this.act === "nab") want.set(k * 0.2, shoulderY + 0.05, 0.55);
        else if (J >= 0 && J < 0.9) want.set(k * 0.5, shoulderY + 0.3, 0.2);
        else if (sheepish && k > 0) want.set(0.12, shoulderY + 0.06, 0.34); // a tug at the collar
        else if (work) { const [o, u, f] = hands[k < 0 ? 0 : 1]; want.set(k * (o + front * (f < 0 ? 0.9 : 0.25)), shoulderY + u, f < 0 ? f - front * 0.7 : front * 0.86 + f); }
        else if (beat) { const [o, u, f] = beat.pose.hands[k < 0 ? 0 : 1]; want.set(k * o, shoulderY + u - nod * 0.05, f); }
        else if (talk) want.set(k * 0.4, shoulderY - 0.12 + Math.sin(T * 7 + k * 1.6) * 0.13, 0.28);
        else if (this.act === "cheer") want.set(k * 0.38, shoulderY + 0.5 + Math.sin(T * 10) * 0.07, 0);
        else want.set(x + k * 0.04, shoulderY - 0.42 + breathe * 0.012, 0.06);
        if (snap || walk) ease(hand, soft);
        else { // hands are on springs: they set off late, overshoot a little, and settle
          const v = (hand.userData.v ??= new THREE.Vector3());
          v.addScaledVector(want.sub(hand.position), 210 * dt).multiplyScalar(Math.exp(-17 * dt));
          hand.position.addScaledVector(v, dt);
        }
        hand.rotation.set(0, 0, work ? (work.turn && k > 0 ? work.turn(tw) : 0) : hand.position.y > shoulderY ? Math.PI : k * 0.25);
        A.set(k * (L.body.at(-1)[0] + 0.05), shoulderY, 0);
        M.copy(A).add(hand.position).multiplyScalar(0.5).add(new THREE.Vector3(k * 0.17, -0.06, -0.07));
        hose.set(A, M, B.copy(hand.position));
      }
      if (T > blink) blink = T + 0.17 + (Math.random() < 0.85 ? 1.6 + Math.random() * 2.6 : 0.1);
      const closed = blink - T < 0.17 || down || this.act === "dead" || this.act === "sleep";
      for (const { eye, pupil } of eyes) {
        eye.scale.set(1, closed ? 0.12 : this.mood === "panic" || jolt ? 1.25 : this.mood === "sly" ? 0.68 : 1, 1);
        pupil.position.x = sheepish ? 0.045 * (Math.sin(T * 2.2) > -0.3 ? 1 : -1) : this.mood === "sly" ? 0.03 * Math.sign(Math.sin(T * 0.9)) : 0;
      }
      for (const { brow, k, y } of brows) {
        brow.position.y = y + (this.mood === "panic" ? 0.09 : this.mood === "sly" ? -0.05 : nod * 0.05);
        brow.rotation.z = k * (this.mood === "panic" ? -0.45 : this.mood === "sly" ? 0.4 : -0.12);
      }
      const lips = down ? "frown" : this.mood === "panic" ? "scream" : talk ? (speech ? (this.loud !== null && this.loud < 0.02 ? "shut" : shapeAt(speech, now)) : ["open", "oh", "shut", "grin"][Math.floor(T * 9) % 4]) : this.act === "cheer" ? "grin" : this.mood === "sly" ? "frown" : "shut";
      for (const [n, g] of Object.entries(mouth)) g.visible = n === lips;
      for (const d of sweat) {
        const flying = J >= 0 && J < 0.8, drip = sheepish && d.userData.i === 0, i = d.userData.i;
        d.visible = !!(flying || drip); // three.js draws anything that is not exactly false
        if (flying) d.position.set((i - 1) * (0.3 + J * 0.8), s[1] * 0.7 + J * 0.9 - J * J * 1.6, 0.2);
        else if (drip) d.position.set(-s[0] * 0.8, s[1] * 0.55 - ((T * 0.45) % 0.35), s[2] * 0.72);
      }
      stars.visible = down;
      stars.position.y = this.height * 0.78;
      stars.rotation.y = T * 3;
    },
  };
}

export const NAMES = Object.keys(LOOKS);
