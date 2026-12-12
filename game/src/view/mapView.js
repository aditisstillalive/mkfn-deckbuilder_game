// Draws the Wickfall map: dashed roads between rooms, the road already walked in gold, the rooms you can reach
// next glowing, and the boss bell on top. Used by the map screen (full size) and the run summary (small).

import { COLOR, FONT } from '../core/config.js';
import { ROOM_TYPES, MAP_ROWS, BOSS_ROW } from '../rules/mapgen.js';
import { drawGlyph, ROOM_GLYPH } from './glyphs.js';
import { label, glow } from './canvas.js';

/**
 * opts: t (clock), options (reachable nodes), hover (node), transform {x, y, s} applied to node positions,
 * floorLabels (draw floor numbers), ui (register hover/click), onPick(node).
 */
export function drawMap(ctx, run, opts = {}) {
  const map = run.map;
  const tf = opts.transform ?? { x: 0, y: 0, s: 1 };
  const P = (n) => ({ x: tf.x + n.x * tf.s, y: tf.y + n.y * (tf.sy ?? tf.s) });
  const options = new Set(opts.options ?? []);
  const walked = new Set();
  for (let i = 1; i < run.path.length; i += 1) walked.add(`${run.path[i - 1].row}:${run.path[i - 1].col}>${run.path[i].row}:${run.path[i].col}`);
  const t = opts.t ?? 0;
  const s = tf.s;

  if (opts.floorLabels) {
    for (let row = 0; row < MAP_ROWS; row += 1) {
      const y = tf.y + (map.nodes.find((n) => n.row === row)?.y ?? 0) * (tf.sy ?? s);
      label(ctx, String(row + 1), tf.x + 28 * s, y, { size: 12, align: 'center', color: row === run.row ? COLOR.gold : COLOR.faint, outline: false });
    }
  }

  // Roads.
  const here = run.current();
  for (const n of map.nodes) {
    const targets = n.row === MAP_ROWS - 1 ? [map.boss] : n.next.map((col) => map.grid[n.row + 1][col]);
    for (const m of targets) {
      const a = P(n);
      const b = P(m);
      const key = `${n.row}:${n.col}>${m.row}:${m.col}`;
      const isWalked = walked.has(key);
      const isNext = here === n && options.has(m);
      ctx.save();
      ctx.lineCap = 'round';
      if (isWalked) {
        ctx.strokeStyle = COLOR.gold;
        ctx.lineWidth = 4 * s;
      } else if (isNext) {
        ctx.strokeStyle = `rgba(255,226,168,${0.6 + Math.sin(t * 4) * 0.3})`;
        ctx.lineWidth = 3.5 * s;
        ctx.setLineDash([8 * s, 6 * s]);
        ctx.lineDashOffset = -t * 20;
      } else {
        ctx.strokeStyle = n.row < run.row ? 'rgba(120,100,130,0.18)' : 'rgba(190,170,200,0.5)';
        ctx.lineWidth = 2 * s;
        ctx.setLineDash([5 * s, 7 * s]);
      }
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Rooms.
  const pathSet = new Set(run.path);
  for (const n of [...map.nodes, map.boss]) {
    const { x, y } = P(n);
    const isBoss = n.type === 'boss';
    const r = (isBoss ? 38 : 20) * s;
    const [glyph, color] = ROOM_GLYPH[n.type];
    const reachable = options.has(n);
    const visited = pathSet.has(n);
    const isHere = here === n;
    const hovered = opts.hover === n;
    const dim = !visited && !reachable && !isBoss && n.row <= run.row;
    if (reachable) glow(ctx, x, y, r * 3, `rgba(255,210,140,${0.35 + Math.sin(t * 4) * 0.15})`);
    if (isBoss) glow(ctx, x, y, r * 2.4, 'rgba(255,60,80,0.35)');
    // Each room is a disc tinted by its type, so the road ahead reads by colour even when small.
    ctx.beginPath();
    ctx.arc(x, y, r * (hovered ? 1.25 : 1), 0, Math.PI * 2);
    ctx.fillStyle = visited ? '#3a2c20' : isBoss ? '#2a0e14' : '#1a1420';
    ctx.fill();
    if (!dim && !visited) {
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = color;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.lineWidth = (isHere || reachable ? 3 : 2) * s;
    ctx.strokeStyle = isHere ? COLOR.gold : reachable ? '#ffe2a8' : visited ? 'rgba(245,193,92,0.6)' : dim ? 'rgba(120,100,130,0.3)' : color;
    ctx.stroke();
    ctx.globalAlpha = dim ? 0.3 : 1;
    drawGlyph(ctx, glyph, x, y, r * (isBoss ? 1.2 : 1.15) * (hovered ? 1.2 : 1), color);
    ctx.globalAlpha = 1;
    if (visited && !isHere) {
      ctx.strokeStyle = 'rgba(245,193,92,0.85)';
      ctx.lineWidth = 2.5 * s;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.5, y + r * 0.05);
      ctx.lineTo(x - r * 0.1, y + r * 0.45);
      ctx.lineTo(x + r * 0.6, y - r * 0.4);
      ctx.stroke();
    }
    if (isBoss && opts.floorLabels) label(ctx, 'THE UNLIT TAPER', x + 52 * s, y, { size: 15, family: FONT.title, color: '#ff8a9a' });
    if (opts.ui) {
      const hit = opts.ui.region({ x: x - r - 4, y: y - r - 4, w: 2 * r + 8, h: 2 * r + 8 }, reachable && opts.onPick ? () => opts.onPick(n) : null);
      if (hit) {
        const def = ROOM_TYPES[n.type];
        opts.ui.tip(`Floor ${n.row === BOSS_ROW ? 13 : n.row + 1}: ${def.name}`, [def.desc, reachable ? 'Click or press Enter to go.' : visited ? 'Already walked.' : 'Out of reach for now.'], def.color);
        opts.hoverOut && opts.hoverOut(n);
      }
    }
  }
}
