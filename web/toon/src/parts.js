// Everything the case planner may choose from, printed as JSON: node web/toon/src/parts.js
import { ACTS } from "./acts.js";
import { BACKS, COLOURS, FURNITURE, PROPS, VICTIM_LOOKS } from "./catalog.js";
import { FACES, OUTFITS, PEOPLE } from "./people.js";
import { WORLDS } from "./worlds.js";
export const parts = { props: PROPS, people: PEOPLE, outfits: Object.keys(OUTFITS), worlds: WORLDS, colours: COLOURS, backs: BACKS, furniture: FURNITURE, victims: VICTIM_LOOKS,
  acts: Object.keys(ACTS), faces: Object.fromEntries(Object.entries(FACES).map(([id, f]) => [id, f.length])) };
if (typeof process !== "undefined" && process.argv?.[1]?.replace(/\\/g, "/").endsWith("src/parts.js")) console.log(JSON.stringify(parts));
