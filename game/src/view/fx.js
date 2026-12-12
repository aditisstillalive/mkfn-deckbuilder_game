// Juice: floating damage numbers that pop and fall, ember particles, screen shake, hit flashes and banners.
// Scenes spawn effects from combat events; update() ages them and draw() paints them over the scene.

import { font, ease } from './canvas.js';

export function createFx() {
  const fx = {
    floaters: [],
    particles: [],
    rings: [],
    banners: [],
    shake: 0,
    flash: new Map(),
    time: 0,

    /** A number (or word) that pops up from (x, y), overshoots, then drifts and fades. */
    number(x, y, text, color, opts = {}) {
      fx.floaters.push({ x, y, text, color, age: 0, life: opts.life ?? 1.25, size: opts.size ?? 38, vx: opts.vx ?? (Math.random() - 0.5) * 60, vy: opts.vy ?? -180, outline: opts.outline ?? '#14070a', sub: opts.sub });
    },
    burst(x, y, color, count = 16, speed = 260, opts = {}) {
      for (let i = 0; i < count; i += 1) {
        const a = Math.random() * Math.PI * 2;
        const s = speed * (0.35 + Math.random() * 0.75);
        fx.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - (opts.lift ?? 60), age: 0, life: 0.45 + Math.random() * 0.5, size: (opts.size ?? 4) * (0.6 + Math.random()), color, gravity: opts.gravity ?? 420 });
      }
    },
    embers(x, y, w, count, color = '#ffb347') {
      for (let i = 0; i < count; i += 1) {
        fx.particles.push({ x: x + (Math.random() - 0.5) * w, y, vx: (Math.random() - 0.5) * 30, vy: -40 - Math.random() * 70, age: 0, life: 1 + Math.random() * 1.2, size: 1.5 + Math.random() * 2.5, color, gravity: -10 });
      }
    },
    ring(x, y, color, radius = 70) {
      fx.rings.push({ x, y, color, radius, age: 0, life: 0.45 });
    },
    kick(amount) { fx.shake = Math.min(18, fx.shake + amount); },
    /** Mark a target (any object) as hit, for a white flash and recoil when it is drawn. */
    hit(target, amount = 1) { fx.flash.set(target, Math.max(fx.flash.get(target) ?? 0, amount)); },
    flashOf: (target) => fx.flash.get(target) ?? 0,
    banner(text, color = '#f3e9d8', sub = '', life = 1.3) {
      fx.banners.length = 0;
      fx.banners.push({ text, color, sub, age: 0, life });
    },

    update(dt) {
      fx.time += dt;
      fx.shake = Math.max(0, fx.shake - dt * 40);
      for (const [k, v] of fx.flash) {
        const nv = v - dt * 4;
        if (nv <= 0) fx.flash.delete(k);
        else fx.flash.set(k, nv);
      }
      for (const f of fx.floaters) {
        f.age += dt;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.vy += 420 * dt;
        f.vx *= 0.96;
      }
      fx.floaters = fx.floaters.filter((f) => f.age < f.life);
      for (const p of fx.particles) {
        p.age += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += p.gravity * dt;
        p.vx *= 0.985;
      }
      fx.particles = fx.particles.filter((p) => p.age < p.life);
      for (const r of fx.rings) r.age += dt;
      fx.rings = fx.rings.filter((r) => r.age < r.life);
      for (const b of fx.banners) b.age += dt;
      fx.banners = fx.banners.filter((b) => b.age < b.life);
    },

    shakeOffset() {
      if (fx.shake <= 0.1) return [0, 0];
      return [(Math.random() - 0.5) * fx.shake, (Math.random() - 0.5) * fx.shake];
    },

    draw(ctx) {
      ctx.save();
      for (const r of fx.rings) {
        const t = r.age / r.life;
        ctx.globalAlpha = 1 - t;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 6 * (1 - t) + 1;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius * ease.outCubic(t), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'lighter';
      for (const p of fx.particles) {
        const t = p.age / p.life;
        ctx.globalAlpha = (1 - t) * 0.95;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 - t * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      for (const f of fx.floaters) drawFloater(ctx, f);
      ctx.restore();
      for (const b of fx.banners) drawBanner(ctx, b);
    },
  };
  return fx;
}

function drawFloater(ctx, f) {
  const t = f.age / f.life;
  const pop = t < 0.18 ? ease.outBack(t / 0.18) * 1.25 : 1.25 - Math.min(0.25, (t - 0.18) * 0.6);
  ctx.save();
  ctx.globalAlpha = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;
  ctx.translate(f.x, f.y);
  ctx.scale(pop, pop);
  ctx.font = font(f.size, '900');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 7;
  ctx.strokeStyle = f.outline;
  ctx.strokeText(f.text, 0, 0);
  ctx.fillStyle = f.color;
  ctx.fillText(f.text, 0, 0);
  if (f.sub) {
    ctx.font = font(Math.round(f.size * 0.38), 'bold');
    ctx.lineWidth = 4;
    ctx.strokeText(f.sub, 0, f.size * 0.62);
    ctx.fillStyle = '#f3e9d8';
    ctx.fillText(f.sub, 0, f.size * 0.62);
  }
  ctx.restore();
}

function drawBanner(ctx, b) {
  const t = b.age / b.life;
  const a = t < 0.15 ? t / 0.15 : t > 0.75 ? (1 - t) / 0.25 : 1;
  const slide = t < 0.15 ? (1 - ease.outCubic(t / 0.15)) * 60 : 0;
  ctx.save();
  ctx.globalAlpha = a;
  const g = ctx.createLinearGradient(0, 0, 1280, 0);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.3, 'rgba(10,6,14,0.85)');
  g.addColorStop(0.7, 'rgba(10,6,14,0.85)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 300, 1280, 96);
  ctx.font = font(48, 'bold', '"C059", "DejaVu Serif", Georgia, serif');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = b.color;
  ctx.fillText(b.text, 640 + slide, b.sub ? 338 : 348);
  if (b.sub) {
    ctx.font = font(18, 'bold');
    ctx.fillStyle = '#c9bfd2';
    ctx.fillText(b.sub, 640 - slide, 376);
  }
  ctx.restore();
}
