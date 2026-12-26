// Node loader voor de logica zonder scherm:  import { load } from './pdsrc/load.mjs'; const D = load();
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
export function load() {
  const src = ['data.js', 'core.js'].map(f => fs.readFileSync(path.join(here, f), 'utf8')).join('\n');
  return new Function(src + '\nreturn { OBJ, SCENES, CAST, MOTIVES, LEVELS, CASE_LV, CASE_N, CORE_V, rng, ctx, unary, pair, REL, wrongOnes, killerOf, solve, generate, verify, clueText, whyText, nextHint, nameOf, roomOf, dailySeed, caseOf, hashStr, connected };')();
}
