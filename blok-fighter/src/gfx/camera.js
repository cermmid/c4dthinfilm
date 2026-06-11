import { SCREEN_WIDTH, SCREEN_HEIGHT, STAGE_WIDTH } from '../sim/constants.js';
import { GROUND_Y, BG_TOP, BG_BOTTOM, MIN_ZOOM, MAX_ZOOM } from './background.js';

// Street-Fighter-style dynamic camera: zooms with the fighters' separation,
// lifts the framing when someone jumps, and sways gently at idle. The zoom
// used for rendering is quantized to 1/8 steps and the focal point to whole
// world pixels so the pixel art never shimmers; the continuous values only
// live inside the lerp.
const ZOOM_BASE = 1.45;
const ZOOM_DIST = 240;
const EYE_Y = GROUND_Y - 78;

export class Camera {
  reset() {
    this.x = STAGE_WIDTH / 2;
    this.y = EYE_Y;
    this.zoom = 1;
    this.t = 0;
  }

  update(f1, f2) {
    this.t++;
    const dist = Math.abs(f1.x - f2.x);
    const tz = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, ZOOM_BASE - dist / ZOOM_DIST));
    const tx = (f1.x + f2.x) / 2 + Math.sin(this.t / 90) * 1.2;
    const ty = EYE_Y - 0.3 * Math.max(f1.y, f2.y) + Math.sin(this.t / 140) * 0.8;
    this.x += (tx - this.x) * 0.12;
    this.y += (ty - this.y) * 0.1;
    this.zoom += (tz - this.zoom) * 0.08;
  }

  get qzoom() {
    return Math.round(this.zoom * 8) / 8;
  }

  // Focal point clamped so no layer edge shows even at MIN_ZOOM.
  focus() {
    const qz = this.qzoom;
    const halfW = SCREEN_WIDTH / 2 / qz;
    const halfH = SCREEN_HEIGHT / 2 / qz;
    return [
      Math.round(Math.max(halfW, Math.min(STAGE_WIDTH - halfW, this.x))),
      Math.round(Math.max(BG_TOP + halfH, Math.min(BG_BOTTOM - halfH, this.y))),
    ];
  }

  get viewLeft() {
    return this.focus()[0] - SCREEN_WIDTH / 2 / this.qzoom;
  }

  begin(ctx, shakeX = 0, shakeY = 0) {
    const qz = this.qzoom;
    const [fx, fy] = this.focus();
    ctx.save();
    ctx.translate(SCREEN_WIDTH / 2, SCREEN_HEIGHT / 2);
    ctx.scale(qz, qz);
    ctx.translate(-fx + shakeX, -fy + shakeY);
  }

  end(ctx) {
    ctx.restore();
  }
}
