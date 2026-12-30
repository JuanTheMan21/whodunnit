// Is the real site well? Run every day from GitHub, which knows nothing about the PC that makes the cases.
// It fails, and GitHub sends an email, when today's case cannot be played, when a page holds an answer, or when the
// cases are about to run out.
//   node web/toon/test/live.mjs [https://address/] [2027-01-05]
const SITE = process.argv[2] ?? "https://whodunit-daily.pages.dev/";
const LEAST = 7; // days in hand; the night keeps 21, so this leaves two weeks of trouble before anybody is told
const today = new Date(`${process.argv[3] ?? new Date().toISOString().slice(0, 10)}T00:00:00Z`);
const bad = [];
const get = async (path, how) => { const r = await fetch(new URL(path, SITE), how); if (!r.ok) bad.push(`${path} answers ${r.status}`); return r; };

const days = await (await get(`days.json?${Date.now()}`)).json();
const gone = Math.round((today - new Date(`${days.first}T00:00:00Z`)) / 864e5), left = days.order.length - 1 - gone;
const id = days.order[((gone % days.order.length) + days.order.length) % days.order.length];
if (left < LEAST) bad.push(`only ${Math.max(0, left)} days of new cases are left; look at casegen_out/tonight.jsonl`);

await get("");
const text = await (await get(`case/${id}.json`)).text(), C = JSON.parse(text);
for (const [e, x] of Object.entries(C.exhibits)) if (x.breaks || x.so || x.clear || x.reach) bad.push(`today's page says what ${e} proves`);
for (const k of ["killer", "weapon", "ending"]) if (C[k] !== undefined) bad.push(`today's page holds an answer: "${k}"`);
for (const [who, s] of Object.entries(C.suspects)) if (s.truth || s.caught || s.after) bad.push(`today's page says what ${who} is hiding`); // which answer is the lie is no secret: they fidget
const clips = await (await get(`voice/${id}/words.json`)).json(), names = Object.keys(clips);
if (names.length < 20) bad.push(`only ${names.length} recordings for today's case`);
for (const k of [names[0], names.at(-1)]) if (k) await get(`voice/${id}/${k}.mp3`, { method: "HEAD" });
await get(`poster/${id}.webp`, { method: "HEAD" });

console.log(bad.length ? `FAIL\n${bad.join("\n")}` : `PASS: ${id} can be played today, ${left} more days in hand`);
process.exit(bad.length ? 1 : 0);
