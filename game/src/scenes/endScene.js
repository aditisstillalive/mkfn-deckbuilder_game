// The end of a run, won or lost: the route walked traced on a small map, the run's numbers, the final deck and
// the charms carried, then New Run (Enter).

import { COLOR, FONT, TYPE_COLORS } from '../core/config.js';
import { CHARMS } from '../data/charms.js';
import { drawBackdrop } from '../view/backdrop.js';
import { drawCard } from '../view/cardView.js';
import { drawMap } from '../view/mapView.js';
import { drawGlyph } from '../view/glyphs.js';
import { drawFigure } from '../view/figures.js';
import { label, labelWrapped, panel, glow } from '../view/canvas.js';
import { CARDS, cardName } from '../data/cards.js';

/** "1 elite", "8 fights". */
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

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
    label(ctx, [count(run.path.length, 'room'), count(run.stats.fights, 'fight'), count(run.stats.elites, 'elite')].join(' · '), 220, 764, { size: 13, align: 'center', color: COLOR.dim, outline: false });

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
    // With few charms the hero stands in the corner; with many the list takes the whole panel.
    const roomy = run.charms.length <= 3;
    let cy = 186;
    run.charms.slice(0, 6).forEach((id) => {
      const ch = CHARMS[id];
      drawGlyph(ctx, ch.glyph, 898, cy + 6, 22, ch.color);
      label(ctx, ch.name, 918, cy, { size: 14, color: ch.color, outline: false });
      const n = labelWrapped(ctx, ch.desc, 918, cy + 16, roomy ? 220 : 320, { size: 11, lineHeight: 13, maxLines: 2, color: COLOR.dim, outline: false, weight: 'normal' });
      cy += 24 + n * 13;
    });
    if (run.charms.length > 6) label(ctx, `+${run.charms.length - 6} more`, 918, cy, { size: 12, color: COLOR.dim, outline: false });
    if (roomy) drawFigure(ctx, won ? 'hero' : 'taper', 1160, 430, won ? 0.8 : 0.5, t);

    // Final deck.
    panel(ctx, 430, 456, 820, 254, { fill: 'rgba(16,12,22,0.88)', stroke: 'rgba(201,162,90,0.45)' });
    label(ctx, `FINAL DECK · ${run.deck.length} CARDS`, 840, 476, { size: 12, align: 'center', color: COLOR.gold, outline: false });
    // Every card as a counted list on the left; the four rarest shown face up on the right.
    const RANK = { rare: 0, uncommon: 1, common: 2, starter: 3 };
    const groups = new Map();
    for (const card of run.deck) {
      const key = `${card.id}${card.up ? '+' : ''}`;
      if (!groups.has(key)) groups.set(key, { card, n: 0 });
      groups.get(key).n += 1;
    }
    const list = [...groups.values()].sort((a, b) => RANK[CARDS[a.card.id].rarity] - RANK[CARDS[b.card.id].rarity] || b.n - a.n || cardName(a.card).localeCompare(cardName(b.card)));
    // Two balanced columns (at most 10 rows each) so the list fills its half of the panel.
    const listRows = Math.min(10, Math.max(1, Math.ceil(list.length / 2)));
    const shownList = list.length > listRows * 2 ? list.slice(0, listRows * 2 - 1) : list;
    shownList.forEach(({ card, n }, i) => {
      const x = 452 + Math.floor(i / listRows) * 176;
      const y = 502 + (i % listRows) * 19.5;
      ctx.fillStyle = TYPE_COLORS[CARDS[card.id].type][0];
      ctx.fillRect(x, y - 7, 4, 14);
      label(ctx, cardName(card), x + 10, y, { size: 13, color: card.up ? '#9dff8a' : '#e8d6c0', outline: false, maxWidth: 136 });
      label(ctx, `x${n}`, x + 164, y, { size: 13, align: 'right', color: COLOR.dim, outline: false });
    });
    if (shownList.length < list.length) label(ctx, `+${list.length - shownList.length} more`, 452 + 176 + 10, 502 + (listRows - 1) * 19.5, { size: 13, color: COLOR.dim, outline: false });
    list.slice(0, 4).forEach(({ card }, i) => drawCard(ctx, card, 867 + i * 106, 594, { scale: 0.68 }));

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
