// Omens: the "?" rooms. Each is a short scene with choices; a choice's effect changes the run and returns
// the line shown afterwards. Effects that pick a card hand off to the deck picker (pick: 'upgrade' | 'remove').

export const OMENS = [
  {
    id: 'weeping_font', title: 'The Weeping Font', art: 'font',
    text: 'A basin of warm wax weeps from the wall. It smells of honey and old prayers.',
    choices: [
      { label: 'Drink deeply', hint: 'Heal 18 HP', apply: (run) => { run.heal(18); return 'Warmth fills your chest.'; } },
      { label: 'Skim the gold leaf', hint: 'Gain 45 gold, lose 6 HP', apply: (run) => { run.gold += 45; run.hurt(6); return 'Your fingers blister; the purse is heavier.'; } },
    ],
  },
  {
    id: 'moth_bargain', title: 'A Moth\'s Bargain', art: 'moth',
    text: 'A moth the size of a cathedral door offers a gift for a little of your light.',
    choices: [
      { label: 'Give your light', hint: 'Lose 7 max HP, gain a rare card', apply: (run) => { run.maxHp -= 7; run.hp = Math.min(run.hp, run.maxHp); const id = run.randomCard('rare'); run.addCard(id); return `It leaves you ${run.cardLabel(id)}.`; } },
      { label: 'Shoo it away', hint: 'Nothing happens', apply: () => 'It drifts upward, disappointed.' },
    ],
  },
  {
    id: 'cold_forge', title: 'The Cold Forge', art: 'forge',
    text: 'An abandoned chandler\'s forge. The coals still answer a breath.',
    choices: [
      { label: 'Temper a card', hint: 'Upgrade a card', pick: 'upgrade' },
      { label: 'Scrape the moulds', hint: 'Gain 30 gold', apply: (run) => { run.gold += 30; return 'You pry loose a few coins of wax-gold.'; } },
    ],
  },
  {
    id: 'quiet_chapel', title: 'The Quiet Chapel', art: 'chapel',
    text: 'Pews of hardened tallow face an altar with no candle. Something wants to be left here.',
    choices: [
      { label: 'Leave a burden', hint: 'Remove a card from your deck', pick: 'remove' },
      { label: 'Pray', hint: 'Heal 10 HP', apply: (run) => { run.heal(10); return 'The silence is kind.'; } },
    ],
  },
  {
    id: 'ember_pedlar', title: 'The Ember Pedlar', art: 'pedlar',
    text: 'A hunched figure with a tray of glowing trinkets. "Seventy and it\'s yours, warden."',
    choices: [
      { label: 'Buy a charm', hint: 'Pay 70 gold for a charm', can: (run) => run.gold >= 70, apply: (run) => { run.gold -= 70; const id = run.gainRandomCharm(); return `You pocket the ${run.charmLabel(id)}.`; } },
      { label: 'Trade a story', hint: 'Gain a random card', apply: (run) => { const id = run.randomCard(); run.addCard(id); return `It hands you ${run.cardLabel(id)}.`; } },
    ],
  },
];
