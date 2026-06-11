// Keyboard → two per-player digital input snapshots. Uses event.code so the
// layout (QWERTY/QWERTZ) doesn't matter.
const KEYMAP = [
  { // P1
    up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD',
    lp: 'KeyT', hp: 'KeyY', lk: 'KeyG', hk: 'KeyH',
    block: 'ShiftLeft', start: 'Space',
  },
  { // P2
    up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight',
    lp: 'KeyI', hp: 'KeyO', lk: 'KeyK', hk: 'KeyL',
    block: 'ShiftRight', start: 'Enter',
  },
];

const PREVENT = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter',
  'ShiftLeft', 'ShiftRight',
]);

export class Input {
  constructor() {
    this.held = new Set();
    // Keydowns latched until the next poll, so a tap shorter than one sim
    // frame (16 ms) is never dropped.
    this.latch = new Set();
    this.toggles = { debug: false, scanlines: true };
    this.onFirstKey = null;

    window.addEventListener('keydown', (e) => {
      if (PREVENT.has(e.code)) e.preventDefault();
      if (e.repeat) return;
      if (this.onFirstKey) { this.onFirstKey(); this.onFirstKey = null; }
      if (e.code === 'F1') { this.toggles.debug = !this.toggles.debug; e.preventDefault(); return; }
      if (e.code === 'F2') { this.toggles.scanlines = !this.toggles.scanlines; e.preventDefault(); return; }
      this.held.add(e.code);
      this.latch.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.held.delete(e.code));
    window.addEventListener('blur', () => this.held.clear());
  }

  // Snapshot for one sim step; the sim only ever sees these plain structs.
  poll() {
    const snapshots = KEYMAP.map((map) => {
      const s = {};
      for (const [action, code] of Object.entries(map)) {
        s[action] = this.held.has(code) || this.latch.has(code);
      }
      return s;
    });
    this.latch.clear();
    return snapshots;
  }
}
