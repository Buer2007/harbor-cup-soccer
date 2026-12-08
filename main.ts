// Harbor Cup Soccer - the hand-in program for a make.fun soccer game.
// The grader runs this with Node 22. There is no build step and no network call:
// it stages the static game folder and the maker's screenshots into the output
// directory, then writes the dossier that the judge reads. Only Node's standard
// library and the kit's vendored makefun-game.ts library are used.

import { cpSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const DEST = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// A short, honest line about the entry. Kept within the platform's 160-char hook cap.
const HOOK = 'Harbor Cup Soccer: a hand-drawn five-a-side match with passing, sprinting stamina and a clock that runs to full time.';

const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Copy the playable game and its three real browser screenshots to the output. */
function stageFiles(): void {
  if (HOOK.length < 1 || HOOK.length > 160) {
    throw new Error(`main.ts: hook is ${HOOK.length} characters, expected 1-160`);
  }
  const sourceIndex = join(HERE, 'game', 'index.html');
  if (!existsSync(sourceIndex) || !statSync(sourceIndex).isFile()) {
    throw new Error('main.ts: game/index.html is missing: the game folder must hold the page a browser opens');
  }
  mkdirSync(DEST, { recursive: true });
  cpSync(join(HERE, 'game'), join(DEST, 'game'), { recursive: true });
  mkdirSync(join(DEST, 'screenshots'), { recursive: true });
  if (existsSync(join(HERE, 'screenshots'))) {
    cpSync(join(HERE, 'screenshots'), join(DEST, 'screenshots'), { recursive: true });
  }
  writeFileSync(join(DEST, 'entry.txt'), HOOK, 'utf8');
}

/** Write the byte-exact dossier the scorer rebuilds from the staged files. */
function handIn(): void {
  stageFiles();
  try {
    const dossier = buildDossier(DEST, CAPS);
    writeFileSync(join(DEST, 'dossier.json'), dossier);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: buildDossier refused the entry: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
  console.log(`main.ts: staged game, screenshots and dossier.json in ${DEST}`);
}

handIn();
