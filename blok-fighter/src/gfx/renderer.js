import { SCREEN_WIDTH, SCREEN_HEIGHT } from '../sim/constants.js';

// All drawing uses 384x216 "virtual" coordinates, but the internal canvas
// is baked at 2x density so high-detail art (sprites, background) can draw
// finer pixels via explicit destination sizes. A baseline 2x transform set
// in beginFrame() keeps every existing draw call working unchanged.
export const RENDER_SCALE = 2;

export class Renderer {
  constructor(pageCanvas) {
    this.page = pageCanvas;
    this.pageCtx = pageCanvas.getContext('2d');
    this.canvas = document.createElement('canvas');
    this.canvas.width = SCREEN_WIDTH * RENDER_SCALE;
    this.canvas.height = SCREEN_HEIGHT * RENDER_SCALE;
    this.ctx = this.canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;

    this.scanlines = document.createElement('canvas');
    this.scanlines.width = SCREEN_WIDTH;
    this.scanlines.height = SCREEN_HEIGHT;
    const sctx = this.scanlines.getContext('2d');
    sctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let y = 0; y < SCREEN_HEIGHT; y += 2) sctx.fillRect(0, y, SCREEN_WIDTH, 1);

    const fit = () => this.fit();
    window.addEventListener('resize', fit);
    fit();
  }

  fit() {
    const scale = Math.max(1, Math.floor(Math.min(
      window.innerWidth / SCREEN_WIDTH,
      window.innerHeight / SCREEN_HEIGHT,
    )));
    this.page.width = SCREEN_WIDTH * scale;
    this.page.height = SCREEN_HEIGHT * scale;
    this.pageCtx.imageSmoothingEnabled = false;
    this.scale = scale;
  }

  beginFrame() {
    this.ctx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
  }

  blit(withScanlines) {
    if (withScanlines) {
      this.ctx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
      this.ctx.drawImage(this.scanlines, 0, 0);
    }
    this.pageCtx.drawImage(this.canvas, 0, 0, this.page.width, this.page.height);
  }
}
