// Mutation tests for check_case.mjs: the good case passes everything, each mutation fails its target id
// (in-process) and makes the CLI exit 1 (via a temp file).
import { spawnSync } from "node:child_process";
import { writeFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadCase, runChecks } from "./check_case.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const casePath = path.join(here, "fixtures/halcyon_case.js");
const script = path.join(here, "check_case.mjs");
const good = loadCase(casePath);
let failures = 0;
const assert = (ok, msg) => { if (!ok) { failures++; console.log(`  ASSERT FAILED: ${msg}`); } };
const cli = (file) => spawnSync(process.execPath, [script, file], { encoding: "utf8" }).status;

const lowTorch = (C) => { C.ANS.dex.grab.face.torch = false; C.ANS.dex.grab.real.torch = false; };
const frostOthers = (C) => { C.SUS.june.mark = "frost burn"; C.SUS.rafe.mark = "frost burn"; };

const mutations = [
  { name: "locker proof loses its fact", target: "unique-killer", mutate: (C) => { C.PROVEN.locker.facts = []; } },
  { name: "rafe says he is in Engineering", target: "face-no-giveaway", mutate: (C) => { C.ANS.rafe.where.face.at = "Engineering"; C.ANS.rafe.where.real.at = "Engineering"; } },
  { name: "others carry frost burn", target: "killer-only-insufficient", mutate: frostOthers },
  { name: "others carry frost burn (needs)", target: "needs-innocent-proof", mutate: frostOthers },
  { name: "rule needs a missing proof", target: "lies-provable", mutate: (C) => { C.RULES[0].needs = ["ghost"]; } },
  { name: "proof exposes a truthful statement", target: "proofs-expose-lies-only", mutate: (C) => { C.PROVEN.dock.lies.push("nadia.with"); } },
  { name: "dex tells a second lie", target: "counts", mutate: (C) => { C.ANS.dex.with.lie = true; } },
  { name: "clock time in an exhibit", target: "no-clock", mutate: (C) => { C.EV.DOCK.t += " Released at 21:40."; } },
  { name: "rules card drops one-lie", target: "rules-card-one-lie", mutate: (C) => { C.rules.lines[0] = C.rules.lines[0].replace("exactly one lie", "a lie"); } },
  { name: "fact sourced to say", target: "exhibit-grade", mutate: (C) => { C.PROVEN.dock.facts[0].src = "say"; } },
  { name: "truthful face differs from real", target: "exhibit-grade", mutate: (C) => { C.ANS.nadia.where.real.at = "Comms"; } },
  { name: "dock fact sourced to COLLAR", target: "exhibit-grade", mutate: (C) => { C.PROVEN.dock.facts[0].src = "COLLAR"; } },
  { name: "COLLAR drops Hydroponics", target: "crime-in-exhibit", mutate: (C) => { C.EV.COLLAR.t = C.EV.COLLAR.t.replace(/Hydroponics/gi, "the greenhouse"); } },
  { name: "dex mark is soot", target: "marks-distinct-source", mutate: (C) => { C.SUS.dex.mark = "soot"; } },
  { name: "clock as 9pm", target: "no-clock", mutate: (C) => { C.EV.DOCK.t += " At 9pm."; } },
  { name: "clock as half past nine", target: "no-clock", mutate: (C) => { C.scenes.victim += " Half past nine."; } },
  { name: "locker also pins nadia", target: "innocents-only", mutate: (C) => { C.PROVEN.locker.facts.push({ who: "nadia", key: "torch", value: true, src: "LOCKER" }); } },
  { name: "rule with bogus exhibit", target: "integrity", mutate: (C) => { C.RULES[0].e = "NOPE"; } },
  { name: "needs cycle", target: "integrity", mutate: (C) => { C.RULES[0].needs = ["locker"]; C.RULES[1].needs = ["dock"]; } },
  { name: "exhibit unused anywhere", target: "every-exhibit-used", mutate: (C) => { C.EV.EXTRA = { no: "G", role: "flavour", name: "x", title: "x", short: "x", t: "x" }; } },
  { name: "wrong recon answer", target: "recon-answers", mutate: (C) => { C.RECON[0].values[1] = "Comms"; } },
  { name: "dex has no torch, mark axis redundant", target: "axes-necessary", mutate: lowTorch },
  { name: "option renamed Comm", target: "intro-coverage", mutate: (C) => { C.RECON[0].opts[0] = "Comm"; } },
  { name: "one suspect has a tell", target: "tells-even", mutate: (C) => { C.ANS.dex.where.tell = "twitch"; } }
];

console.log("Good case:");
const goodRes = runChecks(good);
assert(goodRes.every((c) => c.ok), `good case fails: ${goodRes.filter((c) => !c.ok).map((c) => c.id)}`);
const goodExit = cli(casePath);
assert(goodExit === 0, `good case CLI exit ${goodExit}`);
console.log(`  in-process ${goodRes.every((c) => c.ok) ? "all pass" : "FAIL"}, CLI exit ${goodExit}\n`);

const rows = [];
for (const m of mutations) {
  const C = structuredClone(good);
  m.mutate(C);
  const res = runChecks(C);
  const targetFailed = res.some((c) => c.id === m.target && !c.ok);
  const others = res.filter((c) => !c.ok && c.id !== m.target).map((c) => c.id);
  const tmp = path.join(tmpdir(), `whodunit_mut_${process.pid}_${rows.length}.js`);
  writeFileSync(tmp, `/*CASE-BEGIN*/const CASE = ${JSON.stringify(C)};/*CASE-END*/`);
  let code;
  try { code = cli(tmp); } finally { unlinkSync(tmp); }
  assert(targetFailed, `${m.name}: target ${m.target} did not fail`);
  assert(code === 1, `${m.name}: CLI exit ${code}, wanted 1`);
  rows.push({ mutation: m.name, target: m.target, "target failed?": targetFailed, exit: code, "also failed": others.join(",") });
}
console.table(rows);
console.log(failures ? `\n${failures} assertion(s) failed` : "\nAll assertions passed");
process.exit(failures ? 1 : 0);
