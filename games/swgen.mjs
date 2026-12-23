// Makes the 24 routes of Spinnezwaai; every route is played through by a look-ahead search. -> swsrc/levels.json (with the moves, for sw tests)
import fs from 'node:fs'; import { isMainThread, Worker, workerData, parentPort } from 'node:worker_threads'; import { load } from './arcade/load.mjs';
const { Core } = load('sw');
if (isMainThread) {
  const out = []; await Promise.all([0, 1, 2, 3].map(w => new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: w }).on('message', m => { out[m.i] = m; console.log(m.i + 1, m.log); }).on('exit', ok).on('error', no))));
  for (let i = 0; i < 24; i++) if (!out[i]) throw new Error('no route for level ' + (i + 1));
  fs.writeFileSync(new URL('./swsrc/levels.json', import.meta.url), JSON.stringify(out.map(o => o.d))); fs.writeFileSync(new URL('./swsrc/solutions.json', import.meta.url), JSON.stringify(out.map(o => o.sol)));
} else for (let i = workerData; i < 24; i += 4) {
  const f = i / 23; for (let s = 0; s < 40; s++) {
    const d = { seed: 300 + i * 53 + s * 997, n: 13 + Math.round(f * 27), gap: +(5.1 + f * 1.1).toFixed(2), thorns: i < 3 ? 0 : +(.12 + f * .36).toFixed(2), shrooms: i < 5 ? 0 : .22, move: i < 8 ? 0 : +(f * .4).toFixed(2), world: Math.floor(i / 6) }, W = Core.build(d);
    const p = Core.solve(W); if (!p) continue;
    // the dew drops hang on the way the search found, in groups of three
    d.dew = []; const S = Core.create(W); let k = 0, last = 0; p.forEach((h, j) => { for (let q = 0; q < p.D; q++) { Core.step(S, h); if (S.x > 5 && S.x - last > (k % 3 ? .95 : 3.6) && S.x < W.end - 3 && S.y > 1.6) { d.dew.push(+S.x.toFixed(2), +S.y.toFixed(2)); last = S.x; k++; } } });
    while (k % 3) { d.dew.length -= 2; k--; }
    const T = Core.create(Core.build(d)); for (const h of p) for (let q = 0; q < p.D; q++) Core.step(T, h); if (!T.done || T.got < k * .95) continue;
    parentPort.postMessage({ i, d, sol: p.join(''), log: `seed ${s} time ${p.t.toFixed(1)} dew ${k} thorns ${W.th.length} shrooms ${W.mu.length} moves ${p.filter((h, j) => h !== p[j - 1]).length}` }); break;
  }
}
