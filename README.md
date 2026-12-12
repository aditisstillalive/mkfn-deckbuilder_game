# Wickfall: a roguelike deckbuilder

[![bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/aditisstillalive/mkfn-deckbuilder_game/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/aditisstillalive/mkfn-deckbuilder_game/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

Carry the last lantern down the Wickfall, a drowned bell-tower of wax, and snuff the Unlit Taper at its root.
An original roguelike deckbuilder that runs offline in a desktop browser from plain static files.

![combat](screenshots/1-combat.jpg)

## Play

```
node serve.ts        # then open http://localhost:8080
```

- **Mouse**: drag a card onto an enemy (or click it, then click a target). Drag skills upward to play them.
- **Keys**: `1`-`9` pick a card, arrows/Tab aim, `Enter` play, `E` end turn, `D` deck, `S` sound.

## The run

A branching map of 13 floors: Fights, Elites (charm + rarer cards), Hearths (rest or temper a card), Caches,
Omens (short choice events), and the boss on floor 13. Win a fight, pick 1 of 3 cards. Every enemy shows its
intent, with the exact damage after modifiers, before it acts; a forecast panel totals what gets through your Ward.

The combo spine: **Spark** cards build **Kindle**, **Flare** cards spend all of it for bonus damage;
**Scorch** burns each turn and **Wildfire** doubles it; **Ward** blocks and **Ash Ram** hits for your Ward.
33 cards, 8 enemies with patterned intents, 11 charms, 5 omens. All art is drawn in code; all sound is synthesized.

## Layout

| Path | Job |
|---|---|
| `game/src/core/` | config, seeded RNG, input, synthesized audio |
| `game/src/data/` | cards, enemies + encounters, statuses, charms, omens |
| `game/src/rules/` | combat engine, map generation, run state, autopilot |
| `game/src/view/` | canvas helpers, card frames + painted card art, creatures, backdrops, HUD, map, FX, UI |
| `game/src/scenes/` | title, map, combat, reward, hearth/omen/cache, end, deck overlay |
| `game/src/shots.js` | staged screenshot scenes (`?shot=combat|map|reward|end`) |
| `tools/` | `sim.mjs` balance test (whole runs on the real rules), `make-shots.sh` |
| `main.ts` | hands the entry in: copies `game/` + `screenshots/`, writes `dossier.json` |

MIT licensed.
