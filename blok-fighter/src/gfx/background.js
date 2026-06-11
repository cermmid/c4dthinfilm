import { SCREEN_WIDTH, SCREEN_HEIGHT, STAGE_WIDTH } from '../sim/constants.js';
import { drawText } from './pixelfont.js';

export const GROUND_Y = 190;

const CAM_RANGE = STAGE_WIDTH - SCREEN_WIDTH;

function layerCanvas(parallax) {
  const c = document.createElement('canvas');
  c.width = SCREEN_WIDTH + Math.ceil(CAM_RANGE * parallax);
  c.height = SCREEN_HEIGHT;
  return c;
}

// Dusk over the osiedle: banded retro gradient.
function bakeSky() {
  const c = layerCanvas(0.15);
  const ctx = c.getContext('2d');
  const bands = ['#2a2a4e', '#3c3460', '#5a3c6e', '#8a4a6a', '#c06858', '#e08858'];
  const bh = Math.ceil(140 / bands.length);
  bands.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(0, i * bh, c.width, bh);
  });
  ctx.fillStyle = '#e08858';
  ctx.fillRect(0, 130, c.width, SCREEN_HEIGHT - 130);
  // distant block silhouettes
  ctx.fillStyle = '#241e38';
  for (let x = -10; x < c.width; x += 70) {
    const h = 50 + ((x / 70) % 3) * 16;
    ctx.fillRect(x, 132 - h, 46, h + 40);
    ctx.fillStyle = '#2e2744';
    for (let wy = 132 - h + 6; wy < 120; wy += 10) {
      for (let wx = x + 5; wx < x + 40; wx += 9) ctx.fillRect(wx, wy, 3, 4);
    }
    ctx.fillStyle = '#241e38';
  }
  ctx.fillStyle = '#f0d890'; // low sun
  ctx.fillRect(300, 60, 14, 14);
  ctx.fillRect(297, 63, 20, 8);
  return c;
}

// The main prefab apartment block ("wielka płyta") with lit windows.
function bakeBlok() {
  const c = layerCanvas(0.5);
  const ctx = c.getContext('2d');
  const top = 52;
  ctx.fillStyle = '#8d8d85';
  ctx.fillRect(0, top, c.width, SCREEN_HEIGHT - top);
  // panel seams
  ctx.fillStyle = '#7a7a72';
  for (let x = 0; x < c.width; x += 48) ctx.fillRect(x, top, 2, SCREEN_HEIGHT - top);
  for (let y = top + 26; y < SCREEN_HEIGHT; y += 26) ctx.fillRect(0, y, c.width, 1);
  // windows
  for (let x = 8; x < c.width - 12; x += 24) {
    for (let y = top + 8; y < 180; y += 26) {
      const lit = ((x * 7 + y * 13) % 23) < 6;
      ctx.fillStyle = lit ? '#f0d878' : '#3a3e4a';
      ctx.fillRect(x, y, 12, 14);
      ctx.fillStyle = '#5a5a52';
      ctx.fillRect(x + 5, y, 2, 14);
      ctx.fillRect(x, y + 6, 12, 1);
    }
  }
  // balconies on every other column
  ctx.fillStyle = '#6e6e66';
  for (let x = 32; x < c.width - 12; x += 48) {
    for (let y = top + 20; y < 176; y += 26) ctx.fillRect(x - 2, y, 18, 4);
  }
  // roofline + antennas and a satellite dish
  ctx.fillStyle = '#55554d';
  ctx.fillRect(0, top - 4, c.width, 4);
  ctx.fillStyle = '#332f2f';
  for (let x = 30; x < c.width; x += 110) {
    ctx.fillRect(x, top - 18, 2, 14);
    ctx.fillRect(x - 5, top - 16, 12, 1);
  }
  ctx.fillStyle = '#c8c8c0';
  ctx.fillRect(150, top + 2, 8, 8);
  // shop signs at street level
  ctx.fillStyle = '#284828';
  ctx.fillRect(40, 168, 60, 14);
  drawText(ctx, 'WARZYWA', 70, 171, '#d8e8a0', 1, 'center');
  ctx.fillStyle = '#5a2828';
  ctx.fillRect(c.width - 130, 168, 76, 14);
  drawText(ctx, 'KASETY', c.width - 92, 171, '#f0c8c8', 1, 'center');
  return c;
}

// Foreground strip: cracked sidewalk, trzepak, a parked maluch.
function bakeStreet() {
  const c = layerCanvas(1);
  const ctx = c.getContext('2d');
  // grass verge + sidewalk slabs
  ctx.fillStyle = '#3e5230';
  ctx.fillRect(0, GROUND_Y - 8, c.width, 8);
  ctx.fillStyle = '#9a9a92';
  ctx.fillRect(0, GROUND_Y, c.width, SCREEN_HEIGHT - GROUND_Y);
  ctx.fillStyle = '#84847c';
  for (let x = 0; x < c.width; x += 34) ctx.fillRect(x, GROUND_Y, 2, SCREEN_HEIGHT - GROUND_Y);
  ctx.fillStyle = '#74746c';
  for (let x = 17; x < c.width; x += 89) ctx.fillRect(x, GROUND_Y + 8, 14, 2); // cracks
  // trzepak — the sacred carpet-beating rack
  ctx.fillStyle = '#3a4048';
  ctx.fillRect(60, GROUND_Y - 36, 3, 36);
  ctx.fillRect(120, GROUND_Y - 36, 3, 36);
  ctx.fillRect(60, GROUND_Y - 36, 63, 3);
  ctx.fillRect(60, GROUND_Y - 20, 63, 2);
  // maluch silhouette parked at the far end
  const mx = c.width - 90;
  ctx.fillStyle = '#7a3030';
  ctx.fillRect(mx, GROUND_Y - 16, 44, 10);
  ctx.fillRect(mx + 8, GROUND_Y - 24, 26, 9);
  ctx.fillStyle = '#c8d8e0';
  ctx.fillRect(mx + 11, GROUND_Y - 22, 9, 6);
  ctx.fillRect(mx + 23, GROUND_Y - 22, 8, 6);
  ctx.fillStyle = '#181818';
  ctx.fillRect(mx + 5, GROUND_Y - 8, 7, 7);
  ctx.fillRect(mx + 31, GROUND_Y - 8, 7, 7);
  return c;
}

export class Background {
  constructor() {
    this.layers = [
      { canvas: bakeSky(), parallax: 0.15 },
      { canvas: bakeBlok(), parallax: 0.5 },
      { canvas: bakeStreet(), parallax: 1 },
    ];
  }

  draw(ctx, camX) {
    for (const { canvas, parallax } of this.layers) {
      ctx.drawImage(canvas, -Math.round(camX * parallax), 0);
    }
  }
}
