// The run: the warden's HP, gold, deck and charms, where they stand on the map, the rewards each room gives
// and the run's totals. Each system draws from its own random stream so a seed replays the same run.

import { createRng } from '../core/rng.js';
import { RUN } from '../core/config.js';
import { CARDS, STARTER_DECK, REWARD_POOL, cardName } from '../data/cards.js';
import { CHARMS, CHARM_POOL } from '../data/charms.js';
import { ENCOUNTERS } from '../data/enemies.js';
import { OMENS } from '../data/omens.js';
import { generateMap, mapNode, BOSS_ROW } from './mapgen.js';

export function createRun(seed) {
  const root = createRng(seed);
  const rng = { map: root.fork(), fight: root.fork(), loot: root.fork(), omen: root.fork() };
  let uid = 0;
  const run = {
    seed,
    rng,
    hp: RUN.startHp,
    maxHp: RUN.startHp,
    gold: RUN.startGold,
    deck: STARTER_DECK.map((id) => ({ uid: (uid += 1), id, up: false })),
    charms: ['ember_locket'],
    map: generateMap(rng.map),
    row: -1,
    col: null,
    path: [],
    lastEncounter: null,
    omensSeen: [],
    stats: { floors: 0, fights: 0, elites: 0, dealt: 0, taken: 0, played: 0, gold: 0, turns: 0, biggest: 0, cardsAdded: 0 },
    over: null,

    /** The rooms the warden can walk to next. */
    options() {
      if (run.row === -1) return run.map.starts.map((col) => mapNode(run.map, 0, col)).filter((n, i, all) => all.indexOf(n) === i);
      if (run.row === BOSS_ROW) return [];
      const here = mapNode(run.map, run.row, run.col);
      return here.next.map((col) => mapNode(run.map, run.row + 1, col));
    },
    travel(n) {
      run.row = n.row;
      run.col = n.col;
      run.path.push(n);
      run.stats.floors = n.row + 1;
    },
    current: () => (run.row < 0 ? null : mapNode(run.map, run.row, run.col)),
    floor: () => run.row + 1,

    /** The enemies of the fight in room n. */
    encounterFor(n) {
      const tier = n.type === 'boss' ? 'boss' : n.type === 'elite' ? 'elite' : n.row <= 2 ? 'easy' : 'normal';
      const pool = ENCOUNTERS[tier].filter((e) => e !== run.lastEncounter);
      const pick = rng.fight.pick(pool.length ? pool : ENCOUNTERS[tier]);
      run.lastEncounter = pick;
      return pick;
    },

    randomCard(rarity) {
      const r = rarity || rng.loot.weighted([['common', 60], ['uncommon', 32], ['rare', 8]]);
      return rng.loot.pick(REWARD_POOL[r]);
    },
    /** Three different cards to choose from; elites roll rarer. */
    cardChoices(kind) {
      const weights = kind === 'elite' ? [['common', 35], ['uncommon', 48], ['rare', 17]] : [['common', 58], ['uncommon', 34], ['rare', 8]];
      const out = [];
      for (let tries = 0; out.length < 3 && tries < 40; tries += 1) {
        const id = rng.loot.pick(REWARD_POOL[rng.loot.weighted(weights)]);
        if (!out.includes(id)) out.push(id);
      }
      return out;
    },
    goldFor: (kind) => (kind === 'elite' ? rng.loot.int(28, 36) : kind === 'boss' ? 99 : rng.loot.int(11, 19)),
    addCard(id, up = false) {
      run.deck.push({ uid: (uid += 1), id, up });
      run.stats.cardsAdded += 1;
    },
    upgradeCard(cardUid) {
      const card = run.deck.find((c) => c.uid === cardUid);
      if (card) card.up = true;
    },
    removeCard(cardUid) {
      run.deck = run.deck.filter((c) => c.uid !== cardUid);
    },
    cardLabel: (id) => CARDS[id].name,
    deckLabel: (card) => cardName(card),

    gainCharm(id) {
      if (run.charms.includes(id)) return;
      run.charms.push(id);
      if (CHARMS[id].pickup) CHARMS[id].pickup(run);
    },
    /** A charm the warden does not have yet (null when they carry them all). */
    rollCharm() {
      const left = CHARM_POOL.filter((id) => !run.charms.includes(id));
      return left.length ? rng.loot.pick(left) : null;
    },
    gainRandomCharm() {
      const id = run.rollCharm();
      if (id) run.gainCharm(id);
      return id;
    },
    charmLabel: (id) => (id ? CHARMS[id].name : 'nothing'),

    heal(n) { run.hp = Math.min(run.maxHp, run.hp + n); },
    hurt(n) { run.hp = Math.max(1, run.hp - n); },
    restAmount: () => Math.round(run.maxHp * RUN.restHealPct),

    rollOmen() {
      const left = OMENS.filter((o) => !run.omensSeen.includes(o.id));
      const omen = rng.omen.pick(left.length ? left : OMENS);
      run.omensSeen.push(omen.id);
      return omen;
    },

    /** Fold a finished fight into the run: HP, totals and after-fight charms. */
    finishCombat(combat, kind) {
      run.hp = Math.max(0, combat.player.hp);
      const s = combat.stats;
      run.stats.dealt += s.dealt;
      run.stats.taken += s.taken;
      run.stats.played += s.played;
      run.stats.turns += s.turns;
      run.stats.biggest = Math.max(run.stats.biggest, s.biggest);
      if (combat.phase === 'won') {
        run.stats.fights += 1;
        if (kind === 'elite') run.stats.elites += 1;
        if (kind !== 'boss') for (const id of run.charms) if (CHARMS[id].afterCombat) CHARMS[id].afterCombat(run);
      }
    },
    addGold(n) { run.gold += n; run.stats.gold += n; },
  };
  return run;
}

/** Deck counts by card type, for the deck panels. */
export function deckSummary(deck) {
  const out = { attack: 0, skill: 0, power: 0, upgraded: 0, total: deck.length };
  for (const card of deck) {
    out[CARDS[card.id].type] += 1;
    if (card.up) out.upgraded += 1;
  }
  return out;
}
