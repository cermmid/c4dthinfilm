// DRESIARZ — "Seba z Bloków". Fast walk, quick pokes, lunging special.
// Boxes: origin at feet center, x toward facing, y up.
export default {
  id: 'dresiarz',
  name: 'SEBA',
  title: 'DRESIARZ',
  hp: 100,
  walkSpeed: 2.3,
  jumpVy: 8.6,

  pushbox: {
    stand: { w: 20, h: 44 },
    crouch: { w: 22, h: 30 },
    air: { w: 18, h: 36 },
    down: { w: 30, h: 12 },
  },

  // Visual identity, consumed by gfx/sprites.js.
  style: {
    cap: true,
    stripes: true,
    hairLong: false,
  },
  palette: {
    skin: '#e8b48c',
    hair: '#3a2a1a',
    top: '#1b4fa0',
    topAccent: '#ffffff',
    pants: '#1b4fa0',
    pantsAccent: '#ffffff',
    shoes: '#f0f0f0',
    extra: '#c8a020', // łańcuszek
  },
  altPalette: {
    skin: '#e8b48c',
    hair: '#3a2a1a',
    top: '#207040',
    topAccent: '#f0e040',
    pants: '#207040',
    pantsAccent: '#f0e040',
    shoes: '#202020',
    extra: '#c0c0c0',
  },

  moves: {
    LP: {
      startup: 3, active: 3, recovery: 6,
      damage: 5, hitstun: 13, blockstun: 9,
      pushbackHit: 2.6, pushbackBlock: 2.0, guard: 'mid',
      hitbox: { x: 10, y: 30, w: 17, h: 8 }, anim: 'lp',
    },
    HP: {
      startup: 7, active: 4, recovery: 13,
      damage: 11, hitstun: 18, blockstun: 12,
      pushbackHit: 3.6, pushbackBlock: 2.6, guard: 'mid',
      hitbox: { x: 11, y: 28, w: 21, h: 11 }, anim: 'hp',
    },
    LK: {
      startup: 5, active: 3, recovery: 8,
      damage: 6, hitstun: 14, blockstun: 10,
      pushbackHit: 2.8, pushbackBlock: 2.2, guard: 'mid',
      hitbox: { x: 11, y: 14, w: 19, h: 9 }, anim: 'lk',
    },
    HK: {
      startup: 9, active: 4, recovery: 15,
      damage: 13, hitstun: 20, blockstun: 13, knockdown: true,
      pushbackHit: 4.2, pushbackBlock: 3.0, guard: 'mid',
      hitbox: { x: 12, y: 30, w: 22, h: 12 }, anim: 'hk',
    },
    JK: {
      startup: 5, active: 8, recovery: 99,
      damage: 9, hitstun: 16, blockstun: 11, guard: 'overhead',
      pushbackHit: 2.4, pushbackBlock: 2.0,
      hitbox: { x: 4, y: 8, w: 18, h: 12 }, anim: 'jk',
    },
    // "Z BARA!" — lunging shoulder rush. QCF+P or HP+HK.
    SP: {
      special: true, motion: ['D', 'F'], button: 'P', lunge: 4.2,
      startup: 8, active: 7, recovery: 16,
      damage: 15, hitstun: 22, blockstun: 14, knockdown: true,
      pushbackHit: 4.6, pushbackBlock: 3.4, guard: 'mid',
      hitbox: { x: 6, y: 22, w: 22, h: 18 }, anim: 'sp',
      shout: 'Z BARA!',
    },
  },
};
