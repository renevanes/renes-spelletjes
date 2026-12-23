// Makes the missions of Planetensmelt: a bot plays each one, its number of shots decides the limit and the stars. -> pnsrc/levels.json
// node games/pngen.mjs [only-check]
import fs from 'node:fs'; import { isMainThread, Worker, workerData, parentPort } from 'node:worker_threads';
import { load } from './arcade/load.mjs';
const { Core } = load('pn'), H = 1 / 60;
const PLAN = [[3, 1, 0], [4, 1, 0], [4, 2, 0], [5, 1, 0], [4, 2, 3], [5, 2, 0], [5, 1, 4], [6, 1, 0], [5, 3, 0], [6, 1, 3], [6, 2, 0], [5, 3, 5], [6, 2, 4], [7, 1, 0], [6, 3, 0], [7, 1, 4], [6, 3, 5], [7, 2, 0], [7, 1, 7], [8, 1, 0], [7, 2, 5], [8, 1, 4], [7, 3, 0], [8, 1, 6]];
export function value(S) { let v = S.score * .6 - S.over * 60 - Core.fill(S) * 3; for (const a of S.B) { if (a.k < 0) { v -= 6; continue; } v -= 2.2; for (const b of S.B) if (b !== a && b.k === a.k) v += Math.max(0, 3 - (Math.hypot(a.x - b.x, a.y - b.y) - Core.R[a.k] * 2)) * (a.k + 1) * .35; } return S.lost ? -1e6 : v; }
export function play(lv, cap) {
  const S = Core.create(Object.assign({}, lv, { shots: cap }));
  while (!S.lost && !S.won) {
    if (S.shots >= cap) { for (let i = 0; i < 300 && !S.lost && !S.won; i++) Core.step(S, H); break; }
    let best = 0, bv = -1e9; for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832 + S.shots * .13, T = Core.copy(S); Core.drop(T, a); for (let j = 0; j < 75; j++) Core.step(T, H); const v = value(T); if (v > bv) { bv = v; best = a; } }
    Core.drop(S, best); for (let j = 0; j < 55 && !S.won; j++) Core.step(S, H); S.ev.length = 0;
  }
  return S.won ? S.shots : 0;
}
if (isMainThread) {
  const out = []; await Promise.all([0, 1, 2, 3].map(w => new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: w }).on('message', m => { out[m.i] = m.lv; console.log(m.i + 1, JSON.stringify(m.lv)); }).on('exit', ok).on('error', no))));
  if (out.length !== PLAN.length || out.includes(undefined)) throw new Error('mission missing');
  out.sort((a, b) => a.bot - b.bot);
  fs.writeFileSync(new URL('./pnsrc/levels.json', import.meta.url), JSON.stringify(out));
} else PLAN.forEach(([k, n, rocks], i) => {
  if (i % 4 !== workerData) return; let best = null;
  for (let s = 0; s < 3; s++) { const lv = { k, n, rocks, seed: 1000 + i * 37 + s * 511 }, b = play(lv, 170); if (b && (!best || b < best.bot)) best = Object.assign(lv, { bot: b }); if (best && i > 12) break; }
  if (best) { best.shots = Math.ceil(best.bot * 1.5) + 4; best.three = Math.ceil(best.bot * 1.08) + 1; best.two = Math.ceil(best.bot * 1.28) + 2; parentPort.postMessage({ i, lv: best }); }
});
