import {
  SCREEN_WIDTH, SCREEN_HEIGHT, STAGE_WIDTH, STATES, PHASES, FIGHT_FRAMES,
} from '../sim/constants.js';
import { Match } from '../sim/match.js';
import { pushbox, hurtboxes, toWorld, activePhase } from '../sim/combat.js';
import { SPRITE_W, SPRITE_H, ORIGIN_X } from '../gfx/sprites.js';
import { GROUND_Y } from '../gfx/background.js';
import { drawHUD } from '../gfx/hud.js';
import { drawTextShadow } from '../gfx/pixelfont.js';
import { playEvents } from '../core/audio.js';

function animFor(f) {
  switch (f.state) {
    case STATES.IDLE: return ['idle', Math.floor(f.stateTimer / 14) % 2];
    case STATES.WALK_F:
    case STATES.WALK_B: return ['walk', Math.floor(f.stateTimer / 7) % 4];
    case STATES.PREJUMP: return ['prejump', 0];
    case STATES.JUMP: return ['jump', 0];
    case STATES.CROUCH: return ['crouch', 0];
    case STATES.ATTACK: {
      const phase = activePhase(f);
      return [f.move.anim, phase === 'startup' ? 0 : phase === 'active' ? 1 : 2];
    }
    case STATES.BLOCK_HIGH: return ['blockHigh', 0];
    case STATES.BLOCK_LOW: return ['blockLow', 0];
    case STATES.BLOCKSTUN: return [f.blockLow ? 'blockLow' : 'blockHigh', 0];
    case STATES.HITSTUN:
    case STATES.AIR_HIT: return ['hit', 0];
    case STATES.KNOCKDOWN: return ['knockdown', 0];
    case STATES.GETUP: return ['getup', 0];
    case STATES.KO: return ['ko', 0];
    case STATES.WIN: return ['win', Math.floor(f.stateTimer / 18) % 2];
    default: return ['idle', 0];
  }
}

export class FightScreen {
  constructor(game) {
    this.game = game;
  }

  enter({ defs, alts }) {
    this.defs = defs;
    this.alts = alts;
    this.match = new Match(defs[0], defs[1]);
    this.camX = (STAGE_WIDTH - SCREEN_WIDTH) / 2;
    this.shake = 0;
    this.sparks = [];
    this.endDelay = 0;
    this.banner = null; // {text, color, frames}
  }

  update(inputs) {
    const m = this.match;
    const events = m.step([inputs[0], inputs[1]]);
    playEvents(events);

    for (const e of events) {
      if (e.type === 'hitLight' || e.type === 'hitHeavy' || e.type === 'block' || e.type === 'ko') {
        const victim = m.fighters.find((f) =>
          [STATES.HITSTUN, STATES.AIR_HIT, STATES.BLOCKSTUN].includes(f.state)) || m.fighters[0];
        this.sparks.push({
          x: victim.x + victim.facing * -8,
          y: victim.y + 30,
          life: 8,
          color: e.type === 'block' ? '#80a0ff' : '#ffe060',
        });
        if (e.type === 'hitHeavy' || e.type === 'ko') this.shake = 10;
      }
      if (e.type === 'special') {
        const f = m.fighters[e.player];
        if (f?.move?.shout) this.banner = { text: f.move.shout, color: '#ffe060', frames: 40, small: true };
      }
    }

    if (this.shake > 0) this.shake--;
    for (const s of this.sparks) s.life--;
    this.sparks = this.sparks.filter((s) => s.life > 0);
    if (this.banner && --this.banner.frames <= 0) this.banner = null;

    // camera follows the midpoint
    const mid = (m.fighters[0].x + m.fighters[1].x) / 2;
    const target = Math.max(0, Math.min(STAGE_WIDTH - SCREEN_WIDTH, mid - SCREEN_WIDTH / 2));
    this.camX += (target - this.camX) * 0.15;

    if (m.phase === PHASES.MATCH_END && ++this.endDelay > 40) {
      this.game.goto('result', {
        defs: this.defs, alts: this.alts, winner: m.winner, rounds: [...m.roundsWon],
      });
    }
  }

  drawFighter(ctx, f, alt) {
    const sx = Math.round(f.x - this.camX);
    const sy = Math.round(GROUND_Y - f.y - SPRITE_H + 1);

    // shadow stays on the ground
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(sx - 10, GROUND_Y - 2, 20, 3);

    const [anim, idx] = animFor(f);
    const sprite = this.game.sprites.get(f.def, alt, anim, idx);
    ctx.save();
    if (f.invuln > 0 && (f.stateTimer & 2)) ctx.globalAlpha = 0.5;
    if (f.comboFlash > 0 && (f.comboFlash & 1)) ctx.globalAlpha = 0.6;
    if (f.facing === 1) {
      ctx.drawImage(sprite, sx - ORIGIN_X, sy, SPRITE_W, SPRITE_H);
    } else {
      ctx.scale(-1, 1);
      ctx.drawImage(sprite, -(sx + ORIGIN_X), sy, SPRITE_W, SPRITE_H);
    }
    ctx.restore();
  }

  drawDebugBoxes(ctx, f) {
    const draw = (box, color) => {
      const r = toWorld(box, f);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.strokeRect(
        Math.round(r.x1 - this.camX) + 0.5, Math.round(GROUND_Y - r.y2) + 0.5,
        r.x2 - r.x1, r.y2 - r.y1,
      );
    };
    draw(pushbox(f), '#80ff80');
    for (const b of hurtboxes(f)) draw(b, '#60a0ff');
    if (f.state === STATES.ATTACK && activePhase(f) === 'active' && !f.hasHit) {
      draw(f.move.hitbox, '#ff4040');
    }
  }

  bannerText() {
    const m = this.match;
    if (m.phase === PHASES.INTRO) {
      return m.phaseTimer < 65
        ? { text: `RUNDA ${m.round}`, color: '#ffe060' }
        : { text: 'WALCZ!', color: '#ff5030' };
    }
    if (m.phase === PHASES.FIGHT && m.phaseTimer < FIGHT_FRAMES) {
      return { text: 'WALCZ!', color: '#ff5030' };
    }
    if (m.phase === PHASES.ROUND_END || m.phase === PHASES.MATCH_END) {
      if (m.phaseTimer < 70 && m.koFlash >= 0 && m.roundWinner !== -1) {
        const ko = m.fighters.some((f) => f.hp <= 0);
        return { text: ko ? 'K.O.!' : 'KONIEC CZASU', color: '#ff5030', big: true };
      }
      if (m.roundWinner === -1) return { text: 'REMIS', color: '#ffe060' };
      return { text: `${this.defs[m.roundWinner].name} WYGRYWA`, color: '#ffe060' };
    }
    return null;
  }

  render(ctx) {
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() * 4 - 2) | 0, (Math.random() * 3 - 1.5) | 0);
    }
    this.game.background.draw(ctx, this.camX);

    // draw the fighter who attacked most recently on top
    const [f1, f2] = this.match.fighters;
    const order = f1.state === STATES.ATTACK ? [f2, f1] : [f1, f2];
    for (const f of order) this.drawFighter(ctx, f, f.playerIndex === 1 && this.alts[1]);

    for (const s of this.sparks) {
      const sx = Math.round(s.x - this.camX);
      const sy = Math.round(GROUND_Y - s.y);
      ctx.fillStyle = s.color;
      const r = 9 - s.life;
      ctx.fillRect(sx - r, sy - 1, r * 2, 3);
      ctx.fillRect(sx - 1, sy - r, 3, r * 2);
    }

    if (this.game.input.toggles.debug) {
      for (const f of this.match.fighters) this.drawDebugBoxes(ctx, f);
    }

    drawHUD(ctx, this.match, this.defs);

    if (this.match.koFlash > 30) {
      ctx.fillStyle = `rgba(255,255,255,${(this.match.koFlash - 30) / 10})`;
      ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    }

    const b = this.banner ?? this.bannerText();
    if (b) {
      const scale = b.big ? 4 : b.small ? 2 : 3;
      drawTextShadow(ctx, b.text, SCREEN_WIDTH / 2, b.small ? 64 : 88, b.color, scale, 'center');
    }
    ctx.restore();
  }

  exit() {}
}
