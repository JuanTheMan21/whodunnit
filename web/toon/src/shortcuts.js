// A lazy player who never reasons: one fixed trick, used every day. If any trick keeps finding the killer, the cases
// are all the same case. Each trick sees only what a player sees once every lie is broken.
//   node web/toon/src/shortcuts.js case.json [case.json ...]      a file may hold one case or a list
import { solve } from "./fair.js";
import { whereabouts } from "./file.js";

const named = (C, text) => Object.keys(C.suspects).filter((id) => text.includes(C.suspects[id].name) || new RegExp(`\\b${C.suspects[id].name[0]}\\.`).test(text));
const text = (C, kind) => Object.values(C.exhibits).filter((x) => x.kind === kind);
const everything = (C) => ({
  heard: Object.keys(C.suspects).flatMap((id) => ["where", "last", "saw"].map((t) => `${id}.${t}`)), found: Object.keys(C.exhibits),
  broken: Object.fromEntries(Object.values(C.exhibits).filter((x) => x.breaks).map((x) => [x.breaks, "x"])),
});
const all = (C, f) => Object.keys(C.suspects).filter((id) => f(C.suspects[id], id));

/** name -> the people the trick points at. A trick that points at several has to guess between them. */
export const TRICKS = {
  "whoever lied about where they were": (C) => all(C, (s) => s.lie === "where"),
  "whoever said they were outside": (C) => all(C, (s) => s.says.where.claim.at === "outside"),
  "whoever still won't say where they were": (C) => all(C, (s) => s.hushed),
  "whoever nothing proves the place of": (C) => { const now = everything(C); return all(C, (_s, id) => whereabouts(C, now, id).status !== "proven"); },
  "whoever the real weapon's text names": (C) => named(C, C.exhibits[C.weapon].text),
  "named on the real weapon, and won't say where": (C) => named(C, C.exhibits[C.weapon].text).filter((id) => C.suspects[id].hushed),
  "whoever was in the room with the body": (C) => { const now = everything(C); return all(C, (s, id) => whereabouts(C, now, id).status === "proven" && s.truth.at === C.scene); },
  "whoever a weapon's note names": (C) => named(C, text(C, "weapon").map((x) => x.text).join(" ")),
  "whoever argued with the victim last": (C) => { const min = (t) => { const [h, m] = t.split(":"); return h * 60 + +m; }, top = Math.max(...Object.values(C.suspects).map((s) => min(s.truth.last.at))); return all(C, (s) => min(s.truth.last.at) === top); },
  "whoever the film meets first": (C) => [Object.keys(C.suspects)[0]],
  "whoever the film meets last": (C) => [Object.keys(C.suspects).at(-1)],
};

/** How often each trick is right, if it guesses evenly between the people it points at (or between all four if nobody). */
export function rates(cases) {
  return Object.fromEntries(Object.entries(TRICKS).map(([name, f]) => {
    const right = cases.reduce((n, C) => { const who = f(C), pool = who.length ? who : Object.keys(C.suspects); return n + (pool.includes(C.killer) ? 1 / pool.length : 0); }, 0);
    return [name, right / cases.length];
  }));
}

if (typeof process !== "undefined" && process.argv?.[1]?.replace(/\\/g, "/").endsWith("src/shortcuts.js")) {
  const { readFileSync } = await import("node:fs");
  const cases = process.argv.slice(2).flatMap((f) => JSON.parse(readFileSync(f, "utf8")));
  const solved = cases.filter((C) => { const { both } = solve(C); return both.length === 1 && both[0] === C.killer; }).length;
  console.log(JSON.stringify({ cases: cases.length, solved_by_reasoning: solved, solved_by_trick: Object.fromEntries(Object.entries(rates(cases)).map(([k, v]) => [k, +v.toFixed(3)])) }, null, 1));
}
