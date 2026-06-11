import { SCREEN_WIDTH, STAGE_WIDTH } from '../sim/constants.js';
import { drawText } from './pixelfont.js';

export const GROUND_Y = 190;

// World-space vertical extent of the stage layers. The camera (gfx/camera.js)
// clamps so that nothing outside [BG_TOP, BG_BOTTOM] is ever visible, even
// fully zoomed out at MIN_ZOOM.
export const BG_TOP = -24;
export const BG_BOTTOM = 232;
export const MIN_ZOOM = 0.875;
export const MAX_ZOOM = 1.25;

const BG_H = BG_BOTTOM - BG_TOP;
const PX = 2; // bake density: device px per world px

// Width a layer needs so its edges never show: the visible world span is
// SCREEN_WIDTH / zoom, and a layer at parallax p drifts by viewLeft * p.
function layerWidth(parallax) {
  const need = Math.max(
    STAGE_WIDTH * parallax + (1 - parallax) * SCREEN_WIDTH / MIN_ZOOM,
    STAGE_WIDTH * parallax + (1 - parallax) * SCREEN_WIDTH / MAX_ZOOM,
  );
  return Math.ceil(need) + 8;
}

// Layer canvas baked at 2x density; drawing happens in world units
// (y in [BG_TOP, BG_BOTTOM]), 0.5-unit rects give single device pixels.
function layerCanvas(parallax) {
  const w = layerWidth(parallax);
  const canvas = document.createElement('canvas');
  canvas.width = w * PX;
  canvas.height = BG_H * PX;
  const ctx = canvas.getContext('2d');
  ctx.scale(PX, PX);
  ctx.translate(0, -BG_TOP);
  return { canvas, ctx, w, parallax };
}

// Dusk over the osiedle: banded retro gradient with a far skyline.
// Silhouette colors are pre-blended toward the dusk haze (#d8aab4) so the
// distance reads without tinting the sun or the gradient.
function bakeSky() {
  const L = layerCanvas(0.1);
  const { ctx, w } = L;
  const bands = ['#2a2a4e', '#3c3460', '#5a3c6e', '#8a4a6a', '#c06858', '#e08858'];
  bands.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(0, BG_TOP + i * 26, w, 26);
  });
  ctx.fillStyle = '#e08858';
  ctx.fillRect(0, 130, w, BG_BOTTOM - 130);
  // distant block silhouettes, ~70% of the old size, hazed colors
  for (let x = -10; x < w; x += 56) {
    const h = 34 + ((x / 56) % 3) * 11;
    ctx.fillStyle = '#514157';
    ctx.fillRect(x, 134 - h, 36, h + 40);
    ctx.fillStyle = '#594860';
    for (let wy = 134 - h + 5; wy < 126; wy += 9) {
      for (let wx = x + 4; wx < x + 32; wx += 7) ctx.fillRect(wx, wy, 2, 3);
    }
  }
  ctx.fillStyle = '#f0d890'; // low sun
  ctx.fillRect(300, 60, 14, 14);
  ctx.fillRect(297, 63, 20, 8);
  return L;
}

// Second rank of prefab blocks between the skyline and the main blok.
function bakeFarBloks() {
  const L = layerCanvas(0.3);
  const { ctx, w } = L;
  let x = -8;
  let v = 0;
  while (x < w) {
    const bw = 104 + (v % 2) * 22;
    const top = 96 + (v % 3) * 5;
    ctx.fillStyle = '#71717a';
    ctx.fillRect(x, top, bw, 162 - top);
    ctx.fillStyle = '#5e5e66';
    ctx.fillRect(x, top - 2, bw, 2);
    for (let wy = top + 6; wy < 152; wy += 13) {
      for (let wx = x + 5; wx < x + bw - 8; wx += 16) {
        const lit = ((wx * 7 + wy * 13) % 29) < 5;
        ctx.fillStyle = lit ? '#d8b868' : '#2e3038';
        ctx.fillRect(wx, wy, 6, 7);
      }
    }
    x += bw + 26;
    v++;
  }
  // warm atmospheric band hanging over the rooftops
  ctx.fillStyle = 'rgba(224,136,88,0.35)';
  ctx.fillRect(0, 94, w, 2);
  ctx.fillStyle = 'rgba(210,160,170,0.18)'; // haze
  ctx.fillRect(0, BG_TOP, w, BG_H);
  return L;
}

function facade(ctx, x0, x1, gapSide) {
  const top = 52;
  const base = 162;
  const bw = x1 - x0;
  ctx.fillStyle = '#8d8d85';
  ctx.fillRect(x0, top, bw, base - top);
  // panel seams
  ctx.fillStyle = '#7a7a72';
  for (let x = x0; x < x1; x += 48) ctx.fillRect(x, top, 1, base - top);
  for (let y = top + 26; y < base; y += 26) ctx.fillRect(x0, y, bw, 0.5);
  // windows
  for (let x = x0 + 8; x < x1 - 12; x += 24) {
    for (let y = top + 8; y < base - 16; y += 26) {
      const lit = ((x * 7 + y * 13) % 23) < 6;
      ctx.fillStyle = lit ? (((x + y) & 2) ? '#f0d878' : '#d8b860') : '#3a3e4a';
      ctx.fillRect(x, y, 12, 14);
      ctx.fillStyle = '#5a5a52';
      ctx.fillRect(x + 5.5, y, 0.5, 14);
      ctx.fillRect(x, y + 6, 12, 0.5);
      if (lit && ((x * 13 + y * 7) & 3) === 0) {
        ctx.fillStyle = '#8a6a40'; // curtain
        ctx.fillRect(x + 7, y, 5, 14);
      }
    }
  }
  // balconies on every other column
  ctx.fillStyle = '#6e6e66';
  for (let x = x0 + 32; x < x1 - 12; x += 48) {
    for (let y = top + 20; y < base - 14; y += 26) {
      ctx.fillRect(x - 2, y, 18, 4);
      ctx.fillStyle = '#62625a';
      ctx.fillRect(x - 2, y + 4, 18, 0.5);
      ctx.fillStyle = '#6e6e66';
    }
  }
  // roofline + antennas
  ctx.fillStyle = '#55554d';
  ctx.fillRect(x0, top - 4, bw, 4);
  ctx.fillStyle = '#332f2f';
  for (let x = x0 + 30; x < x1 - 10; x += 110) {
    ctx.fillRect(x, top - 18, 2, 14);
    ctx.fillRect(x - 5, top - 16, 12, 1);
  }
  // dark side face on the gap-facing corner sells the 3D edge
  if (gapSide !== 0) {
    const ex = gapSide === 1 ? x1 - 3 : x0;
    ctx.fillStyle = '#6c6c64';
    ctx.fillRect(ex, top - 4, 3, base - top + 4);
    ctx.fillStyle = '#9c9c94';
    ctx.fillRect(gapSide === 1 ? x1 - 0.5 : x0, top - 4, 0.5, base - top + 4);
  }
  // doorway
  const dx = x0 + Math.round(bw / 2 / 24) * 24 - 5;
  ctx.fillStyle = '#2a2a30';
  ctx.fillRect(dx, base - 16, 10, 16);
  ctx.fillStyle = '#44443c';
  ctx.fillRect(dx - 2, base - 17, 14, 1);
}

// Main blok, now two segments with a courtyard gap between them so the
// farther layers show through.
function bakeBlok() {
  const L = layerCanvas(0.55);
  const { ctx, w } = L;
  // lawn at the blok's feet, runs across the gap
  ctx.fillStyle = '#3e5230';
  ctx.fillRect(0, 156, w, BG_BOTTOM - 156);
  ctx.fillStyle = '#46603a';
  for (let x = 4; x < w; x += 18) ctx.fillRect(x, 156, 1, 1.5);

  const segA = Math.round(w * 0.42);
  const segB = Math.round(w * 0.58);
  facade(ctx, -8, segA, 1);
  facade(ctx, segB, w + 8, -1);

  // shop signs at street level
  ctx.fillStyle = '#284828';
  ctx.fillRect(40, 144, 60, 14);
  drawText(ctx, 'WARZYWA', 70, 147, '#d8e8a0', 1, 'center');
  ctx.fillStyle = '#5a2828';
  ctx.fillRect(w - 130, 144, 76, 14);
  drawText(ctx, 'KASETY', w - 92, 147, '#f0c8c8', 1, 'center');

  ctx.fillStyle = 'rgba(200,150,160,0.07)'; // light haze
  ctx.fillRect(0, BG_TOP, w, BG_H);
  return L;
}

// Fighters' plane: asphalt strip, curb, perspective sidewalk fanning out
// from a baked vanishing point, trzepak and a parked maluch.
function bakeStreet() {
  const L = layerCanvas(1);
  const { ctx, w } = L;
  // asphalt between the lawn and the curb
  ctx.fillStyle = '#3c3c42';
  ctx.fillRect(0, 160, w, 10);
  ctx.fillStyle = '#565660';
  for (let x = 6; x < w; x += 24) ctx.fillRect(x, 164.5, 8, 0.5);
  // curb: lit top edge + dark face
  ctx.fillStyle = '#b8b8ae';
  ctx.fillRect(0, 170, w, 1);
  ctx.fillStyle = '#5c5c54';
  ctx.fillRect(0, 171, w, 0.5);

  // sidewalk slabs as trapezoid cells: scanline fan from the vanishing
  // point (vpx, 128). Bake-time per-row loop keeps the pixels crisp.
  const top = 171.5;
  const vpx = w / 2;
  const rows = [174, 180, 188, 199, 213, 230];
  const tones = ['#95958b', '#8b8b81'];
  for (let y = top; y < BG_BOTTOM; y += 0.5) {
    const s = 1 + 0.8 * ((y - top) / (BG_BOTTOM - top));
    const band = rows.filter((r) => r <= y).length;
    for (let i = -1; i <= Math.ceil(w / 34); i++) {
      const x0 = Math.round((vpx + (i * 34 - vpx) * s) * 2) / 2;
      const x1 = Math.round((vpx + ((i + 1) * 34 - vpx) * s) * 2) / 2;
      if (x1 < 0 || x0 > w) continue;
      ctx.fillStyle = tones[(i + band) & 1];
      ctx.fillRect(Math.max(0, x0), y, Math.min(w, x1) - Math.max(0, x0), 0.5);
      if (x0 >= 0) {
        ctx.fillStyle = '#76766e';
        ctx.fillRect(x0, y, 0.5, 0.5);
      }
    }
  }
  // horizontal joints, spacing widens toward the viewer
  ctx.fillStyle = '#6e6e66';
  for (const r of rows) ctx.fillRect(0, r, w, 0.5);

  // trzepak — the sacred carpet-beating rack
  const ty = GROUND_Y - 36;
  ctx.fillStyle = '#343a42';
  ctx.fillRect(60, ty, 3, 36);
  ctx.fillRect(120, ty, 3, 36);
  ctx.fillRect(60, ty, 63, 3);
  ctx.fillRect(60, ty + 16, 63, 2);
  ctx.fillStyle = '#4c545e';
  ctx.fillRect(60, ty, 63, 0.5);
  ctx.fillRect(60, ty + 16, 63, 0.5);
  ctx.fillStyle = '#22262c';
  ctx.fillRect(60, ty + 2.5, 63, 0.5);
  ctx.fillRect(60, ty + 17.5, 63, 0.5);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(58, GROUND_Y - 1, 7, 1.5);
  ctx.fillRect(118, GROUND_Y - 1, 7, 1.5);

  // maluch parked at the far end
  const mx = w - 90;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(mx + 1, GROUND_Y - 1.5, 42, 2.5);
  ctx.fillStyle = '#581f1f';
  ctx.fillRect(mx - 0.5, GROUND_Y - 16.5, 45, 11);
  ctx.fillRect(mx + 7.5, GROUND_Y - 24.5, 27, 9);
  ctx.fillStyle = '#7a3030';
  ctx.fillRect(mx, GROUND_Y - 16, 44, 10);
  ctx.fillRect(mx + 8, GROUND_Y - 24, 26, 9);
  ctx.fillStyle = '#9a4a44';
  ctx.fillRect(mx, GROUND_Y - 16, 44, 1); // roof-edge highlight
  ctx.fillRect(mx + 8, GROUND_Y - 24, 26, 0.5);
  ctx.fillStyle = '#c8d8e0';
  ctx.fillRect(mx + 11, GROUND_Y - 22, 9, 6);
  ctx.fillRect(mx + 23, GROUND_Y - 22, 8, 6);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(mx + 12, GROUND_Y - 21.5, 2, 0.5); // windshield glint
  ctx.fillStyle = '#4a1a1a';
  ctx.fillRect(mx + 21.5, GROUND_Y - 16, 0.5, 9); // door seam
  ctx.fillStyle = '#f0d890';
  ctx.fillRect(mx + 42.5, GROUND_Y - 14, 1.5, 2); // headlight
  ctx.fillStyle = '#181818';
  ctx.fillRect(mx + 5, GROUND_Y - 8, 7, 7);
  ctx.fillRect(mx + 31, GROUND_Y - 8, 7, 7);
  ctx.fillStyle = '#555555';
  ctx.fillRect(mx + 7, GROUND_Y - 6, 3, 3);
  ctx.fillRect(mx + 33, GROUND_Y - 6, 3, 3);
  return L;
}

// Near-occluder strip that slides faster than the camera: lamp post,
// a low fence and a bush, dark with a thin lit rim so they read as close.
function bakeForeground() {
  const L = layerCanvas(1.35);
  const { ctx } = L;
  const dark = '#161220';
  const rim = '#322a40';

  // lamp post
  ctx.fillStyle = 'rgba(255,220,150,0.16)';
  ctx.fillRect(86, 18, 26, 16);
  ctx.fillStyle = 'rgba(255,220,150,0.1)';
  ctx.fillRect(80, 12, 38, 28);
  ctx.fillStyle = dark;
  ctx.fillRect(88, 24, 4, BG_BOTTOM - 24);
  ctx.fillRect(88, 24, 16, 3);
  ctx.fillRect(100, 27, 8, 4);
  ctx.fillStyle = '#ffe6a0';
  ctx.fillRect(101, 31, 6, 1.5);
  ctx.fillStyle = rim;
  ctx.fillRect(91.5, 24, 0.5, BG_BOTTOM - 24);

  // low fence, three segments of planks
  ctx.fillStyle = dark;
  for (let x = 330; x <= 384; x += 18) ctx.fillRect(x, 196, 3, 26);
  ctx.fillRect(326, 199, 64, 4);
  ctx.fillRect(326, 209, 64, 4);
  ctx.fillStyle = rim;
  ctx.fillRect(326, 199, 64, 0.5);
  ctx.fillRect(326, 209, 64, 0.5);

  // bush
  ctx.fillStyle = '#131a14';
  ctx.fillRect(566, 200, 40, 28);
  ctx.fillRect(572, 192, 26, 10);
  ctx.fillRect(580, 187, 14, 7);
  ctx.fillStyle = '#24301f';
  ctx.fillRect(588, 187, 6, 1);
  ctx.fillRect(594, 192, 4, 1);
  ctx.fillRect(600, 200, 6, 1);
  return L;
}

export class Background {
  constructor() {
    this.world = [bakeSky(), bakeFarBloks(), bakeBlok(), bakeStreet()];
    this.foreground = bakeForeground();
  }

  // World-space draws, used inside the camera transform. A layer at
  // parallax p sits at world x = viewLeft * (1 - p); for p > 1 it slides
  // against the camera, faster than the action.
  drawWorld(ctx, viewLeft) {
    for (const { canvas, w, parallax } of this.world) {
      ctx.drawImage(canvas, Math.round(viewLeft * (1 - parallax)), BG_TOP, w, BG_H);
    }
  }

  drawForeground(ctx, viewLeft) {
    const { canvas, w, parallax } = this.foreground;
    ctx.drawImage(canvas, Math.round(viewLeft * (1 - parallax)), BG_TOP, w, BG_H);
  }

  // Screen-space draw for the menu screens: fixed zoom 1, no foreground.
  draw(ctx, camX) {
    for (const { canvas, w, parallax } of this.world) {
      ctx.drawImage(canvas, -Math.round(camX * parallax), BG_TOP, w, BG_H);
    }
  }
}
