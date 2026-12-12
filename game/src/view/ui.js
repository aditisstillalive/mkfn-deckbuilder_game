// Immediate-mode UI: scenes register clickable regions and buttons while they draw; a click runs the topmost
// region of the last frame. Also the hover tooltip, drawn last so it sits over everything.

import { roundRect, label, font, panel } from './canvas.js';
import { FONT, COLOR } from '../core/config.js';

export function createUi() {
  let regions = [];
  let next = [];
  let tip = null;
  const ui = {
    mouse: { x: -1, y: -1 },
    begin(mouse) {
      ui.mouse = mouse;
      regions = next;
      next = [];
      tip = null;
    },
    /** Drop what was registered so far this frame (a modal is about to draw over it). */
    discard() {
      next = [];
      tip = null;
    },
    inside: (r) => ui.mouse.x >= r.x && ui.mouse.x <= r.x + r.w && ui.mouse.y >= r.y && ui.mouse.y <= r.y + r.h,
    region(r, onClick) {
      next.push({ ...r, onClick });
      return ui.inside(r);
    },
    /** A button; returns true while hovered. opts: primary, disabled, color, hot (pulse), size, sub. */
    button(ctx, r, text, onClick, opts = {}) {
      const hover = !opts.disabled && ui.inside(r);
      if (!opts.disabled) next.push({ ...r, onClick });
      ctx.save();
      const base = opts.color ?? (opts.primary ? '#b9432f' : '#3a3046');
      const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
      g.addColorStop(0, hover ? lighten(base) : base);
      g.addColorStop(1, '#16101c');
      if (opts.hot) {
        ctx.shadowColor = opts.hotColor ?? '#ffb347';
        ctx.shadowBlur = 14 + Math.sin(performance.now() / 160) * 8;
      }
      roundRect(ctx, r.x, r.y, r.w, r.h, opts.r ?? 10);
      ctx.fillStyle = opts.disabled ? '#2a2430' : g;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 2;
      ctx.strokeStyle = hover ? '#ffe2a8' : opts.disabled ? '#3a3440' : 'rgba(255,220,170,0.45)';
      ctx.stroke();
      const cy = r.y + r.h / 2 + (opts.sub ? -7 : 1);
      label(ctx, text, r.x + r.w / 2, cy, { size: opts.size ?? 18, family: opts.family ?? FONT.title, align: 'center', color: opts.disabled ? COLOR.faint : COLOR.text, maxWidth: r.w - 16 });
      if (opts.sub) label(ctx, opts.sub, r.x + r.w / 2, cy + 18, { size: 12, align: 'center', color: opts.subColor ?? COLOR.dim, maxWidth: r.w - 12 });
      ctx.restore();
      return hover;
    },
    /** Show a tooltip this frame: a title and lines. */
    tip(title, lines = [], color = COLOR.gold) {
      tip = { title, lines, color };
    },
    drawTip(ctx) {
      if (!tip) return;
      ctx.save();
      ctx.font = font(14, 'bold');
      const w = Math.max(ctx.measureText(tip.title).width, ...tip.lines.map((l) => ctx.measureText(l).width)) + 24;
      const h = 30 + tip.lines.length * 19;
      let x = ui.mouse.x + 18;
      let y = ui.mouse.y + 14;
      if (x + w > 1270) x = ui.mouse.x - w - 12;
      if (y + h > 790) y = ui.mouse.y - h - 10;
      panel(ctx, x, y, w, h, { fill: 'rgba(14,10,20,0.95)', stroke: tip.color, r: 8 });
      label(ctx, tip.title, x + 12, y + 16, { size: 15, color: tip.color, outline: false });
      tip.lines.forEach((l, i) => label(ctx, l, x + 12, y + 36 + i * 19, { size: 13, color: '#e9dfcf', outline: false, weight: 'normal' }));
      ctx.restore();
    },
    /** Run the topmost region under (x, y); true when one took the click. */
    click(x, y) {
      for (let i = regions.length - 1; i >= 0; i -= 1) {
        const r = regions[i];
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
          r.onClick?.();
          return true;
        }
      }
      return false;
    },
  };
  return ui;
}

function lighten(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) + 40);
  const g = Math.min(255, ((n >> 8) & 255) + 40);
  const b = Math.min(255, (n & 255) + 40);
  return `rgb(${r},${g},${b})`;
}
