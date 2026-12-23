// Makes the 24 routes of Bergkoerier: tries seeds until a careful driver brings every parcel home. -> bksrc/levels.json
import fs from 'node:fs'; import { isMainThread, Worker, workerData, parentPort } from 'node:worker_threads'; import { load } from './arcade/load.mjs';
const { Core } = load('bk');
export function drive(d, speed, n = 5) { const S = Core.create(Core.terrain(d), n); for (let i = 0; i < 120 * 90 && !S.done && !S.dead && (S.n == null || S.n === n); i++) { S.gas = i < 60 ? 0 : Core.bot(S, speed); Core.step(S); S.ev.length = 0; } return S; }
if (isMainThread) {
  const out = []; await Promise.all([0, 1, 2, 3].map(w => new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: w }).on('message', m => { out[m.i] = m.d; console.log(m.i + 1, m.log); }).on('exit', ok).on('error', no))));
  for (let i = 0; i < 24; i++) if (!out[i]) throw new Error('no route for level ' + (i + 1));
  fs.writeFileSync(new URL('./bksrc/levels.json', import.meta.url), JSON.stringify(out));
} else for (let i = workerData; i < 24; i += 4) {
  const w = Math.floor(i / 6), f = i / 23, k = i % 6; let ok = 0;
  for (let s = 0; s < 150 && !ok; s++) {
    const d = { seed: 900 + i * 71 + s * 1013, len: 130 + Math.round(f * 15) * 10, amp: +(.75 + f * 1.15 + (k === 5 ? .15 : 0)).toFixed(2), rough: +(.045 + f * .11).toFixed(3), gaps: i < 2 ? 0 : i < 8 ? 1 : i < 16 ? 2 : 3, open: i < 5 ? 0 : .4 + f * .3, world: w };
    if (i > 5 && k % 2 && !Core.terrain(d).gap.some(g => g.open)) continue;            // these routes have a real jump
    if (i > 3) { const S = Core.create(Core.terrain(d), 5); for (let j = 0; j < 6000 && !S.done && !S.dead && (S.n == null || S.n === 5); j++) { S.gas = 1; Core.step(S); S.ev.length = 0; } if (S.done && S.n === 5) continue; }   // only holding the pedal down must cost parcels
    for (const v of [6, 7.5]) { const S = drive(d, v); if (S.done && S.n === 5) { ok = 1; parentPort.postMessage({ i, d, log: `seed ${s} speed ${v} time ${S.t.toFixed(0)} coins ${S.got}/${S.T.coins.length} ${S.T.gap.map(g => g.open ? 'gat' : 'brug')}` }); break; } }
  }
}
