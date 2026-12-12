// Card illustrations painted in code: each art key composes a small scene (a glowing motif over a tinted
// backdrop) from shared primitives: flames, blades, shields, candles, bells, moths, shards and light.
// Paintings are cached offscreen per art and size, so a hand of cards costs a few drawImage calls a frame.

const TAU = Math.PI * 2;
const cache = new Map();

function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 13), 1597334677);
    return ((h >>> 0) % 10000) / 10000;
  };
}

// ---- primitives (all in a 100 x 60 art space) ----
function glowAt(ctx, x, y, r, color, a = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = a;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}

function flame(ctx, x, y, s, outer = '#ff7a3d', inner = '#ffe9a8') {
  const path = (k) => {
    ctx.beginPath();
    ctx.moveTo(x, y - s * k);
    ctx.bezierCurveTo(x + s * 0.3 * k, y - s * 0.45 * k, x + s * 0.55 * k, y - s * 0.1 * k, x + s * 0.42 * k, y + s * 0.25 * k);
    ctx.bezierCurveTo(x + s * 0.32 * k, y + s * 0.5 * k, x - s * 0.32 * k, y + s * 0.5 * k, x - s * 0.42 * k, y + s * 0.25 * k);
    ctx.bezierCurveTo(x - s * 0.55 * k, y - s * 0.05 * k, x - s * 0.2 * k, y - s * 0.3 * k, x, y - s * k);
    ctx.closePath();
  };
  glowAt(ctx, x, y, s * 1.4, outer, 0.55);
  path(1); ctx.fillStyle = outer; ctx.fill();
  ctx.save(); ctx.translate(0, s * 0.18); path(0.55); ctx.fillStyle = inner; ctx.fill(); ctx.restore();
}

function candle(ctx, x, y, w, h, lit = true, wax = '#efe2c4') {
  const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  g.addColorStop(0, '#b8a27c'); g.addColorStop(0.45, wax); g.addColorStop(1, '#9c865f');
  ctx.fillStyle = g;
  ctx.fillRect(x - w / 2, y - h, w, h);
  ctx.beginPath(); ctx.ellipse(x, y - h, w / 2, w / 6, 0, 0, TAU); ctx.fillStyle = '#f7ecd4'; ctx.fill();
  ctx.fillStyle = '#efe2c4';
  ctx.beginPath(); ctx.moveTo(x + w * 0.2, y - h); ctx.quadraticCurveTo(x + w * 0.35, y - h + h * 0.3, x + w * 0.3, y - h + h * 0.45); ctx.arc(x + w * 0.3, y - h + h * 0.45, w * 0.08, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = '#2a1d14'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x, y - h - 4); ctx.stroke();
  if (lit) flame(ctx, x, y - h - 8, 7);
}

function sword(ctx, x, y, len, angle, color = '#e8eef5', edge = '#ff9a6b') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  const g = ctx.createLinearGradient(-4, 0, 4, 0);
  g.addColorStop(0, '#9aa6b5'); g.addColorStop(0.5, color); g.addColorStop(1, '#7c8796');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(-4, -len); ctx.lineTo(0, -len - 8); ctx.lineTo(4, -len); ctx.lineTo(4, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = edge; ctx.lineWidth = 1; ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.moveTo(4, -2); ctx.lineTo(4, -len); ctx.stroke(); ctx.globalAlpha = 1;
  ctx.fillStyle = '#c9a25a'; ctx.fillRect(-12, 0, 24, 5);
  ctx.fillStyle = '#5a3a24'; ctx.fillRect(-3, 5, 6, 12);
  ctx.fillStyle = '#c9a25a'; ctx.beginPath(); ctx.arc(0, 19, 3.5, 0, TAU); ctx.fill();
  ctx.restore();
}

function shield(ctx, x, y, s, face = '#3b6e8f', rim = '#9fd8ff') {
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath(); ctx.moveTo(0, -s); ctx.quadraticCurveTo(s * 0.6, -s * 0.8, s * 0.9, -s * 0.8); ctx.quadraticCurveTo(s * 0.92, s * 0.4, 0, s);
  ctx.quadraticCurveTo(-s * 0.92, s * 0.4, -s * 0.9, -s * 0.8); ctx.quadraticCurveTo(-s * 0.6, -s * 0.8, 0, -s); ctx.closePath();
  const g = ctx.createLinearGradient(-s, -s, s, s); g.addColorStop(0, face); g.addColorStop(1, '#152a3a');
  ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = rim; ctx.stroke();
  ctx.restore();
}

function bell(ctx, x, y, s, color = '#c9a25a') {
  ctx.save(); ctx.translate(x, y);
  const g = ctx.createLinearGradient(-s, 0, s, 0); g.addColorStop(0, '#6b4a1c'); g.addColorStop(0.4, color); g.addColorStop(1, '#4a3212');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-s, s * 0.7); ctx.quadraticCurveTo(-s * 0.75, s * 0.45, -s * 0.7, -s * 0.1); ctx.quadraticCurveTo(-s * 0.65, -s * 0.9, 0, -s * 0.9);
  ctx.quadraticCurveTo(s * 0.65, -s * 0.9, s * 0.7, -s * 0.1); ctx.quadraticCurveTo(s * 0.75, s * 0.45, s, s * 0.7); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3a2610'; ctx.beginPath(); ctx.arc(0, s * 0.8, s * 0.18, 0, TAU); ctx.fill();
  ctx.restore();
}

function moth(ctx, x, y, s, color = '#e8d6b0') {
  ctx.save(); ctx.translate(x, y);
  for (const sx of [-1, 1]) {
    ctx.save(); ctx.scale(sx, 1);
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, -s * 0.1); ctx.quadraticCurveTo(s * 0.9, -s * 1.1, s * 1.2, -s * 0.3); ctx.quadraticCurveTo(s * 0.9, s * 0.1, 0, s * 0.1); ctx.fill();
    ctx.fillStyle = '#b39d75'; ctx.beginPath(); ctx.moveTo(0, s * 0.05); ctx.quadraticCurveTo(s * 0.8, s * 0.3, s * 0.7, s * 0.8); ctx.quadraticCurveTo(s * 0.3, s * 0.5, 0, s * 0.2); ctx.fill();
    ctx.fillStyle = '#5a4a36'; ctx.beginPath(); ctx.arc(s * 0.6, -s * 0.4, s * 0.14, 0, TAU); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#4a3a28'; ctx.beginPath(); ctx.ellipse(0, s * 0.1, s * 0.12, s * 0.5, 0, 0, TAU); ctx.fill();
  ctx.restore();
}

function shards(ctx, x, y, r, count, color, rand) {
  for (let i = 0; i < count; i += 1) {
    const a = rand() * TAU;
    const d = r * (0.3 + rand() * 0.8);
    const px = x + Math.cos(a) * d;
    const py = y + Math.sin(a) * d * 0.7;
    const s = 3 + rand() * 6;
    ctx.save(); ctx.translate(px, py); ctx.rotate(rand() * TAU);
    ctx.fillStyle = color; ctx.globalAlpha = 0.6 + rand() * 0.4;
    ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.4, s * 0.6); ctx.lineTo(-s * 0.5, s * 0.3); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function sparks(ctx, x, y, r, count, color, rand) {
  for (let i = 0; i < count; i += 1) {
    const a = rand() * TAU;
    const d = r * rand();
    ctx.globalAlpha = 0.5 + rand() * 0.5;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, 0.6 + rand() * 1.8, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function rays(ctx, x, y, r, count, color, width = 0.08) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = color;
  for (let i = 0; i < count; i += 1) {
    ctx.rotate(TAU / count);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r, -r * width); ctx.lineTo(r, r * width); ctx.closePath(); ctx.globalAlpha = 0.5; ctx.fill();
  }
  ctx.restore(); ctx.globalAlpha = 1;
}

function smoke(ctx, x, y, s, color, rand, count = 7) {
  for (let i = 0; i < count; i += 1) {
    ctx.globalAlpha = 0.25 + rand() * 0.35;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x + (rand() - 0.5) * s * 2.4, y + (rand() - 0.5) * s, s * (0.35 + rand() * 0.5), 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function orb(ctx, x, y, r, color, core = '#fff6d8') {
  glowAt(ctx, x, y, r * 2.4, color, 0.7);
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, core); g.addColorStop(1, color);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}

function drips(ctx, x, y, w, count, color, rand) {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i += 1) {
    const px = x - w / 2 + rand() * w;
    const len = 6 + rand() * 18;
    ctx.fillRect(px - 1.5, y, 3, len);
    ctx.beginPath(); ctx.arc(px, y + len, 2.6, 0, TAU); ctx.fill();
  }
}

// ---- the paintings ----
const ART = {
  blade: (ctx, r) => { flame(ctx, 66, 22, 8, '#ff7a3d'); sword(ctx, 50, 48, 32, 0.75); sparks(ctx, 60, 24, 26, 14, '#ffb347', r); },
  shield: (ctx, r) => { glowAt(ctx, 50, 30, 40, '#5fb7e8', 0.4); shield(ctx, 50, 30, 22, '#8a7550', '#efe2c4'); drips(ctx, 50, 16, 26, 5, '#efe2c4', r); },
  spark: (ctx, r) => { rays(ctx, 50, 30, 40, 12, '#ffcf5a', 0.05); orb(ctx, 50, 30, 9, '#ffb347'); sparks(ctx, 50, 30, 34, 28, '#ffe9a8', r); },
  burst: (ctx, r) => { rays(ctx, 50, 32, 52, 16, '#ff7a3d', 0.1); flame(ctx, 50, 30, 20, '#ff5a2a', '#ffe0a0'); sparks(ctx, 50, 30, 44, 30, '#fff0c0', r); },
  cinder: (ctx, r) => { orb(ctx, 62, 24, 8, '#ff5a2a', '#ffd080'); for (let i = 0; i < 4; i += 1) orb(ctx, 30 + i * 8, 42 - i * 4, 2.5 + i * 0.6, '#ff7a3d'); smoke(ctx, 40, 44, 10, '#4a3a44', r); },
  twin: (ctx) => { candle(ctx, 38, 54, 10, 26); candle(ctx, 62, 54, 10, 30); sword(ctx, 50, 56, 22, -0.25, '#fff', '#ffcf5a'); },
  bell: (ctx, r) => { glowAt(ctx, 50, 30, 40, '#5fb7e8', 0.35); bell(ctx, 50, 30, 20); for (let i = 1; i <= 3; i += 1) { ctx.strokeStyle = `rgba(159,216,255,${0.5 / i})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(50, 34, 22 + i * 7, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); } sparks(ctx, 50, 30, 40, 8, '#9fd8ff', r); },
  step: (ctx, r) => { smoke(ctx, 50, 44, 12, '#5a5060', r, 10); ctx.fillStyle = '#2a2230'; for (let i = 0; i < 3; i += 1) { ctx.beginPath(); ctx.ellipse(28 + i * 20, 46 - i * 9, 6, 3.5, -0.4, 0, TAU); ctx.fill(); } glowAt(ctx, 72, 18, 16, '#7fd0ff', 0.5); },
  crackle: (ctx, r) => { ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2; for (let k = 0; k < 4; k += 1) { ctx.beginPath(); let x = 50; let y = 30; ctx.moveTo(x, y); for (let i = 0; i < 5; i += 1) { x += Math.cos(k * 1.6 + r()) * 9; y += Math.sin(k * 1.6 + r()) * 7; ctx.lineTo(x, y); } ctx.stroke(); } orb(ctx, 50, 30, 6, '#ffb347'); sparks(ctx, 50, 30, 40, 20, '#ffcf5a', r); },
  glass: (ctx, r) => { glowAt(ctx, 50, 30, 36, '#9fd8ff', 0.4); shards(ctx, 50, 30, 34, 22, '#cfefff', r); sword(ctx, 50, 50, 26, 0.3, '#e8f6ff', '#9fd8ff'); },
  smoke: (ctx, r) => { smoke(ctx, 50, 30, 16, '#6a6078', r, 14); candle(ctx, 50, 56, 9, 18, false); glowAt(ctx, 50, 26, 14, '#c0b4d8', 0.4); },
  bellows: (ctx, r) => { flame(ctx, 66, 26, 14); ctx.fillStyle = '#6b4a2c'; ctx.beginPath(); ctx.moveTo(20, 22); ctx.lineTo(44, 30); ctx.lineTo(20, 44); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#c9a25a'; ctx.fillRect(44, 28, 10, 4); sparks(ctx, 66, 24, 18, 14, '#ffe9a8', r); },
  ram: (ctx, r) => { shield(ctx, 46, 32, 18, '#4a6e8f', '#9fd8ff'); ctx.fillStyle = '#ff7a3d'; for (let i = 0; i < 3; i += 1) ctx.fillRect(66 + i * 6, 22 + i * 7, 14 - i * 3, 3); shards(ctx, 72, 30, 14, 8, '#cfefff', r); },
  oil: (ctx, r) => { glowAt(ctx, 50, 32, 30, '#ffcf5a', 0.5); ctx.fillStyle = '#8a6a2a'; ctx.beginPath(); ctx.moveTo(44, 14); ctx.lineTo(56, 14); ctx.lineTo(56, 22); ctx.lineTo(66, 38); ctx.quadraticCurveTo(66, 52, 50, 52); ctx.quadraticCurveTo(34, 52, 34, 38); ctx.lineTo(44, 22); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#ffcf5a'; ctx.beginPath(); ctx.ellipse(50, 42, 12, 7, 0, 0, TAU); ctx.fill(); sparks(ctx, 50, 30, 30, 10, '#fff0c0', r); },
  drip: (ctx, r) => { glowAt(ctx, 50, 26, 30, '#ff9a5a', 0.4); ctx.fillStyle = '#f0d8a8'; ctx.fillRect(18, 8, 64, 8); drips(ctx, 50, 16, 60, 9, '#f0d8a8', r); shield(ctx, 50, 38, 13, '#7a5a3a', '#ffcf5a'); },
  whip: (ctx, r) => { ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(18, 50); ctx.bezierCurveTo(40, 0, 60, 60, 84, 16); ctx.stroke(); flame(ctx, 84, 16, 8); sparks(ctx, 60, 30, 34, 16, '#ffe9a8', r); },
  wildfire: (ctx, r) => { flame(ctx, 34, 34, 15, '#ff5a2a'); flame(ctx, 64, 30, 19, '#ff7a3d'); flame(ctx, 50, 40, 10, '#ffb347'); sparks(ctx, 50, 24, 44, 26, '#ffe9a8', r); },
  hearth: (ctx, r) => { ctx.fillStyle = '#3a2a24'; ctx.fillRect(24, 22, 52, 34); ctx.fillStyle = '#1a1014'; ctx.beginPath(); ctx.moveTo(32, 56); ctx.lineTo(32, 36); ctx.quadraticCurveTo(50, 22, 68, 36); ctx.lineTo(68, 56); ctx.fill(); flame(ctx, 50, 46, 11); sparks(ctx, 50, 34, 18, 10, '#ffcf5a', r); },
  pact: (ctx, r) => { ctx.strokeStyle = '#ff8b4d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(50, 30, 22, 0, TAU); ctx.stroke(); for (let i = 0; i < 5; i += 1) { const a = i * TAU / 5 - Math.PI / 2; const b = (i + 2) * TAU / 5 - Math.PI / 2; ctx.beginPath(); ctx.moveTo(50 + Math.cos(a) * 22, 30 + Math.sin(a) * 22); ctx.lineTo(50 + Math.cos(b) * 22, 30 + Math.sin(b) * 22); ctx.stroke(); } flame(ctx, 50, 32, 9); sparks(ctx, 50, 30, 34, 10, '#ffcf5a', r); },
  arc: (ctx, r) => { ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(50, 64, 44, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); ctx.strokeStyle = '#fff0c0'; ctx.lineWidth = 2; ctx.stroke(); for (let i = 0; i < 5; i += 1) flame(ctx, 18 + i * 16, 50 - Math.sin(i / 4 * Math.PI) * 8, 6); sparks(ctx, 50, 30, 44, 16, '#ffe9a8', r); },
  wall: (ctx, r) => { for (let i = 0; i < 6; i += 1) flame(ctx, 14 + i * 14, 40, 10 + (i % 2) * 4, '#ff7a3d'); ctx.fillStyle = '#3a2a24'; for (let i = 0; i < 5; i += 1) ctx.fillRect(10 + i * 17, 48, 15, 10); sparks(ctx, 50, 26, 44, 14, '#ffcf5a', r); },
  volley: (ctx, r) => { for (let i = 0; i < 5; i += 1) { const y = 14 + i * 9; ctx.strokeStyle = 'rgba(255,207,90,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(10, y + 6); ctx.lineTo(66, y); ctx.stroke(); orb(ctx, 70, y, 3.5, '#ffb347'); } sparks(ctx, 74, 30, 14, 10, '#fff0c0', r); },
  lantern: (ctx, r) => { glowAt(ctx, 50, 32, 40, '#ffcf5a', 0.5); ctx.strokeStyle = '#2a1d14'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(50, 4); ctx.lineTo(50, 12); ctx.stroke(); ctx.fillStyle = '#4a3a24'; ctx.fillRect(38, 12, 24, 5); ctx.fillRect(38, 48, 24, 5); ctx.fillStyle = 'rgba(255,220,140,0.55)'; ctx.fillRect(40, 17, 20, 31); ctx.fillStyle = '#4a3a24'; ctx.fillRect(40, 17, 2, 31); ctx.fillRect(58, 17, 2, 31); flame(ctx, 50, 34, 7); sparks(ctx, 50, 30, 36, 10, '#ffe9a8', r); },
  molten: (ctx, r) => { glowAt(ctx, 50, 40, 36, '#ff5a2a', 0.6); sword(ctx, 50, 52, 34, -0.6, '#ffcf8a', '#ff5a2a'); drips(ctx, 40, 34, 26, 5, '#ff7a3d', r); },
  cycle: (ctx, r) => { ctx.strokeStyle = '#7fe0e8'; ctx.lineWidth = 3; for (let i = 0; i < 2; i += 1) { ctx.beginPath(); ctx.arc(50, 30, 18, i * Math.PI + 0.3, i * Math.PI + 2.6); ctx.stroke(); } orb(ctx, 50, 30, 5, '#ffb347'); sparks(ctx, 50, 30, 30, 12, '#cfefff', r); },
  choke: (ctx, r) => { candle(ctx, 50, 56, 10, 22, false); ctx.fillStyle = '#2a2230'; ctx.beginPath(); ctx.ellipse(50, 26, 16, 10, 0, 0, TAU); ctx.fill(); smoke(ctx, 50, 18, 10, '#8a7aa0', r, 9); },
  skin: (ctx, r) => { glowAt(ctx, 50, 30, 34, '#e8d6b0', 0.4); ctx.fillStyle = '#e8d6b0'; ctx.beginPath(); ctx.ellipse(50, 32, 18, 22, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#a08a60'; ctx.lineWidth = 1.5; for (let i = 0; i < 5; i += 1) { ctx.beginPath(); ctx.arc(50, 32, 6 + i * 3, 0.4, 2.7); ctx.stroke(); } drips(ctx, 50, 44, 30, 4, '#e8d6b0', r); },
  thorn: (ctx, r) => { candle(ctx, 50, 56, 12, 26); ctx.fillStyle = '#c7e06a'; for (let i = 0; i < 8; i += 1) { const y = 34 + (i % 4) * 5; const sx = i < 4 ? -1 : 1; ctx.beginPath(); ctx.moveTo(50 + sx * 6, y); ctx.lineTo(50 + sx * 16, y - 3); ctx.lineTo(50 + sx * 6, y + 3); ctx.fill(); } sparks(ctx, 50, 30, 30, 8, '#e0f0a0', r); },
  nova: (ctx, r) => { rays(ctx, 50, 30, 60, 24, '#fff0c0', 0.06); orb(ctx, 50, 30, 14, '#ff7a3d', '#ffffff'); ctx.strokeStyle = 'rgba(255,240,200,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(50, 30, 24, 0, TAU); ctx.stroke(); sparks(ctx, 50, 30, 50, 40, '#fff6d8', r); },
  crown: (ctx, r) => { flame(ctx, 50, 18, 10); ctx.fillStyle = '#c9a25a'; ctx.beginPath(); ctx.moveTo(26, 50); ctx.lineTo(26, 28); ctx.lineTo(38, 40); ctx.lineTo(50, 24); ctx.lineTo(62, 40); ctx.lineTo(74, 28); ctx.lineTo(74, 50); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#ff5a2a'; for (const x of [36, 50, 64]) { ctx.beginPath(); ctx.arc(x, 45, 2.5, 0, TAU); ctx.fill(); } sparks(ctx, 50, 22, 30, 14, '#ffcf5a', r); },
  eclipse: (ctx, r) => { glowAt(ctx, 50, 30, 40, '#ffcf5a', 0.6); ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(50, 30, 19, 0, TAU); ctx.fill(); ctx.fillStyle = '#141020'; ctx.beginPath(); ctx.arc(56, 27, 17, 0, TAU); ctx.fill(); sparks(ctx, 50, 30, 44, 12, '#9fd8ff', r); },
  split: (ctx, r) => { candle(ctx, 40, 56, 10, 28); candle(ctx, 60, 56, 10, 28); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(50, 4); ctx.lineTo(50, 58); ctx.stroke(); glowAt(ctx, 50, 30, 20, '#ffffff', 0.5); sparks(ctx, 50, 30, 30, 12, '#ffe9a8', r); },
  mass: (ctx, r) => { for (let i = 0; i < 7; i += 1) candle(ctx, 14 + i * 12, 58 - (i % 2) * 4, 7, 14 + (i % 3) * 6); sparks(ctx, 50, 20, 44, 20, '#ffe9a8', r); },
  lastlight: (ctx, r) => { ctx.fillStyle = '#0c0a12'; ctx.fillRect(0, 0, 100, 60); candle(ctx, 50, 58, 9, 10); rays(ctx, 50, 40, 60, 10, '#ffcf5a', 0.04); sparks(ctx, 50, 30, 46, 16, '#ffe9a8', r); },
};

const BACKDROP = {
  attack: ['#5a1f18', '#1d0b0a'],
  skill: ['#163f48', '#08161a'],
  power: ['#3a2260', '#120a20'],
};

/** Paint (or fetch from cache) a card's art at w x h and draw it at (x, y). */
export function drawCardArt(ctx, art, type, x, y, w, h) {
  const key = `${art}|${type}|${Math.round(w)}x${Math.round(h)}`;
  let canvas = cache.get(key);
  if (!canvas) {
    canvas = document.createElement('canvas');
    const k = 2;
    canvas.width = Math.round(w * k);
    canvas.height = Math.round(h * k);
    const c = canvas.getContext('2d');
    c.scale((w * k) / 100, (h * k) / 60);
    const [top, bottom] = BACKDROP[type] ?? BACKDROP.skill;
    const g = c.createRadialGradient(50, 26, 4, 50, 30, 70);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    c.fillStyle = g;
    c.fillRect(0, 0, 100, 60);
    const rand = hashSeed(art);
    // Faint masonry in the backdrop: the Wickfall's walls.
    c.strokeStyle = 'rgba(255,255,255,0.05)';
    c.lineWidth = 0.6;
    for (let row = 0; row < 6; row += 1) {
      for (let col = 0; col < 6; col += 1) c.strokeRect(col * 20 - (row % 2) * 10, row * 11, 20, 11);
    }
    (ART[art] ?? ART.spark)(c, rand);
    const v = c.createRadialGradient(50, 30, 20, 50, 30, 64);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,0.55)');
    c.fillStyle = v;
    c.fillRect(0, 0, 100, 60);
    cache.set(key, canvas);
  }
  ctx.drawImage(canvas, x, y, w, h);
}
