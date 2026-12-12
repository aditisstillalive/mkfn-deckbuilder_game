// The title screen: the Wickfall's name over its lantern-lit hall, a fan of cards from the pool, how to play in
// three lines, and Begin (Enter). A quick read for a first-time player: what the goal is and which keys work.

import { COLOR, FONT } from '../core/config.js';
import { drawBackdrop } from '../view/backdrop.js';
import { drawCard } from '../view/cardView.js';
import { drawFigure } from '../view/figures.js';
import { label, panel, glow } from '../view/canvas.js';

const SHOWCASE = ['spark', 'flare_burst', 'cinder_toss', 'wildfire', 'supernova'];

export function createTitleScene(game) {
  const { ui, sfx } = game;
  let t = 0;
  const scene = { name: 'title' };
  const begin = () => { sfx.bell(); game.newRun(); };

  scene.update = (dt) => { t += dt; };
  scene.draw = (ctx) => {
    drawBackdrop(ctx, 1, t);
    ctx.fillStyle = 'rgba(8,6,12,0.45)';
    ctx.fillRect(0, 0, 1280, 800);
    glow(ctx, 640, 170, 340, 'rgba(255,170,80,0.25)');
    label(ctx, 'WICKFALL', 640, 150, { size: 108, family: FONT.title, align: 'center', color: '#ffe2a8', outlineWidth: 8 });
    label(ctx, 'Carry the last lantern down the drowned bell-tower and snuff the Unlit Taper.', 640, 226, { size: 20, align: 'center', family: FONT.title, color: '#e8d6c0' });
    drawFigure(ctx, 'hero', 200, 560, 1.4, t);
    drawFigure(ctx, 'taper', 1090, 560, 1.05, t);
    SHOWCASE.forEach((id, i) => {
      const mid = 2;
      drawCard(ctx, { id, up: false, uid: -i }, 640 + (i - mid) * 112, 440 + Math.abs(i - mid) ** 2 * 10 + Math.sin(t * 1.5 + i) * 4, { scale: 0.92, rot: (i - mid) * 0.09 });
    });
    panel(ctx, 340, 600, 600, 96, { fill: 'rgba(16,12,22,0.86)' });
    label(ctx, 'Build Kindle with Sparks, spend it all on a Flare. Read each enemy\'s intent before it hits.', 640, 624, { size: 15, align: 'center', color: '#e8d6c0', maxWidth: 570 });
    label(ctx, 'Mouse: drag a card onto an enemy, or click it then click a target.', 640, 650, { size: 14, align: 'center', color: COLOR.dim, outline: false });
    label(ctx, 'Keys: 1-9 pick a card · arrows aim · Enter play · E end turn · D deck · S sound', 640, 674, { size: 14, align: 'center', color: COLOR.dim, outline: false });
    ui.button(ctx, { x: 520, y: 712, w: 240, h: 60 }, 'Begin the Descent', begin, { primary: true, hot: true, sub: 'Enter', size: 22 });
  };
  scene.onDown = (x, y) => { ui.click(x, y); };
  scene.onKey = (key) => { if (key === 'Enter' || key === ' ') begin(); };
  return scene;
}
