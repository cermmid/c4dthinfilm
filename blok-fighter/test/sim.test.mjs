import test from 'node:test';
import assert from 'node:assert/strict';

import { Match } from '../src/sim/match.js';
import { InputBuffer } from '../src/sim/inputbuffer.js';
import { STATES, PHASES, INTRO_FRAMES, ROUND_END_FRAMES } from '../src/sim/constants.js';
import dresiarz from '../src/characters/dresiarz.js';
import metal from '../src/characters/metal.js';

const NEUTRAL = {
  up: false, down: false, left: false, right: false,
  lp: false, hp: false, lk: false, hk: false, block: false, start: false,
};
const I = (o = {}) => ({ ...NEUTRAL, ...o });

function newFight(defA = dresiarz, defB = metal) {
  const m = new Match(defA, defB);
  for (let i = 0; i < INTRO_FRAMES + 1; i++) m.step([I(), I()]);
  assert.equal(m.phase, PHASES.FIGHT);
  return m;
}

function run(m, frames, in1 = I(), in2 = I()) {
  const events = [];
  for (let i = 0; i < frames; i++) events.push(...m.step([in1, in2]));
  return events;
}

test('walking moves the fighter; opponents never overlap', () => {
  const m = newFight();
  const [f1, f2] = m.fighters;
  const x0 = f1.x;
  run(m, 10, I({ right: true }));
  assert.ok(f1.x > x0 + 9 * dresiarz.walkSpeed - 1, 'walked forward');

  run(m, 300, I({ right: true })); // keep pushing into the opponent
  const gap = Math.abs(f2.x - f1.x);
  const minGap = (dresiarz.pushbox.stand.w + metal.pushbox.stand.w) / 2;
  assert.ok(gap >= minGap - 1.5, `bodies separated (gap=${gap})`);
});

test('P2 (facing left) walks in the screen direction of the pressed key', () => {
  const m = newFight();
  const f2 = m.fighters[1];
  assert.equal(f2.facing, -1);

  let x0 = f2.x;
  run(m, 10, I(), I({ left: true }));
  assert.ok(f2.x < x0, 'left key walks left (toward opponent)');

  x0 = f2.x;
  run(m, 10, I(), I({ right: true }));
  assert.ok(f2.x > x0, 'right key walks right (away)');

  // forward jump drifts toward the opponent too
  x0 = f2.x;
  run(m, 30, I(), I({ up: true, left: true }));
  assert.ok(f2.x < x0, 'forward jump drifts left');
});

test('jump arc leaves the ground and returns to it', () => {
  const m = newFight();
  const f1 = m.fighters[0];
  m.step([I({ up: true }), I()]);
  let peak = 0;
  for (let i = 0; i < 90; i++) {
    m.step([I(), I()]);
    peak = Math.max(peak, f1.y);
  }
  assert.ok(peak > 30, `jump reached height (peak=${peak})`);
  assert.equal(f1.y, 0);
  assert.equal(f1.state, STATES.IDLE);
});

test('LP in range hits once for its damage; no double-hit per activation', () => {
  const m = newFight();
  const [f1, f2] = m.fighters;
  f1.x = 200; f2.x = 222;
  const events = run(m, 1, I({ lp: true }));
  const hits = [];
  hits.push(...events.filter((e) => e.type === 'hitLight'));
  // ride out the whole move
  for (let i = 0; i < 20; i++) hits.push(...m.step([I({ lp: false }), I()]).filter((e) => e.type === 'hitLight'));
  assert.equal(hits.length, 1, 'exactly one hit');
  assert.equal(f2.hp, metal.hp - dresiarz.moves.LP.damage);
  assert.equal(f2.state === STATES.HITSTUN || f2.state === STATES.IDLE, true);
});

test('LP out of range whiffs', () => {
  const m = newFight();
  const [f1, f2] = m.fighters;
  f1.x = 100; f2.x = 300;
  run(m, 20, I({ lp: true }));
  assert.equal(f2.hp, metal.hp);
});

test('standing block stops a mid with no damage; blocker enters blockstun', () => {
  const m = newFight();
  const [f1, f2] = m.fighters;
  f1.x = 200; f2.x = 222;
  m.step([I(), I({ block: true })]); // let P2 enter BLOCK_HIGH
  assert.equal(f2.state, STATES.BLOCK_HIGH);
  const events = run(m, 12, I({ lp: true }), I({ block: true }));
  assert.ok(events.some((e) => e.type === 'block'), 'block event fired');
  assert.equal(f2.hp, metal.hp, 'no damage through block');
});

test('crouching low kick beats a standing block', () => {
  const m = newFight();
  const [f1, f2] = m.fighters;
  f1.x = 200; f2.x = 224;
  m.step([I({ down: true }), I({ block: true })]); // P1 crouches, P2 stands blocking
  assert.equal(f1.state, STATES.CROUCH);
  const events = run(m, 14, I({ down: true, lk: true }), I({ block: true }));
  assert.ok(events.some((e) => e.type === 'hitLight' || e.type === 'hitHeavy'),
    'low attack connected');
  assert.ok(f2.hp < metal.hp, 'damage applied');
});

test('crouch-blocking stops the same low kick', () => {
  const m = newFight();
  const [f1, f2] = m.fighters;
  f1.x = 200; f2.x = 224;
  m.step([I({ down: true }), I({ down: true, block: true })]);
  const events = run(m, 14, I({ down: true, lk: true }), I({ down: true, block: true }));
  assert.ok(events.some((e) => e.type === 'block'));
  assert.equal(f2.hp, metal.hp);
});

test('special chips through block', () => {
  const m = newFight();
  const [f1, f2] = m.fighters;
  f1.x = 200; f2.x = 230;
  m.step([I(), I({ block: true })]);
  const events = run(m, 40, I({ hp: true, hk: true }), I({ block: true }));
  assert.ok(events.some((e) => e.type === 'block'));
  assert.ok(f2.hp < metal.hp && f2.hp >= metal.hp - 2, `chip damage only (hp=${f2.hp})`);
});

test('two-button easy special triggers the special move', () => {
  const m = newFight();
  const f1 = m.fighters[0];
  m.step([I({ hp: true, hk: true }), I()]);
  assert.equal(f1.state, STATES.ATTACK);
  assert.equal(f1.move.special, true);
});

test('QCF motion matching: clean and sloppy inputs match, walk-then-crouch does not', () => {
  // clean: down, down-forward, forward
  let b = new InputBuffer();
  for (const d of [{ down: true }, { down: true, right: true }, { right: true }]) b.push(I(d), 1);
  assert.equal(b.matchMotion(['D', 'F']), true, 'clean QCF');

  // sloppy keyboard: down released before forward pressed (neutral gap)
  b = new InputBuffer();
  for (const d of [{ down: true }, { down: true }, {}, { right: true }]) b.push(I(d), 1);
  assert.equal(b.matchMotion(['D', 'F']), true, 'sloppy QCF with neutral gap');

  // false positive check: walking forward then crouching (F before D)
  b = new InputBuffer();
  for (const d of [{ right: true }, { right: true }, { down: true }, { down: true }]) b.push(I(d), 1);
  assert.equal(b.matchMotion(['D', 'F']), false, 'walk-then-crouch must not match');

  // facing left: "forward" is the left key
  b = new InputBuffer();
  for (const d of [{ down: true }, { left: true }]) b.push(I(d), -1);
  assert.equal(b.matchMotion(['D', 'F']), true, 'QCF is facing-relative');
});

test('QCF + punch performs the special in a real match', () => {
  const m = newFight();
  const f1 = m.fighters[0];
  m.step([I({ down: true }), I()]);
  m.step([I({ down: true, right: true }), I()]);
  m.step([I({ right: true, lp: true }), I()]);
  assert.equal(f1.state, STATES.ATTACK);
  assert.equal(f1.move.special, true, 'special, not a walking LP');
});

test('KO ends the round; two rounds win the match', () => {
  const m = newFight();
  const [f1, f2] = m.fighters;

  const winRound = () => {
    f1.x = 200; f2.x = 222;
    f2.hp = 1;
    run(m, 30, I({ lp: true }));
    assert.equal(m.phase, PHASES.ROUND_END);
    run(m, ROUND_END_FRAMES + 5);
  };

  winRound();
  assert.deepEqual(m.roundsWon, [1, 0]);
  assert.equal(m.phase, PHASES.INTRO, 'next round intro');
  run(m, INTRO_FRAMES + 1);

  winRound();
  assert.deepEqual(m.roundsWon, [2, 0]);
  assert.equal(m.phase, PHASES.MATCH_END);
  assert.equal(m.winner, 0);
});

test('time over awards the round to the healthier fighter', () => {
  const m = newFight();
  m.fighters[1].hp = 40;
  m.timer = 1;
  m.step([I(), I()]);
  assert.equal(m.phase, PHASES.ROUND_END);
  assert.equal(m.roundWinner, 0);
  assert.deepEqual(m.roundsWon, [1, 0]);
});

test('getup invulnerability: a meaty attack whiffs during getup', () => {
  const m = newFight();
  const [f1, f2] = m.fighters;
  f1.x = 200; f2.x = 226;
  // knock P2 down with HK
  run(m, 40, I({ hk: true }));
  assert.ok([STATES.AIR_HIT, STATES.KNOCKDOWN, STATES.GETUP].includes(f2.state));
  const hpAfterKnockdown = f2.hp;
  // hammer LP while P2 is down and getting up
  run(m, 60, I({ lp: true }));
  assert.equal(f2.hp, hpAfterKnockdown, 'no hits while down/getting up');
});
