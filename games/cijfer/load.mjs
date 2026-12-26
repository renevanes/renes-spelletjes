// core.js, levels.js en pics.js zonder browser, voor de tests
import { existsSync, readFileSync } from 'node:fs';
const rd = f => existsSync(new URL(f, import.meta.url)) ? readFileSync(new URL(f, import.meta.url), 'utf8') : '';
export const { CijferCore, CIJFER, PICS } = new Function(rd('core.js') + rd('levels.js') + rd('pics.js') + '\nreturn { CijferCore, CIJFER, PICS };')();
