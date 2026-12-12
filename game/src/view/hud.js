// The top bar every screen shares: HP, gold and floor on the left, the road-ahead strip (the rooms taken, where
// you stand, the choices next and the boss at the end) in the middle, charms and the deck button on the right.

import { COLOR, FONT } from '../core/config.js';
import { CHARMS } from '../data/charms.js';
import { ROOM_TYPES, BOSS_ROW } from '../rules/mapgen.js';
import { label, roundRect, glow } from './canvas.js';
import { drawGlyph, ROOM_GLYPH } from './glyphs.js';

export const HUD_H = 58;

export function drawHud(ctx, run, ui, opts = {}) {
  const hp = opts.hp ?? run.hp;
  const g = ctx.createLinearGradient(0, 0, 0, HUD_H);
  g.addColorStop(0, 'rgba(26,20,34,0.97)');
  g.addColorStop(1, 'rgba(14,10,20,0.92)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, HUD_H);
  ctx.fillStyle = 'rgba(201,162,90,0.5)';
  ctx.fillRect(0, HUD_H - 2, 1280, 2);

  // HP.
  drawGlyph(ctx, 'heart', 26, 29, 26, COLOR.hp);
  roundRect(ctx, 46, 18, 150, 22, 11);
  ctx.fillStyle = '#2a0e14';
  ctx.fill();
  const frac = Math.max(0, hp / run.maxHp);
  if (frac > 0) {
    roundRect(ctx, 46, 18, 150 * frac, 22, 11);
    const hg = ctx.createLinearGradient(0, 18, 0, 40);
    hg.addColorStop(0, '#ff6a75');
    hg.addColorStop(1, '#a01e2e');
    ctx.fillStyle = hg;
    ctx.fill();
  }
  label(ctx, `${hp}/${run.maxHp}`, 121, 30, { size: 15, align: 'center' });
  ui.region({ x: 12, y: 10, w: 190, h: 40 }) && ui.tip('Health', [`${hp} of ${run.maxHp} HP. At 0 the run ends.`], COLOR.hp);

  // Gold and floor.
  drawGlyph(ctx, 'coin', 222, 29, 22, COLOR.gold);
  label(ctx, String(run.gold), 238, 30, { size: 20, color: COLOR.gold });
  const floor = Math.max(0, run.floor());
  label(ctx, 'FLOOR', 300, 20, { size: 10, color: COLOR.dim, outline: false });
  label(ctx, `${floor} / 13`, 300, 38, { size: 19, family: FONT.title });

  drawRoadStrip(ctx, run, ui, 388, 29);

  // Charms.
  const cx0 = 1012 - Math.max(0, run.charms.length - 6) * 30;
  run.charms.forEach((id, i) => {
    const ch = CHARMS[id];
    const x = cx0 + i * 32;
    ctx.beginPath();
    ctx.arc(x, 29, 14, 0, Math.PI * 2);
    ctx.fillStyle = '#2a2232';
    ctx.fill();
    ctx.strokeStyle = ch.color;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    drawGlyph(ctx, ch.glyph, x, 29, 18, ch.color);
    if (ui.region({ x: x - 15, y: 14, w: 30, h: 30 })) ui.tip(ch.name, [ch.desc], ch.color);
  });

  // Deck and map buttons.
  const deckHover = ui.region({ x: 1196, y: 8, w: 74, h: 42 }, opts.onDeck);
  roundRect(ctx, 1196, 8, 74, 42, 8);
  ctx.fillStyle = deckHover ? '#3a3046' : '#241d2c';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,170,0.4)';
  ctx.stroke();
  drawGlyph(ctx, 'deck', 1218, 29, 24, '#e8d6b0');
  label(ctx, String(run.deck.length), 1250, 30, { size: 19 });
  if (deckHover) ui.tip('Your deck', [`${run.deck.length} cards. Click or press D to view.`]);
  if (opts.onMap) {
    const mapHover = ui.region({ x: 1116, y: 8, w: 74, h: 42 }, opts.onMap);
    roundRect(ctx, 1116, 8, 74, 42, 8);
    ctx.fillStyle = mapHover ? '#3a3046' : '#241d2c';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,170,0.4)';
    ctx.stroke();
    drawGlyph(ctx, 'map', 1138, 29, 24, '#e8d6b0');
    label(ctx, 'M', 1168, 30, { size: 15, color: COLOR.dim });
    if (mapHover) ui.tip('Map', ['Peek at the whole Wickfall (M).']);
  }
}

/** Thirteen floors left to right: taken rooms, the warden's room, the next choices stacked, the boss last. */
export function drawRoadStrip(ctx, run, ui, x0, y) {
  const step = 44;
  label(ctx, 'ROAD AHEAD', x0 - 4, 7, { size: 9, color: COLOR.dim, outline: false });
  ctx.strokeStyle = 'rgba(201,162,90,0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x0 + step * 12, y);
  ctx.stroke();
  ctx.setLineDash([]);
  const options = run.options();
  for (let row = 0; row <= BOSS_ROW; row += 1) {
    const x = x0 + row * step;
    const taken = run.path.find((n) => n.row === row);
    const isHere = row === run.row;
    if (row === BOSS_ROW) {
      glow(ctx, x, y, 26, 'rgba(255,60,80,0.5)');
      drawGlyph(ctx, 'bell', x, y, 24, '#ff4d5e');
      if (ui.region({ x: x - 14, y: y - 14, w: 28, h: 28 })) ui.tip('Floor 13: The Unlit Taper', ['The boss. Snuff it to end the run.'], '#ff4d5e');
      continue;
    }
    if (taken) {
      const [glyph, color] = ROOM_GLYPH[taken.type];
      if (isHere) {
        glow(ctx, x, y, 24, 'rgba(255,200,120,0.6)');
        ctx.beginPath();
        ctx.arc(x, y, 14, 0, Math.PI * 2);
        ctx.fillStyle = '#3a2c20';
        ctx.fill();
        ctx.strokeStyle = COLOR.gold;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        drawGlyph(ctx, glyph, x, y, 17, color);
      } else {
        ctx.globalAlpha = 0.55;
        drawGlyph(ctx, glyph, x, y, 15, color);
        ctx.globalAlpha = 1;
      }
      if (ui.region({ x: x - 14, y: y - 14, w: 28, h: 28 })) ui.tip(`Floor ${row + 1}: ${ROOM_TYPES[taken.type].name}`, [isHere ? 'You are here.' : 'Behind you.']);
    } else if (options.length && options[0].row === row) {
      const n = options.length;
      options.forEach((o, i) => {
        const oy = y + (i - (n - 1) / 2) * 15;
        const [glyph, color] = ROOM_GLYPH[o.type];
        drawGlyph(ctx, glyph, x, oy, 13, color);
      });
      if (ui.region({ x: x - 14, y: y - 22, w: 28, h: 44 })) ui.tip(`Floor ${row + 1}: next`, options.map((o) => ROOM_TYPES[o.type].name));
    } else {
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(201,162,90,0.45)';
      ctx.fill();
    }
  }
}
