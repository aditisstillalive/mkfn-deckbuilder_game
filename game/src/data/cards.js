// The card pool. Each card names its type, cost, target, art and values ([base, upgraded]); its text and play
// read the resolved values. play() receives the combat's card ops (see rules/combat.js: cardOps).
// The spine: Spark cards build Kindle, Flare cards spend it; Scorch ticks and Wildfire doubles it; Ward feeds Ash Ram.

export const CARDS = {
  // ---- starter ----
  ember_cut: {
    name: 'Ember Cut', type: 'attack', rarity: 'starter', cost: 1, target: 'enemy', art: 'blade',
    v: { dmg: [6, 9] }, text: (v) => `Deal ${v.dmg} damage.`,
    play: (op, v) => op.hit(v.dmg),
  },
  wax_ward: {
    name: 'Wax Ward', type: 'skill', rarity: 'starter', cost: 1, target: 'self', art: 'shield',
    v: { ward: [5, 8] }, text: (v) => `Gain ${v.ward} Ward.`,
    play: (op, v) => op.ward(v.ward),
  },
  spark: {
    name: 'Spark', type: 'skill', rarity: 'starter', cost: 0, target: 'self', art: 'spark', tags: ['kindle'],
    v: { kindle: [2, 3] }, text: (v) => `Gain ${v.kindle} Kindle. Draw 1.`,
    play: (op, v) => { op.kindle(v.kindle); op.draw(1); },
  },
  flare_burst: {
    name: 'Flare Burst', type: 'attack', rarity: 'starter', cost: 2, target: 'enemy', art: 'burst', tags: ['flare'],
    v: { dmg: [5, 7], per: [4, 5] }, text: (v) => `Flare: deal ${v.dmg} damage, +${v.per} per Kindle.`,
    play: (op, v) => op.flare(v.dmg, v.per),
  },

  // ---- common ----
  cinder_toss: {
    name: 'Cinder Toss', type: 'attack', rarity: 'common', cost: 1, target: 'enemy', art: 'cinder', tags: ['scorch'],
    v: { dmg: [4, 6], burn: [3, 4] }, text: (v) => `Deal ${v.dmg} damage. Apply ${v.burn} Scorch.`,
    play: (op, v) => { op.hit(v.dmg); op.apply('target', 'scorch', v.burn); },
  },
  twin_wicks: {
    name: 'Twin Wicks', type: 'attack', rarity: 'common', cost: 1, target: 'enemy', art: 'twin',
    v: { dmg: [4, 5] }, text: (v) => `Deal ${v.dmg} damage twice.`,
    play: (op, v) => op.hit(v.dmg, 2),
  },
  bellguard: {
    name: 'Bellguard', type: 'skill', rarity: 'common', cost: 1, target: 'self', art: 'bell',
    v: { ward: [8, 11] }, text: (v) => `Gain ${v.ward} Ward.`,
    play: (op, v) => op.ward(v.ward),
  },
  soot_step: {
    name: 'Soot Step', type: 'skill', rarity: 'common', cost: 1, target: 'self', art: 'step',
    v: { ward: [5, 7], draw: [1, 2] }, text: (v) => `Gain ${v.ward} Ward. Draw ${v.draw}.`,
    play: (op, v) => { op.ward(v.ward); op.draw(v.draw); },
  },
  crackle: {
    name: 'Crackle', type: 'attack', rarity: 'common', cost: 0, target: 'all', art: 'crackle', tags: ['kindle'],
    v: { dmg: [3, 4] }, text: (v) => `Deal ${v.dmg} damage to ALL. Gain 1 Kindle.`,
    play: (op, v) => { op.hit(v.dmg, 1, 'all'); op.kindle(1); },
  },
  shatterglass: {
    name: 'Shatterglass', type: 'attack', rarity: 'common', cost: 2, target: 'enemy', art: 'glass',
    v: { dmg: [10, 13], brittle: [2, 3] }, text: (v) => `Deal ${v.dmg} damage. Apply ${v.brittle} Brittle.`,
    play: (op, v) => { op.hit(v.dmg); op.apply('target', 'brittle', v.brittle); },
  },
  smother: {
    name: 'Smother', type: 'skill', rarity: 'common', cost: 1, target: 'enemy', art: 'smoke',
    v: { dim: [2, 3], ward: [4, 6] }, text: (v) => `Apply ${v.dim} Dim. Gain ${v.ward} Ward.`,
    play: (op, v) => { op.apply('target', 'dim', v.dim); op.ward(v.ward); },
  },
  stoke: {
    name: 'Stoke', type: 'skill', rarity: 'common', cost: 1, target: 'self', art: 'bellows', tags: ['kindle'],
    v: { kindle: [3, 4], ward: [3, 5] }, text: (v) => `Gain ${v.kindle} Kindle and ${v.ward} Ward.`,
    play: (op, v) => { op.kindle(v.kindle); op.ward(v.ward); },
  },
  ash_ram: {
    name: 'Ash Ram', type: 'attack', rarity: 'common', cost: 1, target: 'enemy', art: 'ram', tags: ['ward'],
    v: { bonus: [0, 4] }, text: (v) => (v.bonus ? `Deal damage equal to your Ward +${v.bonus}.` : 'Deal damage equal to your Ward.'),
    play: (op, v) => op.hit(op.wardAmount() + v.bonus),
  },
  lamp_oil: {
    name: 'Lamp Oil', type: 'skill', rarity: 'common', cost: 0, target: 'self', art: 'oil', exhaust: true,
    v: { energy: [1, 2] }, text: (v) => `Gain ${v.energy} Energy. Exhaust.`,
    play: (op, v) => op.energy(v.energy),
  },
  hot_wax: {
    name: 'Hot Wax', type: 'skill', rarity: 'common', cost: 1, target: 'self', art: 'drip', tags: ['kindle'],
    v: { ward: [6, 8], bonus: [5, 7] }, text: (v) => `Gain ${v.ward} Ward. With 2+ Kindle, gain ${v.bonus} more.`,
    play: (op, v) => op.ward(v.ward + (op.kindleCount() >= 2 ? v.bonus : 0)),
  },
  wick_lash: {
    name: 'Wick Lash', type: 'attack', rarity: 'common', cost: 1, target: 'enemy', art: 'whip', tags: ['kindle'],
    v: { dmg: [7, 10] }, text: (v) => `Deal ${v.dmg} damage. Gain 1 Kindle.`,
    play: (op, v) => { op.hit(v.dmg); op.kindle(1); },
  },

  // ---- uncommon ----
  wildfire: {
    name: 'Wildfire', type: 'skill', rarity: 'uncommon', cost: 1, costUp: 0, target: 'enemy', art: 'wildfire', tags: ['scorch'],
    v: {}, text: () => 'Double the target\'s Scorch.',
    play: (op) => op.apply('target', 'scorch', op.statusOf('target', 'scorch'), true),
  },
  hearthfire: {
    name: 'Hearthfire', type: 'power', rarity: 'uncommon', cost: 2, costUp: 1, target: 'self', art: 'hearth', tags: ['kindle'],
    v: { n: [1, 1] }, text: () => 'At the start of each turn, gain 1 Kindle.',
    play: (op, v) => op.apply('self', 'hearthfire', v.n),
  },
  ember_pact: {
    name: 'Ember Pact', type: 'power', rarity: 'uncommon', cost: 1, target: 'self', art: 'pact', tags: ['scorch'],
    v: { n: [1, 2] }, text: (v) => `Whenever you apply Scorch, apply ${v.n} more.`,
    play: (op, v) => op.apply('self', 'emberpact', v.n),
  },
  searing_arc: {
    name: 'Searing Arc', type: 'attack', rarity: 'uncommon', cost: 2, target: 'all', art: 'arc', tags: ['scorch'],
    v: { dmg: [6, 8], burn: [2, 3] }, text: (v) => `Deal ${v.dmg} damage and apply ${v.burn} Scorch to ALL.`,
    play: (op, v) => { op.hit(v.dmg, 1, 'all'); op.apply('all', 'scorch', v.burn); },
  },
  bonfire_wall: {
    name: 'Bonfire Wall', type: 'skill', rarity: 'uncommon', cost: 2, target: 'self', art: 'wall', tags: ['kindle'],
    v: { ward: [14, 18] }, text: (v) => `Gain ${v.ward} Ward. Gain 1 Kindle.`,
    play: (op, v) => { op.ward(v.ward); op.kindle(1); },
  },
  flicker_volley: {
    name: 'Flicker Volley', type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy', art: 'volley', tags: ['kindle'],
    v: { dmg: [2, 3] }, text: (v) => `Deal ${v.dmg} damage 3 times, +1 time per 2 Kindle.`,
    play: (op, v) => op.hit(v.dmg, 3 + Math.floor(op.kindleCount() / 2)),
  },
  lantern_shell: {
    name: 'Lantern Shell', type: 'power', rarity: 'uncommon', cost: 1, target: 'self', art: 'lantern', tags: ['kindle', 'ward'],
    v: { n: [1, 2] }, text: (v) => `At the end of your turn, gain ${2 * v.n} Ward per Kindle.`,
    play: (op, v) => op.apply('self', 'lanternshell', v.n),
  },
  molten_edge: {
    name: 'Molten Edge', type: 'attack', rarity: 'uncommon', cost: 2, target: 'enemy', art: 'molten', tags: ['scorch'],
    v: { dmg: [11, 14], bonus: [8, 10] }, text: (v) => `Deal ${v.dmg} damage. If Scorched, +${v.bonus}.`,
    play: (op, v) => op.hit(v.dmg + (op.statusOf('target', 'scorch') > 0 ? v.bonus : 0)),
  },
  recast: {
    name: 'Recast', type: 'skill', rarity: 'uncommon', cost: 1, target: 'self', art: 'cycle', tags: ['kindle'],
    v: { draw: [2, 3] }, text: (v) => `Draw ${v.draw}. Gain 1 Kindle.`,
    play: (op, v) => { op.draw(v.draw); op.kindle(1); },
  },
  choke_wick: {
    name: 'Choke the Wick', type: 'skill', rarity: 'uncommon', cost: 1, target: 'enemy', art: 'choke',
    v: { dim: [2, 3], brittle: [2, 3] }, text: (v) => `Apply ${v.dim} Dim and ${v.brittle} Brittle.`,
    play: (op, v) => { op.apply('target', 'dim', v.dim); op.apply('target', 'brittle', v.brittle); },
  },
  waxen_skin: {
    name: 'Waxen Skin', type: 'power', rarity: 'uncommon', cost: 1, target: 'self', art: 'skin', tags: ['ward'],
    v: { n: [2, 3] }, text: (v) => `Whenever you play a Skill, gain ${v.n} Ward.`,
    play: (op, v) => op.apply('self', 'waxen', v.n),
  },
  thorn_candle: {
    name: 'Thorn Candle', type: 'skill', rarity: 'uncommon', cost: 1, target: 'self', art: 'thorn', tags: ['ward'],
    v: { ward: [6, 8], bristle: [3, 4] }, text: (v) => `Gain ${v.ward} Ward and ${v.bristle} Bristle.`,
    play: (op, v) => { op.ward(v.ward); op.apply('self', 'bristle', v.bristle); },
  },

  // ---- rare ----
  supernova: {
    name: 'Supernova Wick', type: 'attack', rarity: 'rare', cost: 3, costUp: 2, target: 'all', art: 'nova', tags: ['flare'],
    v: { dmg: [10, 12], per: [6, 7] }, text: (v) => `Flare: deal ${v.dmg} damage to ALL, +${v.per} per Kindle.`,
    play: (op, v) => op.flare(v.dmg, v.per, 'all'),
  },
  pyre_crown: {
    name: 'Pyre Crown', type: 'power', rarity: 'rare', cost: 3, costUp: 2, target: 'self', art: 'crown', tags: ['scorch'],
    v: { n: [3, 3] }, text: () => 'At the end of your turn, apply 3 Scorch to ALL.',
    play: (op, v) => op.apply('self', 'pyrecrown', v.n),
  },
  eclipse_ward: {
    name: 'Eclipse Ward', type: 'skill', rarity: 'rare', cost: 2, target: 'self', art: 'eclipse', tags: ['ward'],
    v: { ward: [12, 16] }, text: (v) => `Gain ${v.ward} Ward. Steady: keep your Ward next turn.`,
    play: (op, v) => { op.ward(v.ward); op.apply('self', 'steady', 1); },
  },
  wick_splitter: {
    name: 'Wick Splitter', type: 'attack', rarity: 'rare', cost: 2, target: 'enemy', art: 'split', tags: ['kindle'],
    v: { dmg: [9, 12] }, text: (v) => `Deal ${v.dmg} damage. Costs 0 with 3+ Kindle. Gain 1 Kindle.`,
    zeroCostWhen: (op) => op.kindleCount() >= 3,
    play: (op, v) => { op.hit(v.dmg); op.kindle(1); },
  },
  candlemass: {
    name: 'Candlemass', type: 'skill', rarity: 'rare', cost: 1, target: 'self', art: 'mass', exhaust: true, tags: ['kindle'],
    v: { mult: [2, 3] }, text: (v) => (v.mult === 2 ? 'Double your Kindle. Exhaust.' : 'Triple your Kindle. Exhaust.'),
    play: (op, v) => op.kindle(op.kindleCount() * (v.mult - 1)),
  },
  last_light: {
    name: 'Last Light', type: 'attack', rarity: 'rare', cost: 1, target: 'enemy', art: 'lastlight', tags: ['flare'],
    v: { dmg: [3, 5], per: [3, 4] }, text: (v) => `Flare: deal ${v.dmg} damage, +${v.per} per Kindle. Draw 2.`,
    play: (op, v) => { op.flare(v.dmg, v.per); op.draw(2); },
  },
};

export const STARTER_DECK = ['ember_cut', 'ember_cut', 'ember_cut', 'ember_cut', 'wax_ward', 'wax_ward', 'wax_ward', 'wax_ward', 'spark', 'flare_burst'];

/** The ids that can be offered as rewards, by rarity. */
export const REWARD_POOL = {
  common: Object.keys(CARDS).filter((id) => CARDS[id].rarity === 'common'),
  uncommon: Object.keys(CARDS).filter((id) => CARDS[id].rarity === 'uncommon'),
  rare: Object.keys(CARDS).filter((id) => CARDS[id].rarity === 'rare'),
};

/** The values of a card (base or upgraded) as one flat object. */
export function cardValues(card) {
  const def = CARDS[card.id];
  const out = {};
  for (const key of Object.keys(def.v)) out[key] = def.v[key][card.up ? 1 : 0];
  return out;
}

/** The card's printed cost (upgrades may lower it). */
export function cardCost(card) {
  const def = CARDS[card.id];
  return card.up && def.costUp !== undefined ? def.costUp : def.cost;
}

export function cardName(card) {
  return CARDS[card.id].name + (card.up ? '+' : '');
}

export function cardText(card) {
  return CARDS[card.id].text(cardValues(card));
}

/** Does this card exhaust when played? */
export function cardExhausts(card) {
  return Boolean(CARDS[card.id].exhaust);
}
