// Turns a line of dialogue into acting: which mouth shape for which letter, and which gesture on which phrase.
// Works from the words alone, so a new case needs no animation. Pure logic.

/* Hands are [out from the body, up from the shoulder, forward], left then right. */
const pose = (l, r, lean = 0, twist = 0, tilt = 0) => ({ hands: [l, r], lean, twist, tilt });
const HANG = [0.36, -0.42, 0.08];
/** Everybody talks with their own hands. */
export const POSES = {
  // big and generous: arms wide, then pleading
  emran: [pose([0.62, 0.08, 0.28], [0.62, 0.08, 0.28], -0.04, 0, 0.05), pose([0.2, -0.12, 0.46], [0.2, -0.12, 0.46], 0.12, 0, -0.08), pose([0.3, -0.38, 0.15], [0.6, 0.3, 0.2], 0, -0.16, 0.08), pose([0.12, -0.02, 0.36], [0.5, -0.05, 0.4], 0.06, 0.12, -0.05)],
  // proper: clasped hands, one to the heart, a flutter
  feba: [pose([0.07, -0.16, 0.42], [0.07, -0.16, 0.42], 0.02, 0, 0.09), pose([0.1, -0.02, 0.35], [0.42, -0.02, 0.3], 0, 0.12, -0.09), pose([0.44, 0.12, 0.26], [0.1, -0.14, 0.4], -0.03, -0.12, 0.1)],
  // a director: points, frames a shot, chops the air
  juan: [pose([0.3, -0.36, 0.08], [0.34, 0.12, 0.52], 0.1, -0.2, 0.04), pose([0.26, 0.2, 0.42], [0.26, 0.26, 0.42], -0.05, 0, 0), pose([0.12, -0.2, 0.42], [0.22, -0.02, 0.5], 0.08, 0.1, -0.05), pose([0.34, -0.34, 0.06], [0.34, -0.34, 0.06], -0.08, 0.1, 0.08)],
  // says as little as possible, with as little as possible
  bob: [pose(HANG, HANG, 0, 0, 0.03), pose([0.46, -0.2, 0.2], [0.46, -0.2, 0.2], -0.03, 0, -0.08), pose(HANG, [0.24, -0.08, 0.38], 0.03, 0.08, 0.04)],
  // arms folded, one lazy hand
  nia: [pose([0.1, -0.2, 0.36], [0.1, -0.2, 0.36], -0.06, 0, 0.12), pose([0.12, -0.2, 0.34], [0.5, 0.02, 0.28], -0.04, 0.14, -0.1), pose([0.36, -0.36, 0.04], [0.28, 0.16, 0.3], 0, -0.12, 0.14)],
  // a gentle giant: hands wrung, then spread, then dabbing an eye
  otto: [pose([0.1, -0.26, 0.5], [0.1, -0.26, 0.5], 0.08, 0, 0.1), pose([0.62, -0.14, 0.3], [0.62, -0.14, 0.3], 0, 0, -0.08), pose([0.12, -0.24, 0.48], [0.14, 0.24, 0.42], 0.06, 0.06, 0.12)],
  // counts the points off
  meera: [pose([0.14, -0.1, 0.42], [0.2, 0.14, 0.42], 0.04, 0, 0), pose([0.34, -0.36, 0.05], [0.22, 0.2, 0.46], 0.07, -0.1, 0.03), pose([0.3, 0, 0.42], [0.3, 0, 0.42], 0, 0, -0.04)],
  // tells it bigger than it was
  gus: [pose([0.72, 0.14, 0.2], [0.72, 0.14, 0.2], -0.1, 0, 0), pose([0.3, 0.42, 0.2], [0.5, -0.1, 0.3], -0.05, 0.16, 0.08), pose([0.42, -0.24, 0.12], [0.16, 0, 0.36], 0.1, -0.14, -0.08)],
  other: [pose([0.42, -0.06, 0.3], [0.42, -0.06, 0.3]), pose(HANG, [0.4, 0.12, 0.34], 0.04, -0.1, 0.05), pose([0.16, -0.12, 0.42], [0.16, -0.12, 0.42], 0.05, 0, -0.05)],
};

const MOUTH = { a: "open", e: "open", i: "grin", y: "grin", o: "oh", u: "oh", w: "oh", q: "oh", m: "shut", b: "shut", p: "shut", f: "grin", v: "grin", s: "grin", z: "grin", t: "grin", d: "grin", c: "grin", l: "open", r: "oh", h: "open", k: "open", g: "open", n: "grin", j: "oh", x: "grin" };
const LONG = { a: 1.6, e: 1.4, i: 1.2, o: 1.7, u: 1.5, m: 1, b: 0.9, p: 0.9 };
const PAUSE = { ",": 3.5, ".": 6, "!": 6, "?": 6, ";": 4, ":": 4 };

/** The letters of a line laid along its length: [{ at, shape }], and a gesture on every phrase. */
export function script(text, secs) {
  const track = [], hits = [], clean = text.toLowerCase();
  let clock = 0, lastHit = -9, fresh = true;
  for (const ch of clean) {
    if (PAUSE[ch]) { track.push({ at: clock, shape: "shut" }); clock += PAUSE[ch]; fresh = true; continue; }
    if (!MOUTH[ch]) { if (ch === " ") clock += 0.5; continue; }
    if (fresh || clock - lastHit > 17) { hits.push(clock); lastHit = clock; fresh = false; }
    if (track.at(-1)?.shape !== MOUTH[ch]) track.push({ at: clock, shape: MOUTH[ch] });
    clock += LONG[ch] ?? 0.6;
  }
  const k = secs / Math.max(clock, 1);
  track.forEach((s) => { s.at *= k; });
  // two gestures closer than .45 s would only twitch
  const calm = [];
  for (const h of hits) if (!calm.length || h * k - calm.at(-1) > 0.45) calm.push(h * k);
  return { track, hits: calm, secs, seed: text.length };
}
export function shapeAt(speech, t) {
  let shape = "shut";
  for (const s of speech.track) { if (s.at > t) break; shape = s.shape; }
  return shape;
}
/** The gesture in progress, and how long ago it began. */
export function beats(speech, t, poses) {
  let i = 0;
  while (i + 1 < speech.hits.length && speech.hits[i + 1] <= t) i++;
  return { pose: poses[(speech.seed + i) % poses.length], since: Math.max(0, t - (speech.hits[i] ?? 0)) };
}
/** Reading time for a line with no recording. */
export const readTime = (text) => Math.min(7, 0.5 + text.length * 0.048);
