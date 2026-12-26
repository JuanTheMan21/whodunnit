/* Exhibit art for the cat case, cut paper: a licked-clean vada pav wrapper with orange hairs, a sandal stuck in tar, an open suitcase with a Bob-shaped dent,
   Juan's jacket with a laser pointer in the pocket, clinic notes and a collar with its cone. */
(function () {
  const { R, E, G, line, shade, tint } = F.pp, K = () => F.pal;
  const CREAM = 0xf1e8d2, ORANGE = 0xe8873a, TAR = 0x14141c;
  /* a rounded rectangle as polygon points */
  const rr = (w, h, r) => { const p = []; [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 1], [-w / 2 + r, -h / 2 + r, 2], [w / 2 - r, -h / 2 + r, 3]].forEach(([x, y, q]) => { for (let i = 0; i <= 4; i++) { const a = (q + i / 4) * Math.PI / 2; p.push(x + Math.cos(a) * r, y + Math.sin(a) * r); } }); return p; };

  F.props.wrapper = () => {
    const c = new PIXI.Container(), W = 0xf3e6c4;
    G(c, [-78, -30, -40, -44, 4, -34, 52, -46, 84, -18, 76, 6, 86, 30, 38, 44, -4, 32, -48, 46, -84, 22, -70, -4], W, 0, 0, { jitter: 1.8, sub: 2, shadow: 1.1 }); /* a crumpled paper wrapper */
    G(c, [-78, -30, -40, -44, -20, -4, -70, -4], shade(W, 0.08), 0, 0, { jitter: 1.2, shadow: 0, edge: 0 }); G(c, [4, -34, 52, -46, 40, 0, -2, 4], tint(W, 0.4), 0, 0, { jitter: 1.2, shadow: 0, edge: 0, alpha: 0.7 }); G(c, [-4, 32, 38, 44, 76, 6, 40, 4], shade(W, 0.1), 0, 0, { jitter: 1.2, shadow: 0, edge: 0 });
    [[-50, -10, 70, 6], [-10, 30, 40, -14], [30, -30, 70, 16]].forEach(([x1, y1, x2, y2]) => line(c, 2, shade(W, 0.4), [x1, y1, x2, y2], 0.45)); /* creases */
    [[-30, 18, 20, 9], [30, 10, 14, 8], [-6, -34, 12, 6]].forEach(([x, y, rx, ry]) => E(c, rx, ry, 0xe8c04a, x, y, { shadow: 0, edge: 0, alpha: 0.35 })); /* grease, and nothing else: licked clean */
    [[-56, 6], [20, -22], [46, 22], [-18, 8], [62, -6], [-40, -26]].forEach(([x, y], i) => { G(c, [0, 0, 14, -3, 8, 5], ORANGE, x, y, { jitter: 0.5, shadow: 0, edge: 0 }).rotation = i * 1.1; G(c, [0, 0, 10, 4, 3, 9], 0xf2a35a, x + 3, y + 2, { jitter: 0.5, shadow: 0, edge: 0 }).rotation = i * 0.7; }); /* orange hairs */
    R(c, 120, 18, K().red, -2, -16, { jitter: 0.8, shadow: 0, edge: 0 }).rotation = -0.12; [-40, -14, 6, 30].forEach((x, i) => R(c, 14 + (i % 2) * 8, 6, K().paper, x, -16 - x * 0.12, { shadow: 0, edge: 0 })); /* the printed name, as bars */
    return c;
  };
  F.props.sandal = () => {
    const c = new PIXI.Container(), s = new PIXI.Container(); s.rotation = -0.18; c.addChild(s);
    G(s, [-64, 4, -50, -22, 20, -26, 62, -14, 70, 4, 56, 24, -30, 28, -58, 22], TAR, 4, 6, { jitter: 1.6, sub: 2, shadow: 0.6 }); /* the tar it is stuck in */
    G(s, [-60, 2, -48, -20, 18, -24, 58, -12, 64, 4, 52, 22, -28, 26, -54, 20], 0xd9a066, 0, 0, { jitter: 1, sub: 2, shadow: 1 });
    G(s, [-50, 2, -40, -14, 16, -17, 50, -8, 54, 4, 44, 16, -26, 19, -46, 14], 0xc08550, 0, 0, { jitter: 0.8, sub: 1, shadow: 0, edge: 0.5 });
    R(s, 14, 44, K().red, 26, -1, { jitter: 0.8, shadow: 0.7 }).rotation = 0.5; R(s, 14, 44, K().red, 26, -1, { jitter: 0.8, shadow: 0.7 }).rotation = -0.5;
    R(s, 40, 10, K().red, -22, -2, { jitter: 0.6, shadow: 0.6 }); E(s, 5, 5, K().lamp, -22, -2, { shadow: 0, edge: 0 }); E(s, 5, 5, shade(0xd9a066, 0.4), 52, 0, { shadow: 0, edge: 0 });
    G(s, F.ngon(18, 8, 10, 0.2), TAR, -46, 20, { jitter: 0.6, shadow: 0.3 }); G(s, F.ngon(10, 6, 8, 0.2), TAR, 40, -14, { jitter: 0.6, shadow: 0.3 });
    return c;
  };
  F.props.suitcase = () => {
    const c = new PIXI.Container(), SH = 0x2f9e9a, CL = [0xff8fa3, 0xffd166, 0x8fe3ff, 0xf6eedb];
    R(c, 190, 104, shade(SH, 0.15), 0, -66, { jitter: 1.4, sub: 2, shadow: 1.2 }); R(c, 166, 82, 0x6b3a5a, 0, -62, { jitter: 1, sub: 2, shadow: 0, edge: 0.5 });
    [-40, 0, 40].forEach((x) => line(c, 3, SH, [x, -112, x, -112 + 8], 0.5)); R(c, 40, 8, 0xe8c04a, 0, -17, { shadow: 0.5 });
    R(c, 214, 70, SH, 0, 22, { jitter: 1.4, sub: 2, shadow: 1.3 });
    CL.forEach((col, i) => G(c, [-96 + i * 50, 16, -78 + i * 50, -6, -40 + i * 50, 0, -36 + i * 50, 16], col, 0, 0, { jitter: 1.6, sub: 1, shadow: 0.5 }));
    E(c, 78, 20, 0xf3b8c4, 0, 4, { shadow: 0.4, edge: 0 }); /* the dent, a warm cat-shaped hollow: body, head and two ears */
    E(c, 46, 15, shade(0xf3b8c4, 0.2), 6, 6, { shadow: 0, edge: 0 }); E(c, 17, 13, shade(0xf3b8c4, 0.2), -42, 0, { shadow: 0, edge: 0 }); [-1, 1].forEach((s) => G(c, [0, 0, 8, -12, 12, 2], shade(0xf3b8c4, 0.2), -44 + s * 9, -8, { shadow: 0, edge: 0, jitter: 0.4 }));
    [[-60, -2], [-20, 14], [30, -4], [62, 8], [-76, 10], [14, 2], [50, 14], [-34, -6]].forEach(([x, y], i) => G(c, [0, 0, 11, -4, 6, 6], 0xffffff, x, y, { jitter: 0.5, shadow: 0.2, edge: 0 }).rotation = i * 0.9); /* white fur */
    [-1, 1].forEach((s) => { R(c, 22, 12, 0xe8c04a, s * 70, 58, { shadow: 0.5 }); R(c, 14, 8, 0x1b1f3a, s * 70, 60, { shadow: 0, edge: 0 }); });
    line(c, 3, K().ink, [96, -10, 118, 24], 0.8); const tag = F.polyP([-16, -22, 16, -22, 16, 22, -16, 22], K().paper, { jitter: 0.6, shadow: 0.7 }); tag.position.set(122, 40); tag.rotation = 0.2; c.addChild(tag);
    [-6, 0, 6].forEach((y) => R(tag, 18, 3, K().ink, 0, y, { shadow: 0, edge: 0, alpha: 0.7 })); /* the luggage tag lines */
    return c;
  };
  F.props.jacket = () => {
    const c = new PIXI.Container(), J = 0x3f6fa8, J2 = shade(J, 0.25), GR = 0x4fae5a;
    line(c, 12, 0x15182e, [-100, -86, 100, -86]); line(c, 5, 0xb1b6e8, [-100, -91, 100, -91], 0.7); /* the stair railing it hangs on */
    [-1, 1].forEach((s) => G(c, [s * 30, -86, s * 74, -78, s * 82, 40, s * 96, 98, s * 70, 104, s * 52, 40, s * 30, 20], J2, 0, 0, { jitter: 1.4, sub: 2, shadow: 1 })); /* sleeves */
    G(c, [-52, -92, -20, -84, 0, -70, 20, -84, 52, -92, 56, 96, -56, 96], J, 0, 0, { jitter: 1.6, sub: 3, shadow: 1.3 }); /* the body, over the rail */
    G(c, [-20, -84, 0, -70, 20, -84, 12, -40, 0, -10, -12, -40], shade(J, 0.35), 0, 0, { jitter: 0.8, shadow: 0, edge: 0.5 }); line(c, 3, shade(J, 0.5), [0, -10, 0, 94], 0.6);
    [-1, 1].forEach((s) => { R(c, 34, 36, J2, s * 32, 54, { jitter: 1, sub: 1, shadow: 0.8 }); R(c, 34, 6, shade(J, 0.4), s * 32, 38, { shadow: 0, edge: 0 }); });
    const lp = new PIXI.Container(); lp.position.set(-32, 30); lp.rotation = -1.2; c.addChild(lp); /* a laser pointer poking out of the left pocket, still on */
    R(lp, 46, 10, 0x2a2f4a, 0, 0, { jitter: 0.5, shadow: 0.6 }); R(lp, 5, 12, GR, -8, 0, { shadow: 0, edge: 0 }); R(lp, 4, 11, K().red, 24, 0, { shadow: 0, edge: 0 });
    line(lp, 3, K().red, [27, 0, 70, 0], 0.65); E(lp, 5, 5, K().red, 74, 0, { shadow: 0, edge: 0 });
    const rc = new PIXI.Container(); rc.position.set(34, 34); rc.rotation = 0.14; c.addChild(rc); R(rc, 36, 36, 0xf3d65a, 0, 0, { jitter: 0.6, shadow: 0.7 }); [-8, 0, 8].forEach((y) => line(rc, 2, K().ink, [-11, y, 11, y], 0.5)); /* the sticky note */
    return c;
  };
  F.props.clinicnotes = () => {
    const c = new PIXI.Container(), I = K().ink;
    R(c, 108, 138, 0x8a5a2b, 0, 0, { jitter: 1.2, sub: 2, shadow: 1.2 }); R(c, 90, 116, K().paper, 0, 6, { shadow: 0, jitter: 0.6 }); R(c, 40, 14, 0x9aa7a3, 0, -64, { shadow: 0.6 });
    R(c, 90, 20, 0xd9f0e6, 0, -40, { shadow: 0, edge: 0 }); R(c, 14, 4, K().red, -30, -40, { shadow: 0, edge: 0 }); R(c, 4, 14, K().red, -30, -40, { shadow: 0, edge: 0 });
    [-6, 6, 18, 30].forEach((x) => R(c, 8, 5, K().ink, x, -40, { shadow: 0, edge: 0, alpha: 0.7 })); /* the letterhead, as bars */
    [-18, -4, 10, 24].forEach((y, i) => line(c, 3, I, [-34, y, 36 - (i % 2) * 18, y], 0.5));
    E(c, 13, 10, 0xd9822b, 22, 40, { shadow: 0, edge: 0, alpha: 0.65 }); E(c, 6, 5, 0xd9822b, 30, 30, { shadow: 0, edge: 0, alpha: 0.6 }); /* the iodine */
    E(c, 9, 7, I, -24, 40, { shadow: 0, edge: 0, alpha: 0.7 }); [[-34, 31], [-28, 29], [-20, 29], [-14, 31]].forEach(([x, y]) => E(c, 2.6, 3.4, I, x, y, { shadow: 0, edge: 0, alpha: 0.7 })); /* a paw print */
    [[0, 1], [1, 2], [2, 1]].forEach(([a, b], i) => line(c, 2, K().red, [38 + i * 3, -20 + a * 14, 42 + i * 3, -14 + b * 14], 0.6));
    return c;
  };
  F.props.collar = () => {
    const c = new PIXI.Container(), cone = new PIXI.Container(); cone.rotation = -0.12; c.addChild(cone);
    E(c, 70, 12, 0x15191c, 0, 68, { shadow: 0.4, edge: 0, alpha: 0.3 });
    G(cone, [-30, -46, 30, -46, 74, 52, -74, 52], 0xefe6d0, 0, 0, { jitter: 1.2, sub: 2, shadow: 1.2 }); G(cone, [-18, -46, 18, -46, 22, 52, -22, 52], 0xe0d4b8, 0, 0, { jitter: 1, shadow: 0, edge: 0, alpha: 0.6 });
    E(cone, 74, 12, 0xd9ccaa, 0, 52, { shadow: 0.5 }); E(cone, 60, 7, 0x7a6a50, 0, 52, { shadow: 0, edge: 0 }); E(cone, 30, 8, 0xd9ccaa, 0, -46, { shadow: 0.5 }); E(cone, 22, 4, 0x7a6a50, 0, -46, { shadow: 0, edge: 0 });
    R(cone, 70, 10, K().red, 0, -34, { jitter: 0.6, shadow: 0.5 }); E(cone, 11, 11, K().lamp, 20, -20, { shadow: 0.6 }); E(cone, 4, 4, shade(K().lamp, 0.4), 20, -20, { shadow: 0, edge: 0 }); /* the tag */
    [[-50, 66], [-36, 72], [46, 70]].forEach(([x, y], i) => G(c, F.ngon(8 - i, 4, 8, 0.2), TAR, x, y, { jitter: 0.4, shadow: 0.2 })); /* tar from his toes */
    [[-1, 0], [0, 6], [1, -2]].forEach(([k, d], i) => G(c, [0, 0, 20, -8, 30, 4, 18, 14, 4, 12], 0xffffff, 76 + k * 8, -20 + d + i * 14, { jitter: 0.8, shadow: 0.6 })); /* the torn-out tuft */
    return c;
  };
})();
