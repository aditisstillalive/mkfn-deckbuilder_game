// Vector icons drawn in code: status chips, intent badges, map rooms and charms all use drawGlyph(name).
// Each glyph is drawn centred on (x, y) inside a box `s` pixels wide.

const TAU = Math.PI * 2;

function blade(ctx, s) {
  ctx.beginPath();
  ctx.moveTo(-0.08 * s, 0.22 * s);
  ctx.lineTo(-0.08 * s, -0.42 * s);
  ctx.lineTo(0, -0.5 * s);
  ctx.lineTo(0.08 * s, -0.42 * s);
  ctx.lineTo(0.08 * s, 0.22 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-0.24 * s, 0.2 * s, 0.48 * s, 0.08 * s);
  ctx.fillRect(-0.05 * s, 0.28 * s, 0.1 * s, 0.18 * s);
}

function shieldPath(ctx, s) {
  ctx.beginPath();
  ctx.moveTo(0, -0.46 * s);
  ctx.quadraticCurveTo(0.26 * s, -0.36 * s, 0.4 * s, -0.36 * s);
  ctx.quadraticCurveTo(0.42 * s, 0.2 * s, 0, 0.48 * s);
  ctx.quadraticCurveTo(-0.42 * s, 0.2 * s, -0.4 * s, -0.36 * s);
  ctx.quadraticCurveTo(-0.26 * s, -0.36 * s, 0, -0.46 * s);
  ctx.closePath();
}

function flamePath(ctx, s) {
  ctx.beginPath();
  ctx.moveTo(0, -0.5 * s);
  ctx.bezierCurveTo(0.12 * s, -0.25 * s, 0.38 * s, -0.12 * s, 0.34 * s, 0.14 * s);
  ctx.bezierCurveTo(0.32 * s, 0.38 * s, 0.14 * s, 0.48 * s, 0, 0.48 * s);
  ctx.bezierCurveTo(-0.14 * s, 0.48 * s, -0.34 * s, 0.38 * s, -0.34 * s, 0.14 * s);
  ctx.bezierCurveTo(-0.34 * s, -0.04 * s, -0.18 * s, -0.12 * s, -0.12 * s, -0.24 * s);
  ctx.bezierCurveTo(-0.06 * s, -0.12 * s, -0.04 * s, -0.08 * s, 0, -0.5 * s);
  ctx.closePath();
}

const GLYPHS = {
  sword: (ctx, s) => { ctx.rotate(Math.PI / 4); blade(ctx, s); },
  swords: (ctx, s) => { ctx.save(); ctx.rotate(Math.PI / 4); blade(ctx, s * 0.95); ctx.restore(); ctx.rotate(-Math.PI / 4); blade(ctx, s * 0.95); },
  shield: (ctx, s) => { shieldPath(ctx, s); ctx.fill(); },
  flame: (ctx, s) => {
    flamePath(ctx, s);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,220,0.75)';
    ctx.save(); ctx.translate(0, 0.16 * s); ctx.scale(0.45, 0.45); flamePath(ctx, s); ctx.fill(); ctx.restore();
  },
  burn: (ctx, s) => {
    for (const [dx, k] of [[-0.2, 0.6], [0.2, 0.6], [0, 0.9]]) {
      ctx.save(); ctx.translate(dx * s, (1 - k) * 0.3 * s); ctx.scale(k, k); flamePath(ctx, s); ctx.fill(); ctx.restore();
    }
  },
  fist: (ctx, s) => {
    ctx.beginPath();
    ctx.moveTo(-0.3 * s, 0.46 * s); ctx.lineTo(-0.3 * s, -0.05 * s); ctx.lineTo(-0.1 * s, -0.42 * s); ctx.lineTo(0.06 * s, -0.36 * s);
    ctx.lineTo(0.02 * s, -0.08 * s); ctx.lineTo(0.34 * s, -0.08 * s); ctx.lineTo(0.34 * s, 0.46 * s); ctx.closePath(); ctx.fill();
  },
  up: (ctx, s) => {
    ctx.beginPath(); ctx.moveTo(0, -0.48 * s); ctx.lineTo(0.38 * s, 0); ctx.lineTo(0.14 * s, 0); ctx.lineTo(0.14 * s, 0.46 * s);
    ctx.lineTo(-0.14 * s, 0.46 * s); ctx.lineTo(-0.14 * s, 0); ctx.lineTo(-0.38 * s, 0); ctx.closePath(); ctx.fill();
  },
  crack: (ctx, s) => {
    ctx.lineWidth = s * 0.11; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-0.1 * s, -0.46 * s); ctx.lineTo(0.12 * s, -0.12 * s); ctx.lineTo(-0.12 * s, 0.06 * s); ctx.lineTo(0.1 * s, 0.46 * s);
    ctx.moveTo(0.12 * s, -0.12 * s); ctx.lineTo(0.38 * s, -0.2 * s); ctx.moveTo(-0.12 * s, 0.06 * s); ctx.lineTo(-0.36 * s, 0.16 * s); ctx.stroke();
  },
  eye: (ctx, s) => {
    ctx.beginPath(); ctx.moveTo(-0.46 * s, 0); ctx.quadraticCurveTo(0, -0.42 * s, 0.46 * s, 0); ctx.quadraticCurveTo(0, 0.42 * s, -0.46 * s, 0); ctx.fill();
    ctx.fillStyle = 'rgba(10,8,16,0.85)'; ctx.beginPath(); ctx.arc(0, 0, 0.14 * s, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(10,8,16,0.85)'; ctx.lineWidth = s * 0.08; ctx.beginPath(); ctx.moveTo(-0.4 * s, 0.38 * s); ctx.lineTo(0.4 * s, -0.38 * s); ctx.stroke();
  },
  thorn: (ctx, s) => {
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * TAU;
      const r = i % 2 ? 0.2 * s : 0.48 * s;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill();
  },
  anchor: (ctx, s) => {
    ctx.lineWidth = s * 0.1; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, -0.34 * s, 0.1 * s, 0, TAU); ctx.moveTo(0, -0.24 * s); ctx.lineTo(0, 0.42 * s);
    ctx.moveTo(-0.22 * s, -0.08 * s); ctx.lineTo(0.22 * s, -0.08 * s);
    ctx.moveTo(-0.36 * s, 0.14 * s); ctx.quadraticCurveTo(-0.3 * s, 0.44 * s, 0, 0.42 * s); ctx.quadraticCurveTo(0.3 * s, 0.44 * s, 0.36 * s, 0.14 * s); ctx.stroke();
  },
  rune: (ctx, s) => {
    ctx.lineWidth = s * 0.1; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, 0.4 * s, 0, TAU); ctx.moveTo(0, -0.28 * s); ctx.lineTo(0, 0.28 * s); ctx.moveTo(-0.2 * s, -0.1 * s); ctx.lineTo(0.2 * s, 0.1 * s); ctx.stroke();
  },
  crown: (ctx, s) => {
    ctx.beginPath(); ctx.moveTo(-0.44 * s, 0.3 * s); ctx.lineTo(-0.44 * s, -0.24 * s); ctx.lineTo(-0.2 * s, 0.02 * s); ctx.lineTo(0, -0.4 * s);
    ctx.lineTo(0.2 * s, 0.02 * s); ctx.lineTo(0.44 * s, -0.24 * s); ctx.lineTo(0.44 * s, 0.3 * s); ctx.closePath(); ctx.fill();
  },
  skull: (ctx, s) => {
    ctx.beginPath(); ctx.arc(0, -0.08 * s, 0.38 * s, 0, TAU); ctx.fill(); ctx.fillRect(-0.2 * s, 0.18 * s, 0.4 * s, 0.26 * s);
    ctx.fillStyle = 'rgba(10,8,16,0.9)'; ctx.beginPath(); ctx.arc(-0.14 * s, -0.06 * s, 0.1 * s, 0, TAU); ctx.arc(0.14 * s, -0.06 * s, 0.1 * s, 0, TAU); ctx.fill();
    ctx.fillRect(-0.03 * s, 0.24 * s, 0.06 * s, 0.2 * s);
  },
  horned: (ctx, s) => {
    ctx.beginPath(); ctx.moveTo(-0.3 * s, -0.1 * s); ctx.quadraticCurveTo(-0.5 * s, -0.4 * s, -0.42 * s, -0.5 * s); ctx.quadraticCurveTo(-0.3 * s, -0.3 * s, -0.12 * s, -0.24 * s);
    ctx.lineTo(0.12 * s, -0.24 * s); ctx.quadraticCurveTo(0.3 * s, -0.3 * s, 0.42 * s, -0.5 * s); ctx.quadraticCurveTo(0.5 * s, -0.4 * s, 0.3 * s, -0.1 * s); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(0, 0.06 * s); ctx.scale(0.85, 0.85); GLYPHS.skull(ctx, s); ctx.restore();
  },
  heart: (ctx, s) => {
    ctx.beginPath(); ctx.moveTo(0, 0.42 * s); ctx.bezierCurveTo(-0.6 * s, 0, -0.36 * s, -0.5 * s, 0, -0.2 * s); ctx.bezierCurveTo(0.36 * s, -0.5 * s, 0.6 * s, 0, 0, 0.42 * s); ctx.fill();
  },
  plus: (ctx, s) => { ctx.fillRect(-0.12 * s, -0.42 * s, 0.24 * s, 0.84 * s); ctx.fillRect(-0.42 * s, -0.12 * s, 0.84 * s, 0.24 * s); },
  drop: (ctx, s) => {
    ctx.beginPath(); ctx.moveTo(0, -0.48 * s); ctx.bezierCurveTo(0.2 * s, -0.2 * s, 0.36 * s, 0, 0.36 * s, 0.16 * s); ctx.arc(0, 0.16 * s, 0.36 * s, 0, Math.PI); ctx.bezierCurveTo(-0.36 * s, 0, -0.2 * s, -0.2 * s, 0, -0.48 * s); ctx.fill();
  },
  spiral: (ctx, s) => {
    ctx.lineWidth = s * 0.1; ctx.lineCap = 'round'; ctx.beginPath();
    for (let a = 0; a < 4.2 * Math.PI; a += 0.2) { const r = 0.04 * s + a * 0.03 * s; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.stroke();
  },
  hourglass: (ctx, s) => {
    ctx.beginPath(); ctx.moveTo(-0.3 * s, -0.44 * s); ctx.lineTo(0.3 * s, -0.44 * s); ctx.lineTo(0.04 * s, 0); ctx.lineTo(0.3 * s, 0.44 * s); ctx.lineTo(-0.3 * s, 0.44 * s); ctx.lineTo(-0.04 * s, 0); ctx.closePath(); ctx.fill();
  },
  wings: (ctx, s) => {
    for (const sx of [-1, 1]) {
      ctx.save(); ctx.scale(sx, 1); ctx.beginPath(); ctx.moveTo(0.04 * s, 0); ctx.quadraticCurveTo(0.3 * s, -0.5 * s, 0.48 * s, -0.3 * s);
      ctx.quadraticCurveTo(0.44 * s, 0.02 * s, 0.22 * s, 0.06 * s); ctx.quadraticCurveTo(0.42 * s, 0.24 * s, 0.26 * s, 0.4 * s); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    ctx.fillRect(-0.04 * s, -0.2 * s, 0.08 * s, 0.5 * s);
  },
  campfire: (ctx, s) => {
    ctx.save(); ctx.translate(0, -0.08 * s); ctx.scale(0.72, 0.72); GLYPHS.flame(ctx, s); ctx.restore();
    ctx.fillStyle = '#8a5a3a';
    ctx.save(); ctx.translate(0, 0.36 * s); ctx.rotate(0.3); ctx.fillRect(-0.42 * s, -0.06 * s, 0.84 * s, 0.12 * s); ctx.rotate(-0.6); ctx.fillRect(-0.42 * s, -0.06 * s, 0.84 * s, 0.12 * s); ctx.restore();
  },
  chest: (ctx, s) => {
    ctx.fillRect(-0.42 * s, -0.08 * s, 0.84 * s, 0.46 * s);
    ctx.beginPath(); ctx.moveTo(-0.42 * s, -0.08 * s); ctx.quadraticCurveTo(0, -0.5 * s, 0.42 * s, -0.08 * s); ctx.fill();
    ctx.fillStyle = 'rgba(10,8,16,0.8)'; ctx.fillRect(-0.42 * s, -0.02 * s, 0.84 * s, 0.06 * s); ctx.fillRect(-0.06 * s, 0.02 * s, 0.12 * s, 0.14 * s);
  },
  omen: (ctx, s) => {
    ctx.lineWidth = s * 0.14; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, -0.16 * s, 0.22 * s, Math.PI * 1.05, Math.PI * 2.3); ctx.quadraticCurveTo(0, 0, 0, 0.14 * s); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0.38 * s, 0.08 * s, 0, TAU); ctx.fill();
  },
  bell: (ctx, s) => {
    ctx.beginPath(); ctx.moveTo(-0.38 * s, 0.3 * s); ctx.quadraticCurveTo(-0.3 * s, 0.18 * s, -0.28 * s, -0.08 * s); ctx.quadraticCurveTo(-0.26 * s, -0.42 * s, 0, -0.42 * s);
    ctx.quadraticCurveTo(0.26 * s, -0.42 * s, 0.28 * s, -0.08 * s); ctx.quadraticCurveTo(0.3 * s, 0.18 * s, 0.38 * s, 0.3 * s); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0.38 * s, 0.09 * s, 0, TAU); ctx.fill();
  },
  locket: (ctx, s) => {
    ctx.lineWidth = s * 0.07; ctx.beginPath(); ctx.arc(0, -0.34 * s, 0.1 * s, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0.08 * s, 0.32 * s, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.8)'; ctx.save(); ctx.translate(0, 0.1 * s); ctx.scale(0.4, 0.4); flamePath(ctx, s); ctx.fill(); ctx.restore();
  },
  wing: (ctx, s) => {
    ctx.beginPath(); ctx.moveTo(-0.36 * s, 0.4 * s); ctx.quadraticCurveTo(-0.3 * s, -0.4 * s, 0.44 * s, -0.42 * s); ctx.quadraticCurveTo(0.26 * s, -0.1 * s, 0.32 * s, 0.02 * s);
    ctx.quadraticCurveTo(0.1 * s, 0.08 * s, 0.14 * s, 0.2 * s); ctx.quadraticCurveTo(-0.1 * s, 0.22 * s, -0.36 * s, 0.4 * s); ctx.fill();
  },
  flask: (ctx, s) => {
    ctx.fillRect(-0.1 * s, -0.46 * s, 0.2 * s, 0.24 * s);
    ctx.beginPath(); ctx.moveTo(-0.1 * s, -0.24 * s); ctx.lineTo(-0.38 * s, 0.34 * s); ctx.quadraticCurveTo(-0.4 * s, 0.46 * s, -0.26 * s, 0.46 * s);
    ctx.lineTo(0.26 * s, 0.46 * s); ctx.quadraticCurveTo(0.4 * s, 0.46 * s, 0.38 * s, 0.34 * s); ctx.lineTo(0.1 * s, -0.24 * s); ctx.closePath(); ctx.fill();
  },
  ring: (ctx, s) => {
    ctx.lineWidth = s * 0.13; ctx.beginPath(); ctx.arc(0, 0.08 * s, 0.3 * s, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -0.48 * s); ctx.lineTo(0.14 * s, -0.28 * s); ctx.lineTo(0, -0.16 * s); ctx.lineTo(-0.14 * s, -0.28 * s); ctx.closePath(); ctx.fill();
  },
  compass: (ctx, s) => {
    ctx.lineWidth = s * 0.07; ctx.beginPath(); ctx.arc(0, 0, 0.42 * s, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -0.34 * s); ctx.lineTo(0.1 * s, 0); ctx.lineTo(0, 0.34 * s); ctx.lineTo(-0.1 * s, 0); ctx.closePath(); ctx.fill();
  },
  tooth: (ctx, s) => {
    ctx.beginPath(); ctx.moveTo(-0.34 * s, -0.3 * s); ctx.quadraticCurveTo(0, -0.5 * s, 0.34 * s, -0.3 * s); ctx.lineTo(0.2 * s, 0.46 * s); ctx.lineTo(0.06 * s, 0.1 * s);
    ctx.lineTo(-0.06 * s, 0.1 * s); ctx.lineTo(-0.2 * s, 0.46 * s); ctx.closePath(); ctx.fill();
  },
  spool: (ctx, s) => {
    ctx.fillRect(-0.36 * s, -0.44 * s, 0.72 * s, 0.12 * s); ctx.fillRect(-0.36 * s, 0.32 * s, 0.72 * s, 0.12 * s); ctx.fillRect(-0.2 * s, -0.32 * s, 0.4 * s, 0.64 * s);
    ctx.strokeStyle = 'rgba(10,8,16,0.6)'; ctx.lineWidth = s * 0.04;
    for (let i = -2; i <= 2; i += 1) { ctx.beginPath(); ctx.moveTo(-0.2 * s, i * 0.11 * s); ctx.lineTo(0.2 * s, i * 0.11 * s + 0.05 * s); ctx.stroke(); }
  },
  snuffer: (ctx, s) => {
    ctx.beginPath(); ctx.moveTo(-0.3 * s, 0.1 * s); ctx.quadraticCurveTo(-0.28 * s, -0.36 * s, 0, -0.38 * s); ctx.quadraticCurveTo(0.28 * s, -0.36 * s, 0.3 * s, 0.1 * s); ctx.closePath(); ctx.fill();
    ctx.lineWidth = s * 0.08; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0.2 * s, -0.1 * s); ctx.lineTo(0.46 * s, 0.44 * s); ctx.stroke();
  },
  deck: (ctx, s) => {
    for (let i = 2; i >= 0; i -= 1) {
      ctx.save(); ctx.translate(i * 0.08 * s, -i * 0.06 * s); ctx.fillRect(-0.28 * s, -0.38 * s, 0.56 * s, 0.76 * s);
      ctx.strokeStyle = 'rgba(10,8,16,0.8)'; ctx.lineWidth = s * 0.05; ctx.strokeRect(-0.28 * s, -0.38 * s, 0.56 * s, 0.76 * s); ctx.restore();
    }
  },
  coin: (ctx, s) => {
    ctx.beginPath(); ctx.arc(0, 0, 0.42 * s, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(90,50,10,0.7)'; ctx.lineWidth = s * 0.08; ctx.beginPath(); ctx.arc(0, 0, 0.28 * s, 0, TAU); ctx.stroke();
  },
  map: (ctx, s) => {
    ctx.beginPath(); ctx.moveTo(-0.44 * s, -0.32 * s); ctx.lineTo(-0.14 * s, -0.42 * s); ctx.lineTo(0.14 * s, -0.32 * s); ctx.lineTo(0.44 * s, -0.42 * s);
    ctx.lineTo(0.44 * s, 0.34 * s); ctx.lineTo(0.14 * s, 0.44 * s); ctx.lineTo(-0.14 * s, 0.34 * s); ctx.lineTo(-0.44 * s, 0.44 * s); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(10,8,16,0.7)'; ctx.lineWidth = s * 0.06; ctx.setLineDash([s * 0.08, s * 0.06]);
    ctx.beginPath(); ctx.moveTo(-0.3 * s, 0.24 * s); ctx.quadraticCurveTo(0, -0.1 * s, 0.3 * s, -0.24 * s); ctx.stroke(); ctx.setLineDash([]);
  },
  summon: (ctx, s) => {
    ctx.save(); ctx.translate(-0.14 * s, 0.06 * s); ctx.scale(0.7, 0.7); GLYPHS.wings(ctx, s); ctx.restore();
    ctx.fillRect(0.22 * s, -0.44 * s, 0.08 * s, 0.32 * s); ctx.fillRect(0.1 * s, -0.32 * s, 0.32 * s, 0.08 * s);
  },
  speaker: (ctx, s) => {
    ctx.beginPath(); ctx.moveTo(-0.4 * s, -0.14 * s); ctx.lineTo(-0.18 * s, -0.14 * s); ctx.lineTo(0.08 * s, -0.4 * s); ctx.lineTo(0.08 * s, 0.4 * s); ctx.lineTo(-0.18 * s, 0.14 * s); ctx.lineTo(-0.4 * s, 0.14 * s); ctx.closePath(); ctx.fill();
    ctx.lineWidth = s * 0.07; ctx.beginPath(); ctx.arc(0.08 * s, 0, 0.22 * s, -0.8, 0.8); ctx.stroke(); ctx.beginPath(); ctx.arc(0.08 * s, 0, 0.36 * s, -0.8, 0.8); ctx.stroke();
  },
};

/** Draw the named glyph centred on (x, y), `s` wide, in `color`. */
export function drawGlyph(ctx, name, x, y, s, color = '#f3e9d8') {
  const g = GLYPHS[name] ?? GLYPHS.omen;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  g(ctx, s);
  ctx.restore();
}

/** The glyph and colour each room type shows on the map. */
export const ROOM_GLYPH = {
  fight: ['swords', '#e6d8c2'], elite: ['horned', '#ff7a3d'], hearth: ['campfire', '#ffcf5a'],
  cache: ['chest', '#f5c15c'], omen: ['omen', '#b48cff'], boss: ['bell', '#ff4d5e'],
};

/** The glyph and colour of each intent kind. */
export const INTENT_GLYPH = {
  attack: ['sword', '#ff5a4a'], attack_debuff: ['sword', '#ff5a4a'], attack_defend: ['sword', '#ff5a4a'],
  defend: ['shield', '#5fb7e8'], defend_buff: ['shield', '#5fb7e8'], buff: ['up', '#ff8b5a'], debuff: ['spiral', '#b48cff'],
  heal: ['plus', '#8fc25a'], summon: ['summon', '#e8d6b0'], charge: ['hourglass', '#ffcf5a'],
};
