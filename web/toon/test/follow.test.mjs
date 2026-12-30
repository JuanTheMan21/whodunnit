// The faults a real player found in the tide case. Each is planted again, alone, and must be caught.
// The case holds answers, so it is not in the repo: without it these tests are skipped, and say so.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { problems } from "../src/fair.js";
import { reallyThen, whereabouts } from "../src/file.js";
import { askerFor, learn, split } from "../src/seal.js";

const file = new URL("../../../casegen_out/drafts/beach-4000.json", import.meta.url), skip = existsSync(file) ? false : "the tide case is only on the PC that made it";
const load = () => JSON.parse(readFileSync(file, "utf8"));
const FAULTS = {
  "the killer answers for the whole blackout": (C) => { C.suspects.meera.says.where.line = "During the blackout, at 10:32, I was in the Tiki Bar."; },
  "a last talk that never says last": (C) => { C.suspects.feba.says.last.line = "7:47, and it was lovely."; C.exhibits.NOTE.line = "7:47, and it was lovely."; },
  "a clue that names its suspect": (C) => { C.exhibits.NOTE.text += " Flor cried."; },
  "a sign the film never shows": (C) => { C.suspects.gus.intro = "Mateus is sweeping sand."; },
  "a secret nobody can follow": (C) => { C.suspects.nia.secret.text = "Sold the cove map, gutting the hotel"; },
  "two people in the same hat": (C) => { C.suspects.gus.outfit = "barkeep"; },
  "two weapons that fit the wound": (C) => { C.exhibits.WEAPON_A.part.shape = "round"; },
  "the weapon beside an innocent": (C) => { C.exhibits.WEAPON_B.room = "terrace"; },
  "the real time is not on offer": (C) => { C.exhibits.BODY.times = ["10:32", "10:52"]; },
  "the camera never says they stayed": (C) => { C.exhibits.WATCH.text = C.exhibits.WATCH.text.replace(" and never left", ""); },
  "nobody says when the killer turned up": (C) => { delete C.exhibits.WATCH.later; },
};
const UNDRAWN = { // a child found the first two on 30 December
  "a hat that is not there": (C) => { C.exhibits.WEAPON_A.text += " It is wearing a paper hat."; },
  "a mess of the wrong colour": (C) => { C.exhibits.WEAPON_B.drawn = ["wet:blue"]; C.exhibits.WEAPON_B.text += " It is wet with orange marmalade where you would hold it."; },
  "a drawing nobody mentions": (C) => { C.exhibits.WEAPON_C.drawn.push("cat"); },
  "a shape with no drawing": (C) => { C.exhibits.WEAPON_C.part.shape = "swan"; },
};
for (const [name, plant] of Object.entries(UNDRAWN)) test(`caught: ${name}`, { skip }, () => {
  const C = load(); plant(C);
  assert.ok(problems(C).some((p) => p.startsWith("wordsMatchPictures:")), problems(C).join("\n") || "nothing noticed");
});
test("the tide case has no problems", { skip }, () => assert.deepEqual(problems(load()), []));
for (const [name, plant] of Object.entries(FAULTS)) test(`caught: ${name}`, { skip }, () => {
  const C = load(); plant(C);
  assert.ok(problems(C).some((p) => p.startsWith("playersCanFollow:")), problems(C).join("\n") || "nothing noticed");
});
test("the board places everybody at the real time, except the killer", { skip }, async () => {
  const full = load(), { C, test: ask, time } = askerFor(full), state = { heard: [], found: Object.keys(full.exhibits), broken: {} };
  assert.ok(!/reallyAt|"earlier"|"later"/.test(JSON.stringify(split(full).open)));
  assert.deepEqual(await time("10:32"), { right: false });
  const got = await time("10:12"); learn(C, null, got); state.time = got.time;
  assert.equal(reallyThen(C, state, "gus").status, "waiting");
  for (const [e, x] of Object.entries(full.exhibits)) if (x.breaks) { learn(C, e, await ask(x.breaks, e)); state.broken[x.breaks] = e; }
  for (const id of Object.keys(C.suspects)) assert.equal(reallyThen(C, state, id).status, id === full.killer ? "alone" : "proven", id);
  assert.equal(whereabouts(C, state, full.killer).status, "proven"); // at the time on the watch she really was in the bar
});
