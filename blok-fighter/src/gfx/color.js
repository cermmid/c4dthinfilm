// Hex color helpers for programmatic shading tones. Highlights mix toward a
// warm white so they read as low dusk sunlight rather than bleach; shadows
// scale toward black. Used at sprite/background bake time only.
const WARM_WHITE = [255, 240, 224];

export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex([r, g, b]) {
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

export function lighten(hex, amt) {
  return rgbToHex(hexToRgb(hex).map((v, i) => Math.round(v + (WARM_WHITE[i] - v) * amt)));
}

export function darken(hex, amt) {
  return rgbToHex(hexToRgb(hex).map((v) => Math.round(v * (1 - amt))));
}

export { WARM_WHITE };
