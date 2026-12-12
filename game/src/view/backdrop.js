// Scene backdrops: the drowned bell-tower's halls painted once offscreen (arches, a rose window, pillars,
// hanging chains, wax-crusted floor), then live candle flicker and drifting motes drawn over them each frame.

import { VIEW } from '../core/config.js';
import { createRng } from '../core/rng.js';

const cache = new Map();
const TAU = Math.PI * 2;

/** Palettes per depth band: the tower grows colder and redder toward the boss. */
const BANDS = [
  { sky: ['#2a1f36', '#120d18'], stone: '#2c2436', glass: ['#ff9a5a', '#5fb7e8', '#a77bf0'] },
  { sky: ['#1f2436', '#0d1018'], stone: '#262c3a', glass: ['#5fb7e8', '#8fc25a', '#ffcf5a'] },
  { sky: ['#361f2a', '#180d12'], stone: '#3a2630', glass: ['#e0414f', '#ff7a3d', '#a77bf0'] },
];

function paintHall(c, band, seed) {
  const rng = createRng(seed);
  const { w, h } = VIEW;
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, band.sky[0]);
  sky.addColorStop(1, band.sky[1]);
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);

  // Rose window with light shafts.
  const rx = 640;
  const ry = 170;
  for (let i = 0; i < 3; i += 1) {
    const g = c.createLinearGradient(rx, ry, rx + (i - 1) * 260, 640);
    g.addColorStop(0, 'rgba(255,220,160,0.12)');
    g.addColorStop(1, 'rgba(255,220,160,0)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(rx - 40 + i * 30, ry);
    c.lineTo(rx - 260 + i * 220, 640);
    c.lineTo(rx - 140 + i * 220, 640);
    c.lineTo(rx - 10 + i * 30, ry);
    c.fill();
  }
  c.save();
  c.translate(rx, ry);
  c.beginPath();
  c.arc(0, 0, 92, 0, TAU);
  c.fillStyle = '#0c0812';
  c.fill();
  for (let ring = 0; ring < 3; ring += 1) {
    const n = 8 + ring * 4;
    for (let i = 0; i < n; i += 1) {
      const a0 = (i / n) * TAU;
      const a1 = ((i + 1) / n) * TAU;
      const r0 = 18 + ring * 24;
      const r1 = r0 + 22;
      c.beginPath();
      c.arc(0, 0, r1, a0 + 0.03, a1 - 0.03);
      c.arc(0, 0, r0, a1 - 0.03, a0 + 0.03, true);
      c.closePath();
      c.globalAlpha = 0.35 + rng.next() * 0.4;
      c.fillStyle = band.glass[(i + ring) % 3];
      c.fill();
    }
  }
  c.globalAlpha = 1;
  c.lineWidth = 6;
  c.strokeStyle = band.stone;
  c.beginPath();
  c.arc(0, 0, 92, 0, TAU);
  c.stroke();
  c.restore();
  const glow = c.createRadialGradient(rx, ry, 20, rx, ry, 260);
  glow.addColorStop(0, 'rgba(255,190,120,0.18)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = glow;
  c.fillRect(0, 0, w, h);

  // Arches and pillars, far then near.
  for (const [depth, alpha] of [[0, 0.55], [1, 1]]) {
    const count = depth ? 4 : 6;
    const span = w / (count - 1);
    for (let i = 0; i < count; i += 1) {
      const x = i * span + (depth ? 0 : span / 2) - (depth ? 0 : span / 2);
      const pw = depth ? 70 : 40;
      const top = depth ? 40 : 120;
      c.globalAlpha = alpha;
      const pg = c.createLinearGradient(x - pw / 2, 0, x + pw / 2, 0);
      pg.addColorStop(0, '#0c0a10');
      pg.addColorStop(0.5, band.stone);
      pg.addColorStop(1, '#0c0a10');
      c.fillStyle = pg;
      c.fillRect(x - pw / 2, top, pw, h);
      if (i < count - 1) {
        c.strokeStyle = band.stone;
        c.lineWidth = depth ? 26 : 14;
        c.beginPath();
        c.arc(x + span / 2, top + 40, span / 2 - pw / 4, Math.PI, 0);
        c.stroke();
      }
      // Wax drips down the pillars.
      c.fillStyle = 'rgba(239,226,196,0.22)';
      for (let d = 0; d < 4; d += 1) {
        const dx = x - pw / 2 + rng.next() * pw;
        const len = 20 + rng.next() * 70;
        const dy = top + 30 + rng.next() * 200;
        c.fillRect(dx, dy, 3, len);
        c.beginPath();
        c.arc(dx + 1.5, dy + len, 3, 0, TAU);
        c.fill();
      }
    }
  }
  c.globalAlpha = 1;

  // Hanging chains.
  c.strokeStyle = 'rgba(20,16,24,0.9)';
  c.lineWidth = 3;
  for (let i = 0; i < 7; i += 1) {
    const x = 90 + rng.next() * 1100;
    const len = 60 + rng.next() * 180;
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, len);
    c.stroke();
    for (let y = 6; y < len; y += 10) {
      c.beginPath();
      c.ellipse(x, y, 3, 5, 0, 0, TAU);
      c.stroke();
    }
  }

  // Floor: wax-crusted flagstones in perspective.
  const fy = 470;
  const fg = c.createLinearGradient(0, fy, 0, h);
  fg.addColorStop(0, '#1a141f');
  fg.addColorStop(1, '#0a080d');
  c.fillStyle = fg;
  c.fillRect(0, fy, w, h - fy);
  c.strokeStyle = 'rgba(255,255,255,0.05)';
  c.lineWidth = 1;
  for (let i = 0; i < 9; i += 1) {
    const y = fy + i * i * 5 + 8;
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(w, y);
    c.stroke();
  }
  for (let i = -12; i <= 12; i += 1) {
    c.beginPath();
    c.moveTo(640 + i * 30, fy);
    c.lineTo(640 + i * 150, h);
    c.stroke();
  }
  // Puddles of old wax.
  for (let i = 0; i < 14; i += 1) {
    c.fillStyle = `rgba(239,226,196,${0.04 + rng.next() * 0.06})`;
    c.beginPath();
    c.ellipse(rng.next() * w, fy + 20 + rng.next() * 300, 20 + rng.next() * 60, 4 + rng.next() * 8, 0, 0, TAU);
    c.fill();
  }
  // Vignette.
  const v = c.createRadialGradient(640, 380, 260, 640, 400, 820);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.7)');
  c.fillStyle = v;
  c.fillRect(0, 0, w, h);
}

/** Candles along the back of the hall, lit live so they flicker. */
const CANDLES = [[70, 470, 1.1], [150, 462, 0.8], [1120, 466, 0.9], [1210, 472, 1.2], [470, 450, 0.6], [810, 452, 0.65], [330, 458, 0.7], [960, 456, 0.75]];

export function drawBackdrop(ctx, floor, t) {
  const band = Math.min(2, Math.floor(Math.max(0, floor - 1) / 5));
  const key = `hall${band}`;
  let canvas = cache.get(key);
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.width = VIEW.w;
    canvas.height = VIEW.h;
    paintHall(canvas.getContext('2d'), BANDS[band], 77 + band);
    cache.set(key, canvas);
  }
  ctx.drawImage(canvas, 0, 0);
  for (const [x, y, k] of CANDLES) {
    const f = 0.85 + Math.sin(t * 7 + x) * 0.08 + Math.sin(t * 13 + y) * 0.05;
    ctx.fillStyle = '#d8c8a4';
    ctx.fillRect(x - 5 * k, y - 34 * k, 10 * k, 34 * k);
    const g = ctx.createRadialGradient(x, y - 40 * k, 0, x, y - 40 * k, 60 * k * f);
    g.addColorStop(0, 'rgba(255,190,100,0.5)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 70 * k, y - 110 * k, 140 * k, 140 * k);
    ctx.fillStyle = '#ffcf6a';
    ctx.beginPath();
    ctx.ellipse(x, y - 41 * k, 3.5 * k, 8 * k * f, 0, 0, TAU);
    ctx.fill();
  }
  // Drifting motes.
  ctx.fillStyle = 'rgba(255,210,150,0.35)';
  for (let i = 0; i < 26; i += 1) {
    const x = (i * 137 + t * (8 + (i % 5) * 3)) % VIEW.w;
    const y = 520 - ((i * 89 + t * (14 + (i % 7) * 2)) % 500);
    ctx.beginPath();
    ctx.arc(x, y, 1 + (i % 3) * 0.7, 0, TAU);
    ctx.fill();
  }
}

/** A dark parchment-and-stone backdrop for the map and menus. */
export function drawMapBackdrop(ctx, t) {
  let canvas = cache.get('map');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.width = VIEW.w;
    canvas.height = VIEW.h;
    const c = canvas.getContext('2d');
    const rng = createRng(11);
    const g = c.createLinearGradient(0, 0, 0, VIEW.h);
    g.addColorStop(0, '#1d1626');
    g.addColorStop(1, '#0d0a12');
    c.fillStyle = g;
    c.fillRect(0, 0, VIEW.w, VIEW.h);
    // The tower's cross-section: stacked floors receding upward.
    c.strokeStyle = 'rgba(201,162,90,0.07)';
    c.lineWidth = 2;
    for (let i = 0; i < 14; i += 1) {
      const y = 760 - i * 52;
      c.beginPath();
      c.moveTo(40, y);
      c.quadraticCurveTo(450, y - 18, 860, y);
      c.stroke();
    }
    for (let i = 0; i < 400; i += 1) {
      c.fillStyle = `rgba(255,240,220,${rng.next() * 0.04})`;
      c.fillRect(rng.next() * VIEW.w, rng.next() * VIEW.h, 2, 2);
    }
    const v = c.createRadialGradient(450, 420, 200, 640, 400, 800);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,0.65)');
    c.fillStyle = v;
    c.fillRect(0, 0, VIEW.w, VIEW.h);
    cache.set('map', canvas);
  }
  ctx.drawImage(canvas, 0, 0);
  ctx.fillStyle = 'rgba(255,200,140,0.25)';
  for (let i = 0; i < 18; i += 1) {
    const x = (i * 211 + t * 6) % 880;
    const y = 800 - ((i * 97 + t * (10 + i % 4)) % 800);
    ctx.beginPath();
    ctx.arc(x, y, 1.2, 0, TAU);
    ctx.fill();
  }
}
