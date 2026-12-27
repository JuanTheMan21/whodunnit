// What a solved case is worth and what it adds up to. Pure logic, no page and no network.

/** 1,000 to start, 75 off for each wrong guess, 10 off for each full minute past ten. Never under 300.
 *  The database works it out again by itself (supabase/migrations), so keep the two the same. */
export function score({ secs, lost }) {
  return Math.max(300, 1000 - 75 * lost - 10 * Math.max(0, Math.floor(secs / 60) - 10));
}
export const verdict = (n) => (n >= 1000 ? "Flawless" : n >= 900 ? "Brilliant" : n >= 750 ? "Sharp work" : n >= 600 ? "Solid work" : "Case closed");

export const RANKS = [
  [0, "Nosy Neighbour"], [800, "Constable"], [3000, "Sergeant"], [7000, "Inspector"],
  [14000, "Chief Inspector"], [26000, "Superintendent"], [45000, "Better Than Monty"],
];
/** Every point ever earned, turned into a rank. */
export function career(points) {
  const i = RANKS.findLastIndex(([at]) => points >= at), [from, name] = RANKS[i], next = RANKS[i + 1];
  return { rank: i, name, points, next: next?.[1] ?? null, left: next ? next[0] - points : 0, part: next ? (points - from) / (next[0] - from) : 1 };
}

/** Days in a row, ending today or yesterday. Monty covers one missed day a week, so one bad day is not the end.
 *  `days` are the numbers of the daily cases solved on their own day. */
export function streak(days, number) {
  const have = new Set(days), covered = [];
  let n = have.has(number) ? number : number - 1, length = 0, last = Infinity;
  for (;;) {
    if (have.has(n)) length += 1;
    else if (have.has(n - 1) && last - n >= 7) { covered.push(n); last = n; }
    else break;
    n -= 1;
  }
  return { length, covered, today: have.has(number) };
}
export function best(days) { return days.reduce((most, d) => Math.max(most, streak(days, d).length), 0); }

/** The last seven days, oldest first, for the row of dots. */
export function week(days, number) {
  const have = new Set(days), { covered } = streak(days, number);
  return Array.from({ length: 7 }, (_, i) => {
    const n = number - 6 + i;
    return { n, state: have.has(n) ? "solved" : n === number ? "today" : covered.includes(n) ? "covered" : n < 1 ? "none" : "missed" };
  });
}

/** Two lists of results into one: the first time a case was solved is the one that counts. */
export function merge(...lists) {
  const all = {};
  for (const r of lists.flat()) if (!all[r.id] || r.at < all[r.id].at) all[r.id] = r;
  return Object.values(all).sort((a, b) => a.at - b.at);
}

export const clock = (secs) => `${Math.floor(secs / 60)} min ${Math.floor(secs % 60)} s`;
/** What a player can send a friend. It never says who did it. */
export function brag({ number, title, secs, lost, run, link }) {
  const candles = "🕯️".repeat(Math.max(0, 5 - lost)) + "💨".repeat(Math.min(5, lost));
  return [`Whodunit${number ? ` #${number}` : ""}: ${title}`, `${score({ secs, lost })} points in ${Math.floor(secs / 60)} min ${candles}`, ...(run > 1 ? [`${run} days in a row`] : []), `Think you can beat me? ${link}`].join("\n");
}
/** How a player did against everybody else, or nothing until there are enough people to mean it. */
export const against = ({ others, beaten } = {}) => (others >= 10 ? `Better than ${Math.round((100 * beaten) / others)}% of detectives` : null);

export function untilMidnight(now = new Date()) {
  const s = Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now) / 1000);
  return [s / 3600, (s / 60) % 60, s % 60].map((v) => String(Math.floor(v)).padStart(2, "0")).join(":");
}
