import { startLoop } from './core/loop.js';
import { Input } from './core/input.js';
import { initAudio } from './core/audio.js';
import { Renderer } from './gfx/renderer.js';
import { SpriteBank } from './gfx/sprites.js';
import { Background } from './gfx/background.js';
import { TitleScreen } from './screens/title.js';
import { SelectScreen } from './screens/select.js';
import { FightScreen } from './screens/fight.js';
import { ResultScreen } from './screens/result.js';

const renderer = new Renderer(document.getElementById('game'));
const input = new Input();
input.onFirstKey = initAudio;

const game = {
  renderer,
  input,
  sprites: new SpriteBank(),
  background: new Background(),
  screen: null,
  goto(name, params = {}) {
    this.screen?.exit();
    this.screen = this.screens[name];
    this.screen.enter(params);
  },
};

game.screens = {
  title: new TitleScreen(game),
  select: new SelectScreen(game),
  fight: new FightScreen(game),
  result: new ResultScreen(game),
};
game.goto('title');

startLoop({
  update() {
    game.screen.update(input.poll());
  },
  render() {
    renderer.beginFrame();
    game.screen.render(renderer.ctx);
    renderer.blit(input.toggles.scanlines);
  },
});
