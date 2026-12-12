// The warden and the Wickfall's creatures, painted in code. drawFigure(art) stands a figure on (x, feetY),
// `k` its scale, `t` the clock for the idle bob, `flash` 0..1 for the white hit flash.

const TAU = Math.PI * 2;

function eyes(ctx, pts, r, color = '#ffcf5a') {
  for (const [x, y] of pts) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
    ctx.fillStyle = '#fff8e0';
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
}

function lg(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  return g;
}

function smallFlame(ctx, x, y, s, t) {
  const f = 1 + Math.sin(t * 13) * 0.08;
  const g = ctx.createRadialGradient(x, y, 0, x, y, s * 3);
  g.addColorStop(0, 'rgba(255,200,90,0.7)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - s * 3, y - s * 3, s * 6, s * 6);
  ctx.fillStyle = '#ff8a3d';
  ctx.beginPath(); ctx.moveTo(x, y - s * 1.4 * f); ctx.quadraticCurveTo(x + s * 0.8, y, x, y + s * 0.5); ctx.quadraticCurveTo(x - s * 0.8, y, x, y - s * 1.4 * f); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.moveTo(x, y - s * 0.6 * f); ctx.quadraticCurveTo(x + s * 0.35, y + s * 0.1, x, y + s * 0.4); ctx.quadraticCurveTo(x - s * 0.35, y + s * 0.1, x, y - s * 0.6 * f); ctx.fill();
}

const FIGURES = {
  hero(ctx, t) {
    const bob = Math.sin(t * 2) * 2;
    // cloak
    ctx.fillStyle = lg(ctx, -40, -150, 40, 0, ['#4a3a5a', '#2a2036', '#16101e']);
    ctx.beginPath(); ctx.moveTo(-14, -128 + bob); ctx.quadraticCurveTo(-44, -60, -48, 0); ctx.lineTo(44, 0); ctx.quadraticCurveTo(38, -70, 14, -128 + bob); ctx.closePath(); ctx.fill();
    // hood
    ctx.fillStyle = '#3a2c48';
    ctx.beginPath(); ctx.arc(0, -134 + bob, 22, 0, TAU); ctx.fill();
    ctx.fillStyle = '#0c0812';
    ctx.beginPath(); ctx.ellipse(3, -131 + bob, 13, 15, 0, 0, TAU); ctx.fill();
    eyes(ctx, [[-1, -133 + bob], [9, -133 + bob]], 2, '#9fd8ff');
    // scarf
    ctx.fillStyle = '#b9432f';
    ctx.beginPath(); ctx.moveTo(-20, -112 + bob); ctx.quadraticCurveTo(0, -104 + bob, 22, -112 + bob); ctx.lineTo(18, -100 + bob); ctx.quadraticCurveTo(0, -94 + bob, -18, -100 + bob); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-16, -104 + bob); ctx.quadraticCurveTo(-30 - Math.sin(t * 3) * 4, -80, -26, -66); ctx.lineTo(-18, -70); ctx.quadraticCurveTo(-20, -86, -10, -100 + bob); ctx.fill();
    // arm + lantern pole
    ctx.strokeStyle = '#5a3a24'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(16, -96 + bob); ctx.lineTo(52, -132 + bob); ctx.stroke();
    ctx.strokeStyle = '#2a1d14'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(52, -132 + bob); ctx.lineTo(56, -112 + bob); ctx.stroke();
    const lx = 56 + Math.sin(t * 1.7) * 2;
    const ly = -100 + bob;
    const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, 70);
    g.addColorStop(0, 'rgba(255,200,100,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(lx - 70, ly - 70, 140, 140);
    ctx.fillStyle = '#3a2a1a'; ctx.fillRect(lx - 10, ly - 14, 20, 4); ctx.fillRect(lx - 10, ly + 12, 20, 4);
    ctx.fillStyle = 'rgba(255,220,140,0.75)'; ctx.fillRect(lx - 8, ly - 10, 16, 22);
    smallFlame(ctx, lx, ly + 3, 5, t);
    // boots
    ctx.fillStyle = '#1a1220'; ctx.fillRect(-20, -6, 16, 6); ctx.fillRect(6, -6, 16, 6);
  },

  moth(ctx, t) {
    const flap = Math.sin(t * 9) * 0.35;
    const y0 = -80 + Math.sin(t * 2.4) * 8;
    for (const sx of [-1, 1]) {
      ctx.save(); ctx.translate(0, y0); ctx.scale(sx, 1); ctx.rotate(-flap * 0.6);
      ctx.fillStyle = lg(ctx, 0, -40, 60, 20, ['#f2e4c4', '#c9b089', '#8a7452']);
      ctx.beginPath(); ctx.moveTo(0, -4); ctx.quadraticCurveTo(46, -64, 66, -22); ctx.quadraticCurveTo(52, 4, 0, 4); ctx.fill();
      ctx.fillStyle = '#b39d75';
      ctx.beginPath(); ctx.moveTo(0, 2); ctx.quadraticCurveTo(44, 12, 38, 44); ctx.quadraticCurveTo(16, 30, 0, 10); ctx.fill();
      ctx.fillStyle = '#4a3a2a'; ctx.beginPath(); ctx.arc(36, -24, 8, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffcf5a'; ctx.beginPath(); ctx.arc(36, -24, 3.5, 0, TAU); ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#5a4632'; ctx.beginPath(); ctx.ellipse(0, y0 + 6, 8, 26, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-3, y0 - 18); ctx.quadraticCurveTo(-14, y0 - 36, -20, y0 - 34); ctx.moveTo(3, y0 - 18); ctx.quadraticCurveTo(14, y0 - 36, 20, y0 - 34); ctx.stroke();
    eyes(ctx, [[-4, y0 - 16], [4, y0 - 16]], 2.2, '#ff7a3d');
  },

  hound(ctx, t) {
    const b = Math.sin(t * 3) * 2;
    ctx.fillStyle = lg(ctx, -60, -90, 60, 0, ['#3a3236', '#1e181c', '#0c0a0c']);
    ctx.beginPath(); ctx.moveTo(-62, -40 + b); ctx.quadraticCurveTo(-50, -78 + b, -6, -72 + b); ctx.quadraticCurveTo(30, -70, 44, -86 + b); ctx.lineTo(66, -76 + b); ctx.lineTo(70, -58 + b);
    ctx.quadraticCurveTo(52, -50, 44, -40); ctx.lineTo(48, 0); ctx.lineTo(36, 0); ctx.lineTo(28, -34); ctx.lineTo(-30, -34); ctx.lineTo(-36, 0); ctx.lineTo(-48, 0); ctx.lineTo(-50, -30); ctx.quadraticCurveTo(-74, -30, -84, -52 + b * 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff7a3d'; ctx.globalAlpha = 0.45;
    for (let i = 0; i < 6; i += 1) { ctx.beginPath(); ctx.arc(-40 + i * 14, -64 + Math.sin(t * 4 + i) * 3, 3, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#e8e0d0'; for (let i = 0; i < 4; i += 1) { ctx.beginPath(); ctx.moveTo(52 + i * 4, -62 + b); ctx.lineTo(54 + i * 4, -55 + b); ctx.lineTo(56 + i * 4, -62 + b); ctx.fill(); }
    eyes(ctx, [[52, -76 + b]], 3, '#ff5a2a');
    for (let i = 0; i < 4; i += 1) { ctx.fillStyle = `rgba(80,70,80,${0.3 - i * 0.06})`; ctx.beginPath(); ctx.arc(-70 - i * 10, -60 - i * 12 + Math.sin(t * 2 + i) * 4, 8 + i * 3, 0, TAU); ctx.fill(); }
  },

  imp(ctx, t) {
    const hop = Math.abs(Math.sin(t * 3.2)) * 6;
    const y = -hop;
    ctx.fillStyle = lg(ctx, 0, -100, 0, 0, ['#ff8a4a', '#b9432f', '#4a1712']);
    ctx.beginPath(); ctx.moveTo(-22, -10 + y); ctx.quadraticCurveTo(-34, -60 + y, -16, -78 + y); ctx.lineTo(-24, -104 + y); ctx.lineTo(-6, -84 + y); ctx.lineTo(6, -84 + y); ctx.lineTo(24, -104 + y);
    ctx.lineTo(16, -78 + y); ctx.quadraticCurveTo(34, -60 + y, 22, -10 + y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4a1712'; ctx.fillRect(-18, -12 + y, 10, 12 + hop); ctx.fillRect(8, -12 + y, 10, 12 + hop);
    ctx.strokeStyle = '#4a1712'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(20, -30 + y); ctx.quadraticCurveTo(44, -24, 40, -50 + Math.sin(t * 5) * 6); ctx.stroke();
    ctx.fillStyle = '#1a0806'; ctx.beginPath(); ctx.ellipse(0, -48 + y, 9, 4, 0, 0, Math.PI); ctx.fill();
    eyes(ctx, [[-8, -62 + y], [8, -62 + y]], 3, '#ffe066');
    smallFlame(ctx, -30, -44 + y + Math.sin(t * 6) * 3, 6, t);
  },

  golem(ctx, t) {
    const b = Math.sin(t * 1.4) * 2;
    ctx.fillStyle = lg(ctx, -60, -140, 60, 0, ['#f0e2c0', '#c9b089', '#6b5a3c']);
    ctx.beginPath(); ctx.moveTo(-50, 0); ctx.lineTo(-56, -70 + b); ctx.quadraticCurveTo(-62, -120 + b, -30, -126 + b); ctx.lineTo(30, -126 + b); ctx.quadraticCurveTo(62, -120 + b, 56, -70 + b); ctx.lineTo(50, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d8c49c'; ctx.beginPath(); ctx.ellipse(0, -126 + b, 30, 10, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#efe2c4';
    for (let i = 0; i < 5; i += 1) { const x = -40 + i * 20; const len = 18 + (i % 3) * 14; ctx.fillRect(x - 4, -120 + b, 8, len); ctx.beginPath(); ctx.arc(x, -120 + b + len, 5, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = '#2a1d14'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -126 + b); ctx.lineTo(0, -140 + b); ctx.stroke();
    smallFlame(ctx, 0, -146 + b, 7, t);
    ctx.fillStyle = '#c9b089'; ctx.fillRect(-82, -88 + b, 30, 58); ctx.fillRect(52, -88 + b, 30, 58);
    ctx.fillStyle = '#2a1d14'; ctx.fillRect(-24, -84 + b, 48, 6);
    eyes(ctx, [[-14, -96 + b], [14, -96 + b]], 3.5, '#ff7a3d');
  },

  acolyte(ctx, t) {
    const sway = Math.sin(t * 1.8) * 3;
    ctx.fillStyle = lg(ctx, 0, -150, 0, 0, ['#5a2a3a', '#3a1a2a', '#1a0a12']);
    ctx.beginPath(); ctx.moveTo(-14 + sway, -120); ctx.quadraticCurveTo(-46, -50, -40, 0); ctx.lineTo(40, 0); ctx.quadraticCurveTo(46, -50, 14 + sway, -120); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#efe2c4'; ctx.beginPath(); ctx.ellipse(sway, -130, 16, 20, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#d8c49c'; for (let i = 0; i < 4; i += 1) { ctx.fillRect(-12 + i * 7 + sway, -124, 4, 14 + i * 3); }
    ctx.fillStyle = '#1a0a12'; ctx.beginPath(); ctx.ellipse(sway, -128, 9, 11, 0, 0, TAU); ctx.fill();
    eyes(ctx, [[-4 + sway, -130], [4 + sway, -130]], 2, '#e05a8c');
    ctx.strokeStyle = '#c9a25a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(30, -20); ctx.lineTo(34 + sway, -150); ctx.stroke();
    ctx.fillStyle = '#efe2c4'; ctx.fillRect(28 + sway, -170, 12, 20);
    smallFlame(ctx, 34 + sway, -176, 6, t);
    ctx.fillStyle = '#c9a25a'; ctx.beginPath(); ctx.arc(0, -84, 6, 0, TAU); ctx.fill();
  },

  bellmaw(ctx, t) {
    const sw = Math.sin(t * 1.2) * 0.04;
    ctx.save(); ctx.rotate(sw);
    ctx.fillStyle = lg(ctx, -70, 0, 70, 0, ['#4a3212', '#c9a25a', '#8a6a2a', '#3a2610']);
    ctx.beginPath(); ctx.moveTo(-74, -20); ctx.quadraticCurveTo(-60, -40, -56, -100); ctx.quadraticCurveTo(-50, -170, 0, -170); ctx.quadraticCurveTo(50, -170, 56, -100); ctx.quadraticCurveTo(60, -40, 74, -20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2a1a0a'; ctx.beginPath(); ctx.ellipse(0, -22, 74, 14, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e8e0d0';
    for (let i = 0; i < 9; i += 1) { const x = -60 + i * 15; ctx.beginPath(); ctx.moveTo(x - 6, -26); ctx.lineTo(x, -8); ctx.lineTo(x + 6, -26); ctx.fill(); }
    ctx.strokeStyle = 'rgba(40,24,8,0.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-54, -70); ctx.quadraticCurveTo(0, -60, 54, -70); ctx.stroke();
    ctx.fillStyle = '#3a2610'; ctx.fillRect(-10, -190, 20, 22);
    eyes(ctx, [[-22, -110], [22, -110], [0, -132]], 5, '#ff5a2a');
    ctx.restore();
    ctx.strokeStyle = '#5a4a3a'; ctx.lineWidth = 4;
    for (const x of [-30, 30]) { ctx.beginPath(); ctx.moveTo(x, -20); ctx.lineTo(x * 1.2, 0); ctx.stroke(); }
  },

  wraith(ctx, t) {
    const f = Math.sin(t * 2.2) * 6;
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = lg(ctx, 0, -190, 0, 0, ['#9a90a8', '#4a4258', 'rgba(30,24,40,0)']);
    ctx.beginPath(); ctx.moveTo(0, -186 + f);
    ctx.bezierCurveTo(60, -180 + f, 70, -90, 50, -20);
    for (let i = 0; i <= 6; i += 1) ctx.lineTo(50 - i * 16.6, (i % 2 ? -4 : -24) + Math.sin(t * 4 + i) * 6);
    ctx.bezierCurveTo(-70, -90, -60, -180 + f, 0, -186 + f); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0c0812'; ctx.beginPath(); ctx.ellipse(0, -140 + f, 26, 30, 0, 0, TAU); ctx.fill();
    eyes(ctx, [[-10, -146 + f], [10, -146 + f]], 3.5, '#9fd8ff');
    ctx.strokeStyle = 'rgba(154,144,168,0.8)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 40, -110 + f); ctx.quadraticCurveTo(sx * 80, -90, sx * 74, -60 + Math.sin(t * 3) * 6); ctx.stroke(); }
    for (let i = 0; i < 5; i += 1) { ctx.fillStyle = 'rgba(200,190,210,0.25)'; ctx.beginPath(); ctx.arc(-40 + i * 20, -30 - ((t * 30 + i * 37) % 120), 3, 0, TAU); ctx.fill(); }
  },

  taper(ctx, t) {
    const b = Math.sin(t * 1.1) * 3;
    const g = ctx.createRadialGradient(0, -150, 10, 0, -120, 160);
    g.addColorStop(0, 'rgba(120,40,80,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(-170, -290, 340, 300);
    ctx.fillStyle = lg(ctx, -60, 0, 60, 0, ['#2a2230', '#5a4a60', '#3a3040', '#1a1420']);
    ctx.beginPath(); ctx.moveTo(-70, 0); ctx.lineTo(-56, -200 + b); ctx.quadraticCurveTo(0, -220 + b, 56, -200 + b); ctx.lineTo(70, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4a3a50';
    for (let i = 0; i < 7; i += 1) { const x = -50 + i * 16; const len = 30 + ((i * 37) % 50); ctx.fillRect(x - 5, -204 + b, 10, len); ctx.beginPath(); ctx.arc(x, -204 + b + len, 6, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = '#0c0812'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -212 + b); ctx.quadraticCurveTo(8, -236 + b, -4, -250 + b); ctx.stroke();
    for (let i = 0; i < 6; i += 1) { ctx.fillStyle = `rgba(60,50,70,${0.4 - i * 0.06})`; ctx.beginPath(); ctx.arc(-4 + Math.sin(t + i) * 10, -258 + b - i * 14, 8 + i * 3, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#0c0812'; ctx.beginPath(); ctx.moveTo(-36, -150 + b); ctx.quadraticCurveTo(0, -120 + b, 36, -150 + b); ctx.quadraticCurveTo(0, -96 + b, -36, -150 + b); ctx.fill();
    eyes(ctx, [[-22, -168 + b], [22, -168 + b], [-10, -186 + b], [10, -186 + b]], 3.5, '#e05a8c');
    ctx.fillStyle = '#c9a25a'; ctx.fillRect(-80, -12, 160, 12);
    for (const sx of [-1, 1]) { ctx.fillStyle = '#3a3040'; ctx.beginPath(); ctx.moveTo(sx * 56, -150 + b); ctx.quadraticCurveTo(sx * 110, -120, sx * 100, -60 + Math.sin(t * 2) * 6); ctx.lineTo(sx * 88, -60); ctx.quadraticCurveTo(sx * 92, -110, sx * 54, -120 + b); ctx.fill(); }
  },
};

/** Draw a figure standing on (x, feetY). */
export function drawFigure(ctx, art, x, feetY, k, t, flash = 0, opts = {}) {
  ctx.save();
  ctx.translate(x + (opts.lunge ?? 0), feetY);
  // Ground shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 58 * k, 10 * k, 0, 0, TAU);
  ctx.fill();
  const recoil = flash > 0 ? Math.sin(flash * Math.PI) * 6 : 0;
  ctx.translate(opts.facing === 'right' ? -recoil : recoil, 0);
  ctx.scale(k * (opts.flip ? -1 : 1), k);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  (FIGURES[art] ?? FIGURES.moth)(ctx, t);
  ctx.restore();
  if (flash > 0.05) {
    // White flash: redraw the figure brightened with additive light.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.min(0.6, flash * 0.6);
    ctx.translate(x + (opts.lunge ?? 0), feetY);
    ctx.scale(k * (opts.flip ? -1 : 1), k);
    (FIGURES[art] ?? FIGURES.moth)(ctx, t);
    ctx.restore();
  }
}

/** How tall a figure stands at scale 1, for placing bars and intents above it. */
export const FIGURE_HEIGHT = { hero: 160, moth: 130, hound: 95, imp: 110, golem: 150, acolyte: 180, bellmaw: 195, wraith: 190, taper: 260 };
