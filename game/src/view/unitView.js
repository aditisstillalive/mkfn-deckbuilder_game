// Widgets drawn around a fighter: the HP bar (with Ward and a draining ghost bar), status chips with tooltips,
// and the enemy intent badge: an icon and the exact damage it will deal, readable before the hit.

import { COLOR, FONT } from '../core/config.js';
import { STATUSES, STATUS_ORDER } from '../data/statuses.js';
import { label, roundRect, font } from './canvas.js';
import { drawGlyph, INTENT_GLYPH } from './glyphs.js';

/** HP bar centred on x; `shown` is the eased HP for the ghost drain. */
export function drawHpBar(ctx, unit, x, y, w, shown, opts = {}) {
  const h = opts.h ?? 16;
  roundRect(ctx, x - w / 2, y, w, h, h / 2);
  ctx.fillStyle = '#2a0e14';
  ctx.fill();
  const ghost = Math.max(0, Math.min(1, shown / unit.maxHp));
  const real = Math.max(0, unit.hp / unit.maxHp);
  if (ghost > real) {
    roundRect(ctx, x - w / 2, y, w * ghost, h, h / 2);
    ctx.fillStyle = '#ffd0a0';
    ctx.fill();
  }
  if (real > 0) {
    roundRect(ctx, x - w / 2, y, w * real, h, h / 2);
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    const scorched = unit.st.scorch > 0;
    g.addColorStop(0, scorched ? '#ff9a4a' : '#ff5a68');
    g.addColorStop(1, scorched ? '#b9431a' : '#9a1a2a');
    ctx.fillStyle = g;
    ctx.fill();
  }
  if (unit.block > 0) {
    roundRect(ctx, x - w / 2 - 1, y - 1, w + 2, h + 2, h / 2);
    ctx.strokeStyle = COLOR.ward;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    drawGlyph(ctx, 'shield', x - w / 2 - 8, y + h / 2, 30, '#3a7fb0');
    drawGlyph(ctx, 'shield', x - w / 2 - 8, y + h / 2, 25, COLOR.ward);
    label(ctx, String(unit.block), x - w / 2 - 8, y + h / 2 + 1, { size: 14, weight: '900', align: 'center', outlineWidth: 3 });
  }
  label(ctx, `${unit.hp}/${unit.maxHp}`, x, y + h / 2 + 1, { size: opts.size ?? 13, align: 'center', outlineWidth: 3 });
}

/** A row of status chips centred on x; hover shows the status's rules. */
export function drawStatuses(ctx, unit, x, y, ui) {
  const ids = STATUS_ORDER.filter((id) => unit.st[id] > 0);
  const step = 34;
  const x0 = x - ((ids.length - 1) * step) / 2;
  ids.forEach((id, i) => {
    const def = STATUSES[id];
    const cx = x0 + i * step;
    ctx.beginPath();
    ctx.arc(cx, y, 14, 0, Math.PI * 2);
    ctx.fillStyle = def.kind === 'debuff' ? '#2a1a2a' : def.kind === 'power' ? '#2a2440' : '#2a2018';
    ctx.fill();
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2;
    ctx.stroke();
    drawGlyph(ctx, def.glyph, cx, y - 1, 17, def.color);
    label(ctx, String(unit.st[id]), cx + 10, y + 9, { size: 13, weight: '900', align: 'center', outlineWidth: 3 });
    if (ui && ui.region({ x: cx - 15, y: y - 15, w: 30, h: 30 })) ui.tip(`${def.name} ${unit.st[id]}`, [def.desc], def.color);
  });
}

/** Describe an intent in words for its tooltip. */
function intentWords(pv) {
  const m = pv.move;
  const parts = [];
  if (m.dmg) parts.push(pv.hits > 1 ? `Attacks for ${pv.per} x${pv.hits} (${pv.total} total).` : `Attacks for ${pv.per}.`);
  if (m.block) parts.push(`Gains ${m.block} Ward.`);
  if (m.self) parts.push(`Gains ${Object.entries(m.self).map(([k, n]) => `${n} ${STATUSES[k].name}`).join(', ')}.`);
  if (m.allies) parts.push(`All allies gain ${Object.entries(m.allies).map(([k, n]) => `${n} ${STATUSES[k].name}`).join(', ')}.`);
  if (m.foe) parts.push(`Inflicts ${Object.entries(m.foe).map(([k, n]) => `${n} ${STATUSES[k].name}`).join(', ')}.`);
  if (m.heal) parts.push(`Heals an ally ${m.heal}.`);
  if (m.summon) parts.push('Calls more moths.');
  if (m.charge) parts.push('Winding up a huge blow next turn!');
  return parts;
}

/** The intent badge centred on (x, y). */
export function drawIntent(ctx, pv, x, y, t, ui) {
  if (!pv) return;
  const [glyph, color] = INTENT_GLYPH[pv.kind];
  const bob = Math.sin(t * 3 + x) * 2.5;
  const text = pv.per ? (pv.hits > 1 ? `${pv.per}x${pv.hits}` : `${pv.per}`) : pv.kind === 'charge' ? '!' : pv.move.block ? `${pv.move.block}` : '';
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.font = font(26, '900');
  const tw = text ? ctx.measureText(text).width : 0;
  const extra = pv.kind === 'attack_debuff' || pv.kind === 'attack_defend' || pv.kind === 'defend_buff' ? 26 : 0;
  const w = 48 + tw + extra;
  const danger = pv.total >= 15;
  if (pv.per || pv.kind === 'charge') {
    ctx.shadowColor = danger || pv.kind === 'charge' ? 'rgba(255,60,40,0.9)' : 'rgba(255,90,74,0.5)';
    ctx.shadowBlur = danger ? 18 + Math.sin(t * 6) * 6 : 10;
  }
  roundRect(ctx, -w / 2, -21, w, 42, 21);
  ctx.fillStyle = 'rgba(16,10,18,0.92)';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = color;
  ctx.stroke();
  drawGlyph(ctx, glyph, -w / 2 + 24, 0, 28, color);
  if (text) label(ctx, text, -w / 2 + 42 + tw / 2, 1, { size: 26, weight: '900', align: 'center', color: '#ffffff', outlineWidth: 4 });
  if (extra) drawGlyph(ctx, pv.kind === 'attack_debuff' ? 'spiral' : pv.kind === 'defend_buff' ? 'up' : 'shield', w / 2 - 18, 0, 20, pv.kind === 'attack_debuff' ? '#b48cff' : pv.kind === 'defend_buff' ? '#ff8b5a' : COLOR.ward);
  ctx.restore();
  label(ctx, pv.move.name, x, y + bob + 32, { size: 13, family: FONT.title, align: 'center', color: '#e8d6c0', outlineWidth: 3 });
  if (ui && ui.region({ x: x - w / 2, y: y - 22, w, h: 60 })) ui.tip(`Intent: ${pv.move.name}`, intentWords(pv), color);
}
