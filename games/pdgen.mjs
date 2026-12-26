// Zoekt de 80 vaste zaken van Plaats Delict uit: per zaak een zaad dat meteen een goede puzzel geeft (snel op de telefoon), met
// afwisselende aanwijzingen en een plattegrond zonder al te grote ruimtes.   node games/pdgen.mjs   -> games/pdsrc/cases.json
import fs from 'fs'; import { load } from './pdsrc/load.mjs';
const D = load(), out = [];
for (let sc = 0; sc < D.SCENES.length; sc++) {
  const row = [];
  for (let no = 0; no < 10; no++) {
    let best = null;
    for (let k = 0; k < 60; k++) {
      const seed = D.hashStr(`zaak-${sc}-${no}-${k}`), P = D.generate(D.CASE_LV[no], seed, { n: D.CASE_N[no], sc, no, tries: no < 5 ? 3 : no < 8 ? 6 : 14 }); if (!P) continue;
      const kinds = {}; P.clues.flat().forEach(c => { kinds[c.t] = (kinds[c.t] || 0) + 1; });
      const size = P.rn.map((_, r) => P.rooms.filter(x => x === r).length), want = [2, 4, 7, 9, 11, 14, 17, 21, 24, 30][no];
      const q = Object.keys(kinds).length * 1.2 - Math.max(...Object.values(kinds)) - Math.abs(P.score - want) * .35 - Math.max(...size) / P.n * .8 - P.tries * .25 - P.clues.filter(c => c.length > 1).length * .3;
      if (!best || q > best.q) best = { q, seed };
    }
    if (!best) throw new Error(`geen zaak voor ${sc}-${no}`); row.push(best.seed);
  }
  out.push(row); console.log(D.SCENES[sc].name, row.length);
}
fs.writeFileSync(new URL('./pdsrc/cases.json', import.meta.url), JSON.stringify(out));
