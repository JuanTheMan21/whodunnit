/* Shared helpers and cut-paper art, reused from the v4 prototype (halcyon.html). Globals, no modules. */
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const REDUCED_Q = matchMedia("(prefers-reduced-motion: reduce)");
const motion = () => !REDUCED_Q.matches;
const gfx = () => !!window.gsap && motion();

const HEAD = '<ellipse cx="60" cy="54" rx="23" ry="27" fill="var(--ink)"/><rect x="51" y="74" width="18" height="22" fill="var(--ink)"/><path d="M6 140 C6 106 32 92 60 92 C88 92 114 106 114 140Z" fill="var(--ink)"/>';
const ART = {
  dex: HEAD + '<path d="M36 50 C35 28 49 21 61 21 C74 21 85 29 84 50 C78 40 70 36 60 36 C50 36 42 40 36 50Z" fill="var(--ink)"/>'
    + '<rect x="35" y="37" width="50" height="6" fill="var(--paper)"/><circle cx="60" cy="40" r="6" fill="var(--paper)"/><circle cx="60" cy="40" r="2.4" fill="var(--ink)"/>'
    + '<rect x="72" y="108" width="18" height="16" fill="var(--paper)"/><g stroke="var(--ink)" stroke-width="2.4"><path d="M76 108 L76 102 M82 108 L82 100 M87 108 L87 103"/></g><path d="M40 96 L60 106 L80 96" fill="none" stroke="var(--paper)" stroke-width="3"/>',
  nadia: HEAD + '<path d="M33 62 C28 28 46 18 61 18 C77 18 91 28 87 62 L80 62 C80 44 72 36 60 36 C48 36 41 44 41 62Z" fill="var(--ink)"/><circle cx="60" cy="14" r="11" fill="var(--ink)"/>'
    + '<g fill="var(--paper)"><ellipse cx="72" cy="9" rx="4.4" ry="9" transform="rotate(48 72 9)"/><ellipse cx="50" cy="9" rx="4.4" ry="9" transform="rotate(-48 50 9)"/></g>'
    + '<path d="M44 96 L50 140 M76 96 L70 140" stroke="var(--paper)" stroke-width="4"/><rect x="48" y="112" width="24" height="16" fill="var(--paper)"/><circle cx="60" cy="120" r="3" fill="var(--ink)"/>',
  june: HEAD + '<path d="M31 70 C27 30 44 19 60 19 C76 19 93 30 89 70 L81 70 L81 52 C73 44 47 44 39 52 L39 70Z" fill="var(--ink)"/>'
    + '<path d="M55 100 L65 100 L65 107 L72 107 L72 117 L65 117 L65 124 L55 124 L55 117 L48 117 L48 107 L55 107Z" fill="var(--paper)"/>'
    + '<path d="M38 94 L60 108 L82 94" fill="none" stroke="var(--paper)" stroke-width="3"/><rect x="82" y="60" width="9" height="30" fill="var(--paper)"/>',
  rafe: HEAD + '<path d="M36 46 L38 30 L47 34 L52 22 L61 30 L68 21 L74 31 L83 28 L84 46 C77 38 69 35 60 35 C51 35 43 38 36 46Z" fill="var(--ink)"/>'
    + '<path d="M35 52 C33 22 87 22 85 52" fill="none" stroke="var(--paper)" stroke-width="4"/><rect x="28" y="46" width="9" height="18" fill="var(--paper)"/><rect x="83" y="46" width="9" height="18" fill="var(--paper)"/>'
    + '<path d="M90 62 C92 72 82 80 70 80" fill="none" stroke="var(--paper)" stroke-width="3"/><circle cx="68" cy="80" r="4" fill="var(--paper)"/>'
    + '<rect x="14" y="100" width="26" height="6" fill="var(--paper)"/><rect x="80" y="100" width="26" height="6" fill="var(--paper)"/>'
};
const CRACKS = '<path d="M52 -2 L46 16 L56 24 L44 40 L50 48"/><path d="M102 34 L82 40 L86 52 L68 58 L72 66"/><path d="M-2 72 L18 66 L16 80 L36 82 L40 92"/>';
const disc = (id, cracks = 0) => `<span class="disc" style="background:var(--s-${id})"><svg viewBox="0 0 120 140" aria-hidden="true">${ART[id]}</svg><svg class="cracks" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${CRACKS.replace(/<path/g, (m) => (cracks-- > 0 ? '<path class="on"' : m))}</svg></span>`;

const S64 = (b) => `<svg viewBox="0 0 64 64" aria-hidden="true">${b}</svg>`;
const ICON = {
  DOCK: S64('<rect x="8" y="6" width="48" height="52" fill="var(--ink)"/><circle cx="32" cy="26" r="12" fill="var(--paper)"/><path d="M27 26 L27 20 M32 26 L32 17 M37 26 L37 20" stroke="var(--ink)" stroke-width="3"/><rect x="18" y="44" width="28" height="8" fill="var(--paper)"/>'),
  LOCKER: S64('<rect x="12" y="4" width="40" height="56" fill="var(--ink)"/><path d="M32 4 L32 60" stroke="var(--paper)" stroke-width="2.4"/><rect x="36" y="28" width="8" height="12" fill="var(--paper)"/><path d="M17 12 L27 12 M17 17 L27 17" stroke="var(--paper)" stroke-width="2.4"/>'),
  DESK: S64('<rect x="8" y="10" width="48" height="30" fill="var(--ink)"/><rect x="13" y="15" width="38" height="20" fill="var(--paper)"/><path d="M18 22 L40 22 M18 28 L32 28" stroke="var(--ink)" stroke-width="3"/><rect x="26" y="40" width="12" height="8" fill="var(--ink)"/><rect x="14" y="48" width="36" height="6" fill="var(--ink)"/>'),
  METER: S64('<rect x="14" y="6" width="36" height="46" fill="var(--ink)"/><rect x="19" y="11" width="26" height="12" fill="var(--paper)"/><circle cx="32" cy="36" r="9" fill="var(--paper)"/><path d="M32 36 L37 31" stroke="var(--ink)" stroke-width="3"/><path d="M22 52 L18 62 M42 52 L46 62" stroke="var(--ink)" stroke-width="3"/>'),
  SCAN: S64('<rect x="5" y="9" width="54" height="46" fill="var(--ink)"/><circle cx="32" cy="32" r="15" fill="none" stroke="var(--paper)" stroke-width="3"/><path d="M40 20 L35 29 L41 33 L34 44" fill="none" stroke="var(--lamp)" stroke-width="3"/>'),
  COLLAR: S64('<path d="M22 6 L32 18 L42 6 L58 16 L50 58 L14 58 L6 16Z" fill="var(--ink)"/><g fill="var(--paper)"><rect x="24" y="34" width="16" height="14"/><rect x="24" y="24" width="3" height="10"/><rect x="29" y="22" width="3" height="12"/><rect x="34" y="24" width="3" height="10"/><rect x="39" y="28" width="3" height="8"/></g>')
};
const S24 = (b) => `<svg viewBox="0 0 24 24" aria-hidden="true">${b}</svg>`;
const UI = {
  pin: S24('<path fill-rule="evenodd" d="M12 22 C7 15 5 12 5 9 C5 5 8 2 12 2 C16 2 19 5 19 9 C19 12 17 15 12 22Z M12 6 a3 3 0 1 0 0.01 0Z" fill="currentColor"/>'),
  pair: S24('<g fill="currentColor"><circle cx="8" cy="8" r="4"/><path d="M1 21 C1 15 4 13 8 13 C12 13 15 15 15 21Z"/><circle cx="17" cy="9" r="3.4" opacity=".6"/><path d="M12 21 C12 16 14 14.500 17 14.500 C20 14.500 23 16 23 21Z" opacity=".6"/></g>'),
  torch: S24('<path d="M5 3 L19 3 L16 9 L8 9Z M9 10 L15 10 L15 22 L9 22Z" fill="currentColor"/>'),
  x: S24('<path d="M3 6 L6 3 L12 9 L18 3 L21 6 L15 12 L21 18 L18 21 L12 15 L6 21 L3 18 L9 12Z" fill="currentColor"/>'),
  spk: S24('<path d="M3 9 L8 9 L14 4 L14 20 L8 15 L3 15Z" fill="currentColor"/><path d="M17 8 C19.500 10.500 19.500 13.500 17 16 M19.500 5.500 C24 9.500 24 14.500 19.500 18.500" fill="none" stroke="currentColor" stroke-width="2"/>'),
  mute: S24('<path d="M3 9 L8 9 L14 4 L14 20 L8 15 L3 15Z" fill="currentColor"/><path d="M17 9 L23 15 M23 9 L17 15" stroke="currentColor" stroke-width="2.400"/>')
};
const sndBtn = () => `<button class="ibtn snd" type="button" data-act="sound" data-keep data-fid="snd" aria-pressed="${Voice.enabled}" aria-label="Sound and voice">${Voice.enabled ? UI.spk : UI.mute}</button>`;
document.addEventListener("voice", () => document.querySelectorAll(".snd").forEach((b) => { b.setAttribute("aria-pressed", Voice.enabled); b.innerHTML = Voice.enabled ? UI.spk : UI.mute; }));
