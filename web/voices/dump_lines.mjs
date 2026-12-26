// Writes voices/lines.json: every voiced line keyed as voice.js expects, taken from case.js.
// Usage: node web/voices/dump_lines.mjs (case loaded with web/checker)
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { loadCase } from "../checker/check_case.mjs";

// Optional args: [case.js] [out.json]; defaults are the shipped case and voices/lines.json.
const C = loadCase(process.argv[2] ?? fileURLToPath(new URL("../game/case/case.js", import.meta.url)));
const OUT = process.argv[3] ?? fileURLToPath(new URL("./lines.json", import.meta.url));
const S = C.scenes;
const lines = [
  ["intro.1", "narrator", `${S.title[0]} ${S.title[1]}. ${S.title[2]}`],
  ["intro.2", "narrator", S.victim],
  ["intro.3", "narrator", S.crew],
  ["intro.4", "narrator", S.evidence],
  ["intro.5", "narrator", S.job],
];
for (const who of C.ORDER) for (const [card, a] of Object.entries(C.ANS[who])) lines.push([`${who}.${card}`, who, a.line]);
for (const [id, p] of Object.entries(C.PROVEN)) lines.push([`proof.${id}`, p.lies[0].split(".")[0], p.say]);
lines.push(["confession", C.killer, C.BREAK]);

const out = lines.map(([key, voice, text]) => ({ key, voice, text }));
writeFileSync(OUT, JSON.stringify(out, null, 2) + "\n");
console.log(`${out.length} lines -> ${OUT}`);
