import { SCREEN_WIDTH, ROUNDS_TO_WIN } from '../sim/constants.js';
import { drawTextShadow } from './pixelfont.js';

const BAR_W = 140;
const BAR_H = 9;
const BAR_Y = 12;

function healthBar(ctx, x, hp, maxHp, anchorRight) {
  ctx.fillStyle = '#101010';
  ctx.fillRect(x - 1, BAR_Y - 1, BAR_W + 2, BAR_H + 2);
  ctx.fillStyle = '#8c1c10';
  ctx.fillRect(x, BAR_Y, BAR_W, BAR_H);
  const w = Math.round((Math.max(0, hp) / maxHp) * BAR_W);
  ctx.fillStyle = hp / maxHp > 0.3 ? '#f0c020' : '#f05020';
  // bars drain away from the screen center
  ctx.fillRect(anchorRight ? x + BAR_W - w : x, BAR_Y, w, BAR_H);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(anchorRight ? x + BAR_W - w : x, BAR_Y, w, 1);
}

function roundPips(ctx, x, wins, anchorRight) {
  for (let i = 0; i < ROUNDS_TO_WIN; i++) {
    const px = anchorRight ? x + BAR_W - 8 - i * 10 : x + i * 10;
    ctx.fillStyle = i < wins ? '#f0c020' : '#222';
    ctx.fillRect(px, BAR_Y + BAR_H + 3, 8, 5);
    ctx.fillStyle = '#000';
    ctx.strokeStyle = '#000';
  }
}

export function drawHUD(ctx, match, defs) {
  const cx = SCREEN_WIDTH / 2;
  const x1 = 10;
  const x2 = SCREEN_WIDTH - 10 - BAR_W;

  // bars deplete toward the outside of the screen, SF2-style
  healthBar(ctx, x1, match.fighters[0].hp, defs[0].hp, false);
  healthBar(ctx, x2, match.fighters[1].hp, defs[1].hp, true);
  roundPips(ctx, x1, match.roundsWon[0], false);
  roundPips(ctx, x2, match.roundsWon[1], true);

  drawTextShadow(ctx, defs[0].name, x1, BAR_Y + BAR_H + 11, '#fff');
  drawTextShadow(ctx, defs[1].name, x2 + BAR_W, BAR_Y + BAR_H + 11, '#fff', 1, 'right');

  const t = String(Math.max(0, match.timerSeconds)).padStart(2, '0');
  drawTextShadow(ctx, t, cx, 9, match.timerSeconds <= 10 ? '#f05020' : '#fff', 2, 'center');
}
