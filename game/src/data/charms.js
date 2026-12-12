// Charms: relics carried for the whole run. Each hooks one moment (combat start, turn start, Kindle gained,
// after a fight, on pickup) through the hook names the rules call; see rules/combat.js and rules/run.js.

export const CHARMS = {
  ember_locket: {
    name: 'Ember Locket', glyph: 'locket', color: '#ffb347', starter: true,
    desc: 'Start each fight with 1 Kindle.',
    combatStart: (c) => c.gainKindle(1),
  },
  cracked_bell: {
    name: 'Cracked Bell', glyph: 'bell', color: '#9fd8ff',
    desc: 'Start each fight: apply 1 Brittle to ALL enemies.',
    combatStart: (c) => c.enemies.forEach((e) => c.applyStatus(e, 'brittle', 1)),
  },
  moth_wing: {
    name: 'Moth Wing', glyph: 'wing', color: '#e8d6b0',
    desc: 'Draw 2 extra cards on your first turn.',
    turnStart: (c) => { if (c.turn === 1) c.drawCards(2); },
  },
  tallow_heart: {
    name: 'Tallow Heart', glyph: 'heart', color: '#ff6b5a',
    desc: 'Raise your max HP by 10.',
    pickup: (run) => { run.maxHp += 10; run.hp += 10; },
  },
  oil_flask: {
    name: 'Oil Flask', glyph: 'flask', color: '#ffcf5a',
    desc: 'Every 3rd turn, gain 1 Energy.',
    turnStart: (c) => { if (c.turn % 3 === 0) c.player.energy += 1; },
  },
  soot_ring: {
    name: 'Soot Ring', glyph: 'ring', color: '#7fd0ff',
    desc: 'Whenever you gain Kindle, gain 1 Ward per stack.',
    kindleGained: (c, n) => c.gainWard(c.player, n),
  },
  ash_compass: {
    name: 'Ash Compass', glyph: 'compass', color: '#8fc25a',
    desc: 'Heal 5 HP after each fight.',
    afterCombat: (run) => { run.hp = Math.min(run.maxHp, run.hp + 5); },
  },
  coal_tooth: {
    name: 'Coal Tooth', glyph: 'tooth', color: '#ff7a3d',
    desc: 'Enemies take 1 extra damage from each Scorch tick.',
    scorchBonus: 1,
  },
  wick_spool: {
    name: 'Wick Spool', glyph: 'spool', color: '#c7e06a',
    desc: 'Start each turn with 3 Ward.',
    turnStart: (c) => c.gainWard(c.player, 3),
  },
  brass_snuffer: {
    name: 'Brass Snuffer', glyph: 'snuffer', color: '#f5c15c',
    desc: 'Your first attack each fight deals 8 more damage.',
    firstAttackBonus: 8,
  },
};

/** Charms a Cache or an Elite can give (the starter is never offered). */
export const CHARM_POOL = Object.keys(CHARMS).filter((id) => !CHARMS[id].starter);
