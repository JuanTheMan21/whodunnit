/* Question-card icons, cut paper in ink: one small drawing per CASE.CARDS[i].icon id ("pin", "pair", "hand").
   F.cardIcon(id, size) returns a container centred on (0,0), about size x size. Unknown ids return null (the card then has no icon). */
(function () {
  const I = () => F.pal.ink, o = { jitter: 0.6, sub: 1, shadow: 0.5 };
  const poly = (c, pts, k) => c.addChild(F.polyP(pts.map((v) => v * k), I(), o));
  const make = {
    /* a map pin: a teardrop with a paper hole */
    pin: (c, k) => {
      poly(c, [0, 42, -22, 4, -24, -16, -14, -34, 0, -40, 14, -34, 24, -16, 22, 4], k);
      c.addChild(Object.assign(F.ellP(8 * k, 8 * k, F.pal.paper, { shadow: 0, edge: 0, n: 14 }), { y: -22 * k }));
    },
    /* two heads and shoulders */
    pair: (c, k) => {
      [-18, 18].forEach((x) => {
        c.addChild(Object.assign(F.ellP(11 * k, 11 * k, I(), { shadow: 0.5, n: 16 }), { x: x * k, y: -16 * k }));
        poly(c, [x - 17, 36, x - 14, 8, x - 6, 3, x + 6, 3, x + 14, 8, x + 17, 36], k);
      });
    },
    /* an open palm: palm, four fingers and a thumb */
    hand: (c, k) => {
      poly(c, [-20, 36, -24, 6, 24, 6, 22, 36, 8, 46, -8, 46], k);
      [[-18, -34], [-6, -44], [7, -42], [19, -30]].forEach(([x, top]) => poly(c, [x - 6, 10, x - 5, top, x + 5, top - 1, x + 6, 10], k));
      poly(c, [-22, 22, -42, 4, -36, -4, -16, 8], k);
    },
  };
  F.cardIcon = (id, size) => {
    if (!make[id]) return null;
    const c = new PIXI.Container(); make[id](c, size / 100); return c;
  };
})();
