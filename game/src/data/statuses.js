// Every status a fighter can carry: its name, colour, glyph, how it ticks and the tooltip it shows.
// decay 'turn' loses one stack at the end of its owner's turn; 'tick' is Scorch's start-of-turn burn.

export const STATUSES = {
  kindle: { name: 'Kindle', color: '#ffb347', glyph: 'flame', kind: 'buff', desc: 'Stored flame. Flare cards spend all of it for bonus damage.' },
  fervor: { name: 'Fervor', color: '#ff6b5a', glyph: 'fist', kind: 'buff', desc: 'Each hit deals +1 damage per stack.' },
  brittle: { name: 'Brittle', color: '#9fd8ff', glyph: 'crack', kind: 'debuff', decay: 'turn', desc: 'Takes 50% more damage from attacks. Fades by 1 each turn.' },
  dim: { name: 'Dim', color: '#9a8fb0', glyph: 'eye', kind: 'debuff', decay: 'turn', desc: 'Deals 25% less attack damage. Fades by 1 each turn.' },
  scorch: { name: 'Scorch', color: '#ff7a3d', glyph: 'burn', kind: 'debuff', decay: 'tick', desc: 'Loses that much HP at the start of its turn, ignoring Ward, then fades by 1.' },
  bristle: { name: 'Bristle', color: '#c7e06a', glyph: 'thorn', kind: 'buff', desc: 'Attackers take this much damage per hit.' },
  steady: { name: 'Steady', color: '#5fb7e8', glyph: 'anchor', kind: 'buff', decay: 'turn', desc: 'Ward is kept at the start of the next turn.' },
  rite: { name: 'Rite', color: '#e05a8c', glyph: 'rune', kind: 'buff', desc: 'Gains this much Fervor at the end of each of its turns.' },
  // Powers: played once, they stay for the fight.
  hearthfire: { name: 'Hearthfire', color: '#ffd36b', glyph: 'flame', kind: 'power', desc: 'At the start of your turn, gain this much Kindle.' },
  emberpact: { name: 'Ember Pact', color: '#ff8b4d', glyph: 'burn', kind: 'power', desc: 'Whenever you apply Scorch, apply this much more.' },
  lanternshell: { name: 'Lantern Shell', color: '#7fd0ff', glyph: 'shield', kind: 'power', desc: 'At the end of your turn, gain 2 Ward per Kindle times this.' },
  pyrecrown: { name: 'Pyre Crown', color: '#ffb347', glyph: 'crown', kind: 'power', desc: 'At the end of your turn, apply this much Scorch to every enemy.' },
  waxen: { name: 'Waxen Skin', color: '#e8d6b0', glyph: 'shield', kind: 'power', desc: 'Whenever you play a Skill, gain this much Ward.' },
};

/** Status ids in the order chips are drawn. */
export const STATUS_ORDER = ['kindle', 'fervor', 'rite', 'bristle', 'steady', 'scorch', 'brittle', 'dim', 'hearthfire', 'emberpact', 'lanternshell', 'pyrecrown', 'waxen'];

/** The rules a keyword stands for, shown beside a lifted card. */
export const KEYWORD_TIPS = {
  Kindle: 'Stored flame. Stacks up; Flare cards spend all of it.',
  Flare: 'Spends all your Kindle: bonus damage per stack spent.',
  Scorch: 'Burns at the start of its turn, ignoring Ward, then fades by 1.',
  Ward: 'Blocks damage until your next turn.',
  Brittle: 'Takes 50% more attack damage. Fades by 1 each turn.',
  Dim: 'Deals 25% less attack damage. Fades by 1 each turn.',
  Bristle: 'Attackers take this much damage per hit.',
  Steady: 'Your Ward is kept at the start of next turn.',
  Exhaust: 'Removed for the rest of this fight once played.',
  Energy: 'Spent to play cards. Refills to 3 each turn.',
};

/** Words highlighted in card text, with the colour they take. */
export const KEYWORDS = {
  Kindle: '#ffb347', Flare: '#ffd36b', Scorch: '#ff7a3d', Scorched: '#ff7a3d', Ward: '#7fd0ff', Brittle: '#9fd8ff',
  Dim: '#c0b4d8', Fervor: '#ff6b5a', Bristle: '#c7e06a', Steady: '#7fd0ff', Exhaust: '#b9b0c4', Energy: '#ffcf5a',
  ALL: '#f3e9d8', Retain: '#a77bf0',
};
