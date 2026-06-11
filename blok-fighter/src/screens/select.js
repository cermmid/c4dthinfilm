import { SCREEN_WIDTH, SCREEN_HEIGHT } from '../sim/constants.js';
import { ROSTER } from '../characters/index.js';
import { drawText, drawTextShadow } from '../gfx/pixelfont.js';
import { sfx } from '../core/audio.js';

const TILE_W = 64;
const TILE_H = 84;
const TILE_Y = 70;
const P_COLORS = ['#f04030', '#3070f0'];

export class SelectScreen {
  constructor(game) {
    this.game = game;
  }

  enter() {
    this.cursor = [0, 1];
    this.confirmed = [false, false];
    this.prev = [{}, {}];
    this.t = 0;
    this.goTimer = 0;
  }

  update(inputs) {
    this.t++;
    for (let p = 0; p < 2; p++) {
      const inp = inputs[p];
      const prev = this.prev[p];
      if (!this.confirmed[p]) {
        if (inp.right && !prev.right) {
          this.cursor[p] = (this.cursor[p] + 1) % ROSTER.length;
          sfx.menuBlip();
        }
        if (inp.left && !prev.left) {
          this.cursor[p] = (this.cursor[p] + ROSTER.length - 1) % ROSTER.length;
          sfx.menuBlip();
        }
        const confirm = (inp.lp || inp.hp || inp.lk || inp.hk || inp.start) &&
          !(prev.lp || prev.hp || prev.lk || prev.hk || prev.start);
        if (confirm) {
          if (ROSTER[this.cursor[p]].locked) sfx.block();
          else {
            this.confirmed[p] = true;
            sfx.select();
          }
        }
      }
      this.prev[p] = { ...inp };
    }

    if (this.confirmed[0] && this.confirmed[1] && ++this.goTimer > 45) {
      const defs = [ROSTER[this.cursor[0]].def, ROSTER[this.cursor[1]].def];
      // mirror match: P2 gets the alternate palette
      const alts = [false, defs[0] === defs[1]];
      this.game.goto('fight', { defs, alts });
    }
  }

  render(ctx) {
    this.game.background.draw(ctx, 88);
    ctx.fillStyle = 'rgba(10,8,24,0.6)';
    ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);

    drawTextShadow(ctx, 'WYBIERZ WOJOWNIKA', SCREEN_WIDTH / 2, 24, '#f0c020', 2, 'center');

    const total = ROSTER.length * (TILE_W + 10) - 10;
    const startX = (SCREEN_WIDTH - total) / 2;

    ROSTER.forEach((slot, i) => {
      const x = startX + i * (TILE_W + 10);
      ctx.fillStyle = slot.locked ? '#181820' : '#283048';
      ctx.fillRect(x, TILE_Y, TILE_W, TILE_H);
      ctx.strokeStyle = '#404858';
      ctx.strokeRect(x + 0.5, TILE_Y + 0.5, TILE_W - 1, TILE_H - 1);

      if (slot.locked) {
        drawText(ctx, '?', x + TILE_W / 2, TILE_Y + 26, '#505058', 3, 'center');
        drawText(ctx, slot.teaser, x + TILE_W / 2, TILE_Y + 56, '#505058', 1, 'center');
        drawText(ctx, 'WKRÓTCE', x + TILE_W / 2, TILE_Y + 68, '#404048', 1, 'center');
      } else {
        const mirror = this.cursor[0] === i && this.cursor[1] === i && this.confirmed[1];
        const sprite = this.game.sprites.get(slot.def, mirror && false, 'idle', 0);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(sprite, x + (TILE_W - 36 * 1.5) / 2, TILE_Y + 4, 36 * 1.5, 48 * 1.5);
        drawTextShadow(ctx, slot.def.title, x + TILE_W / 2, TILE_Y + TILE_H - 10, '#fff', 1, 'center');
      }

      // player cursors
      for (let p = 0; p < 2; p++) {
        if (this.cursor[p] !== i) continue;
        const blink = this.confirmed[p] || (this.t / 8 | 0) % 2 === 0;
        if (!blink) continue;
        ctx.strokeStyle = P_COLORS[p];
        const off = p === 0 ? 2 : 4;
        ctx.strokeRect(x - off + 0.5, TILE_Y - off + 0.5, TILE_W + off * 2 - 1, TILE_H + off * 2 - 1);
        drawText(ctx, `${p + 1}P`, x + (p === 0 ? 4 : TILE_W - 4), TILE_Y + 4, P_COLORS[p], 1, p === 0 ? 'left' : 'right');
      }
    });

    const names = [0, 1].map((p) => {
      const slot = ROSTER[this.cursor[p]];
      return slot.locked ? '???' : slot.def.name + ' ' + slot.def.title;
    });
    drawText(ctx, names[0], 14, 178, P_COLORS[0], 1, 'left');
    drawText(ctx, names[1], SCREEN_WIDTH - 14, 178, P_COLORS[1], 1, 'right');

    const ready = this.confirmed[0] && this.confirmed[1];
    drawText(
      ctx,
      ready ? 'WALKA!' : 'A/D LUB STRZAŁKI - WYBÓR, CIOS - ZATWIERDŹ',
      SCREEN_WIDTH / 2, 200, ready ? '#f0c020' : '#b0b0b0', 1, 'center',
    );
  }

  exit() {}
}
