// The app's drawings: one set of line icons, the flame and moustache that count the days, and the picture a player shares.
const line = (d, cls = "") => `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const ICONS = {
  today: line('<path class="ray" pathLength="1" d="M12 4.800V2.300M7.200 5.600 5.600 3.600M16.800 5.600l1.600-2"/><path class="fill" d="M7 8.500h10l-2.300 4v7.200a1.800 1.800 0 0 1-1.800 1.800h-1.800a1.800 1.800 0 0 1-1.800-1.800v-7.200Z"/><path d="M12 15.200v1.600"/>', "i-torch"),
  cases: line('<path d="M3.500 17.200V6.800a2 2 0 0 1 2-2h3.700l2.200 2.400h6.600a2 2 0 0 1 2 2v.6"/><path class="fill lid" d="M3.700 17.900 6 11.200a1.800 1.800 0 0 1 1.700-1.200h11.500a1.500 1.500 0 0 1 1.400 2l-2 6a1.800 1.800 0 0 1-1.700 1.200H4.600a1 1 0 0 1-.9-1.300Z"/>', "i-folder"),
  you: line('<g class="hat"><path d="M3 12.500h18"/><path class="fill" d="M7 12.500 8 5.800c.2-1.200 1.500-1.600 2.500-1l1.500.9 1.500-.9c1-.6 2.300-.2 2.500 1l1 6.700Z"/></g><path d="M12 17.500c-1-1.400-2.700-1.500-3.800-.4-.6.6-1.300.8-2 .7.6 1.600 2.500 2.400 4 1.800.8-.3 1.400-.8 1.800-1.500.4.7 1 1.200 1.800 1.500 1.500.6 3.400-.2 4-1.800-.7.1-1.400-.1-2-.7-1.100-1.100-2.800-1-3.800.4Z"/>', "i-hat"),
  share: line('<path class="arrow" d="M12 15V3.500M7.800 7.500 12 3.300l4.200 4.200"/><path d="M8 11H6.500a1 1 0 0 0-1 1v7.500a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V12a1 1 0 0 0-1-1H16"/>', "i-share"),
  close: line('<path d="m6.500 6.500 11 11m0-11-11 11"/>'),
  next: line('<path d="m9.500 5.500 6.500 6.500-6.500 6.500"/>'),
  play: '<svg class="icon i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.500 5.700v12.600a1.200 1.200 0 0 0 1.800 1l10.300-6.300a1.200 1.200 0 0 0 0-2L9.300 4.700a1.200 1.200 0 0 0-1.800 1Z"/></svg>',
  lock: line('<path d="M6.500 10.500h11a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-7.500a1 1 0 0 1 1-1Z"/><path d="M8.300 10.500V8a3.700 3.700 0 0 1 7.400 0v2.500"/>'),
};
const step = (d) => `<svg class="step" viewBox="0 0 48 48" aria-hidden="true">${d.map((p) => `<path pathLength="1" d="${p}"/>`).join("")}</svg>`;
export const STEPS = {
  ask: step(["M8 11h24a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H19l-7 7v-7H8a3 3 0 0 1-3-3V14a3 3 0 0 1 3-3Z", "M13 18h14M13 23h9", "M40 19a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-1v5l-5-5h-8"]),
  search: step(["M20 7a13 13 0 1 1 0 26 13 13 0 0 1 0-26Z", "m29.500 29.500 12 12", "m20 13.500 2 4.300 4.700.6-3.500 3.200.9 4.600-4.100-2.300-4.100 2.300.9-4.600-3.500-3.200 4.700-.6Z"]),
  break: step(["M22 8H9a3 3 0 0 0-3 3v26a3 3 0 0 0 3 3h11l-3-9 6-6-4-7Z", "M28 8h11a3 3 0 0 1 3 3v26a3 3 0 0 1-3 3H26l-3-9 6-6-4-7Z", "M11 16h5M33 16h4M33 22h4"]),
  name: step(["M14 17a10 10 0 1 1 0 20 10 10 0 0 1 0-20Z", "M34 17a10 10 0 1 1 0 20 10 10 0 0 1 0-20Z", "M21.500 20.500c1-1.700 4-1.700 5 0M14 17v-5h6M34 17v-5h-6"]),
};
/** Google's own mark, in its own colours, as its sign-in rules ask. */
export const GOOGLE = '<svg class="google" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z"/><path fill="#4285F4" d="M46.980 24.550c0-1.570-.15-3.090-.38-4.550H24v9.020h12.940c-.58 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z"/><path fill="#FBBC05" d="M10.530 28.590c-.48-1.450-.76-2.990-.76-4.590s.27-3.140.76-4.590l-7.980-6.190C.92 16.460 0 20.120 0 24c0 3.880.92 7.540 2.560 10.780l7.970-6.190z"/><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z"/></svg>';

/** A day in the streak: a flame, or Monty's moustache for a day he covered. */
export const FLAME = '<svg class="flame" viewBox="0 0 16 20" aria-hidden="true"><path d="M8.600.8c.5 3.300 6.400 5.900 6.400 11.200A7 7 0 0 1 8 19.200 7 7 0 0 1 1 12c0-2.600 1.500-4.400 2.900-5.700.3 1.500 1 2.300 1.900 2.700C5.600 5.700 6.400 2.700 8.600.8Z"/></svg>';
export const TACHE = '<svg class="tache" viewBox="0 9 24 10" aria-hidden="true"><path d="M12 13.200c-1.800-2.400-5-2.600-7-.6-1.300 1.300-2.700 1.600-4 1.300 1 3 4.800 4.800 7.700 3.600 1.500-.6 2.700-1.600 3.300-2.800.6 1.200 1.800 2.200 3.300 2.800 2.900 1.200 6.700-.6 7.700-3.600-1.300.3-2.700 0-4-1.300-2-2-5.200-1.800-7 .6Z"/></svg>';

const picture = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
/** The picture a player sends: the place with its lights on, the score, Monty. Nothing in it says who did it. */
export async function card({ id, title, number, points, line: under }) {
  const [place, monty] = await Promise.all([picture(`poster/${id}.webp`), picture("app/monty-cheer.webp"), document.fonts.load('800 80px "Gabarito"')]);
  const W = 1080, H = 1350, tall = 740, c = Object.assign(document.createElement("canvas"), { width: W, height: H }), g = c.getContext("2d");
  const type = (px, weight = 800) => `${weight} ${px}px Gabarito, system-ui, sans-serif`;
  g.fillStyle = "#ffc233"; g.fillRect(0, 0, W, H);
  const part = place.height * 0.66, scale = Math.max(W / place.width, tall / part), pw = W / scale;
  g.drawImage(place, (place.width - pw) * 0.3, place.height * 0.1, pw, tall / scale, 0, 0, W, tall);
  g.fillStyle = "#1c1226"; g.textBaseline = "alphabetic";
  let size = 88; const wrap = () => { g.font = type(size); const rows = [""]; for (const w of title.split(" ")) { const t = `${rows.at(-1)} ${w}`.trim(); if (g.measureText(t).width > 640) rows.push(w); else rows[rows.length - 1] = t; } return rows; };
  let rows = wrap(); while (rows.length > 2) { size -= 5; rows = wrap(); }
  rows.forEach((r, i) => g.fillText(r, 64, tall + 60 + size * 0.75 + i * size));
  const mh = 720, mw = (monty.width * mh) / monty.height; g.drawImage(monty, W - mw - 36, H - mh + 60, mw, mh);
  g.font = type(190); g.fillText(points, 56, 1150);
  g.font = type(40, 700); g.fillText(`points in ${under}`, 64, 1208); g.fillText(`Whodunit${number ? ` #${number}` : ""}`, 64, 1290);
  return new Promise((ok) => c.toBlob(ok, "image/png"));
}
