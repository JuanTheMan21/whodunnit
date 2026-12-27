// node web/toon/build/split_case.mjs CASE.json '{"bob_caught":"s-..."}'     prints { open, sealed } for publish.py
import { readFileSync } from "node:fs";
import { split } from "../src/seal.js";

const { open, sealed } = split(JSON.parse(readFileSync(process.argv[2], "utf8")), JSON.parse(process.argv[3] ?? "{}"));
console.log(JSON.stringify({ open: { ...open, sealed: true }, sealed }));
