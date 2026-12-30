// The part of a thing that would leave a mark, drawn plainly, so a wound and a weapon can be held side by side on the board.
// One drawing serves both: in the weapon's colours, or pressed into skin. A word may name a shape; only these exist.
const S = {
  round: '<circle cx="32" cy="32" r="19"/>',
  disc: '<circle cx="32" cy="32" r="27"/>',
  ring: '<path fill-rule="evenodd" d="M32 6a26 26 0 1 0 0 52 26 26 0 1 0 0-52zm0 9a17 17 0 1 1 0 34 17 17 0 1 1 0-34z"/>',
  square: '<path d="M14 14h36v36H14z"/>',
  jaw: '<path d="M20 8v24a12 12 0 0 0 24 0V8h10v24a22 22 0 0 1-44 0V8z"/>',
  oval: '<ellipse cx="32" cy="32" rx="27" ry="13"/>',
  line: '<path d="M5 29h54v7H5z"/>',
  bar: '<rect x="4" y="22" width="56" height="20" rx="10"/>',
  flower: '<circle cx="32" cy="15" r="10"/><circle cx="48" cy="27" r="10"/><circle cx="42" cy="46" r="10"/><circle cx="22" cy="46" r="10"/><circle cx="16" cy="27" r="10"/><circle cx="32" cy="32" r="9"/>',
  stripes: '<path d="M10 8h7v48h-7zM23 8h7v48h-7zM36 8h7v48h-7zM49 8h7v48h-7z"/>',
  dots: '<circle cx="13" cy="32" r="6.5"/><circle cx="32" cy="32" r="6.5"/><circle cx="51" cy="32" r="6.5"/>',
  point: '<path d="M32 23l9 9-9 9-9-9z"/>',
  jagged: '<path d="M12 22l12-9 7 6 13-7 10 15-6 8 5 12-17 7-8-6-11 5-8-14 6-7z"/>',
  cross: '<path d="M24 8h16v16h16v16H40v16H24V40H8V24h16z"/>',
  keys: '<path d="M6 20h10v10H6zM21 20h10v10H21zM36 20h10v10H36zM51 20h9v10h-9zM12 35h10v10H12zM27 35h10v10H27zM42 35h10v10H42z"/>',
  // the first case made this way has a plain blade and a flat box
  blade: '<path d="M5 26h36c12 0 18 3 18 6s-6 6-18 6H5z"/>',
  flat: '<path d="M8 13h48v38H8z"/>',
};
const svg = (d) => `<svg viewBox="0 0 64 64" aria-hidden="true">${d}</svg>`;
export const partDrawing = (shape) => svg(`<g fill="#ffb01f">${S[shape] ?? ""}</g>`);
export const woundDrawing = (shape) => svg(`<path d="M0 0h64v64H0z" fill="#f2b98c" stroke="none"/><g fill="#8f3a20">${S[shape] ?? ""}</g>`);
export const DRAWN_SHAPES = Object.keys(S);
