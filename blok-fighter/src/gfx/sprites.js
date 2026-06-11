// Procedural pixel-art fighters: every animation frame is a "puppet pose"
// (joint coordinates on a 36x48 grid, authored facing right, feet at y=47)
// baked to an offscreen canvas per character palette. The bake happens at
// 2x density (72x96) so fighters keep their 36x48 world footprint but gain
// finer pixels: a dark outline, face/clothing detail, and a programmatic
// rim-light pass (3 tones per material, light from the upper right — the
// same side as the baked low sun).
import { darken, lighten, hexToRgb } from './color.js';

export const SPRITE_W = 36;
export const SPRITE_H = 48;
export const ORIGIN_X = 18; // sprite x of the fighter origin (feet center)

const PX = 2; // bake density: device px per world px
const BAKE_W = SPRITE_W * PX;
const BAKE_H = SPRITE_H * PX;
const OUTLINE = '#16101e';

const STAND = {
  head: [17, 9], neck: [17, 16], hip: [16, 29],
  elbowB: [13, 21], handB: [12, 26], elbowF: [21, 21], handF: [22, 26],
  kneeB: [13, 37], footB: [12, 46], kneeF: [19, 37], footF: [20, 46],
};
const CROUCH = {
  head: [17, 19], neck: [17, 26], hip: [16, 37],
  elbowB: [13, 30], handB: [12, 33], elbowF: [21, 30], handF: [22, 33],
  kneeB: [10, 41], footB: [10, 46], kneeF: [22, 41], footF: [22, 46],
};
const P = (over) => ({ ...STAND, ...over });
const PC = (over) => ({ ...CROUCH, ...over });

const POSES = {
  stand: STAND,
  standBob: P({ head: [17, 10], neck: [17, 17], elbowF: [21, 22], handF: [22, 27], elbowB: [13, 22], handB: [12, 27] }),
  walkA: P({ kneeF: [21, 37], footF: [25, 46], kneeB: [11, 37], footB: [8, 46] }),
  walkB: P({ kneeF: [15, 37], footF: [14, 46], kneeB: [17, 37], footB: [19, 46] }),
  prejump: P({ head: [17, 14], neck: [17, 21], hip: [16, 33], kneeF: [21, 40], kneeB: [11, 40] }),
  tuck: P({ hip: [16, 28], head: [17, 8], kneeF: [20, 38], footF: [19, 42], kneeB: [12, 38], footB: [11, 42], handF: [23, 22], handB: [11, 22] }),
  crouch: CROUCH,

  lpWind: P({ elbowF: [19, 22], handF: [20, 21] }),
  lpOut: P({ elbowF: [24, 20], handF: [30, 20] }),
  hpWind: P({ neck: [15, 16], head: [15, 9], elbowF: [13, 20], handF: [11, 17] }),
  hpOut: P({ neck: [19, 16], head: [19, 9], elbowF: [25, 18], handF: [32, 18] }),
  hpRec: P({ neck: [18, 16], head: [18, 9], elbowF: [23, 19], handF: [27, 20] }),
  lkWind: P({ kneeF: [21, 33], footF: [22, 37] }),
  lkOut: P({ neck: [15, 16], head: [15, 9], kneeF: [25, 32], footF: [32, 29] }),
  hkWind: P({ hip: [16, 31], kneeF: [22, 31], footF: [24, 35] }),
  hkOut: P({ neck: [14, 17], head: [13, 10], kneeF: [25, 22], footF: [32, 13], handB: [6, 20] }),
  jkOut: P({ hip: [16, 28], kneeF: [23, 32], footF: [30, 35], kneeB: [12, 36], footB: [11, 40], handF: [24, 18], handB: [10, 20] }),

  spRushWind: P({ head: [13, 11], neck: [14, 17], elbowF: [12, 22], handF: [9, 25], kneeF: [21, 39] }),
  spRushOut: P({ head: [25, 12], neck: [23, 18], hip: [16, 30], elbowF: [26, 23], handF: [29, 26], elbowB: [16, 24], handB: [14, 28], kneeF: [22, 38], footF: [27, 46], kneeB: [10, 38], footB: [5, 46] }),
  spBangWind: P({ head: [16, 6], neck: [17, 15], elbowF: [23, 14], handF: [25, 9], elbowB: [11, 14], handB: [9, 9] }),
  spBangOut: P({ head: [20, 17], neck: [17, 18], hairWhirl: true, elbowF: [25, 19], handF: [30, 17], elbowB: [9, 19], handB: [4, 17] }),

  crouchPunch: PC({ elbowF: [24, 29], handF: [30, 28] }),
  crouchKick: PC({ neck: [15, 26], head: [15, 19], kneeF: [25, 43], footF: [32, 44] }),

  hit: P({ head: [12, 11], neck: [14, 17], elbowF: [22, 19], handF: [25, 15], elbowB: [8, 20], handB: [6, 17] }),
  blockHigh: P({ elbowF: [20, 23], handF: [21, 17], elbowB: [18, 25], handB: [20, 21] }),
  blockLow: PC({ elbowF: [20, 31], handF: [21, 26], elbowB: [18, 32], handB: [20, 29] }),
  lie: {
    head: [5, 43], neck: [10, 44], hip: [20, 44],
    elbowF: [13, 41], handF: [16, 40], elbowB: [11, 46], handB: [14, 46],
    kneeF: [26, 42], footF: [31, 43], kneeB: [25, 45], footB: [31, 46],
    lying: true,
  },
  getup: {
    head: [17, 21], neck: [17, 27], hip: [15, 37],
    elbowF: [21, 31], handF: [23, 35], elbowB: [12, 32], handB: [11, 36],
    kneeF: [22, 41], footF: [22, 46], kneeB: [12, 44], footB: [6, 46],
  },
  win: P({ elbowF: [22, 12], handF: [24, 5], elbowB: [12, 12], handB: [10, 5] }),
};

// Animation -> pose sequence. Attack anims are [windup, active, recovery]
// and the fight screen picks the index from the move phase.
const ANIMS = {
  idle: ['stand', 'standBob'],
  walk: ['walkA', 'stand', 'walkB', 'stand'],
  prejump: ['prejump'],
  jump: ['tuck'],
  crouch: ['crouch'],
  lp: ['lpWind', 'lpOut', 'lpWind'],
  hp: ['hpWind', 'hpOut', 'hpRec'],
  lk: ['lkWind', 'lkOut', 'lkWind'],
  hk: ['hkWind', 'hkOut', 'hkWind'],
  jk: ['tuck', 'jkOut', 'jkOut'],
  sp_rush: ['spRushWind', 'spRushOut', 'spRushOut'],
  sp_bang: ['spBangWind', 'spBangOut', 'spBangWind'],
  c_lp: ['crouch', 'crouchPunch', 'crouch'],
  c_hp: ['crouch', 'crouchPunch', 'crouch'],
  c_lk: ['crouch', 'crouchKick', 'crouchKick'],
  c_hk: ['crouch', 'crouchKick', 'crouchKick'],
  hit: ['hit'],
  blockHigh: ['blockHigh'],
  blockLow: ['blockLow'],
  knockdown: ['lie'],
  getup: ['getup'],
  ko: ['lie'],
  win: ['win', 'stand'],
};

function line(ctx, color, [x1, y1], [x2, y2], th) {
  ctx.fillStyle = color;
  const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
  const off = Math.floor(th / 2);
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(x1 + ((x2 - x1) * i) / steps);
    const y = Math.round(y1 + ((y2 - y1) * i) / steps);
    ctx.fillRect(x - off, y - off, th, th);
  }
}

function rect(ctx, color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

const J = ([x, y]) => [x * PX, y * PX];

// One full figure at bake scale. `detail` is false for the outline
// silhouette pass (mono palette) and true for the real color pass.
function drawBody(ctx, pose, pal, style, detail) {
  const head = J(pose.head);
  const neck = J(pose.neck);
  const hip = J(pose.hip);
  const sh = [neck[0], neck[1] + 4]; // shoulder
  const hipB = [hip[0] - 2, hip[1]];
  const hipF = [hip[0] + 2, hip[1]];

  const arm = (elbowJ, handJ) => {
    const elbow = J(elbowJ);
    const hand = J(handJ);
    line(ctx, pal.top, sh, elbow, 6);
    line(ctx, pal.top, elbow, hand, 6);
    if (style.stripes) line(ctx, pal.topAccent, sh, elbow, 2);
    if (detail) rect(ctx, pal.topAccent, hand[0] - 3, hand[1] - 5, 6, 2); // cuff
    rect(ctx, pal.skin, hand[0] - 3, hand[1] - 2, 6, 5);
    if (detail) rect(ctx, darken(pal.skin, 0.25), hand[0], hand[1], 1, 2); // finger notch
  };
  const leg = (hipJ, kneeJ, footJ) => {
    const knee = J(kneeJ);
    const foot = J(footJ);
    line(ctx, pal.pants, hipJ, knee, 8);
    line(ctx, pal.pants, knee, foot, 8);
    if (style.stripes) {
      line(ctx, pal.pantsAccent, hipJ, knee, 2);
      line(ctx, pal.pantsAccent, knee, foot, 2);
    } else if (detail) {
      line(ctx, darken(pal.pants, 0.25), hipJ, knee, 1); // jeans seam
    }
    rect(ctx, pal.shoes, foot[0] - 2, foot[1] - 2, 10, 6);
    if (detail) {
      if (style.cap) {
        rect(ctx, '#ffffff', foot[0] - 2, foot[1] + 2, 10, 2); // sneaker sole
        rect(ctx, darken(pal.shoes, 0.3), foot[0] + 1, foot[1] - 1, 2, 3); // side stripe
      } else {
        rect(ctx, lighten(pal.shoes, 0.15), foot[0] - 2, foot[1] + 2, 10, 2); // boot sole
        rect(ctx, pal.extra, foot[0] + 2, foot[1], 2, 2); // buckle
      }
    }
  };

  // Back limbs first, then torso, then front limbs, then head.
  arm(pose.elbowB, pose.handB);
  leg(hipB, pose.kneeB, pose.footB);

  line(ctx, pal.top, neck, hip, 14);
  if (style.stripes) {
    line(ctx, pal.topAccent, [neck[0] - 6, neck[1] + 2], [hip[0] - 6, hip[1] - 2], 2);
    if (detail) line(ctx, darken(pal.top, 0.25), [neck[0], neck[1] + 4], [hip[0], hip[1] - 2], 1); // zipper
  } else {
    // band-shirt print with a skull-ish notch
    rect(ctx, pal.topAccent, neck[0] - 4, neck[1] + 7, 8, 6);
    if (detail) {
      rect(ctx, pal.top, neck[0] - 2, neck[1] + 9, 2, 2);
      rect(ctx, pal.top, neck[0] + 1, neck[1] + 9, 1, 2);
    }
  }

  leg(hipF, pose.kneeF, pose.footF);
  arm(pose.elbowF, pose.handF);

  // Head
  const [hx, hy] = head;
  if (style.hairLong) {
    if (pose.hairWhirl) {
      // headbang: hair flying in a circle, two-tone strand pairs
      for (let a = 0; a < 16; a++) {
        const ang = (a / 16) * Math.PI * 2;
        ctx.fillStyle = detail && (a & 1) ? darken(pal.hair, 0.3) : pal.hair;
        ctx.fillRect(Math.round(hx + Math.cos(ang) * 16) - 2, Math.round(hy + Math.sin(ang) * 14) - 2, 5, 5);
      }
    } else {
      rect(ctx, pal.hair, hx - 10, hy - 8, 20, 12);
      rect(ctx, pal.hair, hx - 10, hy + 4, 6, 18); // mane down the back
      rect(ctx, pal.hair, hx - 6, hy + 4, 4, 10);
    }
  }
  rect(ctx, pal.skin, hx - 6, hy - 6, 14, 14);
  if (style.hairLong) {
    rect(ctx, pal.hair, hx - 6, hy - 6, 14, 4);
    rect(ctx, pal.hair, hx - 6, hy - 2, 4, 8);
    if (detail && !pose.hairWhirl) {
      // darker strands give the mane texture
      const dk = darken(pal.hair, 0.35);
      rect(ctx, dk, hx - 9, hy + 4, 2, 16);
      rect(ctx, dk, hx - 5, hy + 5, 2, 8);
      rect(ctx, dk, hx - 7, hy - 7, 2, 3);
      rect(ctx, dk, hx + 2, hy - 5, 2, 2);
    }
  } else if (style.cap) {
    rect(ctx, pal.top, hx - 6, hy - 8, 14, 6);
    rect(ctx, pal.top, hx + 6, hy - 4, 6, 2); // brim
    if (detail) rect(ctx, pal.topAccent, hx - 6, hy - 3, 12, 1); // cap band
  } else {
    rect(ctx, pal.hair, hx - 6, hy - 6, 14, 4);
    rect(ctx, pal.hair, hx - 6, hy - 2, 2, 6);
  }
  if (detail) {
    // face: brow, eye with pupil, mouth, jaw shade, ear
    rect(ctx, darken(pal.skin, 0.4), hx + 1, hy - 2, 4, 1);
    rect(ctx, '#f0ece0', hx + 2, hy, 2, 2);
    rect(ctx, '#181010', hx + 3, hy, 1, 2);
    rect(ctx, darken(pal.skin, 0.45), hx + 2, hy + 5, 3, 1);
    rect(ctx, darken(pal.skin, 0.2), hx - 4, hy + 7, 10, 1);
    rect(ctx, darken(pal.skin, 0.15), hx - 4, hy, 2, 3);
    // chain / stud accent
    if (style.cap) rect(ctx, pal.extra, neck[0] - 4, neck[1] + 2, 8, 2);
    else rect(ctx, pal.extra, neck[0] - 6, neck[1] + 4, 2, 2);
  }
}

// Bake-time rim light: light comes from the upper right. Pixels whose
// up-right neighbour is open (transparent or outline) get a warm highlight,
// pixels open to the lower left get a shadow tone.
function shadePixels(ctx) {
  const img = ctx.getImageData(0, 0, BAKE_W, BAKE_H);
  const d = img.data;
  const src = new Uint8ClampedArray(d);
  const [olR, olG, olB] = hexToRgb(OUTLINE);
  const idx = (x, y) => (y * BAKE_W + x) * 4;
  const open = (x, y) => {
    if (x < 0 || y < 0 || x >= BAKE_W || y >= BAKE_H) return true;
    const i = idx(x, y);
    if (src[i + 3] === 0) return true;
    return src[i] === olR && src[i + 1] === olG && src[i + 2] === olB;
  };
  const cache = new Map();
  const tone = (i, light) => {
    const key = (light ? 1 << 24 : 0) | (src[i] << 16) | (src[i + 1] << 8) | src[i + 2];
    let t = cache.get(key);
    if (!t) {
      t = light
        ? [src[i] + (255 - src[i]) * 0.25, src[i + 1] + (240 - src[i + 1]) * 0.25, src[i + 2] + (224 - src[i + 2]) * 0.25]
        : [src[i] * 0.7, src[i + 1] * 0.7, src[i + 2] * 0.7];
      t = t.map(Math.round);
      cache.set(key, t);
    }
    return t;
  };
  for (let y = 0; y < BAKE_H; y++) {
    for (let x = 0; x < BAKE_W; x++) {
      const i = idx(x, y);
      if (src[i + 3] === 0) continue;
      if (src[i] === olR && src[i + 1] === olG && src[i + 2] === olB) continue;
      let t = null;
      if (open(x + 1, y - 1)) t = tone(i, true);
      else if (open(x - 1, y + 1)) t = tone(i, false);
      if (t) {
        d[i] = t[0];
        d[i + 1] = t[1];
        d[i + 2] = t[2];
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}

function drawPose(ctx, pose, pal, style) {
  const mono = Object.fromEntries(Object.keys(pal).map((k) => [k, OUTLINE]));
  for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    ctx.save();
    ctx.translate(ox, oy);
    drawBody(ctx, pose, mono, style, false);
    ctx.restore();
  }
  drawBody(ctx, pose, pal, style, true);
  shadePixels(ctx);
}

export class SpriteBank {
  constructor() {
    this.cache = new Map();
  }

  animFrames(def, anim) {
    if (anim === 'sp') anim = def.style.hairLong ? 'sp_bang' : 'sp_rush';
    if (anim.startsWith('c_sp')) anim = 'crouch';
    return ANIMS[anim] || ANIMS.idle;
  }

  // Returns a baked 72x96 canvas (36x48 world units at 2x density),
  // facing right. Draw it with an explicit 36x48 destination size.
  get(def, alt, anim, frameIdx) {
    const frames = this.animFrames(def, anim);
    const pose = frames[Math.min(frameIdx, frames.length - 1)] ?? 'stand';
    const key = `${def.id}|${alt ? 1 : 0}|${pose}`;
    let c = this.cache.get(key);
    if (!c) {
      c = document.createElement('canvas');
      c.width = BAKE_W;
      c.height = BAKE_H;
      const ctx = c.getContext('2d');
      drawPose(ctx, POSES[pose], alt ? def.altPalette : def.palette, def.style);
      this.cache.set(key, c);
    }
    return c;
  }
}
