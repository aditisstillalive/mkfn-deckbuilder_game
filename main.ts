// Wickfall: a roguelike deckbuilder (make.fun entry, Node 22, standard library only).
//
// The game: carry the last lantern down the Wickfall, a drowned bell-tower of wax, across a branching map of
// 13 floors (Fights, Elites, Hearths, Caches, Omens) to the Unlit Taper. Each fight deals a hand of 5 from your
// deck, with 3 Energy a turn, against enemies whose intents show the exact damage before it lands. The combo
// spine: Spark cards build Kindle and Flare cards spend it all; Scorch burns and Wildfire doubles it; Ward feeds
// Ash Ram. Card rewards, charms and upgrades make each run's deck different. All art is drawn in code and all
// sound is synthesized; the game is plain ES modules under game/ with no network request.
//
// This program hands the entry in: it copies game/ and screenshots/ to the output directory (/output in the
// grader, MAKEFUN_OUTPUT_DIR elsewhere) and writes dossier.json with the kit's buildDossier, unchanged.
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The scorer's caps for this bounty (RULES: The gate). */
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Copy the playable game and its screenshots beside where the dossier goes. */
function copyEntry(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(root, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(root, 'screenshots'))) cpSync(join(root, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

/** Count the files and bytes under a directory, for the summary line. */
function measure(dir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      const inner = measure(path);
      files += inner.files + 1;
      bytes += inner.bytes;
    } else {
      files += 1;
      bytes += statSync(path).size;
    }
  }
  return { files, bytes };
}

function main(): void {
  copyEntry();
  try {
    const dossier = buildDossier(out, CAPS);
    writeFileSync(join(out, 'dossier.json'), dossier);
    const game = measure(join(out, 'game'));
    const shots = readdirSync(join(out, 'screenshots')).filter((name) => !name.startsWith('.'));
    console.log(`Wickfall handed in: game/ ${game.files} entries, ${game.bytes} bytes; ${shots.length} screenshots (${shots.join(', ')}); dossier ${dossier.byteLength} bytes`);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: no dossier.json written: ${err.message}${err.limit ? ` (cap: ${err.limit})` : ''}`);
    process.exitCode = 1;
  }
}

main();
