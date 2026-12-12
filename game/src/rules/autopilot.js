// A simple player for the real rules: picks rooms, plays cards greedily and takes rewards that fit the deck.
// The screenshot scenes use it to play a seed forward, so each shot is a frame of a run that really happened;
// the balance test (tools/sim.mjs) uses it to play whole runs.

import { CARDS, cardValues } from '../data/cards.js';
import { createCombat } from './combat.js';

/** Which room to walk to: heal when low, fight elites when healthy. */
export function chooseRoom(run, options) {
  const ratio = run.hp / run.maxHp;
  const score = (n) => {
    switch (n.type) {
      case 'hearth': return ratio < 0.55 ? 9 : 1;
      case 'elite': return ratio > 0.7 ? 6 : ratio > 0.5 ? 2 : -4;
      case 'cache': return 7;
      case 'omen': return 3;
      case 'boss': return 10;
      default: return 4;
    }
  };
  return options.slice().sort((a, b) => score(b) - score(a) || a.col - b.col)[0];
}

/** The enemy to aim at: one the hit kills, else the one that threatens most, else the weakest. */
function pickTarget(c, dmg) {
  const alive = c.living();
  const kill = alive.filter((e) => e.hp + e.block <= dmg).sort((a, b) => threat(c, b) - threat(c, a))[0];
  if (kill) return kill;
  return alive.slice().sort((a, b) => threat(c, b) - threat(c, a) || a.hp - b.hp)[0];
}

function threat(c, e) {
  const pv = c.previewIntent(e);
  return (pv?.total || 0) + (e.def.elite || e.def.boss ? 6 : 0);
}

/** The best card to play now as {handIndex, enemyIndex, score}, or null to end the turn. */
export function choosePlay(c) {
  const inc = c.incoming();
  const kindle = c.player.st.kindle || 0;
  const flareInHand = c.hand.some((card) => CARDS[card.id].tags?.includes('flare'));
  let best = null;
  c.hand.forEach((card, handIndex) => {
    if (!c.canPlay(card)) return;
    const def = CARDS[card.id];
    const v = cardValues(card);
    const cost = c.effectiveCost(card);
    let target = null;
    let score = 0;
    if (def.type === 'power') score = c.turn <= 2 ? 30 : 8;
    else if (def.type === 'attack') {
      const est = c.previewCardDamage(card, null) * (def.target === 'all' ? Math.max(1, c.living().length) : 1);
      target = def.target === 'enemy' ? pickTarget(c, est) : null;
      score = est + (target && target.hp + target.block <= est ? 12 : 0);
      if (def.tags?.includes('flare') && kindle < 2 && c.player.energy > cost) score -= 8;
      if (v.burn) score += v.burn * 1.5;
    } else {
      if (v.ward) score += Math.min(v.ward, inc.through + 2) * 1.1;
      if (v.kindle) score += v.kindle * (flareInHand ? 4 : 2);
      if (v.draw) score += v.draw * 3;
      if (v.energy) score += 6;
      if (v.dim || v.brittle) { target = pickTarget(c, 0); score += (v.dim || 0) * 2 + (v.brittle || 0) * 2.5; }
      if (card.id === 'wildfire') { target = c.living().sort((a, b) => (b.st.scorch || 0) - (a.st.scorch || 0))[0]; score = (target?.st.scorch || 0) * 2; }
      if (card.id === 'candlemass') score = kindle * 3;
      if (def.target === 'enemy' && !target) target = pickTarget(c, 0);
    }
    score = score / Math.max(0.6, cost);
    if (score > 0 && (!best || score > best.score)) best = { handIndex, enemyIndex: target ? c.enemies.indexOf(target) : -1, score };
  });
  return best;
}

/** Play the whole player turn with choosePlay; returns how many cards were played. */
export function playTurn(c, limit = 12) {
  let played = 0;
  while (c.phase === 'player' && played < limit) {
    const pick = choosePlay(c);
    if (!pick || !c.play(pick.handIndex, pick.enemyIndex)) break;
    played += 1;
  }
  return played;
}

/** Run the enemy turn instantly. */
export function runEnemyTurn(c) {
  const acting = c.endPlayerTurn();
  for (const e of acting) c.enemyAct(e);
  c.endEnemyTurn();
}

/** Fight to the end (or a turn limit); returns the phase. */
export function autoFight(c, maxTurns = 40) {
  if (c.phase === 'start') c.start();
  while (c.phase === 'player' && c.turn <= maxTurns) {
    playTurn(c);
    if (c.phase !== 'player') break;
    runEnemyTurn(c);
  }
  c.events.length = 0;
  return c.phase;
}

/**
 * Walk to `room` and resolve it as a player would: fight it out, take the gold, charm and best card; rest or
 * temper at a Hearth; take the first affordable Omen choice; open a Cache. Returns {phase, combat}.
 */
export function autoRoom(run, room) {
  run.travel(room);
  if (room.type === 'fight' || room.type === 'elite' || room.type === 'boss') {
    const c = createCombat(run, run.encounterFor(room), run.rng.fight);
    const phase = autoFight(c);
    run.finishCombat(c, room.type);
    if (phase === 'won' && room.type !== 'boss') {
      run.addGold(run.goldFor(room.type));
      if (room.type === 'elite') run.gainRandomCharm();
      const pick = chooseReward(run, run.cardChoices(room.type));
      if (pick) run.addCard(pick);
    }
    return { phase, combat: c };
  }
  if (room.type === 'hearth') {
    if (run.hp < run.maxHp * 0.7) run.heal(run.restAmount());
    else { const card = run.deck.find((cd) => !cd.up && CARDS[cd.id].rarity !== 'starter') ?? run.deck.find((cd) => !cd.up); if (card) run.upgradeCard(card.uid); }
  } else if (room.type === 'cache') {
    run.gainRandomCharm();
    run.addGold(run.rng.loot.int(20, 35));
  } else if (room.type === 'omen') {
    const omen = run.rollOmen();
    const choice = omen.choices.find((ch) => ch.apply && (!ch.can || ch.can(run)));
    if (choice) choice.apply(run);
  }
  return { phase: 'won', combat: null };
}

/** Play rooms with the autopilot until `stop(run, nextRoom)` says to stop (before entering it) or the run ends. */
export function autoAdvance(run, stop) {
  for (;;) {
    const options = run.options();
    if (!options.length) return { ended: 'won' };
    const room = chooseRoom(run, options);
    if (stop(run, room)) return { next: room };
    const r = autoRoom(run, room);
    if (r.phase !== 'won') return { ended: 'lost', at: room, combat: r.combat };
    if (room.type === 'boss') return { ended: 'won' };
  }
}

/** The reward card that best fits the deck (or null to skip). */
export function chooseReward(run, ids) {
  const tags = {};
  for (const card of run.deck) for (const t of CARDS[card.id].tags || []) tags[t] = (tags[t] || 0) + 1;
  const rarity = { common: 1, uncommon: 2, rare: 3.5 };
  const score = (id) => {
    const def = CARDS[id];
    let s = rarity[def.rarity] || 0;
    for (const t of def.tags || []) s += (tags[t] || 0) * 0.6;
    if (def.type === 'power') s += 1;
    return s;
  };
  return ids.slice().sort((a, b) => score(b) - score(a))[0] ?? null;
}
