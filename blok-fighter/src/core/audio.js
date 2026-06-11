// Procedural retro SFX — no samples, just oscillators and noise bursts.
// The AudioContext is created lazily on the first keypress (autoplay policy).
let ctx = null;
let noiseBuffer = null;

export function initAudio() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  } catch {
    ctx = null;
  }
}

function env(node, t0, attack, decay, peak = 0.4) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(peak, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);
  node.connect(g).connect(ctx.destination);
  return g;
}

function osc(type, freq, t0, dur, slideTo = null, peak = 0.3) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) o.frequency.exponentialRampToValueAtTime(Math.max(slideTo, 1), t0 + dur);
  env(o, t0, 0.005, dur, peak);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

function noise(t0, dur, filterFreq, type = 'lowpass', peak = 0.35) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = filterFreq;
  src.connect(f);
  env(f, t0, 0.002, dur, peak);
  src.start(t0);
  src.stop(t0 + dur + 0.05);
}

export const sfx = {
  menuBlip() { if (ctx) osc('square', 660, ctx.currentTime, 0.05, null, 0.15); },
  select() { if (ctx) { osc('square', 440, ctx.currentTime, 0.06, null, 0.15); osc('square', 880, ctx.currentTime + 0.07, 0.1, null, 0.15); } },
  hitLight() { if (ctx) { noise(ctx.currentTime, 0.08, 1200); osc('square', 160, ctx.currentTime, 0.08, 60, 0.25); } },
  hitHeavy() { if (ctx) { noise(ctx.currentTime, 0.16, 800); osc('square', 120, ctx.currentTime, 0.16, 40, 0.35); } },
  block() { if (ctx) noise(ctx.currentTime, 0.05, 2500, 'highpass', 0.18); },
  whiff() { if (ctx) noise(ctx.currentTime, 0.07, 3500, 'highpass', 0.08); },
  special() { if (ctx) osc('sawtooth', 180, ctx.currentTime, 0.25, 720, 0.22); },
  land() { if (ctx) noise(ctx.currentTime, 0.06, 500, 'lowpass', 0.2); },
  ko() {
    if (!ctx) return;
    osc('square', 500, ctx.currentTime, 0.7, 50, 0.3);
    noise(ctx.currentTime + 0.05, 0.5, 900, 'lowpass', 0.3);
  },
  announce() {
    if (!ctx) return;
    osc('square', 523, ctx.currentTime, 0.12, null, 0.2);
    osc('square', 784, ctx.currentTime + 0.14, 0.2, null, 0.2);
  },
  timeover() { if (ctx) osc('square', 400, ctx.currentTime, 0.5, 100, 0.25); },
};

// Sim event types → sounds; the fight screen calls this each step.
const EVENT_SFX = {
  hitLight: 'hitLight',
  hitHeavy: 'hitHeavy',
  block: 'block',
  whiff: 'whiff',
  special: 'special',
  land: 'land',
  ko: 'ko',
  fight: 'announce',
  roundStart: 'announce',
  timeover: 'timeover',
};

export function playEvents(events) {
  for (const e of events) {
    const name = EVENT_SFX[e.type];
    if (name) sfx[name]();
  }
}
