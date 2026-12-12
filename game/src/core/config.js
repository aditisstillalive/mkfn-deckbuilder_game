// Shared constants: the logical view size every scene draws in, the palette, fonts and run tuning.

/** Every scene draws in this logical space; the canvas scales it to the window (letterboxed). */
export const VIEW = { w: 1280, h: 800 };

export const FONT = {
  title: '"C059", "Bitstream Charter", "DejaVu Serif", Georgia, serif',
  body: '"Nimbus Sans", "Liberation Sans", "DejaVu Sans", Arial, sans-serif',
  narrow: '"Nimbus Sans Narrow", "Liberation Sans Narrow", "Nimbus Sans", Arial, sans-serif',
};

export const COLOR = {
  ink: '#0b0a10',
  night: '#15121d',
  panel: '#1f1a28',
  panelHi: '#2b2436',
  line: '#4a3f58',
  text: '#f3e9d8',
  dim: '#a99db3',
  faint: '#6d6378',
  gold: '#f5c15c',
  ember: '#ff7a3d',
  flame: '#ffb347',
  blood: '#e0414f',
  hp: '#d8364a',
  ward: '#5fb7e8',
  mana: '#ffcf5a',
  teal: '#3fc2a8',
  violet: '#a77bf0',
  moss: '#8fc25a',
  attack: '#c8473a',
  skill: '#2f8f9d',
  power: '#8a5bd6',
  curse: '#4b4b55',
};

/** Card frame colours per type: [frame, dark, light]. */
export const TYPE_COLORS = {
  attack: ['#b9432f', '#4a1712', '#ff9a6b'],
  skill: ['#2c8796', '#0f3239', '#7fe0e8'],
  power: ['#8152c9', '#2c1748', '#cfa8ff'],
};

export const RARITY_COLORS = { starter: '#8d8496', common: '#c9c1b6', uncommon: '#5fb7e8', rare: '#f5c15c' };

export const RUN = {
  startHp: 72,
  startGold: 60,
  handSize: 5,
  energy: 3,
  floors: 13,
  restHealPct: 0.3,
};
