import { SCREEN_WIDTH, SCREEN_HEIGHT } from '../sim/constants.js';

// Internal low-res canvas, blitted to the page canvas at the largest
// integer scale that fits the window — crisp chunky pixels.
export class Renderer {
  constructor(pageCanvas) {
    this.page = pageCanvas;
    this.pageCtx = pageCanvas.getContext('2d');
    this.canvas = document.createElement('canvas');
    this.canvas.width = SCREEN_WIDTH;
    this.canvas.height = SCREEN_HEIGHT;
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

  blit(withScanlines) {
    if (withScanlines) this.ctx.drawImage(this.scanlines, 0, 0);
    this.pageCtx.drawImage(this.canvas, 0, 0, this.page.width, this.page.height);
  }
}
