import { BUFFER_SIZE, SPECIAL_WINDOW, EASY_SPECIAL_GAP } from './constants.js';

// Directions are stored in numpad notation, attacker-relative:
// 6 is always "toward the opponent" regardless of which way the fighter faces.
export function toNumpad(input, facing) {
  const fwd = facing === 1 ? input.right : input.left;
  const back = facing === 1 ? input.left : input.right;
  let dir = 5;
  if (input.up) dir = fwd ? 9 : back ? 7 : 8;
  else if (input.down) dir = fwd ? 3 : back ? 1 : 2;
  else if (fwd) dir = 6;
  else if (back) dir = 4;
  return dir;
}

// Motion steps name groups of acceptable numpad directions, so a keyboard
// player who releases Down before pressing Forward still completes a QCF.
const STEP_GROUPS = {
  D: [1, 2, 3],
  F: [6],
  B: [4],
  U: [7, 8, 9],
};

export class InputBuffer {
  constructor() {
    this.dirs = new Array(BUFFER_SIZE).fill(5);
    this.head = 0;
    this.frame = 0;
    this.lastPress = { lp: -99, hp: -99, lk: -99, hk: -99 };
    this.prev = { lp: false, hp: false, lk: false, hk: false };
  }

  push(input, facing) {
    this.head = (this.head + 1) % BUFFER_SIZE;
    this.dirs[this.head] = toNumpad(input, facing);
    for (const b of ['lp', 'hp', 'lk', 'hk']) {
      if (input[b] && !this.prev[b]) this.lastPress[b] = this.frame;
      this.prev[b] = input[b];
    }
    this.frame++;
  }

  pressed(button) {
    return this.lastPress[button] === this.frame - 1;
  }

  // True when both heavy buttons were pressed within EASY_SPECIAL_GAP frames
  // and one of them was pressed this frame.
  easySpecial() {
    const { hp, hk } = this.lastPress;
    return (this.pressed('hp') || this.pressed('hk')) &&
      Math.abs(hp - hk) < EASY_SPECIAL_GAP;
  }

  // Matches `motion` (e.g. ['D','F']) as an in-order subsequence of the
  // direction history within SPECIAL_WINDOW frames, oldest to newest.
  matchMotion(motion) {
    const window = Math.min(SPECIAL_WINDOW, BUFFER_SIZE);
    let step = 0;
    for (let i = window - 1; i >= 0; i--) {
      const dir = this.dirs[(this.head - i + BUFFER_SIZE * 2) % BUFFER_SIZE];
      if (STEP_GROUPS[motion[step]].includes(dir)) {
        step++;
        if (step === motion.length) return true;
      }
    }
    return false;
  }
}
