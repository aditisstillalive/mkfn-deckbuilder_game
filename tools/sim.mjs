// Balance test: plays whole runs with the autopilot on the real rules and prints the win rate and where runs end.
// usage: node tools/sim.mjs [runs=200] [firstSeed=1]
import { createRun } from '../game/src/rules/run.js';
import { autoAdvance } from '../game/src/rules/autopilot.js';

const runs = Number(process.argv[2] || 200);
const first = Number(process.argv[3] || 1);

let wins = 0;
const deaths = {};
const floors = [];
const winSeeds = [];
for (let s = first; s < first + runs; s += 1) {
  const run = createRun(s);
  const r = autoAdvance(run, () => false);
  if (r.ended === 'won') { wins += 1; winSeeds.push(s); }
  else {
    const key = `${r.at.type}:${r.combat.enemies.map((e) => e.id).join('+')}`;
    deaths[key] = (deaths[key] || 0) + 1;
    floors.push(r.at.row + 1);
  }
}
console.log(`win rate ${(100 * wins / runs).toFixed(1)}% over ${runs} runs`);
console.log('deaths by room:', Object.entries(deaths).sort((a, b) => b[1] - a[1]).slice(0, 8));
console.log('avg death floor:', floors.length ? (floors.reduce((a, b) => a + b, 0) / floors.length).toFixed(1) : '-');
console.log('winning seeds:', winSeeds.slice(0, 12).join(' '));
