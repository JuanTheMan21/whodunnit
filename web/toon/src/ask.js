// Cloudflare Pages function. publish.py copies this to dist/functions/api/ask.js.
import { CASES } from "../../lib/cases.js";
import { reply } from "../../lib/server.js";

export async function onRequestPost({ request }) {
  const got = reply(CASES, await request.json().catch(() => null));
  return new Response(JSON.stringify(got.body), { status: got.status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
}
