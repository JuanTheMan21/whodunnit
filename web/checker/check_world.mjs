// World checker: does the story hold together when read as real events, not only as declared facts?
// check_case.mjs proves the puzzle has one answer. It never asks whether two people could both hold the same
// object, stand in one room unseen, or whether an exhibit also seems to break a TRUE statement. This does.
// Usage: node check_world.mjs world.json [...more]   Exit 0 = all pass, 1 = a hole was found, 2 = load error.
//
// A world file states what really happened at the moment, for everyone including the victim:
//   people.<id>       { at, holds[], notices[], missed{ otherId: why they went unnoticed } }
//   single_objects[]  things that exist once          resting{}  object -> where it lay untouched
//   claims.<id.card>  { at?, holds?, notices? }        what the spoken line asserts, true or false
//   lies[]            the statement keys that are lies
//   pairs.<id.card>.<EXHIBIT>  "BREAKS", or the reason a careful player should NOT think it breaks the line
//   about.<EXHIBIT>   optional reason used for every statement that has no entry of its own in pairs
//   evidence_time.<EXHIBIT>    "moment", or when else the thing it shows happened
//   rules[]           "id.card|EXHIBIT" pairs the game accepts
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
const who = (key) => key.split(".")[0];

/* Each check returns a list of plain-English problems. */
export const worldChecks = {
  "one-object-one-place"(W) {
    const out = [];
    for (const thing of W.single_objects) {
      const holders = Object.keys(W.people).filter((p) => W.people[p].holds.includes(thing));
      if (holders.length > 1) out.push(`there is one ${thing}, but ${holders.join(" and ")} all have it at the moment`);
      if (holders.length && W.resting?.[thing]) out.push(`${thing} is in ${holders[0]}'s hands and also lying at ${W.resting[thing]}`);
    }
    return out;
  },

  "nobody-invisible"(W) {
    const out = [];
    for (const [a, A] of Object.entries(W.people)) {
      for (const [b, B] of Object.entries(W.people)) {
        if (a === b || A.at !== B.at || A.unaware) continue;
        if (!A.notices.includes(b) && !A.missed?.[b]) out.push(`${a} and ${b} are both at ${A.at}, but ${a} never mentions it and nothing explains why`);
      }
      for (const b of A.notices) if (W.people[b] && W.people[b].at !== A.at) out.push(`${a} notices ${b}, who is somewhere else (${W.people[b].at})`);
    }
    return out;
  },

  "truths-are-true"(W) {
    const out = [];
    for (const [key, c] of Object.entries(W.claims)) {
      if (W.lies.includes(key)) continue;
      const P = W.people[who(key)];
      if (c.at !== undefined && c.at !== P.at) out.push(`${key} counts as true, but says ${c.at} when they were at ${P.at}`);
      if (c.holds) for (const h of c.holds) if (!P.holds.includes(h)) out.push(`${key} counts as true, but they did not have the ${h}`);
      if (c.notices && !same(c.notices, P.notices)) out.push(`${key} counts as true, but they noticed [${P.notices}] and say [${c.notices}]`);
    }
    return out;
  },

  "lies-are-false"(W) {
    const out = [];
    for (const key of W.lies) {
      const c = W.claims[key], P = W.people[who(key)];
      if (!c) { out.push(`${key} is a lie with no claim written down`); continue; }
      const wrong = (c.at !== undefined && c.at !== P.at) || (c.holds && c.holds.some((h) => !P.holds.includes(h))) || (c.notices && !same(c.notices, P.notices));
      if (!wrong) out.push(`${key} is meant to be a lie, but it is true in this world`);
    }
    return out;
  },

  "proof-is-about-the-moment"(W) {
    return W.rules.map((r) => r.split("|")).filter(([, e]) => W.evidence_time?.[e] !== "moment")
      .map(([k, e]) => `${e} is used to break ${k}, but it shows a different time (${W.evidence_time?.[e] ?? "nobody wrote down when"})`);
  },

  "every-pair-considered"(W) {
    const out = [];
    for (const key of Object.keys(W.claims)) {
      for (const e of W.exhibits) {
        const v = W.pairs?.[key]?.[e];
        if (typeof v !== "string" || (v !== "BREAKS" && v.trim().length < 12)) out.push(`nobody has said whether ${e} breaks ${key}`);
      }
    }
    return out;
  },

  "proof-matches-rules"(W) {
    const said = Object.entries(W.pairs ?? {}).flatMap(([k, row]) => Object.entries(row).filter(([, v]) => v === "BREAKS").map(([e]) => `${k}|${e}`));
    const out = said.filter((p) => !W.rules.includes(p)).map((p) => `${p.replace("|", " + ")} looks like proof to a careful player, but the game gives a strike for it`);
    return out.concat(W.rules.filter((p) => !said.includes(p)).map((p) => `the game accepts ${p.replace("|", " + ")}, but the text does not support it`));
  },
};

/* The 3D test piece keeps its world inside its case file; adapt it to the same shape. */
export function fromSlice(S) {
  const id = S.suspect.id;
  return {
    ...S.world, exhibits: Object.keys(S.exhibits), rules: [`${id}.${S.break.statement}|${S.break.exhibit}`],
    lies: Object.keys(S.statements).filter((k) => S.statements[k].lie).map((k) => `${id}.${k}`),
  };
}

export function runWorld(W) {
  return Object.entries(worldChecks).map(([id, fn]) => {
    try { return { id, problems: fn(W) }; } catch (e) { return { id, problems: [`could not run: ${e.message}`] }; }
  });
}

export function loadWorld(file) {
  const data = JSON.parse(readFileSync(file, "utf8"));
  const W = data.world ? fromSlice(data) : data;
  W.pairs = Object.fromEntries(Object.keys(W.claims).map((k) => [k, { ...W.about, ...W.pairs?.[k] }]));
  return W;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let holes = 0;
  if (process.argv.length < 3) { console.error("usage: node check_world.mjs world.json [...]"); process.exit(2); }
  for (const file of process.argv.slice(2)) {
    let W;
    try { W = loadWorld(file); } catch (e) { console.error(`LOAD ERROR  ${file}: ${e.message}`); process.exit(2); }
    console.log(`\n${path.basename(file)}`);
    for (const { id, problems } of runWorld(W)) {
      console.log(`${problems.length ? "HOLE" : "PASS"}  ${id}`);
      for (const p of problems) console.log(`      - ${p}`);
      holes += problems.length;
    }
  }
  console.log(holes ? `\n${holes} hole(s) found` : "\nThe story holds together");
  process.exit(holes ? 1 : 0);
}
