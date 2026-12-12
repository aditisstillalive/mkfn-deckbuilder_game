// The screenshot scenes behind ?shot=combat|map|reward|end. Each plays a seeded run forward on the real rules
// with the autopilot, stops at the moment the shot needs (an elite mid-turn, the map at floor 7, an elite's
// spoils, a won run) and stages the pointer, so every frame is a moment of a run that really happened.

import { createRun } from './rules/run.js';
import { createCombat } from './rules/combat.js';
import { autoAdvance, autoFight, playTurn, runEnemyTurn } from './rules/autopilot.js';
import { CARDS } from './data/cards.js';

const MAX_SEEDS = 80;

/** The first run from `seed` on whose road `want(run, room)` comes true; returns {run, room}. */
function findRoom(seed, want, accept = () => true) {
  for (let s = seed; s < seed + MAX_SEEDS; s += 1) {
    const run = createRun(s);
    const r = autoAdvance(run, want);
    if (r.next && accept(run, r.next)) return { run, room: r.next };
  }
  throw new Error('no seed reached the wanted room');
}

function step(game, frames, dt = 1 / 60) {
  for (let i = 0; i < frames; i += 1) {
    game.scene.update(dt);
    game.fx.update(dt);
  }
}

export function stageShot(name, game, seed) {
  if (name === 'map') {
    const { run } = findRoom(seed, (r, room) => room.row >= 6 && r.options().length >= 3, (r) => r.options().length >= 3);
    game.run = run;
    game.goto('map');
    // The first road is picked from the keyboard (it glows on the map); the pointer rests on the side panel's
    // matching row, so no tooltip hides the floor being left.
    game.scene.stage({ pickIndex: 0 });
    game.input.mouse.x = 1100;
    game.input.mouse.y = 210;
    step(game, 30);
    return;
  }

  if (name === 'reward') {
    // The first seed whose first elite is beaten: its spoils, with the gold already taken.
    for (let s = seed; s < seed + MAX_SEEDS; s += 1) {
      const run = createRun(s);
      const r = autoAdvance(run, (rr, rm) => rm.type === 'elite');
      if (!r.next) continue;
      run.travel(r.next);
      const c = createCombat(run, run.encounterFor(r.next), run.rng.fight);
      if (autoFight(c) !== 'won') continue;
      run.finishCombat(c, 'elite');
      // Three cards that pull different ways: no two lead with the same combo tag.
      const choices = run.cardChoices('elite');
      const leads = new Set(choices.map((id) => (CARDS[id].tags || ['none'])[0]));
      if (choices.length < 3 || leads.size < 3) continue;
      game.run = run;
      game.goto('reward', { kind: 'elite', choices });
      game.scene.stage({ gold: true, hoverCard: 1 });
      game.input.mouse.y = 470;
      step(game, 100);
      return;
    }
    throw new Error('no seed beat an elite');
  }

  if (name === 'end') {
    for (let s = seed; s < seed + MAX_SEEDS; s += 1) {
      const run = createRun(s);
      if (autoAdvance(run, () => false).ended === 'won' && run.stats.elites >= 1) {
        game.run = run;
        game.goto('end', { won: true });
        step(game, 20);
        return;
      }
    }
    throw new Error('no winning seed');
  }

  // combat (the cover): an elite with company, on its second turn, one attack landing and the next card aimed.
  // Among the first seeds, the elite fight whose second-turn hand shows the most different cards and types.
  let best = null;
  for (let s = seed; s < seed + 40; s += 1) {
    const run = createRun(s);
    const r = autoAdvance(run, (rr, rm) => rm.type === 'elite' && rm.row >= 4);
    if (!r.next) continue;
    const enemies = run.encounterFor(r.next);
    if (enemies.length < 2) continue;
    run.travel(r.next);
    const c = createCombat(run, enemies, run.rng.fight);
    c.start();
    playTurn(c);
    runEnemyTurn(c);
    if (c.phase !== 'player') continue;
    const attacks = c.hand.filter((card) => CARDS[card.id].type === 'attack' && card.id !== 'ember_cut').length;
    const score = new Set(c.hand.map((card) => card.id)).size * 2 + new Set(c.hand.map((card) => CARDS[card.id].type)).size * 3
      + Math.min(2, attacks) * 3 + (c.player.st.kindle ? 2 : 0) + c.hand.length + c.living().length * 2;
    if (!best || score > best.score) best = { run, room: r.next, c, score };
  }
  const { run, room, c } = best;
  game.run = run;
  game.goto('combat', { node: room, combat: c, quiet: true, frozen: true });
  c.events.length = 0;
  game.scene.settle();
  // Land one attack (the cheapest, so energy is left), then lift the strongest remaining attack and aim it.
  const target = c.enemies.findIndex((e) => e.alive);
  const attackOrder = c.hand.map((card, i) => i).filter((i) => CARDS[c.hand[i].id].target === 'enemy' && c.canPlay(c.hand[i]))
    .sort((a, b) => c.effectiveCost(c.hand[a]) - c.effectiveCost(c.hand[b]));
  if (attackOrder.length >= 2) game.scene.playCard(attackOrder[0], target);
  const aimIndex = c.hand.map((card, i) => i).filter((i) => CARDS[c.hand[i].id].target === 'enemy' && c.canPlay(c.hand[i]))
    .sort((a, b) => (c.previewCardDamage(c.hand[b], c.enemies[target]) ?? 0) - (c.previewCardDamage(c.hand[a], c.enemies[target]) ?? 0))[0];
  if (aimIndex !== undefined) game.scene.stage({ select: aimIndex, aim: target });
  // Long enough for the played card to land and vanish; its damage number is still rising.
  step(game, 16);
}
