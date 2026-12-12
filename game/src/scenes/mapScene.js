// The map screen: the whole Wickfall on the left with the next rooms glowing, and a side panel with the run's
// progress, a room legend with counts, the deck's make-up and the keys. Click a glowing room (or arrows + Enter)
// and the lantern token walks the road there.

import { COLOR, FONT } from '../core/config.js';
import { CARDS } from '../data/cards.js';
import { ROOM_TYPES, countRooms } from '../rules/mapgen.js';
import { deckSummary } from '../rules/run.js';
import { drawMapBackdrop } from '../view/backdrop.js';
import { drawHud } from '../view/hud.js';
import { drawMap } from '../view/mapView.js';
import { drawGlyph, ROOM_GLYPH } from '../view/glyphs.js';
import { label, labelWrapped, wrapLines, font, panel, roundRect, lerp, ease, glow } from '../view/canvas.js';

export function createMapScene(game) {
  const { run, fx, sfx, ui } = game;
  let t = 0;
  let pick = 0;
  let hover = null;
  let walking = null;
  const scene = { name: 'map' };

  function go(node) {
    if (walking) return;
    const from = run.current() ?? { x: node.x, y: 790 };
    walking = { node, from, t: 0 };
    sfx.step();
  }

  scene.enter = () => {
    pick = 0;
    walking = null;
    game.announce(`Floor ${run.floor() + 1}: choose a room. ${run.options().map((n) => ROOM_TYPES[n.type].name).join(', ')}.`);
  };

  scene.update = (dt) => {
    t += dt;
    if (walking) {
      walking.t += dt / 0.5;
      if (walking.t >= 1) {
        const node = walking.node;
        walking = null;
        run.travel(node);
        game.enterRoom(node);
      }
    }
  };

  scene.draw = (ctx) => {
    drawMapBackdrop(ctx, t);
    const options = run.options();
    hover = null;
    drawMap(ctx, run, {
      t, options, hover: options[pick % Math.max(1, options.length)], floorLabels: true, ui,
      onPick: (n) => go(n),
      hoverOut: (n) => { hover = n; },
    });
    if (walking) {
      const k = ease.inOut(Math.min(1, walking.t));
      const x = lerp(walking.from.x, walking.node.x, k);
      const y = lerp(walking.from.y, walking.node.y, k);
      glow(ctx, x, y, 50, 'rgba(255,200,110,0.7)');
      drawGlyph(ctx, 'flame', x, y - 4, 26, '#ffcf5a');
    } else if (run.current()) {
      const h = run.current();
      glow(ctx, h.x, h.y, 40, 'rgba(255,200,110,0.6)');
    }
    drawSidePanel(ctx, options);
    drawHud(ctx, run, ui, { onDeck: () => game.openDeck(run.deck, 'Your deck') });
    fx.draw(ctx);
  };

  function drawSidePanel(ctx, options) {
    const x = 880;
    panel(ctx, x, 74, 384, 712, { fill: 'rgba(16,12,22,0.88)', stroke: 'rgba(201,162,90,0.45)' });
    label(ctx, 'The Wickfall', x + 192, 106, { size: 30, family: FONT.title, align: 'center', color: '#ffe2a8' });
    const floor = run.floor();
    label(ctx, floor <= 0 ? 'Choose where to begin your descent' : `Floor ${floor} cleared · ${13 - floor} to the boss`, x + 192, 136, { size: 14, align: 'center', color: COLOR.dim, outline: false });
    // Progress bar of floors.
    for (let i = 0; i < 13; i += 1) {
      roundRect(ctx, x + 24 + i * 26.5, 152, 22, 8, 4);
      ctx.fillStyle = i < floor ? COLOR.gold : i === 12 ? '#6a1a24' : '#3a3046';
      ctx.fill();
    }

    // Next choices.
    label(ctx, 'NEXT ROOMS', x + 22, 184, { size: 12, color: COLOR.gold, outline: false });
    options.forEach((n, i) => {
      const def = ROOM_TYPES[n.type];
      const [glyph, color] = ROOM_GLYPH[n.type];
      const y = 210 + i * 34;
      const active = i === pick % options.length;
      const r = { x: x + 16, y: y - 15, w: 352, h: 30 };
      const hov = ui.region(r, () => go(n));
      roundRect(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.fillStyle = active || hov ? 'rgba(255,210,140,0.16)' : 'rgba(255,255,255,0.03)';
      ctx.fill();
      drawGlyph(ctx, glyph, x + 36, y, 20, color);
      label(ctx, def.name, x + 56, y, { size: 16, family: FONT.title, color });
      const lines = Math.min(2, wrapLines(ctx, def.desc, 226, font(11, 'normal')).length);
      labelWrapped(ctx, def.desc, x + 356, y - (lines - 1) * 6, 226, { size: 11, lineHeight: 12, maxLines: 2, align: 'right', color: COLOR.dim, outline: false, weight: 'normal' });
    });

    // Legend with counts.
    const counts = countRooms(run.map);
    const ly = 226 + Math.max(1, options.length) * 34;
    label(ctx, 'ROOMS ON THIS MAP', x + 22, ly, { size: 12, color: COLOR.gold, outline: false });
    ['fight', 'elite', 'omen', 'hearth', 'cache', 'boss'].forEach((type, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const cx = x + 26 + col * 180;
      const cy = ly + 28 + row * 30;
      const [glyph, color] = ROOM_GLYPH[type];
      drawGlyph(ctx, glyph, cx + 10, cy, 20, color);
      label(ctx, `${ROOM_TYPES[type].name}`, cx + 28, cy, { size: 15, color: '#e8d6c0', outline: false });
      label(ctx, `x${counts[type] || 0}`, cx + 150, cy, { size: 15, align: 'right', color: COLOR.dim, outline: false });
    });

    // Deck make-up.
    const dy = ly + 132;
    const sum = deckSummary(run.deck);
    label(ctx, `DECK · ${sum.total} CARDS`, x + 22, dy, { size: 12, color: COLOR.gold, outline: false });
    const bars = [['attack', '#c8473a', 'Attacks'], ['skill', '#2f8f9d', 'Skills'], ['power', '#8a5bd6', 'Powers']];
    let bx = x + 22;
    for (const [type, color] of bars) {
      const w = (sum[type] / Math.max(1, sum.total)) * 340;
      roundRect(ctx, bx, dy + 14, Math.max(0, w - 2), 14, 4);
      ctx.fillStyle = color;
      ctx.fill();
      bx += w;
    }
    bars.forEach(([type, color, name], i) => label(ctx, `${name} ${sum[type]}`, x + 22 + i * 118, dy + 44, { size: 13, color, outline: false }));
    if (sum.upgraded) label(ctx, `${sum.upgraded} upgraded`, x + 362, dy + 44, { size: 12, align: 'right', color: '#9dff8a', outline: false });

    // The deck's card list, grouped.
    const groups = new Map();
    for (const card of run.deck) {
      const key = card.id + (card.up ? '+' : '');
      groups.set(key, { card, n: (groups.get(key)?.n ?? 0) + 1 });
    }
    const list = [...groups.values()].sort((a, b) => CARDS[a.card.id].type.localeCompare(CARDS[b.card.id].type) || CARDS[a.card.id].name.localeCompare(CARDS[b.card.id].name));
    list.slice(0, 16).forEach(({ card, n }, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const cx = x + 22 + col * 176;
      const cy = dy + 70 + row * 21;
      const def = CARDS[card.id];
      ctx.fillStyle = def.type === 'attack' ? '#c8473a' : def.type === 'skill' ? '#2f8f9d' : '#8a5bd6';
      ctx.fillRect(cx, cy - 6, 4, 12);
      label(ctx, `${def.name}${card.up ? '+' : ''}`, cx + 10, cy, { size: 13, color: card.up ? '#9dff8a' : '#e8d6c0', outline: false, maxWidth: 140 });
      label(ctx, `x${n}`, cx + 166, cy, { size: 12, align: 'right', color: COLOR.dim, outline: false });
    });

    label(ctx, 'Click a glowing room  ·  arrows + Enter  ·  D deck', x + 192, 770, { size: 12, align: 'center', color: COLOR.faint, outline: false });
  }

  scene.onDown = (x, y) => { ui.click(x, y); };
  scene.onKey = (key) => {
    const options = run.options();
    if (!options.length) return;
    if (key === 'ArrowRight' || key === 'ArrowDown' || key === 'Tab') { pick = (pick + 1) % options.length; sfx.hover(); }
    else if (key === 'ArrowLeft' || key === 'ArrowUp') { pick = (pick + options.length - 1) % options.length; sfx.hover(); }
    else if (key === 'Enter' || key === ' ') go(options[pick % options.length]);
    else if (/^[1-9]$/.test(key) && Number(key) <= options.length) go(options[Number(key) - 1]);
    else if (key === 'd' || key === 'D') game.openDeck(run.deck, 'Your deck');
  };
  scene.stage = ({ pickIndex }) => { if (pickIndex !== undefined) pick = pickIndex; };
  return scene;
}
