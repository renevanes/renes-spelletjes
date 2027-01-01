// Plaats Delict: de logica zonder scherm.   node games/pdcore.test.mjs
// Elke puzzel wordt nageteld door een tweede, domme zoeker die alle opstellingen probeert: er moet precies één oplossing zijn.
import fs from 'fs'; import assert from 'node:assert'; import { load } from './pdsrc/load.mjs';
const D = load(), CASES = JSON.parse(fs.readFileSync(new URL('./pdsrc/cases.json', import.meta.url)));
// De twee delen van één aanwijzing kunnen verschillende soorten afstand bedoelen.
{
  const P = { n: 5, who: [0, 0, 0, 0, 0], rooms: Array(25).fill(0), rn: [0, 1], objs: [{ t: 'stoel', c: [12] }] };
  const text = (...parts) => D.clueText({ ...P, clues: [parts] }, 0);
  const by = { t: 'by', o: 'stoel' }, X = D.ctx(P);
  assert.deepEqual(P.rooms.map((_, i) => i).filter(i => D.unary(X, by, i)), [7, 11, 13, 17]);
  P.rooms[7] = 1;
  assert(!D.unary(D.ctx(P), by, 7), 'niet door een muur');
  assert.equal(text(by, { t: 'right', q: 1 }), 'was direct naast, boven of onder een stoel en één of meer kolommen rechts van Bram');
  for (const [t, axis, sign, dir, near, far] of [
    ['right', 'dx', -1, 'rechts van', 8, 4], ['left', 'dx', 1, 'links van', 6, 0],
    ['up', 'dy', 1, 'boven', 6, 0], ['down', 'dy', -1, 'onder', 16, 20]
  ]) {
    const any = { t, q: 1 }, one = { t: axis, q: 1, d: sign }, two = { ...one, d: 2 * sign };
    const [unit, plural] = axis === 'dx' ? ['kolom', 'kolommen'] : ['rij', 'rijen'];
    assert.equal(text(any), `was één of meer ${plural} ${dir} Bram`);
    assert.equal(text(one), `was precies één ${unit} ${dir} Bram`);
    assert.equal(text(two), `was precies 2 ${plural} ${dir} Bram`);
    assert(D.pair(X, any, near, 12) && D.pair(X, any, far, 12) && !D.pair(X, any, 12, near));
    assert(D.pair(X, one, near, 12) && !D.pair(X, one, far, 12));
    assert(!D.pair(X, two, near, 12) && D.pair(X, two, far, 12));
  }
}
function count(P) {                                                 // tel oplossingen (stopt bij 2)
  const X = D.ctx(P), n = P.n, V = n - 1, N = n * n, dom = P.clues.map(ks => [...Array(N).keys()].filter(c => !X.block[c] && ks.every(k => D.REL[k.t] || k.t === 'alone' || D.unary(X, k, c))));
  const at = Array(n).fill(-1), rows = new Set(), cols = new Set(); let found = 0;
  const fits = (p, c) => { for (const k of P.clues[p]) if (D.REL[k.t] && at[k.q] >= 0 && !D.pair(X, k, c, at[k.q])) return false; for (let q = 0; q < n; q++) if (at[q] >= 0) for (const k of P.clues[q]) if (D.REL[k.t] && k.q === p && !D.pair(X, k, at[q], c)) return false; return true; };
  (function go(left) {
    if (found > 1) return;
    if (!left.length) { const inR = r => at.filter(c => X.rooms[c] === r).length; if (inR(X.rooms[at[V]]) === 2 && P.clues.every((ks, p) => !ks.some(k => k.t === 'alone') || inR(X.rooms[at[p]]) === 1)) { found++; assert.deepEqual(at, P.sol); } return; }
    let best = null; for (const p of left) { const l = dom[p].filter(c => !rows.has(X.row(c)) && !cols.has(X.col(c)) && fits(p, c)); if (!best || l.length < best.l.length) best = { p, l }; if (!l.length) return; }
    for (const c of best.l) { at[best.p] = c; rows.add(X.row(c)); cols.add(X.col(c)); go(left.filter(q => q !== best.p)); at[best.p] = -1; rows.delete(X.row(c)); cols.delete(X.col(c)); }
  })([...Array(n).keys()]);
  return found;
}
function whole(P, wat) {
  assert(P, wat + ': geen puzzel'); assert.deepEqual(D.verify(P), [], wat); assert.equal(count(P), 1, wat + ': precies één oplossing');
  const X = D.ctx(P), k = D.killerOf(P), V = P.n - 1; assert(k >= 0 && k < V, wat + ': dader');
  P.rn.forEach((_, r) => assert(D.connected(P.n, P.rooms, r), wat + ': ruimte hangt samen')); assert.equal(new Set(P.objs.flatMap(o => o.c)).size, P.objs.flatMap(o => o.c).length, wat + ': voorwerpen over elkaar');
  for (const o of P.objs) assert(o.c.every(c => X.rooms[c] === X.rooms[o.c[0]]), wat + ': voorwerp door een muur');
  assert(!P.clues.some((l, p) => l.some(c => c.t === 'same' && (p === k || c.q === k || c.q === V))), wat + ': aanwijzing verklapt de dader');
  const at = Array(P.n).fill(-1); for (let i = 0; i < P.n; i++) { const h = D.nextHint(P, at); assert(h && h.c === P.sol[h.p] && h.why.length && h.start.includes(h.c), wat + ': hint'); h.why.forEach(w => assert(w && !/undefined|NaN|null/.test(w), wat + ': ' + w)); at[h.p] = h.c; }
  for (let p = 0; p < P.n; p++) assert(!/undefined|NaN/.test(D.clueText(P, p)));
  const w = P.sol.slice(); [w[0], w[1]] = [w[1], w[0]]; assert.equal(D.nextHint(P, w).wrong, 0);
}
let slow = 0; const seen = new Set();
CASES.forEach((l, sc) => l.forEach((_, no) => { const t = performance.now(), P = D.caseOf(CASES, sc, no); slow = Math.max(slow, performance.now() - t); whole(P, `zaak ${sc}-${no}`); assert.equal(P.lv, D.CASE_LV[no]); seen.add(JSON.stringify(P.sol) + P.rooms); }));
assert.equal(seen.size, 80); console.log(`80 vaste zaken goed, langste maaktijd ${slow.toFixed(0)} ms`);
let n = 0, max = 0; for (let lv = 0; lv < 4; lv++) for (let s = 0; s < (lv < 3 ? 60 : 25); s++) { const t = performance.now(), P = D.generate(lv, s * 7919 + 13); max = Math.max(max, performance.now() - t); whole(P, `los ${lv}-${s}`); n++; }
console.log(`${n} losse zaken goed, langste maaktijd ${max.toFixed(0)} ms`);
for (let d = 1; d <= 28; d++) { const z = D.dailySeed(`2027-02-${String(d).padStart(2, '0')}`); whole(D.generate(1 + z % 2, z), 'dag ' + d); }
D.SCENES.forEach(s => { assert.equal(s.cases.length, 10); assert.equal(s.rooms.length, 8); s.rooms.forEach(r => r.o.forEach(o => assert(D.OBJ[o], o))); }); console.log('ALLES GOED');
