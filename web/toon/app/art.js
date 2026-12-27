// The app's drawings: one set of line icons, the candles and moustache that count the days, the postmark, and the
// picture a player shares.
const line = (d) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const ICONS = {
  today: line('<path d="M12 3.200c2.600 3 3.800 4.700 3.800 6.600a3.800 3.800 0 0 1-7.600 0c0-1.900 1.200-3.600 3.800-6.600Z"/><path d="M8.500 14.500h7V21h-7Z"/>'),
  cases: line('<path d="M4 4h16v16H4Z"/><path d="M4 15.500 9 11l4 3.500 2.500-2 4.500 4"/><path d="M15.500 8.200h.01"/>'),
  you: line('<path d="M3 12.500h18"/><path d="M7 12.500 8 5.800c.2-1.200 1.500-1.600 2.500-1l1.500.9 1.500-.9c1-.6 2.300-.2 2.500 1l1 6.700"/><path d="M7.500 12.500a4.500 6 0 0 0 9 0"/>'),
  share: line('<path d="M12 15V3.500M7.800 7.500 12 3.300l4.200 4.200"/><path d="M8 11H5.500v9.500h13V11H16"/>'),
  close: line('<path d="m6.500 6.500 11 11m0-11-11 11"/>'),
  next: line('<path d="m9.500 5.500 6.500 6.500-6.500 6.500"/>'),
  mail: line('<path d="M3.500 6h17v12.500h-17Z"/><path d="m4 6.500 8 6.500 8-6.500"/>'),
};
/** Google's own mark, in its own colours, as its sign-in rules ask. */
export const GOOGLE = '<svg class="google" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z"/><path fill="#4285F4" d="M46.980 24.550c0-1.570-.15-3.090-.38-4.550H24v9.020h12.940c-.58 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z"/><path fill="#FBBC05" d="M10.530 28.590c-.48-1.450-.76-2.990-.76-4.590s.27-3.140.76-4.590l-7.980-6.190C.92 16.460 0 20.120 0 24c0 3.880.92 7.540 2.560 10.780l7.970-6.190z"/><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z"/></svg>';

const FLAME = "M12 1.500c3 3.400 4.200 5.300 4.200 7.300a4.200 4.200 0 0 1-8.400 0c0-2 1.200-3.900 4.200-7.300Z", STICK = "M8 14.500h8V26H8Z";
const TACHE = "M12 13.200c-1.800-2.400-5-2.600-7-.6-1.300 1.300-2.700 1.600-4 1.300 1 3 4.800 4.800 7.700 3.600 1.500-.6 2.700-1.600 3.300-2.800.6 1.200 1.800 2.200 3.300 2.800 2.900 1.200 6.700-.6 7.700-3.600-1.300.3-2.700 0-4-1.300-2-2-5.200-1.800-7 .6Z";
/** A day in the streak: a lit candle, a cold one, or Monty's moustache for a day he covered. */
export const candle = (state) => `<svg class="candle ${state}" viewBox="0 0 24 27" aria-hidden="true">${state === "covered" ? `<path class="tache" d="${TACHE}"/>` : `<path class="stick" d="${STICK}"/>${state === "solved" ? `<path class="flame" d="${FLAME}"/>` : '<path class="wick" d="M12 14.500v-4"/>'}`}</svg>`;

/** The mark that lands on a stamp when its case is solved. */
export const postmark = (points, words = points) => `<svg class="postmark" viewBox="0 0 120 84" role="img" aria-label="${points} points"><g fill="none" stroke="currentColor" stroke-width="3.500"><circle cx="42" cy="42" r="37"/><circle cx="42" cy="42" r="28" stroke-width="2"/><path d="M80 24c7-5 13 5 20 0s13 5 20 0M82 36c7-5 12 5 19 0s12 5 19 0M82 48c7-5 12 5 19 0s12 5 19 0M80 60c7-5 13 5 20 0s13 5 20 0"/></g><text x="42" y="50" text-anchor="middle" fill="currentColor"${words === points ? "" : ' class="date"'}>${words}</text></svg>`;

const picture = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
/** The picture a player sends: the place, the score, Monty. Nothing in it says who did it. */
export async function card({ id, title, number, points, line: under }) {
  const [place, monty] = await Promise.all([picture(`poster/${id}.webp`), picture("app/monty-cheer.webp"), document.fonts.load('80px "Modak"')]);
  const W = 1080, H = 1350, c = Object.assign(document.createElement("canvas"), { width: W, height: H }), g = c.getContext("2d");
  const display = (px) => `${px}px Modak, sans-serif`, plain = (px) => `800 ${px}px "Baloo 2", system-ui, sans-serif`;
  g.fillStyle = "#ffb01f"; g.fillRect(0, 0, W, H);
  const tall = 900, scale = Math.max(W / place.width, tall / (place.height * 0.72));
  g.save(); g.beginPath(); g.rect(0, 0, W, tall); g.clip(); g.drawImage(place, (W - place.width * scale) / 2, 0, place.width * scale, place.height * scale); g.restore();
  g.fillStyle = "#24122b"; g.fillRect(0, tall, W, 10);
  g.lineJoin = "round"; g.textBaseline = "alphabetic";
  let size = 118; const wrap = () => { g.font = display(size); const rows = [""]; for (const w of title.split(" ")) { const t = `${rows.at(-1)} ${w}`.trim(); if (g.measureText(t).width > W - 130) rows.push(w); else rows[rows.length - 1] = t; } return rows; };
  let rows = wrap(); while (rows.length > 2) { size -= 6; rows = wrap(); }
  rows.forEach((r, i) => { const y = 60 + size * 0.82 + i * size * 0.94; g.strokeStyle = "#24122b"; g.lineWidth = 22; g.strokeText(r, 60, y); g.fillStyle = "#fff3d4"; g.fillText(r, 60, y); });
  const mh = 640, mw = (monty.width * mh) / monty.height; g.drawImage(monty, W - mw - 40, H - mh - 30, mw, mh);
  g.fillStyle = "#24122b"; g.font = display(200); g.fillText(points, 58, 1108);
  g.font = plain(44); g.fillText("points", 66, 1168); g.font = plain(36); g.fillText(under, 66, 1226);
  g.font = plain(36); g.fillText(`Whodunit${number ? ` #${number}` : ""}`, 66, 1290);
  return new Promise((ok) => c.toBlob(ok, "image/png"));
}
