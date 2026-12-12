// The Wickfall map: twelve floors of branching rooms on a 7-wide grid, then the boss on floor 13. Six walks climb
// from the bottom without crossing; the rooms they touch get types by weight under a few rules (fights first,
// a Cache halfway, a Hearth before the boss, no Elite or Hearth twice in a row, no Elite on the first floors).

export const MAP_ROWS = 12;
export const MAP_COLS = 7;
export const BOSS_ROW = MAP_ROWS;

export const ROOM_TYPES = {
  fight: { name: 'Fight', color: '#d9ccb8', desc: 'A pack of the Wickfall\'s denizens. Win a card.' },
  elite: { name: 'Elite', color: '#ff7a3d', desc: 'A dangerous foe. Win a card, gold and a charm.' },
  hearth: { name: 'Hearth', color: '#ffcf5a', desc: 'Rest to heal, or temper a card.' },
  cache: { name: 'Cache', color: '#f5c15c', desc: 'A hidden cache holding a charm.' },
  omen: { name: 'Omen', color: '#a77bf0', desc: 'Something strange. Choose what to do.' },
  boss: { name: 'Boss', color: '#e0414f', desc: 'The Unlit Taper. Snuff it to end the run.' },
};

/** Generate the map: rows of nodes ({row, col, type, x, y, next: [col...]}) plus the boss. */
export function generateMap(rng, area = { x: 70, y: 96, w: 760, h: 660 }) {
  const grid = Array.from({ length: MAP_ROWS }, () => Array(MAP_COLS).fill(null));
  const edges = Array.from({ length: MAP_ROWS }, () => []);
  const node = (row, col) => {
    if (!grid[row][col]) grid[row][col] = { row, col, type: null, next: [], prev: [] };
    return grid[row][col];
  };
  const crosses = (row, a, b) => edges[row].some(([c, d]) => (c < a && d > b) || (c > a && d < b));

  const starts = [];
  for (let p = 0; p < 6; p += 1) {
    let col = p < 2 ? (p === 0 ? rng.int(0, 2) : rng.int(4, 6)) : rng.int(0, MAP_COLS - 1);
    starts.push(col);
    node(0, col);
    for (let row = 0; row < MAP_ROWS - 1; row += 1) {
      let next = Math.max(0, Math.min(MAP_COLS - 1, col + rng.int(-1, 1)));
      if (crosses(row, col, next)) next = col;
      if (!edges[row].some(([c, d]) => c === col && d === next)) edges[row].push([col, next]);
      const from = node(row, col);
      const to = node(row + 1, next);
      if (!from.next.includes(next)) from.next.push(next);
      if (!to.prev.includes(col)) to.prev.push(col);
      col = next;
    }
  }

  // Room types, row by row, so each room knows its parents' types.
  for (let row = 0; row < MAP_ROWS; row += 1) {
    for (const n of grid[row]) {
      if (!n) continue;
      if (row === 0) n.type = 'fight';
      else if (row === 5) n.type = 'cache';
      else if (row === MAP_ROWS - 1) n.type = 'hearth';
      else {
        const parents = n.prev.map((c) => grid[row - 1][c].type);
        for (let tries = 0; tries < 12; tries += 1) {
          const type = rng.weighted([
            ['fight', 46], ['omen', 22], ['elite', row >= 3 ? 15 : 0], ['hearth', row >= 4 && row !== MAP_ROWS - 2 ? 12 : 0],
          ]);
          n.type = type;
          if (!((type === 'elite' || type === 'hearth') && parents.includes(type))) break;
          n.type = 'fight';
        }
      }
      n.next.sort((a, b) => a - b);
    }
  }

  // Positions: row 0 at the bottom, the boss on top, a little jitter so it reads as hand-drawn.
  const rowStep = area.h / MAP_ROWS;
  const colStep = area.w / (MAP_COLS - 1);
  const nodes = [];
  for (let row = 0; row < MAP_ROWS; row += 1) {
    for (const n of grid[row]) {
      if (!n) continue;
      n.x = area.x + n.col * colStep + rng.int(-14, 14);
      n.y = area.y + area.h - row * rowStep + rng.int(-8, 8);
      nodes.push(n);
    }
  }
  const boss = { row: BOSS_ROW, col: 3, type: 'boss', next: [], prev: [], x: area.x + area.w / 2, y: area.y - 6 };
  for (const n of grid[MAP_ROWS - 1]) if (n) { n.next = [3]; boss.prev.push(n.col); }
  return { grid, nodes, boss, starts };
}

/** The node at (row, col), the boss included. */
export function mapNode(map, row, col) {
  if (row === BOSS_ROW) return map.boss;
  return map.grid[row]?.[col] ?? null;
}

/** Count rooms by type (for the legend). */
export function countRooms(map) {
  const counts = {};
  for (const n of map.nodes) counts[n.type] = (counts[n.type] || 0) + 1;
  counts.boss = 1;
  return counts;
}
