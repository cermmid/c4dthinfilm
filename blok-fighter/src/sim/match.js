import {
  STATES, PHASES, STAGE_WIDTH, WALL_MARGIN, MAX_SEPARATION,
  ROUND_SECONDS, ROUNDS_TO_WIN, INTRO_FRAMES, ROUND_END_FRAMES,
} from './constants.js';
import { createFighter, resetFighter, updateFighter, canAct } from './fighter.js';
import { pushbox, toWorld, overlaps, tryHit, isFloored } from './combat.js';

const NEUTRAL_INPUT = Object.freeze({
  up: false, down: false, left: false, right: false,
  lp: false, hp: false, lk: false, hk: false, block: false, start: false,
});

const START_X = [STAGE_WIDTH / 2 - 80, STAGE_WIDTH / 2 + 80];

export class Match {
  constructor(defP1, defP2) {
    this.fighters = [
      createFighter(defP1, START_X[0], 1),
      createFighter(defP2, START_X[1], -1),
    ];
    this.fighters[0].playerIndex = 0;
    this.fighters[1].playerIndex = 1;
    this.roundsWon = [0, 0];
    this.round = 1;
    this.phase = PHASES.INTRO;
    this.phaseTimer = 0;
    this.timer = ROUND_SECONDS * 60;
    this.winner = -1;       // match winner index, -1 until decided
    this.roundWinner = -1;  // last round winner, -1 for draw
    this.koFlash = 0;
  }

  get timerSeconds() {
    return Math.ceil(this.timer / 60);
  }

  startRound() {
    resetFighter(this.fighters[0], START_X[0], 1);
    resetFighter(this.fighters[1], START_X[1], -1);
    this.phase = PHASES.INTRO;
    this.phaseTimer = 0;
    this.timer = ROUND_SECONDS * 60;
  }

  step(inputs) {
    const events = [];
    this.phaseTimer++;
    if (this.koFlash > 0) this.koFlash--;
    const [f1, f2] = this.fighters;

    switch (this.phase) {
      case PHASES.INTRO:
        if (this.phaseTimer >= INTRO_FRAMES) {
          this.phase = PHASES.FIGHT;
          this.phaseTimer = 0;
          events.push({ type: 'fight' });
        } else if (this.phaseTimer === 1) {
          events.push({ type: 'roundStart', round: this.round });
        }
        break;

      case PHASES.FIGHT: {
        updateFighter(f1, inputs[0], events);
        updateFighter(f2, inputs[1], events);
        this.resolvePhysics();

        const e1 = tryHit(f1, f2);
        const e2 = tryHit(f2, f1);
        for (const e of [e1, e2]) if (e) events.push(e);

        const koed = this.fighters.findIndex((f) => f.hp <= 0);
        if (koed !== -1) {
          this.endRound(1 - koed, events, 'ko');
          break;
        }

        if (--this.timer <= 0) {
          const w = f1.hp > f2.hp ? 0 : f2.hp > f1.hp ? 1 : -1;
          this.endRound(w, events, 'timeover');
        }
        break;
      }

      case PHASES.ROUND_END: {
        // Loser finishes falling; winner poses. Inputs ignored.
        for (const f of this.fighters) {
          if (f.state === STATES.AIR_HIT || f.state === STATES.KNOCKDOWN || f.state === STATES.ATTACK) {
            updateFighter(f, NEUTRAL_INPUT, events);
          }
        }
        if (this.roundWinner !== -1) {
          const w = this.fighters[this.roundWinner];
          if (this.phaseTimer > 60 && canAct(w)) w.state = STATES.WIN;
        }
        if (this.phaseTimer >= ROUND_END_FRAMES) {
          if (this.roundsWon[0] >= ROUNDS_TO_WIN || this.roundsWon[1] >= ROUNDS_TO_WIN) {
            this.phase = PHASES.MATCH_END;
            this.winner = this.roundsWon[0] >= ROUNDS_TO_WIN ? 0 : 1;
            events.push({ type: 'matchEnd', winner: this.winner });
          } else {
            this.round++;
            this.startRound();
          }
        }
        break;
      }

      case PHASES.MATCH_END:
        break;
    }
    return events;
  }

  endRound(winnerIndex, events, how) {
    this.phase = PHASES.ROUND_END;
    this.phaseTimer = 0;
    this.roundWinner = winnerIndex;
    if (winnerIndex !== -1) this.roundsWon[winnerIndex]++;
    else { this.roundsWon[0]++; this.roundsWon[1]++; } // double KO / draw
    if (how === 'ko') this.koFlash = 40;
    events.push({ type: how === 'ko' ? 'ko' : 'timeover', winner: winnerIndex });
  }

  resolvePhysics() {
    const [f1, f2] = this.fighters;

    // Bodies cannot overlap: separate along x, half and half.
    const b1 = toWorld(pushbox(f1), f1);
    const b2 = toWorld(pushbox(f2), f2);
    if (overlaps(b1, b2)) {
      const overlap = Math.min(b1.x2, b2.x2) - Math.max(b1.x1, b2.x1);
      const dir = f1.x <= f2.x ? 1 : -1;
      f1.x -= (dir * overlap) / 2;
      f2.x += (dir * overlap) / 2;
    }

    // Stage walls.
    for (const f of this.fighters) {
      f.x = Math.max(WALL_MARGIN, Math.min(STAGE_WIDTH - WALL_MARGIN, f.x));
    }

    // Cornered fighters can't be pushed through walls; shove the other back.
    if (overlaps(toWorld(pushbox(f1), f1), toWorld(pushbox(f2), f2))) {
      const wide = pushbox(f1).w / 2 + pushbox(f2).w / 2;
      if (f1.x <= f2.x) {
        if (f1.x <= WALL_MARGIN) f2.x = f1.x + wide;
        else if (f2.x >= STAGE_WIDTH - WALL_MARGIN) f1.x = f2.x - wide;
      } else {
        if (f2.x <= WALL_MARGIN) f1.x = f2.x + wide;
        else if (f1.x >= STAGE_WIDTH - WALL_MARGIN) f2.x = f1.x - wide;
      }
    }

    // Keep both fighters on one screen.
    if (Math.abs(f1.x - f2.x) > MAX_SEPARATION) {
      const mid = (f1.x + f2.x) / 2;
      const half = MAX_SEPARATION / 2;
      f1.x = f1.x < f2.x ? mid - half : mid + half;
      f2.x = f2.x < f1.x ? mid - half : mid + half;
    }

    // Auto-face the opponent when grounded and free to act.
    for (const [f, opp] of [[f1, f2], [f2, f1]]) {
      if (f.y === 0 && canAct(f) && !isFloored(f)) {
        f.facing = opp.x >= f.x ? 1 : -1;
      }
    }
  }
}
