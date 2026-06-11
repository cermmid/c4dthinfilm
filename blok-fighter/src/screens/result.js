import { SCREEN_WIDTH, SCREEN_HEIGHT } from '../sim/constants.js';
import { drawText, drawTextShadow } from '../gfx/pixelfont.js';
import { sfx } from '../core/audio.js';

const QUIPS = {
  dresiarz: 'NO I CO TERAZ POWIESZ?',
  metal: 'POZDRO Z PIEKŁA.',
};

export class ResultScreen {
  constructor(game) {
    this.game = game;
  }

  enter({ defs, alts, winner, rounds }) {
    this.defs = defs;
    this.alts = alts;
    this.winner = winner;
    this.rounds = rounds;
    this.t = 0;
    this.prev = [{}, {}];
  }

  update(inputs) {
    this.t++;
    for (let p = 0; p < 2; p++) {
      const inp = inputs[p];
      const prev = this.prev[p];
      if (this.t > 40) {
        if (inp.start && !prev.start) {
          sfx.select();
          this.game.goto('fight', { defs: this.defs, alts: this.alts });
          return;
        }
        if (inp.lp && !prev.lp) {
          sfx.select();
          this.game.goto('select');
          return;
        }
        if (inp.hk && !prev.hk) {
          sfx.menuBlip();
          this.game.goto('title');
          return;
        }
      }
      this.prev[p] = { ...inp };
    }
  }

  render(ctx) {
    this.game.background.draw(ctx, 88);
    ctx.fillStyle = 'rgba(10,8,24,0.55)';
    ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);

    const def = this.defs[this.winner];
    const cx = SCREEN_WIDTH / 2;

    const sprite = this.game.sprites.get(def, this.winner === 1 && this.alts[1], 'win', 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprite, cx - 54, 52, 108, 144);

    drawTextShadow(ctx, `GRACZ ${this.winner + 1} WYGRYWA!`, cx, 18, '#f0c020', 2, 'center');
    drawTextShadow(ctx, `${def.name} '${def.title}'`, cx, 38, '#fff', 1, 'center');
    drawText(ctx, QUIPS[def.id] ?? 'GIT.', cx, 122, '#ffe060', 1, 'center');

    if ((this.t / 30 | 0) % 2 === 0) {
      drawText(ctx, 'START - REWANŻ', cx, 174, '#fff', 1, 'center');
    }
    drawText(ctx, 'LP - ZMIANA POSTACI    HK - MENU', cx, 188, '#b0b0b0', 1, 'center');
  }

  exit() {}
}
