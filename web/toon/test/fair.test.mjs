import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { FORMAT } from "../src/catalog.js";
import { CHECKS, judge, minutes, problems, solve } from "../src/fair.js";
import { secret, whereabouts } from "../src/file.js";

const DIR = new URL("../case/", import.meta.url);
const load = (f = "silent-night.json") => JSON.parse(readFileSync(new URL(f, DIR), "utf8"));
const CASES = readdirSync(DIR).filter((f) => f.endsWith(".json") && !f.endsWith(".film.json"));

for (const f of CASES) test(`${f} has no holes, and fits the time`, () => {
  assert.deepEqual(problems(load(f)), []);
  assert.ok(minutes(load(f)) <= FORMAT.minutes);
});

/* Plant faults one at a time. The gate must notice each, and name the right check. */
const FAULTS = {
  shape: [(C) => { delete C.suspects.bob; }, (C) => { delete C.exhibits.BOTTLE; }],
  canBeBuilt: [(C) => { C.exhibits.BOTTLE.prop = "unicorn"; }, (C) => { C.set = "castle"; }, (C) => { C.exhibits.BOX.prop = "starcase"; }],
  oneLieEach: [(C) => { C.suspects.feba.says.where.claim.at = "nave"; }, (C) => { C.suspects.bob.says.saw.claim.saw = []; }, (C) => { C.suspects.emran.lie = "saw"; }],
  questionsMatter: [(C) => { C.suspects.bob.says.last.claim.last.mood = "trouble"; C.suspects.bob.truth.last.mood = "trouble"; }, (C) => { C.suspects.emran.truth.last.at = "11:43"; }, (C) => { C.suspects.juan.says.where.claim.at = "tower"; }, (C) => { C.suspects.feba.lie = "saw"; }],
  proofsCanKnow: [(C) => { C.exhibits.TAPE.how = "note"; }, (C) => { C.exhibits.BOX.prop = "tree"; }, (C) => { C.exhibits.BOTTLE.text += " At 11:41 Emran was asleep."; }, (C) => { delete C.exhibits.SNOW.how; }, (C) => { C.exhibits.TAPE.room = "nave"; }],
  nobodyInvisible: [(C) => { delete C.suspects.bob.truth.missed; }, (C) => { C.suspects.emran.truth.at = "tower"; }],
  exhibitsAreTrue: [(C) => { C.exhibits.TAPE.places.bob = "nave"; }, (C) => { C.exhibits.TAPE.text = C.exhibits.TAPE.text.replace("11:41", "midnight"); }],
  everyLieHasItsProof: [(C) => { C.exhibits.TAPE.breaks = "bob.where"; }, (C) => { C.exhibits.BOX.proof = "at noon"; }, (C) => { delete C.exhibits.SNOW.denies; }],
  everyoneHasAMotive: [(C) => { C.suspects.emran.secret.proof = "STAR"; }, (C) => { C.suspects.emran.secret.proof = "TAPE"; }, (C) => { C.suspects.bob.secret.word = "PIES"; }],
  weaponsConfuse: [(C) => { C.suspects.emran.hello = "Evening."; }, (C) => { delete C.exhibits.BOTTLE.clear; }, (C) => { C.weapon = "TAPE"; }],
  oneKillerLeft: [(C) => { delete C.exhibits.TAPE.places.feba; }, (C) => { C.exhibits.STAR.reach = ["feba", "bob"]; }, (C) => { delete C.exhibits.SNOW.closed; }, (C) => { C.exhibits.STAR.reach = ["emran", "juan"]; }],
  noHiddenProofs: [(C) => { delete C.near["feba.where|TAPE"]; }, (C) => { C.near["emran.where|BOX"] = "hm"; }, (C) => { C.exhibits.TAPE.denies = "outside"; }],
  filmHasItsLines: [(C) => { delete C.film.place; }, (C) => { C.film.inside = "Only Juan is awake."; }],
  playersCanFollow: [(C) => { C.format = 5; }], // each fault on its own is in follow.test.mjs
  wordsMatchPictures: [(C) => { C.format = 5; }, (C) => { C.format = 5; C.exhibits.BOTTLE.drawn = ["unicorn"]; }],
  shortEnough: [(C) => { C.exhibits.TAPE.text += " and on".repeat(40); }, (C) => { C.setup += " word".repeat(1500); }],
};
for (const name of CHECKS) test(`catches planted faults: ${name}`, () => {
  assert.ok(FAULTS[name]?.length, "every check needs a planted fault");
  FAULTS[name].forEach((plant, i) => {
    const C = load();
    plant(C);
    assert.ok(problems(C).some((p) => p.startsWith(`${name}:`)), `fault ${i}: ${problems(C).join("\n") || "nothing noticed"}`);
  });
});

for (const f of CASES) test(`${f}: brute force leaves one killer, and no single exhibit is enough`, () => {
  const C = load(f), rooms = Object.keys(C.rooms), ids = Object.keys(C.suspects);
  // every way four people could stand in three rooms; keep the ones the given exhibits allow
  const suspectsLeft = (shown) => {
    const left = new Set();
    for (let n = 0; n < rooms.length ** ids.length; n++) {
      const at = Object.fromEntries(ids.map((id, i) => [id, rooms[Math.floor(n / rooms.length ** i) % rooms.length]]));
      if (!shown.every((x) => Object.entries(x.places ?? {}).every(([p, r]) => at[p] === r))) continue;
      ids.filter((id) => at[id] === C.scene && shown.every((x) => x !== C.exhibits[C.weapon] || x.reach.includes(id))).forEach((id) => left.add(id));
    }
    return [...left];
  };
  assert.deepEqual(suspectsLeft(Object.values(C.exhibits)), [C.killer]);
  assert.deepEqual(solve(C).both, [C.killer]);
  for (const [e, x] of Object.entries(C.exhibits)) assert.ok(suspectsLeft([x]).length > 1, `${e} alone names the killer`);
});

test("every pairing has one clear outcome", () => {
  const C = load(), count = { breaks: 0, near: 0, wrong: 0 };
  for (const id of Object.keys(C.suspects)) for (const t of FORMAT.topics) for (const e of Object.keys(C.exhibits)) count[judge(C, `${id}.${t}`, e)]++;
  assert.equal(count.breaks, 4);
  assert.equal(count.near, Object.keys(C.near).length);
  assert.equal(count.breaks + count.near + count.wrong, 96);
});

test("the suspect file always says where they were, whatever the lie was about", () => {
  const C = load(), heard = Object.keys(C.suspects).flatMap((id) => FORMAT.topics.map((t) => `${id}.${t}`));
  const open = { heard, found: [], broken: {} };
  assert.equal(whereabouts(C, { ...open, heard: [] }, "bob").status, "unasked");
  assert.deepEqual(Object.keys(C.suspects).map((id) => whereabouts(C, open, id).status), Array(4).fill("claimed"));
  const done = { heard, found: Object.keys(C.exhibits), broken: Object.fromEntries(Object.entries(C.suspects).map(([id, s]) => [`${id}.${s.lie}`, "x"])) };
  const w = Object.fromEntries(Object.keys(C.suspects).map((id) => [id, whereabouts(C, done, id)]));
  assert.deepEqual([w.emran.status, w.feba.status, w.juan.status, w.bob.status], ["alone", "proven", "alone", "proven"]);
  assert.deepEqual([w.emran.really, w.feba.really, w.juan.really, w.bob.really], ["Nave", "Vestry", "Won't say", "Vestry"]);
  assert.ok(!JSON.stringify(w.juan).includes("tower"), "the file must not name the killer");
  assert.ok(Object.keys(C.suspects).every((id) => secret(C, done, id).known));
  assert.equal(secret(C, { ...open, found: ["BODY"] }, "juan").known, false);
});
