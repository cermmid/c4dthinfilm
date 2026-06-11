// Headless browser smoke test: boots the game in Chromium, walks through
// title -> select -> fight, mashes some buttons, and saves screenshots to
// test/shots/. Fails on any page/console error.
// Run: node test/browser-smoke.mjs   (requires `npx playwright install chromium`)
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';

// Works with a local install or a global one (run with NODE_PATH=$(npm root -g)).
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  console.error('playwright not found — run: NODE_PATH=$(npm root -g) node test/browser-smoke.mjs');
  process.exit(1);
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const shots = join(root, 'test', 'shots');
mkdirSync(shots, { recursive: true });

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript' };
const server = http.createServer(async (req, res) => {
  const path = req.url === '/' ? '/index.html' : req.url.split('?')[0];
  try {
    const data = await readFile(join(root, path));
    res.writeHead(200, { 'Content-Type': MIME[extname(path)] ?? 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404).end('not found');
  }
});
await new Promise((r) => server.listen(0, r));
const url = `http://localhost:${server.address().port}/`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = (name) => page.screenshot({ path: join(shots, name) });

await page.goto(url);
await sleep(800);
await shot('1-title.png');

await page.keyboard.press('Space'); // title -> select
await sleep(500);
await shot('2-select.png');

await page.keyboard.press('KeyT'); // P1 confirms Dresiarz
await page.keyboard.press('KeyI'); // P2 confirms Metal
await sleep(1000);
await shot('3-versus.png');

await sleep(2200); // round intro
await shot('4-round-start.png');

// P1 advances and throws hands; P2 blocks then retaliates.
await page.keyboard.down('KeyD');
await sleep(900);
await page.keyboard.up('KeyD');
await page.keyboard.down('ShiftRight');
for (const key of ['KeyT', 'KeyT', 'KeyH']) {
  await page.keyboard.press(key);
  await sleep(400);
}
await page.keyboard.up('ShiftRight');
await page.keyboard.press('KeyO');
await sleep(300);
await shot('5-fight.png');

// easy special: HP+HK together
await page.keyboard.down('KeyY');
await page.keyboard.down('KeyH');
await sleep(60);
await page.keyboard.up('KeyY');
await page.keyboard.up('KeyH');
await sleep(500);
await shot('6-special.png');

await page.keyboard.press('F1'); // debug boxes
await sleep(200);
await shot('7-debug-boxes.png');

const hud = await page.evaluate(() => {
  const c = document.getElementById('game');
  return { w: c.width, h: c.height };
});
console.log('canvas size:', hud);

await browser.close();
server.close();

if (errors.length) {
  console.error('FAIL — page errors:\n' + errors.join('\n'));
  process.exit(1);
}
console.log('PASS — no console/page errors, screenshots in test/shots/');
