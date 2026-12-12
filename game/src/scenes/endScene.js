// The end of a run, won or lost: the route walked traced on a small map, the run's numbers, the final deck and
// the charms carried, then New Run (Enter).

import { COLOR, FONT } from '../core/config.js';
import { CHARMS } from '../data/charms.js';
import { drawBackdrop } from '../view/backdrop.js';
import { drawCard } from '../view/cardView.js';
import { drawMap } from '../view/mapView.js';
import { drawGlyph } from '../view/glyphs.js';
import { drawFigure } from '../view/figures.js';
import { label, panel, glow } from '../view/canvas.js';
import { CARDS } from '../data/cards.js';

export function createEndScene(game, params) {
  const { run, ui, fx } = game;
  const won = params.won;
  let t = 0;
  const scene = { name: 'end' };
  run.over = won ? 'won' : 'lost';

  scene.enter = () => game.announce(won ? 'Victory. The Unlit Taper is snuffed.' : 'Your light fades. The run is over.');
  scene.update = (dt) => { t += dt; if (won && Math.random() < dt * 6) fx.embers(640, 800, 1200, 2, '#ffcf5a'); };
  scene.draw = (ctx) => {
    drawBackdrop(ctx, 13, t);
    ctx.fillStyle = won ? 'rgba(20,12,6,0.6)' : 'rgba(12,4,8,0.72)';
    ctx.fillRect(0, 0, 1280, 800);
    glow(ctx, 640, 80, 360, won ? 'rgba(255,200,100,0.35)' : 'rgba(200,40,60,0.25)');
    label(ctx, won ? 'The Taper Is Snuffed' : 'Your Light Fades', 640, 66, { size: 52, family: FONT.title, align: 'center', color: won ? '#ffe2a8' : '#ff8a9a', outlineWidth: 6 });
    label(ctx, won ? `Run complete: all 13 floors of the Wickfall cleared (seed ${run.seed})` : `Fell on floor ${run.floor()} of 13${params.enemy ? ` · ${params.enemy}` : ''}`, 640, 112, { size: 17, align: 'center', color: '#e8d6c0' });

    // Route.
    panel(ctx, 30, 140, 380, 640, { fill: 'rgba(16,12,22,0.88)', stroke: 'rgba(201,162,90,0.45)' });
    label(ctx, 'THE ROAD WALKED', 220, 162, { size: 12, align: 'center', color: COLOR.gold, outline: false });
    drawMap(ctx, run, { t, transform: { x: 4, y: 110, s: 0.46, sy: 0.84 }, options: [] });
    label(ctx, `${run.path.length} rooms · ${run.stats.fights} fights · ${run.stats.elites} elites`, 220, 764, { size: 13, align: 'center', color: COLOR.dim, outline: false });

    // Numbers.
    panel(ctx, 430, 140, 420, 300, { fill: 'rgba(16,12,22,0.88)', stroke: 'rgba(201,162,90,0.45)' });
    label(ctx, 'RUN TOTALS', 640, 162, { size: 12, align: 'center', color: COLOR.gold, outline: false });
    const rows = [
      ['Floors cleared', `${won ? 13 : Math.max(0, run.floor() - 1)} / 13`], ['Damage dealt', run.stats.dealt], ['Damage taken', run.stats.taken],
      ['Cards played', run.stats.played], ['Biggest hit', run.stats.biggest], ['Turns fought', run.stats.turns], ['Gold earned', run.stats.gold], ['Cards added', run.stats.cardsAdded],
    ];
    rows.forEach(([name, value], i) => {
      const y = 194 + i * 30;
      label(ctx, name, 456, y, { size: 16, color: '#e8d6c0', outline: false });
      label(ctx, String(value), 824, y, { size: 20, align: 'right', weight: '900', color: i === 1 || i === 4 ? '#ffcf5a' : '#f3e9d8' });
    });

    // Charms.
    panel(ctx, 870, 140, 380, 300, { fill: 'rgba(16,12,22,0.88)', stroke: 'rgba(201,162,90,0.45)' });
    label(ctx, `CHARMS CARRIED · ${run.charms.length}`, 1060, 162, { size: 12, align: 'center', color: COLOR.gold, outline: false });
    run.charms.slice(0, 7).forEach((id, i) => {
      const ch = CHARMS[id];
      const y = 194 + i * 34;
      drawGlyph(ctx, ch.glyph, 898, y, 22, ch.color);
      label(ctx, ch.name, 918, y - 6, { size: 14, color: ch.color, outline: false });
      label(ctx, ch.desc, 918, y + 9, { size: 11, color: COLOR.dim, outline: false, weight: 'normal', maxWidth: 320 });
    });
    drawFigure(ctx, won ? 'hero' : 'taper', 1160, 430, won ? 0.8 : 0.5, t);

    // Final deck.
    panel(ctx, 430, 456, 820, 254, { fill: 'rgba(16,12,22,0.88)', stroke: 'rgba(201,162,90,0.45)' });
    label(ctx, `FINAL DECK · ${run.deck.length} CARDS`, 840, 476, { size: 12, align: 'center', color: COLOR.gold, outline: false });
    const deck = run.deck.slice().sort((a, b) => CARDS[b.id].rarity.localeCompare(CARDS[a.id].rarity) || CARDS[a.id].name.localeCompare(CARDS[b.id].name));
    const perRow = Math.ceil(deck.length / 2);
    const step = Math.min(82, 740 / Math.max(1, perRow - 1));
    deck.forEach((card, i) => {
      const row = i < perRow ? 0 : 1;
      const col = row ? i - perRow : i;
      drawCard(ctx, card, 478 + col * step, 545 + row * 112, { scale: 0.48 });
    });

    ui.button(ctx, { x: 740, y: 724, w: 200, h: 54 }, 'New Run', () => game.newRun(), { primary: true, hot: true, sub: 'Enter', size: 21 });
    ui.button(ctx, { x: 960, y: 724, w: 160, h: 54 }, 'Title', () => game.goto('title'), { sub: 'Esc', size: 19 });
    fx.draw(ctx);
  };
  scene.onDown = (x, y) => { ui.click(x, y); };
  scene.onKey = (key) => {
    if (key === 'Enter') game.newRun();
    else if (key === 'Escape') game.goto('title');
  };
  return scene;
}
