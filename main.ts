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

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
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

/** Width and height of a PNG or baseline/progressive JPEG, read from its header; null if it is neither. */
function imageSize(bytes: Buffer): { w: number; h: number } | null {
  if (bytes.length > 24 && bytes.readUInt32BE(0) === 0x89504e47) return { w: bytes.readUInt32BE(16), h: bytes.readUInt32BE(20) };
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let at = 2;
  while (at + 9 < bytes.length) {
    if (bytes[at] !== 0xff) return null;
    const marker = bytes[at + 1];
    const length = bytes.readUInt16BE(at + 2);
    // SOF0..SOF15 carry the frame size, except DHT (C4), JPG (C8) and DAC (CC).
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { h: bytes.readUInt16BE(at + 5), w: bytes.readUInt16BE(at + 7) };
    }
    at += 2 + length;
  }
  return null;
}

/**
 * The gate's screenshot rules (RULES: The gate, screenshots): 3 to 4 images, names of letters, digits and . _ -,
 * each at most 256 KiB, a whole PNG or JPEG, long side at most 1280 and short side at least 480. Returns problems.
 */
function checkScreenshots(dir: string): string[] {
  const problems: string[] = [];
  const names = readdirSync(dir).filter((name) => !name.startsWith('.')).sort();
  if (names.length < 3 || names.length > 4) problems.push(`screenshots/ holds ${names.length} images (3 to 4 wanted)`);
  for (const name of names) {
    const path = join(dir, name);
    const bytes = readFileSync(path);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`${name}: name must be letters, digits and . _ -`);
    if (bytes.length > CAPS.screenshots!.max_bytes!) problems.push(`${name}: ${bytes.length} bytes (max ${CAPS.screenshots!.max_bytes})`);
    const size = imageSize(bytes);
    if (!size) problems.push(`${name}: not a PNG or JPEG`);
    else if (Math.max(size.w, size.h) > 1280 || Math.min(size.w, size.h) < 480) problems.push(`${name}: ${size.w}x${size.h} (long side <= 1280, short side >= 480)`);
  }
  return problems;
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
  const shotProblems = checkScreenshots(join(out, 'screenshots'));
  if (shotProblems.length) {
    console.error(`main.ts: the screenshots break the gate's rules:\n  ${shotProblems.join('\n  ')}`);
    process.exitCode = 1;
    return;
  }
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
