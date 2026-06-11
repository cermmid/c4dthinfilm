import {
  STATES, GRAVITY, PREJUMP_FRAMES, JUMP_DRIFT, PUSHBACK_FRICTION,
  KNOCKDOWN_FRAMES, GETUP_FRAMES, GETUP_INVULN_FRAMES,
} from './constants.js';
import { InputBuffer } from './inputbuffer.js';

export function createFighter(def, x, facing) {
  return {
    def,
    x,
    y: 0,
    vx: 0,
    vy: 0,
    facing,
    hp: def.hp,
    state: STATES.IDLE,
    stateTimer: 0,
    move: null,
    moveFrame: 0,
    hasHit: false,
    holdingBlock: false,
    blockLow: false,
    stun: 0,
    invuln: 0,
    comboFlash: 0,
    airAttackUsed: false,
    jumpDir: 0,
    playerIndex: 0,
    buffer: new InputBuffer(),
  };
}

export function resetFighter(f, x, facing) {
  Object.assign(f, {
    x, facing, y: 0, vx: 0, vy: 0, hp: f.def.hp,
    state: STATES.IDLE, stateTimer: 0, move: null, moveFrame: 0,
    hasHit: false, holdingBlock: false, blockLow: false, stun: 0,
    invuln: 0, comboFlash: 0, airAttackUsed: false, jumpDir: 0,
  });
  f.buffer = new InputBuffer();
}

const NEUTRAL_STATES = new Set([
  STATES.IDLE, STATES.WALK_F, STATES.WALK_B, STATES.CROUCH,
  STATES.BLOCK_HIGH, STATES.BLOCK_LOW,
]);

export function canAct(f) {
  return NEUTRAL_STATES.has(f.state);
}

// Crouching normals reuse the standing move with a lowered hitbox;
// crouching kicks hit low. Keeps character data volume down.
function crouchVariant(move, isKick) {
  return {
    ...move,
    hitbox: { ...move.hitbox, y: Math.max(0, move.hitbox.y - 14) },
    guard: isKick ? 'low' : 'mid',
    anim: 'c_' + move.anim,
  };
}

function startMove(f, move, events) {
  f.state = STATES.ATTACK;
  f.move = move;
  f.moveFrame = 0;
  f.hasHit = false;
  f.vx = move.lunge ? f.facing * move.lunge : 0;
  events.push({ type: move.special ? 'special' : 'whiff', player: f.playerIndex });
}

function pickAttack(f, input, events) {
  const b = f.buffer;
  const moves = f.def.moves;
  // Use this frame's input, not last frame's state: a QCF ends with Down
  // released, and the special must still come out.
  const crouching = input.down;

  // Specials take priority over normals on the same press.
  const punchPressed = b.pressed('lp') || b.pressed('hp');
  const sp = moves.SP;
  if (!crouching && sp) {
    const motionDone = b.matchMotion(sp.motion) &&
      (sp.button === 'P' ? punchPressed : b.pressed('lk') || b.pressed('hk'));
    if (motionDone || b.easySpecial()) {
      startMove(f, sp, events);
      return true;
    }
  }

  let move = null;
  if (b.pressed('lp')) move = moves.LP;
  else if (b.pressed('hp')) move = moves.HP;
  else if (b.pressed('lk')) move = moves.LK;
  else if (b.pressed('hk')) move = moves.HK;
  if (!move) return false;

  startMove(f, crouching ? crouchVariant(move, move === moves.LK || move === moves.HK) : move, events);
  return true;
}

function applyGravity(f) {
  f.y += f.vy;
  f.vy -= GRAVITY;
  if (f.y <= 0) {
    f.y = 0;
    f.vy = 0;
    return true; // landed this frame
  }
  return false;
}

export function updateFighter(f, input, events) {
  f.holdingBlock = input.block;
  f.buffer.push(input, f.facing);
  if (f.invuln > 0) f.invuln--;
  if (f.comboFlash > 0) f.comboFlash--;
  f.stateTimer++;

  const fwd = f.facing === 1 ? input.right : input.left;
  const back = f.facing === 1 ? input.left : input.right;

  switch (f.state) {
    case STATES.IDLE:
    case STATES.WALK_F:
    case STATES.WALK_B:
    case STATES.BLOCK_HIGH: {
      f.vx = 0;
      if (pickAttack(f, input, events)) break;
      if (input.down) {
        f.state = input.block ? STATES.BLOCK_LOW : STATES.CROUCH;
        break;
      }
      if (input.up) {
        f.state = STATES.PREJUMP;
        f.stateTimer = 0;
        // bake facing in at takeoff so mid-air facing flips can't bend the arc
        f.jumpDir = fwd ? f.facing : back ? -f.facing : 0;
        break;
      }
      if (input.block) {
        f.state = STATES.BLOCK_HIGH;
        break;
      }
      if (fwd) {
        f.state = STATES.WALK_F;
        f.x += f.def.walkSpeed * f.facing;
      } else if (back) {
        f.state = STATES.WALK_B;
        f.x -= f.def.walkSpeed * 0.8 * f.facing;
      } else {
        f.state = STATES.IDLE;
      }
      break;
    }

    case STATES.CROUCH:
    case STATES.BLOCK_LOW: {
      f.vx = 0;
      if (pickAttack(f, input, events)) break;
      if (!input.down) {
        f.state = STATES.IDLE;
        break;
      }
      f.state = input.block ? STATES.BLOCK_LOW : STATES.CROUCH;
      break;
    }

    case STATES.PREJUMP:
      if (f.stateTimer >= PREJUMP_FRAMES) {
        f.state = STATES.JUMP;
        f.vy = f.def.jumpVy;
        f.vx = f.jumpDir * JUMP_DRIFT;
        f.y = 0.01;
      }
      break;

    case STATES.JUMP: {
      // Air normals: kicks only, single use per jump.
      if (!f.airAttackUsed && (f.buffer.pressed('lk') || f.buffer.pressed('hk'))) {
        f.airAttackUsed = true;
        startMove(f, f.def.moves.JK, events);
        break;
      }
      f.x += f.vx;
      if (applyGravity(f)) {
        f.state = STATES.IDLE;
        f.vx = 0;
        f.airAttackUsed = false;
      }
      break;
    }

    case STATES.ATTACK: {
      f.moveFrame++;
      const m = f.move;
      const airborne = f.y > 0 || m === f.def.moves.JK;
      if (airborne) {
        f.x += f.vx;
        if (applyGravity(f)) {
          f.state = STATES.IDLE;
          f.move = null;
          f.vx = 0;
          f.airAttackUsed = false;
          break;
        }
      } else {
        f.x += f.vx;
        f.vx *= m.lunge ? 0.9 : PUSHBACK_FRICTION;
      }
      if (!airborne && f.moveFrame >= m.startup + m.active + m.recovery) {
        f.state = STATES.IDLE;
        f.move = null;
        f.vx = 0;
      }
      break;
    }

    case STATES.HITSTUN:
    case STATES.BLOCKSTUN:
      f.x += f.vx;
      f.vx *= PUSHBACK_FRICTION;
      if (--f.stun <= 0) {
        f.state = f.state === STATES.BLOCKSTUN
          ? (f.blockLow ? STATES.BLOCK_LOW : STATES.BLOCK_HIGH)
          : STATES.IDLE;
        f.stateTimer = 0;
        f.vx = 0;
      }
      break;

    case STATES.AIR_HIT:
      f.x += f.vx;
      if (applyGravity(f)) {
        f.vx = 0;
        if (f.hp <= 0) {
          f.state = STATES.KO;
        } else {
          f.state = STATES.KNOCKDOWN;
          f.stateTimer = 0;
        }
        events.push({ type: 'land', player: f.playerIndex });
      }
      break;

    case STATES.KNOCKDOWN:
      if (f.stateTimer >= KNOCKDOWN_FRAMES) {
        f.state = STATES.GETUP;
        f.stateTimer = 0;
        f.invuln = GETUP_INVULN_FRAMES;
      }
      break;

    case STATES.GETUP:
      if (f.stateTimer >= GETUP_FRAMES) {
        f.state = STATES.IDLE;
        f.stateTimer = 0;
      }
      break;

    case STATES.KO:
    case STATES.WIN:
      break;
  }
}
