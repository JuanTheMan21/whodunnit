// Which case is today's. days.json holds { first: "2026-12-28", order: [ids] }: one case a day from that date,
// starting again from the top if the stock ever runs out, so there is never a day without a game.

const DAY = 86400000;
/** A date as the player's own calendar sees it, counted in whole days, so clock changes can't skip one. */
const count = (d) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return Date.UTC(y, m - 1, d) / DAY; };

export function today(days, now = new Date()) {
  const n = Math.max(0, count(now) - parse(days.first)), at = (i) => days.order[i % days.order.length];
  return { number: n + 1, id: at(n), before: n > 0 && at(n - 1) !== at(n) ? at(n - 1) : null };
}

/** Days in a row, ending today or yesterday. `solved` is a list of day numbers. */
export function streak(solved, number) {
  const have = new Set(solved);
  let n = have.has(number) ? number : number - 1, run = 0;
  while (have.has(n)) { run += 1; n -= 1; }
  return run;
}

/** What a player can paste to a friend. It never says who did it. */
export function brag({ number, title, secs, lost, run, link }) {
  const time = `${Math.floor(secs / 60)} min ${Math.floor(secs % 60)} s`;
  return [`Whodunit${number ? ` #${number}` : ""}: ${title}`, `Caught the killer in ${time}, ${lost ? `${lost} candle${lost > 1 ? "s" : ""} lost` : "no candles lost"}`, ...(run > 1 ? [`${run} days in a row`] : []), link].join("\n");
}
