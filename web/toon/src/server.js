// The whole back end: one address that answers "does this break that?" and "is it them?". Runs as a Cloudflare Pages
// function; publish.py writes the sealed halves next to it, outside anything a browser can fetch.
import { accuse, answer, nudge, timed } from "./seal.js";

export function reply(CASES, body) {
  const S = body && typeof body.case === "string" && Object.hasOwn(CASES, body.case) ? CASES[body.case] : null;
  if (!S) return { status: 404, body: { error: "no such case" } };
  if (body.accuse && typeof body.accuse === "object") return { status: 200, body: accuse(S, body.accuse) };
  if (typeof body.key === "string" && typeof body.exhibit === "string") return { status: 200, body: answer(S, body.key, body.exhibit) };
  if (typeof body.time === "string") return { status: 200, body: timed(S, body.time) };
  if (body.nudge === true) return { status: 200, body: nudge(S) };
  return { status: 400, body: { error: "ask about a statement and an exhibit, or accuse somebody" } };
}
