/* The F Files: the faces. Loaded right after stage.js; adds rigs, the cat victim and the marks to STAGE.
   Cats use species "cat" (kit/rig_cat.js): skin = fur base, cat = { patch, spots, eye, ... }. Humans use the usual rig options. */
Object.assign(STAGE, {
  marks: { "white fur": { color: 0xffffff, kind: "dust" }, iodine: { color: 0xb5551c, kind: "stain" } },
  rigs: {
    feba: {
      skin: 0xc98a62, bg: 0xf5a9a0, outfit: 0xf8f6f0, scrubs: 0x3fb3a6, coat: "lab", hair: { style: "long", color: 0x1e1412 },
      features: ["blush", "lashes"], acc: ["stethoscope"], browH: 5, hands: { cuff: 0xf8f6f0 },
      tweak: { calm: { brow: 0.0, browY: -1, curve: 10, lid: -14 }, smug: { curve: 12 } },
    },
    juan: {
      skin: 0xdcae86, bg: 0x8ab6e6, outfit: 0x56734d, inner: 0xf4ead4, coat: "jacket", hair: { style: "short", color: 0x3a2820 },
      features: ["stubble"], acc: ["furhair"], hands: { cuff: 0x56734d },
      tweak: { calm: { brow: 0.0, browY: -1, curve: 9, lid: -13 } },
    },
    bob: {
      species: "cat", skin: 0xf6efe2, bg: 0xc8b4e6, round: 1.12, hands: {},
      cat: { patch: 0xf0903a, patchSide: -1, eye: 0xd9a63a, muzzle: 0xffffff, brow: 0xd98a46, nose: 0xf4a0ae, fluff: 1, collar: 0x8f2a4a, earH: 0.95, spots: [[-48, 24, 4.2, 3.4], [-30, 52, 3, 3], [52, -14, 3.4, 3]], bodySpots: [[88, 160, 5, 4]] },
      tweak: { calm: { brow: 0.1, browY: 4, lid: 0, lidT: 0.05, curve: 6, px: 3, tilt: 0.04 }, guarded: { lid: 1 }, smug: { lid: 0 } },
    },
    frankie: {
      species: "cat", skin: 0xea8426, bg: 0x58c2b6, round: 1.2, hands: {},
      cat: { eye: 0xb7d63a, muzzle: 0xf9dcb4, brow: 0xa84a12, nose: 0xe9707e, stripes: 0xb4520f, fluff: 1.5, tornEar: 1, scarEye: -1, headK: 1.05, bodyK: 1.15, earH: 1.05, bodyPatch: 0xd9701c },
      tweak: { calm: { brow: 0.12, browY: 1, lid: -7, lidT: -0.1, curve: 11, skew: -5, tilt: -0.07, px: 4 } },
    },
  },
  victim: {
    rig: {
      species: "cat", skin: 0xf6efe2, bg: 0xf3b27a, round: 0.96,
      cat: { patch: 0xf0903a, patchSide: 1, eye: 0x86c1d6, roundEye: true, eyeK: 1.3, headK: 0.88, muzzle: 0xffffff, brow: 0xd98a46, nose: 0xf4a0ae, cone: 0xd5eef6, earH: 1.05, spots: [[40, 22, 3.6, 3], [-34, 50, 3, 3]], bodySpots: [[-92, 170, 5, 4]] },
      tweak: { calm: { brow: 0.38, browY: 3, lid: -8, curve: -7, px: 5, tilt: 0.07 } },
    },
  },
});
