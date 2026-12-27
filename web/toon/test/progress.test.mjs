import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { against, best, brag, career, merge, RANKS, score, streak, untilMidnight, week } from "../app/progress.js";

test("a score starts at 1,000 and only falls for wrong guesses and long minutes", () => {
  assert.equal(score({ secs: 0, lost: 0 }), 1000);
  assert.equal(score({ secs: 659, lost: 0 }), 1000);
  assert.equal(score({ secs: 660, lost: 0 }), 990);
  assert.equal(score({ secs: 900, lost: 2 }), 800);
  assert.equal(score({ secs: 86400, lost: 40 }), 300);
});
test("the database scores by the same sum", () => {
  const home = new URL("../../../supabase/migrations/", import.meta.url);
  const sql = readdirSync(home).map((f) => readFileSync(new URL(f, home), "utf8")).join("\n");
  const sum = sql.match(/as \$\$ select (greatest\(300.*?) \$\$;/)[1];
  // integers divide downwards in Postgres, so the minutes are floored here
  const run = new Function("secs", "lost", `const greatest = Math.max; return ${sum.replace("secs / 60", "Math.floor(secs / 60)")};`);
  for (let secs = 1; secs < 8000; secs += 37) for (const lost of [0, 1, 4, 11]) assert.equal(run(secs, lost), score({ secs, lost }));
});
test("a streak lives until two days are missed, and Monty covers one a week", () => {
  assert.deepEqual(streak([1, 2, 3], 3), { length: 3, covered: [], today: true });
  assert.deepEqual(streak([1, 2, 3], 4), { length: 3, covered: [], today: false });
  assert.deepEqual(streak([1, 2, 3], 5), { length: 3, covered: [4], today: false });
  assert.equal(streak([1, 2, 3], 6).length, 0);
  assert.deepEqual(streak([1, 3, 5], 5), { length: 2, covered: [4], today: true });
  assert.deepEqual(streak([1, 3, 4, 5, 6, 7, 8, 10], 10), { length: 8, covered: [9, 2], today: true });
  assert.equal(streak([], 1).length, 0);
  assert.equal(best([1, 2, 3, 9]), 3);
});
test("the week ends today and never shows a day before the first case", () => {
  assert.deepEqual(week([1, 2, 4], 5).map((d) => d.state), ["none", "none", "solved", "solved", "covered", "solved", "today"]);
});
test("ranks climb and the last one has nothing after it", () => {
  assert.equal(career(0).name, RANKS[0][1]);
  assert.deepEqual([career(1900).name, career(1900).left, career(1900).part], ["Constable", 1100, 0.5]);
  assert.deepEqual([career(99999).next, career(99999).part], [null, 1]);
});
test("signing in on a second phone keeps the first result of each case", () => {
  const out = merge([{ id: "a", at: 5 }, { id: "b", at: 2 }], [{ id: "a", at: 3 }]);
  assert.deepEqual(out, [{ id: "b", at: 2 }, { id: "a", at: 3 }]);
});
test("the shared text gives nothing away", () => {
  assert.equal(brag({ number: 4, title: "Silent Night", secs: 605, lost: 1, run: 2, link: "https://x" }), "Whodunit #4: Silent Night\n925 points in 10 min 🕯️🕯️🕯️🕯️💨\n2 days in a row\nThink you can beat me? https://x");
});
test("no boast until enough people have played", () => {
  assert.equal(against(undefined), null);
  assert.equal(against({ others: 9, beaten: 9 }), null);
  assert.equal(against({ others: 40, beaten: 30 }), "Better than 75% of detectives");
});
test("the countdown ends at the player's own midnight", () => assert.equal(untilMidnight(new Date(2026, 11, 28, 21, 5, 7)), "02:54:53"));

test("the app's styles never reach into the game", () => {
  const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
  const css = read("../app/app.css").replace(/\/\*[^]*?\*\//g, "");
  const loose = [...css.matchAll(/(?:^|[{},])\s*([^{},@]+)(?=[,{])/g)].map((m) => m[1].trim()).filter((sel) => !sel.startsWith("#") && sel.startsWith("."));
  const mine = new Set(loose.map((sel) => sel.match(/^\.([\w-]+)/)[1]));
  const page = read("../index.html"), style = page.slice(page.indexOf("<style>"), page.indexOf("</style>"));
  const theirs = new Set([...style.matchAll(/\.([a-z][\w-]*)/g)].map((m) => m[1]));
  for (const f of ["board", "noel", "file", "film"]) for (const [, names] of read(`../src/${f}.js`).matchAll(/class(?:Name)?\s*[=:]\s*[`"']([^`"']+)/g)) names.split(/[^\w-]+/).forEach((n) => n && theirs.add(n));
  assert.ok(mine.size > 30 && theirs.has("scene"));
  assert.deepEqual([...mine].filter((n) => theirs.has(n)), []);
});
