// The deck viewer and card picker: a modal grid of cards over the current screen. In pick mode a click chooses a
// card (Hearth temper, Omen upgrade/remove) and hovering shows the upgraded card. Esc or a click outside closes.

import { COLOR, FONT } from '../core/config.js';
import { CARDS } from '../data/cards.js';
import { drawCard } from '../view/cardView.js';
import { label, panel } from '../view/canvas.js';

const COLS = 8;
const SCALE = 0.7;

export function createDeckOverlay(game, { cards, title, onPick, preview }) {
  const { ui, sfx } = game;
  let scroll = 0;
  const overlay = { name: 'deck' };
  const sorted = cards.slice().sort((a, b) => CARDS[a.id].type.localeCompare(CARDS[b.id].type) || CARDS[a.id].name.localeCompare(CARDS[b.id].name));
  const cellW = 145;
  const cellH = 162;
  const x0 = 640 - ((COLS - 1) * cellW) / 2;
  const y0 = 200;

  overlay.draw = (ctx) => {
    ctx.fillStyle = 'rgba(6,4,10,0.86)';
    ctx.fillRect(0, 0, 1280, 800);
    panel(ctx, 40, 70, 1200, 700, { fill: 'rgba(18,14,24,0.6)', stroke: 'rgba(201,162,90,0.4)' });
    label(ctx, title, 640, 104, { size: 30, family: FONT.title, align: 'center', color: '#ffe2a8' });
    label(ctx, onPick ? 'Click a card to choose it  ·  Esc to cancel' : `${cards.length} cards  ·  Esc or click outside to close`, 640, 134, { size: 14, align: 'center', color: COLOR.dim });
    const rows = Math.ceil(sorted.length / COLS);
    const maxScroll = Math.max(0, rows * cellH - 560);
    scroll = Math.max(0, Math.min(maxScroll, scroll));
    ctx.save();
    ctx.beginPath();
    ctx.rect(40, 150, 1200, 616);
    ctx.clip();
    let hovered = null;
    sorted.forEach((card, i) => {
      const x = x0 + (i % COLS) * cellW;
      const y = y0 + Math.floor(i / COLS) * cellH + 24 - scroll;
      const r = { x: x - 52, y: y - 74, w: 104, h: 148 };
      const hov = ui.region(r, onPick ? () => { sfx.snap(); game.closeDeck(); onPick(card); } : () => {});
      if (hov) hovered = { card, x, y };
      else drawCard(ctx, card, x, y, { scale: SCALE });
    });
    if (hovered) {
      const shown = preview === 'upgrade' ? { ...hovered.card, up: true } : hovered.card;
      drawCard(ctx, shown, hovered.x, Math.min(hovered.y, 600), { scale: SCALE * 1.35, glow: preview === 'remove' ? '#ff5a4a' : '#ffe2a8' });
    }
    ctx.restore();
    if (maxScroll > 0) label(ctx, 'Scroll for more', 640, 756, { size: 12, align: 'center', color: COLOR.faint, outline: false });
    if (!onPick) ui.region({ x: 0, y: 0, w: 1280, h: 800 }, null);
  };
  overlay.onDown = (x, y) => {
    if (!ui.click(x, y) || (!onPick && (x < 40 || x > 1240 || y < 70 || y > 770))) game.closeDeck();
  };
  overlay.onWheel = (dy) => { scroll += dy; };
  overlay.onKey = (key) => {
    if (key === 'Escape' || key === 'd' || key === 'D') game.closeDeck();
    if (key === 'ArrowDown') scroll += 80;
    if (key === 'ArrowUp') scroll -= 80;
  };
  return overlay;
}
