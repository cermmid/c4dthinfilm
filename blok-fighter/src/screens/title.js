import { SCREEN_WIDTH, SCREEN_HEIGHT } from '../sim/constants.js';
import { drawText, drawTextShadow } from '../gfx/pixelfont.js';
import { sfx } from '../core/audio.js';

export class TitleScreen {
  constructor(game) {
    this.game = game;
  }

  enter() {
    this.t = 0;
    this.prevStart = true; // swallow the keypress that got us here
  }

  update(inputs) {
    this.t++;
    const start = inputs.some((i) => i.start || i.lp || i.hp);
    if (start && !this.prevStart && this.t > 20) {
      sfx.select();
      this.game.goto('select');
    }
    this.prevStart = start;
  }

  render(ctx) {
    this.game.background.draw(ctx, 88 + Math.sin(this.t / 180) * 60);
    ctx.fillStyle = 'rgba(10,8,24,0.45)';
    ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);

    const cx = SCREEN_WIDTH / 2;
    drawTextShadow(ctx, 'BLOK', cx, 38, '#f0c020', 6, 'center', '#5a1010');
    drawTextShadow(ctx, 'FIGHTER', cx, 88, '#f0f0f0', 5, 'center', '#102a5a');
    drawText(ctx, 'OSIEDLOWA LEGENDA \'96', cx, 130, '#80a0ff', 1, 'center');

    if ((this.t / 30 | 0) % 2 === 0) {
      drawTextShadow(ctx, 'NACIŚNIJ START', cx, 156, '#ffffff', 2, 'center');
    }
    drawText(ctx, 'GRACZ 1: WASD + T/Y G/H  BLOK: L-SHIFT  START: SPACJA', cx, 188, '#b0b0b0', 1, 'center');
    drawText(ctx, 'GRACZ 2: STRZAŁKI + I/O K/L  BLOK: R-SHIFT  START: ENTER', cx, 198, '#b0b0b0', 1, 'center');
    drawText(ctx, 'F1: HITBOXY  F2: SCANLINES', cx, 208, '#707070', 1, 'center');
  }

  exit() {}
}
