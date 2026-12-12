// Wickfall's shell: boots the canvas, owns the run and the active scene, routes input to it, runs the frame
// loop (update, draw, tooltip) and moves between screens: title, map, combat, reward, rooms, end, deck overlay.
// ?seed=N fixes the run; ?shot=combat|map|reward|end stages that screen for a screenshot (see shots.js).

import { createRun } from './rules/run.js';
import { VIEW } from './core/config.js';
import { createInput } from './core/input.js';
import { createAudio } from './core/audio.js';
import { createFx } from './view/fx.js';
import { createUi } from './view/ui.js';
import { fitCanvas } from './view/canvas.js';
import { createTitleScene } from './scenes/titleScene.js';
import { createMapScene } from './scenes/mapScene.js';
import { createCombatScene } from './scenes/combatScene.js';
import { createRewardScene } from './scenes/rewardScene.js';
import { createHearthScene, createOmenScene, createCacheScene } from './scenes/roomScenes.js';
import { createEndScene } from './scenes/endScene.js';
import { createDeckOverlay } from './scenes/deckOverlay.js';
import { stageShot } from './shots.js';

const SCENES = {
  title: createTitleScene,
  map: createMapScene,
  combat: createCombatScene,
  reward: createRewardScene,
  hearth: createHearthScene,
  omen: createOmenScene,
  cache: createCacheScene,
  end: createEndScene,
};

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
let view = fitCanvas(canvas);
window.addEventListener('resize', () => { view = fitCanvas(canvas); });

const game = {
  run: null,
  scene: null,
  overlay: null,
  fx: createFx(),
  sfx: createAudio(),
  ui: createUi(),
  input: createInput(canvas, () => view),
  announce(text) { status.textContent = text; },
  goto(name, sceneParams = {}) {
    game.overlay = null;
    game.scene = SCENES[name](game, sceneParams);
    game.scene.enter?.();
  },
  newRun(seed) {
    const s = seed ?? (Number.isInteger(seedParam) && !game.run ? seedParam : Math.floor(Math.random() * 1e9));
    game.run = createRun(s);
    game.goto('map');
  },
  /** Start whatever the room the warden just walked into holds. */
  enterRoom(node) {
    if (node.type === 'fight' || node.type === 'elite' || node.type === 'boss') game.goto('combat', { node });
    else game.goto(node.type);
  },
  openDeck(cards, title) { game.overlay = createDeckOverlay(game, { cards, title }); },
  pickCard(cards, title, onPick, opts = {}) { game.overlay = createDeckOverlay(game, { cards, title, onPick, preview: opts.preview }); },
  closeDeck() { game.overlay = null; },
};

const target = () => game.overlay ?? game.scene;
game.input.handlers.down = (x, y) => { game.sfx.unlock(); target()?.onDown?.(x, y); };
game.input.handlers.up = (x, y) => { target()?.onUp?.(x, y); };
game.input.handlers.key = (key) => {
  game.sfx.unlock();
  if ((key === 's' || key === 'S') && !game.overlay) { game.fx.number(1180, 90, game.sfx.toggle() ? 'Sound on' : 'Sound off', '#e8d6b0', { size: 18, vy: -40, vx: 0 }); return; }
  target()?.onKey?.(key);
};
canvas.addEventListener('wheel', (e) => { game.overlay?.onWheel?.(e.deltaY); }, { passive: true });

function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#050407';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(view.dpr * view.scale, 0, 0, view.dpr * view.scale, view.dpr * view.ox, view.dpr * view.oy);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIEW.w, VIEW.h);
  ctx.clip();
  game.ui.begin(game.input.mouse);
  game.scene.draw(ctx);
  if (game.overlay) {
    game.ui.discard();
    game.overlay.draw(ctx);
  }
  game.ui.drawTip(ctx);
  ctx.restore();
}

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!game.overlay) game.scene.update(dt);
  game.fx.update(dt);
  render();
}

if (shot) {
  stageShot(shot, game, Number.isInteger(seedParam) ? seedParam : 1);
  let painted = 0;
  const paint = () => {
    render();
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
} else {
  game.goto('title');
  requestAnimationFrame(frame);
}
