// Seedward: Seasonal Lane-Defense Gardening Game — make.fun entry packager (Node 22).
// Copies static game/ files and screenshots/ into MAKEFUN_OUTPUT_DIR (or /output)
// and generates a deterministic dossier.json via the vendored makefun-game library.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const projectRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const SEEDWARD_DOSSIER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function packageSeedwardEntry(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(projectRoot, 'game'), join(outputDir, 'game'), { recursive: true });

  const screenshotsTarget = join(outputDir, 'screenshots');
  mkdirSync(screenshotsTarget, { recursive: true });
  const screenshotsSource = join(projectRoot, 'screenshots');
  if (existsSync(screenshotsSource)) {
    cpSync(screenshotsSource, screenshotsTarget, { recursive: true });
  }

  try {
    const dossierPayload = buildDossier(outputDir, SEEDWARD_DOSSIER_CAPS);
    writeFileSync(join(outputDir, 'dossier.json'), dossierPayload);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`Seedward dossier rejected: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

packageSeedwardEntry();
