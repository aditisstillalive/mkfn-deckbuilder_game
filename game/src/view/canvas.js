// Canvas setup and drawing primitives: the letterboxed logical view, rounded panels, text that fits or wraps
// (with keyword colours), and easing curves shared by every scene.

import { VIEW, FONT, COLOR } from '../core/config.js';
import { KEYWORDS } from '../data/statuses.js';

/** Size the canvas to the window at device resolution and return the transform for the 1280x800 view. */
export function fitCanvas(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw = window.innerWidth;
  const ch = window.innerHeight;
  canvas.width = Math.round(cw * dpr);
  canvas.height = Math.round(ch * dpr);
  const scale = Math.min(cw / VIEW.w, ch / VIEW.h);
  const ox = (cw - VIEW.w * scale) / 2;
  const oy = (ch - VIEW.h * scale) / 2;
  return { dpr, scale, ox, oy };
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** A dark translucent panel with a fine border. */
export function panel(ctx, x, y, w, h, opts = {}) {
  ctx.save();
  roundRect(ctx, x, y, w, h, opts.r ?? 10);
  ctx.fillStyle = opts.fill ?? 'rgba(22,18,30,0.86)';
  ctx.fill();
  ctx.lineWidth = opts.lw ?? 1.5;
  ctx.strokeStyle = opts.stroke ?? 'rgba(160,140,180,0.35)';
  ctx.stroke();
  ctx.restore();
}

export function font(size, weight = 'bold', family = FONT.body) {
  return `${weight} ${size}px ${family}`;
}

/** Text with a soft dark outline so it reads over any background. */
export function label(ctx, text, x, y, opts = {}) {
  ctx.save();
  ctx.font = opts.font ?? font(opts.size ?? 16, opts.weight ?? 'bold', opts.family);
  ctx.textAlign = opts.align ?? 'left';
  ctx.textBaseline = opts.baseline ?? 'middle';
  if (opts.maxWidth) {
    let size = opts.size ?? 16;
    while (ctx.measureText(text).width > opts.maxWidth && size > (opts.minSize ?? 8)) {
      size -= 1;
      ctx.font = font(size, opts.weight ?? 'bold', opts.family);
    }
  }
  if (opts.outline !== false) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = opts.outlineWidth ?? 4;
    ctx.strokeStyle = opts.outlineColor ?? 'rgba(8,6,12,0.9)';
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = opts.color ?? COLOR.text;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** Split plain text into lines no wider than `width` in the given font. */
export function wrapLines(ctx, text, width, f) {
  ctx.save();
  ctx.font = f;
  const out = [];
  let line = '';
  for (const word of String(text).split(' ')) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > width && line) { out.push(line); line = word; } else line = trial;
  }
  if (line) out.push(line);
  ctx.restore();
  return out;
}

/** Plain text wrapped to `width`, one label per line from y down. Returns the number of lines drawn. */
export function labelWrapped(ctx, text, x, y, width, opts = {}) {
  const size = opts.size ?? 14;
  const lines = wrapLines(ctx, text, width, font(size, opts.weight ?? 'bold', opts.family)).slice(0, opts.maxLines ?? 9);
  const lh = opts.lineHeight ?? Math.round(size * 1.2);
  lines.forEach((line, i) => label(ctx, line, x, y + i * lh, opts));
  return lines.length;
}

/**
 * Wrap text into lines of at most `width`, colouring keywords and numbers, centred on x. Returns the height used.
 * Shrinks the font until the text fits in maxLines.
 */
export function richText(ctx, text, x, y, width, opts = {}) {
  let size = opts.size ?? 14;
  const maxLines = opts.maxLines ?? 4;
  const words = text.split(' ');
  let lines;
  for (;;) {
    ctx.font = font(size, 'bold', opts.family ?? FONT.body);
    lines = [];
    let line = [];
    for (const word of words) {
      const trial = [...line, word].join(' ');
      if (ctx.measureText(trial).width > width && line.length) {
        lines.push(line);
        line = [word];
      } else line.push(word);
    }
    if (line.length) lines.push(line);
    if (lines.length <= maxLines || size <= 9) break;
    size -= 1;
  }
  const lh = size * 1.22;
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = font(size, 'bold', opts.family ?? FONT.body);
  const space = ctx.measureText(' ').width;
  lines.forEach((ws, i) => {
    const lineWidth = ctx.measureText(ws.join(' ')).width;
    let cx = x - lineWidth / 2;
    const cy = y + i * lh;
    for (const word of ws) {
      const bare = word.replace(/[.,:;!?]+$/, '');
      const color = KEYWORDS[bare] ?? (/^[+]?\d+$/.test(bare) ? (opts.numberColor ?? '#ffffff') : (opts.color ?? '#e9dfcf'));
      ctx.fillStyle = color;
      ctx.fillText(word, cx, cy);
      cx += ctx.measureText(word).width + space;
    }
  });
  ctx.restore();
  return lines.length * lh;
}

export const ease = {
  outCubic: (t) => 1 - (1 - t) ** 3,
  outBack: (t) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2,
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  outElastic: (t) => (t === 0 || t === 1 ? t : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI / 3)) + 1),
};

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;

/** A glowing radial light. */
export function glow(ctx, x, y, r, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}
