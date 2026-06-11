// Fixed-timestep loop: rendering follows requestAnimationFrame, the
// simulation always steps at 60 Hz via an accumulator.
const STEP_MS = 1000 / 60;
const MAX_STEPS = 5; // avoid spiral of death after a background tab

export function startLoop({ update, render }) {
  let last = performance.now();
  let acc = 0;

  function frame(now) {
    acc += Math.min(now - last, STEP_MS * MAX_STEPS);
    last = now;
    while (acc >= STEP_MS) {
      update();
      acc -= STEP_MS;
    }
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
