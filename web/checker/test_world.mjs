// Mutation tests for check_world.mjs: start from a story that holds together, plant one hole, expect exactly that check to fail.
import { fileURLToPath } from "node:url";
import { runWorld, loadWorld } from "./check_world.mjs";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const good = loadWorld(here("../lifelike/case/slice.json"));
const fails = (W) => runWorld(W).filter((r) => r.problems.length).map((r) => r.id);

const plants = {
  "one-object-one-place": (W) => W.people.emran.holds.push("pin"),
  "nobody-invisible": (W) => { W.people.feba = { at: "Station Two", holds: [], notices: ["emran"], missed: {} }; },
  "truths-are-true": (W) => { W.claims["emran.where"].at = "Pantry"; },
  "lies-are-false": (W) => { W.claims["emran.hands"].holds = ["recipe"]; },
  "proof-is-about-the-moment": (W) => { W.evidence_time.COOKER = "after"; },
  "every-pair-considered": (W) => { W.pairs["emran.with"].SHEET = ""; },
  "proof-matches-rules": (W) => { W.pairs["emran.with"].PIN = "BREAKS"; },
};

let bad = 0;
const expect = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`${ok ? "ok  " : "FAIL"}  ${name}${ok ? "" : `: got [${got}], wanted [${want}]`}`);
  if (!ok) bad++;
};

expect("clean story passes", fails(good), []);
for (const [id, plant] of Object.entries(plants)) {
  const W = structuredClone(good);
  plant(W);
  expect(`planted hole is caught: ${id}`, fails(W), [id]);
}
// The two shipped 2D cases have known holes. When a case is rewritten, update its world file and this line together.
expect("masala: known holes", fails(loadWorld(here("./worlds/masala.json"))), ["one-object-one-place", "nobody-invisible", "proof-matches-rules"]);
expect("ffiles: known holes", fails(loadWorld(here("./worlds/ffiles.json"))), ["one-object-one-place", "nobody-invisible", "proof-is-about-the-moment", "proof-matches-rules"]);
process.exit(bad ? 1 : 0);
