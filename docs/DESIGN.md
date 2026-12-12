# Wickfall: design notes

## The judge's checklist (from RULES, in order)
1. Complete game visible in screenshots: deck, hand, energy counter, enemies with intents, map of rooms that ends a run.
2. Fun and depth: cards that combine into plans, intents that make you plan, runs that differ.
3. Feel and polish: cards that snap, damage numbers that land, a turn that ends when you mean it.
4. Look and originality: cards legible at a glance, intents readable before the hit, a map that shows the road ahead.
5. Structure: source split into files with one job each, named for what they do.

The judge sees one contact sheet (cover at most 768x480, three small shots beneath) and a short source outline.
So each shot is 1280x800 (16:10, scales exactly into 768x480) and must read when shrunk to 60%.

## World
You are a Wickwarden carrying the last lit lantern down the Wickfall, a drowned bell-tower of wax and soot,
to snuff the Unlit Taper at its root. Thirteen floors, one run. Everything is drawn in code; sounds are synthesized.

## The loop
Map (branching floors 1-12, boss on 13) -> fight -> pick 1 of 3 cards -> map ... -> boss -> run summary.
Rooms: Fight, Elite (+charm), Hearth (rest or temper a card), Cache (charm), Omen (event), Boss.

## The combo spine (instantly readable)
- **Kindle**: a stacking flame you build with Spark cards.
- **Flare**: cards that spend all Kindle for +damage per stack.
- **Scorch**: burn that ticks each turn, doubled by Wildfire.
- **Ward**: block; Ash Ram hits for your Ward.
- Brittle (+50% taken), Dim (-25% dealt), Fervor (+damage per hit).

## Screenshot specs
1. Cover, combat: elite fight mid-turn. Top bar with HP, gold, floor and the road-ahead strip; hero with Kindle pips;
   2-3 enemies each with a big intent badge (icon + number); hand of 5 fanned with one lifted and a target arrow;
   ENERGY orb, DRAW and DISCARD piles with counts, End Turn button; a damage number in the air; incoming-damage forecast.
2. Map: full 13-floor branching map, taken path traced, next choices glowing, legend with room counts, deck panel.
3. Reward: three cards to choose with art, gold and charm rewards, deck composition counts.
4. Run end: victory over the boss with the traced route, stats and the final deck.
