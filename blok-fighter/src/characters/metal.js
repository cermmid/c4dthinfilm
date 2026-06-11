// METAL — "Irek Pogrzeb". Slower, longer reach, hits like a truck.
export default {
  id: 'metal',
  name: 'IREK',
  title: 'METAL',
  hp: 105,
  walkSpeed: 1.7,
  jumpVy: 8.2,

  pushbox: {
    stand: { w: 22, h: 45 },
    crouch: { w: 24, h: 31 },
    air: { w: 20, h: 37 },
    down: { w: 32, h: 12 },
  },

  style: {
    cap: false,
    stripes: false,
    hairLong: true,
  },
  palette: {
    skin: '#dca87e',
    hair: '#181010',
    top: '#181818',
    topAccent: '#b02020', // band print
    pants: '#26304a',     // jeans
    pantsAccent: '#26304a',
    shoes: '#101010',
    extra: '#909090',     // ćwieki
  },
  altPalette: {
    skin: '#dca87e',
    hair: '#603818',
    top: '#3a1a3a',
    topAccent: '#e0e0e0',
    pants: '#181818',
    pantsAccent: '#181818',
    shoes: '#101010',
    extra: '#c8a020',
  },

  moves: {
    LP: {
      startup: 4, active: 3, recovery: 8,
      damage: 6, hitstun: 14, blockstun: 10,
      pushbackHit: 2.6, pushbackBlock: 2.0, guard: 'mid',
      hitbox: { x: 11, y: 30, w: 19, h: 8 }, anim: 'lp',
    },
    HP: {
      startup: 9, active: 4, recovery: 16,
      damage: 14, hitstun: 20, blockstun: 13, guard: 'mid',
      pushbackHit: 3.8, pushbackBlock: 2.8,
      hitbox: { x: 12, y: 27, w: 24, h: 12 }, anim: 'hp',
    },
    LK: {
      startup: 6, active: 3, recovery: 10,
      damage: 7, hitstun: 15, blockstun: 10, guard: 'mid',
      pushbackHit: 2.8, pushbackBlock: 2.2,
      hitbox: { x: 12, y: 14, w: 21, h: 9 }, anim: 'lk',
    },
    HK: {
      startup: 11, active: 4, recovery: 18,
      damage: 16, hitstun: 22, blockstun: 14, knockdown: true,
      pushbackHit: 4.4, pushbackBlock: 3.2, guard: 'mid',
      hitbox: { x: 13, y: 30, w: 25, h: 13 }, anim: 'hk',
    },
    JK: {
      startup: 6, active: 8, recovery: 99,
      damage: 10, hitstun: 17, blockstun: 11, guard: 'overhead',
      pushbackHit: 2.4, pushbackBlock: 2.0,
      hitbox: { x: 4, y: 8, w: 20, h: 12 }, anim: 'jk',
    },
    // "MŁYNEK" — headbang hair-whirl on the spot. QCF+P or HP+HK.
    SP: {
      special: true, motion: ['D', 'F'], button: 'P', lunge: 1.2,
      startup: 10, active: 10, recovery: 18,
      damage: 18, hitstun: 24, blockstun: 16, knockdown: true,
      pushbackHit: 5.0, pushbackBlock: 3.6, guard: 'mid',
      hitbox: { x: -4, y: 26, w: 30, h: 20 }, anim: 'sp',
      shout: 'MŁYNEK!',
    },
  },
};
