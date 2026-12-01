// Ember Isle — the hand-in program (Node 22, standard library only).
//
// The game is the plain static files in this directory's game/ folder,
// opened offline in a desktop browser from game/index.html. This program
// hands it in: it copies game/ and screenshots/ beside this file into the
// output directory and writes /output/dossier.json, the summary the judge
// reads, using the vendored make.fun library. The game itself is an
// original top-down 2D canvas survival game: a castaway gathers wood,
// stone and berries on a procedural island, crafts a campfire, an axe, a
// spear and a shelter, and survives the wolves that hunt at night. Score
// is days survived.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { closeSync, cpSync, existsSync, mkdirSync, openSync, readdirSync, readSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps for this bounty: the dossier text budget, the
// screenshot count and size, and game/'s file count, bytes and path length.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function freshCopy(from: string, to: string): void {
  // Start clean, so a re-run never leaves a stale file behind.
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
}

function checkShots(dir: string): string[] {
  const problems: string[] = [];
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing (it holds the game screenshots, the first by name the cover)');
    return problems;
  }
  const names = readdirSync(shotsDir)
    .filter((name: string) => !name.startsWith('.') && statSync(join(shotsDir, name)).isFile())
    .sort();
  if (names.length === 0) problems.push('screenshots/ holds no image');
  if (names.length > Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES)) {
    problems.push(`screenshots/ has ${names.length} images (max ${DOSSIER_MAX_IMAGES})`);
  }
  const pngHead = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of names) {
    const path = join(shotsDir, name);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      problems.push(`screenshots/${name}: names are letters, digits and . _ -, not starting with . or -`);
    }
    const bytes = statSync(path).size;
    const limit = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
    if (bytes > limit) problems.push(`screenshots/${name} is ${bytes} bytes (max ${limit})`);
    const head = Buffer.alloc(8);
    const fd = openSync(path, 'r');
    try {
      readSync(fd, head, 0, 8, 0);
    } finally {
      closeSync(fd);
    }
    const isPng = head.equals(pngHead);
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!isPng && !isJpeg) problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
  }
  return problems;
}

mkdirSync(outputDir, { recursive: true });
freshCopy(join(repoRoot, 'game'), join(outputDir, 'game'));
if (existsSync(join(repoRoot, 'screenshots'))) {
  freshCopy(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'));
}

const shotProblems = checkShots(outputDir);
if (shotProblems.length > 0) {
  console.error(['main.ts: no dossier.json written:', ...shotProblems.map((p) => `  ${p}`)].join('\n'));
  process.exitCode = 1;
} else {
  try {
    writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
    console.log(`main.ts: wrote ${join(outputDir, 'dossier.json')}`);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  }
}
