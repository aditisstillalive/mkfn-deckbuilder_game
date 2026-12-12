// The denizens of the Wickfall and the encounters they come in. Each enemy has moves and a pattern that picks
// the next move (its intent, shown before it acts). A move may hit (dmg x hits), ward itself, buff itself or its
// allies, debuff the player, heal an ally, summon, or wind up ("charge") for a telegraphed blow.

export const ENEMIES = {
  wax_moth: {
    name: 'Wax Moth', hp: [12, 15], art: 'moth', size: 0.95,
    moves: {
      flutter: { name: 'Flutter', dmg: 5 },
      dust: { name: 'Pale Dust', dmg: 2, foe: { dim: 1 } },
    },
    pattern: (e, turn, rng) => (e.last === 'dust' || rng.chance(0.6) ? 'flutter' : 'dust'),
  },
  soot_hound: {
    name: 'Soot Hound', hp: [20, 24], art: 'hound', size: 1.25,
    moves: {
      bite: { name: 'Bite', dmg: 7 },
      worry: { name: 'Worry', dmg: 3, hits: 2 },
      howl: { name: 'Howl', self: { fervor: 2 } },
    },
    pattern: (e, turn) => ['bite', 'worry', 'howl'][turn % 3],
  },
  cinder_imp: {
    name: 'Cinder Imp', hp: [15, 18], art: 'imp', size: 1.05,
    moves: {
      spit: { name: 'Cinder Spit', dmg: 3, foe: { scorch: 2 } },
      cackle: { name: 'Cackle', self: { fervor: 2 }, block: 4 },
      jab: { name: 'Jab', dmg: 6 },
    },
    pattern: (e, turn, rng) => (turn === 0 ? 'spit' : e.last === 'cackle' ? 'jab' : rng.pick(['spit', 'cackle', 'jab'])),
  },
  tallow_golem: {
    name: 'Tallow Golem', hp: [36, 40], art: 'golem', size: 1.3,
    moves: {
      harden: { name: 'Harden', block: 10 },
      slam: { name: 'Slam', dmg: 13 },
      smear: { name: 'Smear', dmg: 6, foe: { brittle: 1 } },
    },
    pattern: (e, turn) => ['harden', 'slam', 'smear'][turn % 3],
  },
  drip_acolyte: {
    name: 'Drip Acolyte', hp: [22, 25], art: 'acolyte', size: 1,
    moves: {
      hymn: { name: 'Wax Hymn', allies: { fervor: 2 } },
      lash: { name: 'Lash', dmg: 6 },
      mend: { name: 'Mend', heal: 7 },
    },
    pattern: (e, turn) => ['lash', 'hymn', 'mend', 'lash'][turn % 4],
  },
  // ---- elites ----
  bellmaw: {
    name: 'Bellmaw Sentinel', hp: [64, 68], art: 'bellmaw', size: 1.45, elite: true,
    moves: {
      ring: { name: 'Ring Out', dmg: 6, foe: { brittle: 2 } },
      wind: { name: 'Winding Up', charge: true, block: 8 },
      toll: { name: 'Great Toll', dmg: 24 },
    },
    pattern: (e, turn) => ['ring', 'wind', 'toll'][turn % 3],
  },
  ash_wraith: {
    name: 'Ash Wraith', hp: [50, 54], art: 'wraith', size: 1.3, elite: true,
    moves: {
      siphon: { name: 'Siphon', dmg: 4, hits: 3 },
      veil: { name: 'Ash Veil', block: 12, self: { fervor: 2 } },
      wail: { name: 'Wail', foe: { dim: 2, brittle: 2 } },
    },
    pattern: (e, turn) => ['wail', 'siphon', 'veil', 'siphon'][turn % 4],
  },
  // ---- boss ----
  unlit_taper: {
    name: 'The Unlit Taper', hp: [140, 140], art: 'taper', size: 1.3, boss: true,
    moves: {
      gutter: { name: 'Gutter', dmg: 7, hits: 2 },
      drown: { name: 'Drown in Wax', block: 16, foe: { dim: 2 } },
      call: { name: 'Call the Moths', summon: 'wax_moth', count: 2 },
      dusk: { name: 'Gathering Dusk', charge: true, self: { fervor: 2 } },
      toll: { name: 'Toll of Night', dmg: 26 },
    },
    // Below half HP it drops the summons and alternates the charged Toll with Gutter.
    pattern: (e, turn) => (e.hp * 2 < e.maxHp
      ? ['dusk', 'toll', 'gutter', 'drown'][turn % 4]
      : ['gutter', 'call', 'drown', 'dusk', 'toll'][turn % 5]),
  },
};

/** Encounter pools by tier: each entry is the enemies of one fight. */
export const ENCOUNTERS = {
  easy: [['wax_moth', 'wax_moth'], ['soot_hound'], ['cinder_imp', 'wax_moth'], ['drip_acolyte']],
  normal: [['tallow_golem'], ['soot_hound', 'cinder_imp'], ['drip_acolyte', 'soot_hound'], ['wax_moth', 'wax_moth', 'wax_moth'], ['cinder_imp', 'cinder_imp', 'wax_moth'], ['tallow_golem', 'wax_moth']],
  elite: [['bellmaw'], ['ash_wraith'], ['ash_wraith', 'cinder_imp'], ['bellmaw', 'wax_moth', 'wax_moth']],
  boss: [['unlit_taper']],
};

/** What kind of intent a move shows: the icon the player reads before it lands. */
export function intentKind(move) {
  if (move.summon) return 'summon';
  if (move.charge) return 'charge';
  if (move.dmg && (move.foe)) return 'attack_debuff';
  if (move.dmg && move.block) return 'attack_defend';
  if (move.dmg) return 'attack';
  if (move.heal) return 'heal';
  if (move.foe) return 'debuff';
  if (move.block && (move.self || move.allies)) return 'defend_buff';
  if (move.block) return 'defend';
  return 'buff';
}
