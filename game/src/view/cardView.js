// One card, drawn: type-coloured frame, cost gem, name banner, painted art with a big value badge (readable when
// tiny), type ribbon with rarity gem, and rules text with keywords coloured. drawCard centres it on (x, y).

import { CARDS, cardCost, cardName, cardText, cardValues } from '../data/cards.js';
import { TYPE_COLORS, RARITY_COLORS, FONT, COLOR } from '../core/config.js';
import { roundRect, richText, label, font } from './canvas.js';
import { drawCardArt } from './cardArt.js';
import { drawGlyph } from './glyphs.js';

export const CARD_W = 150;
export const CARD_H = 212;

/** The big number on the art: damage (with hit count), Ward, or Kindle, whichever the card is about. */
function cardBadge(card, preview, previewBase, liveHits, bonus = 0) {
  const def = CARDS[card.id];
  const v = cardValues(card);
  if (def.type === 'attack') {
    const hits = liveHits ?? (card.id === 'twin_wicks' ? 2 : card.id === 'flicker_volley' ? 3 : 1);
    const n = preview ?? (v.dmg ?? 0);
    if (card.id === 'ash_ram' && preview === undefined) return { glyph: 'shield', color: '#9fd8ff', text: '=W' };
    // A live preview is green when Fervor, Brittle or a charm lift it, red when Dim cuts it. The baseline already
    // counts what the card itself adds (Kindle spent by a Flare, Ward for Ash Ram), so those stay white.
    const base = previewBase ?? (v.dmg ?? 0);
    const textColor = preview === undefined || (preview === base && !bonus) ? '#ffffff' : preview + bonus > base ? '#9dff8a' : '#ff9a8a';
    // A first-hit bonus lands once: a single hit adds it in, a multi-hit shows it apart (4x2+8).
    const text = hits > 1 ? `${n}x${hits}${bonus ? `+${bonus}` : ''}` : `${n + bonus}`;
    return { glyph: 'sword', color: '#ff6a55', text, textColor };
  }
  if (v.ward) return { glyph: 'shield', color: '#7fd0ff', text: `${v.ward}` };
  if (v.kindle) return { glyph: 'flame', color: '#ffb347', text: `+${v.kindle}` };
  if (v.energy) return { glyph: 'flame', color: '#ffcf5a', text: `+${v.energy}` };
  return null;
}

/**
 * Draw a card centred on (x, y).
 * opts: scale, rot, cost (effective cost), affordable, glow (colour), preview (damage now), previewBase (the card's own
 * damage before modifiers), hits (live hit count), bonus (first-hit extra), dimmed.
 */
export function drawCard(ctx, card, x, y, opts = {}) {
  const def = CARDS[card.id];
  const [frame, dark, light] = TYPE_COLORS[def.type];
  const s = opts.scale ?? 1;
  const W = CARD_W;
  const H = CARD_H;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(opts.rot ?? 0);
  ctx.scale(s, s);
  ctx.translate(-W / 2, -H / 2);

  // Shadow and outer glow.
  ctx.save();
  ctx.shadowColor = opts.glow ?? 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = opts.glow ? 22 : 14;
  ctx.shadowOffsetY = opts.glow ? 0 : 6;
  roundRect(ctx, 0, 0, W, H, 11);
  ctx.fillStyle = dark;
  ctx.fill();
  ctx.restore();

  // Frame.
  const fg = ctx.createLinearGradient(0, 0, W, H);
  fg.addColorStop(0, light);
  fg.addColorStop(0.25, frame);
  fg.addColorStop(1, dark);
  roundRect(ctx, 0, 0, W, H, 11);
  ctx.fillStyle = fg;
  ctx.fill();
  roundRect(ctx, 5, 5, W - 10, H - 10, 8);
  ctx.fillStyle = '#16121c';
  ctx.fill();

  // Name banner.
  const bg = ctx.createLinearGradient(0, 8, 0, 34);
  bg.addColorStop(0, '#3a3040');
  bg.addColorStop(1, '#231c2a');
  roundRect(ctx, 9, 8, W - 18, 26, 6);
  ctx.fillStyle = bg;
  ctx.fill();
  label(ctx, cardName(card), (42 + W - 12) / 2, 21.5, { size: 15, family: FONT.title, align: 'center', color: card.up ? '#9dff8a' : COLOR.text, maxWidth: W - 12 - 42 - 4, minSize: 9, outlineWidth: 3 });

  // Art.
  ctx.save();
  roundRect(ctx, 9, 37, W - 18, 78, 5);
  ctx.clip();
  drawCardArt(ctx, def.art, def.type, 9, 37, W - 18, 78);
  ctx.restore();
  roundRect(ctx, 9, 37, W - 18, 78, 5);
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Value badge.
  const badge = cardBadge(card, opts.preview, opts.previewBase, opts.hits, opts.bonus);
  if (badge) {
    ctx.save();
    ctx.font = font(22, '900');
    const tw = ctx.measureText(badge.text).width;
    const bw = tw + 34;
    roundRect(ctx, W - 12 - bw, 88, bw, 30, 15);
    ctx.fillStyle = 'rgba(12,9,16,0.88)';
    ctx.fill();
    ctx.strokeStyle = badge.color;
    ctx.lineWidth = 2;
    ctx.stroke();
    drawGlyph(ctx, badge.glyph, W - 12 - bw + 15, 103, 18, badge.color);
    label(ctx, badge.text, W - 16 - tw / 2 - 2, 104, { size: 22, weight: '900', align: 'center', color: badge.textColor ?? '#ffffff', outlineWidth: 3 });
    ctx.restore();
  }

  // Type ribbon with rarity gem.
  label(ctx, def.type.toUpperCase(), W / 2, 127, { size: 10, align: 'center', color: light, outline: false });
  ctx.fillStyle = RARITY_COLORS[def.rarity];
  ctx.beginPath();
  ctx.moveTo(W / 2 - 34, 122);
  ctx.lineTo(W / 2 - 29, 127);
  ctx.lineTo(W / 2 - 34, 132);
  ctx.lineTo(W / 2 - 39, 127);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(W / 2 + 34, 122);
  ctx.lineTo(W / 2 + 39, 127);
  ctx.lineTo(W / 2 + 34, 132);
  ctx.lineTo(W / 2 + 29, 127);
  ctx.closePath();
  ctx.fill();

  // Rules text.
  const text = cardText(card);
  const lines = Math.ceil(text.length / 22);
  const top = lines >= 4 ? 146 : lines === 3 ? 152 : 160;
  richText(ctx, text, W / 2, top, W - 22, { size: 13.5, maxLines: 4 });

  // Cost gem.
  const cost = opts.cost ?? cardCost(card);
  const affordable = opts.affordable ?? true;
  const cg = ctx.createRadialGradient(17, 17, 2, 20, 20, 19);
  cg.addColorStop(0, affordable ? '#fff2b8' : '#d9d0c8');
  cg.addColorStop(0.5, affordable ? '#ffb83d' : '#7a7078');
  cg.addColorStop(1, affordable ? '#a0520f' : '#3a3438');
  ctx.beginPath();
  ctx.arc(20, 20, 18, 0, Math.PI * 2);
  ctx.fillStyle = cg;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#1a1014';
  ctx.stroke();
  label(ctx, String(cost), 20, 21, { size: 22, weight: '900', align: 'center', color: affordable ? '#2a1404' : '#f3e9d8', outlineColor: affordable ? 'rgba(255,240,200,0.6)' : 'rgba(0,0,0,0.7)', outlineWidth: 2 });
  if (opts.cost !== undefined && opts.cost < cardCost(card)) {
    ctx.strokeStyle = '#9dff8a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(20, 20, 20, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (opts.dimmed) {
    roundRect(ctx, 0, 0, W, H, 11);
    ctx.fillStyle = 'rgba(8,6,12,0.45)';
    ctx.fill();
  }
  if (opts.glow) {
    roundRect(ctx, 1, 1, W - 2, H - 2, 11);
    ctx.strokeStyle = opts.glow;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

/** A face-down card (draw pile art). */
export function drawCardBack(ctx, x, y, scale = 1, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  ctx.translate(-CARD_W / 2, -CARD_H / 2);
  roundRect(ctx, 0, 0, CARD_W, CARD_H, 11);
  const g = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
  g.addColorStop(0, '#3a2a4a');
  g.addColorStop(1, '#140e1c');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#c9a25a';
  ctx.stroke();
  roundRect(ctx, 12, 12, CARD_W - 24, CARD_H - 24, 8);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(201,162,90,0.6)';
  ctx.stroke();
  drawGlyph(ctx, 'flame', CARD_W / 2, CARD_H / 2, 60, '#ffb347');
  ctx.restore();
}
