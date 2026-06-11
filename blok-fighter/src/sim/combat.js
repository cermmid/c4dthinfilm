import { STATES, STAGE_WIDTH, WALL_MARGIN, CORNER_EPSILON, CHIP_DAMAGE } from './constants.js';

// Boxes are authored relative to the fighter origin (feet center, y up,
// x toward facing). toWorld flips x for left-facing fighters and returns
// a world-space rect {x1, y1, x2, y2} with y still pointing up.
export function toWorld(box, fighter) {
  const fx = fighter.facing;
  const x1 = fighter.x + (fx === 1 ? box.x : -box.x - box.w);
  return { x1, x2: x1 + box.w, y1: fighter.y + box.y, y2: fighter.y + box.y + box.h };
}

export function overlaps(a, b) {
  return a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2;
}

export function pushbox(fighter) {
  const boxes = fighter.def.pushbox;
  let box;
  if (fighter.y > 0) box = boxes.air;
  else if (fighter.state === STATES.CROUCH || fighter.state === STATES.BLOCK_LOW) box = boxes.crouch;
  else if (isFloored(fighter)) box = boxes.down;
  else box = boxes.stand;
  return { x: -box.w / 2, y: 0, w: box.w, h: box.h };
}

export function hurtboxes(fighter) {
  if (isFloored(fighter)) return []; // grounded/getting-up fighters are invulnerable
  const pb = pushbox(fighter);
  const list = [pb];
  // Extended limb is vulnerable during active frames.
  if (fighter.state === STATES.ATTACK && fighter.move && activePhase(fighter) === 'active') {
    list.push(fighter.move.hitbox);
  }
  return list;
}

export function isFloored(f) {
  return f.state === STATES.KNOCKDOWN || f.state === STATES.GETUP || f.state === STATES.KO;
}

export function activePhase(fighter) {
  const m = fighter.move;
  const t = fighter.moveFrame;
  if (t < m.startup) return 'startup';
  if (t < m.startup + m.active) return 'active';
  return 'recovery';
}

export function atWall(fighter) {
  return fighter.x <= WALL_MARGIN + CORNER_EPSILON ||
    fighter.x >= STAGE_WIDTH - WALL_MARGIN - CORNER_EPSILON;
}

function canBlock(defender) {
  const s = defender.state;
  return defender.holdingBlock && defender.y === 0 && (
    s === STATES.IDLE || s === STATES.WALK_F || s === STATES.WALK_B ||
    s === STATES.CROUCH || s === STATES.BLOCK_HIGH || s === STATES.BLOCK_LOW
  );
}

// Resolves one attacker-vs-defender interaction for the current frame.
// Returns null, or an event describing what happened.
export function tryHit(attacker, defender) {
  if (attacker.state !== STATES.ATTACK || attacker.hasHit) return null;
  if (activePhase(attacker) !== 'active') return null;
  if (defender.invuln > 0) return null;

  const hit = toWorld(attacker.move.hitbox, attacker);
  const hurt = hurtboxes(defender).some((b) => overlaps(hit, toWorld(b, defender)));
  if (!hurt) return null;

  attacker.hasHit = true;
  const move = attacker.move;
  defender.move = null;
  const crouchBlocking = defender.holdingBlock && (defender.state === STATES.CROUCH || defender.state === STATES.BLOCK_LOW);
  const guardOk =
    move.guard === 'low' ? crouchBlocking :
    move.guard === 'overhead' ? !crouchBlocking :
    true; // mid: blockable high or low
  const blocked = canBlock(defender) && guardOk;

  const pushDir = attacker.facing;
  const push = blocked ? move.pushbackBlock : move.pushbackHit;
  if (atWall(defender)) attacker.vx = -pushDir * push; // classic corner rule
  else defender.vx = pushDir * push;

  if (blocked) {
    if (move.special) defender.hp = Math.max(1, defender.hp - CHIP_DAMAGE);
    defender.state = STATES.BLOCKSTUN;
    defender.stun = move.blockstun;
    defender.blockLow = crouchBlocking;
    return { type: 'block' };
  }

  defender.hp = Math.max(0, defender.hp - move.damage);
  defender.comboFlash = 6;

  if (defender.hp <= 0) {
    knockDown(defender, pushDir);
    defender.state = STATES.AIR_HIT;
    return { type: 'ko' };
  }
  if (defender.y > 0 || move.knockdown) {
    knockDown(defender, pushDir);
    return { type: move.damage >= 10 ? 'hitHeavy' : 'hitLight', knockdown: true };
  }
  defender.state = STATES.HITSTUN;
  defender.stun = move.hitstun;
  return { type: move.damage >= 10 ? 'hitHeavy' : 'hitLight' };
}

function knockDown(defender, pushDir) {
  defender.state = STATES.AIR_HIT;
  defender.stateTimer = 0;
  defender.vy = 4.5;
  defender.vx = pushDir * 2.2;
  defender.move = null;
}
