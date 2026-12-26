// Cijferpuzzels: de puzzels zonder scherm.   node games/cijfer/cijfer.test.mjs [si|gw|wo|vk]
// Alle 60 vaste puzzels per spel en losse puzzels worden nageteld door een tweede, domme zoeker: er moet precies één oplossing zijn.
import assert from 'node:assert/strict';
import { CijferCore as C, CIJFER, PICS } from './load.mjs';
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };   // zoals in kit.js
function count(P) {                                                 // alle goede rijen opsommen, dan rij voor rij stapelen en de kolommen nakijken
  const n = P.n, bin = P.t === 'gw' || P.t === 'vk', vals = bin ? [0, 1] : C.range(P.t === 'si' ? 9 : n).map(i => i + 1); let found = 0;
  const fits = (k, l) => {                                          // kan het begin l van lijn k nog goed worden?
    const cs = C.cellsOf(n, k), m = n - l.length, q = P.clue[k];
    if (P.t === 'gw') { const s = C.sum(l.map((x, i) => x * P.num[cs[i]])); return s <= q && s + C.sum(cs.slice(l.length).map(c => P.num[c])) >= q; }
    if (P.t === 'vk') { const r = C.runs(l); if (!m) return r.join() === q.join(); const open = l[l.length - 1] === 1; return r.length <= q.length && r.every((x, i) => i === r.length - 1 && open ? x <= q[i] : x === q[i]); }
    if (new Set(l).size !== l.length) return false;
    if (P.t === 'si') { const later = cs.slice(l.length).map(c => P.given[c]).filter(Boolean), free = m - later.length, s = q - C.sum(l) - C.sum(later), rest = vals.filter(x => !l.includes(x) && !later.includes(x)); return !later.some(x => l.includes(x)) && s >= C.sum(rest.slice(0, free)) && s <= C.sum(free ? rest.slice(-free) : []); }
    return (!q[0] || (m ? C.seen(l) <= q[0] : C.seen(l) === q[0])) && (!q[1] || !!m || C.seen([...l].reverse()) === q[1]);
  };
  const list = C.range(2 * n).map(k => { const o = [], go = l => { if (l.length === n) { o.push(l); return; } const c = C.cellsOf(n, k)[l.length]; for (const w of P.given && P.given[c] !== undefined ? [P.given[c]] : vals) { const m = [...l, w]; if (fits(k, m)) go(m); } }; go([]); return o; }), rows = list.slice(0, n);
  const cols = C.range(n).map(() => []), begin = list.slice(n).map(o => new Set(o.flatMap(l => l.map((_, i) => l.slice(0, i + 1).join(''))))), fine = (x, l) => begin[x].has(l.join(''));
  (function go(y) { if (found > 1) return; if (y === n) { found++; assert.deepEqual(C.range(n * n).map(c => cols[c % n][Math.floor(c / n)]), P.sol); return; }
    for (const r of rows[y]) { let x = 0; for (; x < n; x++) { cols[x].push(r[x]); if (!fine(x, cols[x])) { x++; break; } } if (x === n && fine(n - 1, cols[n - 1])) go(y + 1); for (let i = 0; i < x; i++) cols[i].pop(); } })(0);
  return found;
}
function whole(P, wat) {
  assert(P, wat + ': geen puzzel'); assert.deepEqual(C.verify(P), [], wat); assert.equal(count(P), 1, wat + ': precies één oplossing');
  const v = P.sol.map((x, c) => P.given && P.given[c] !== undefined ? x : -1);                      // met alleen hints tot het einde
  for (let i = 0; i <= P.n * P.n; i++) { const h = C.nextHint(P, v); if (!h) break; assert(h.wrong === undefined && h.cells.length, wat); for (const [c, x] of h.cells) { assert.equal(v[c], -1); assert.equal(x, P.sol[c], wat + ': hint klopt'); v[c] = x; } }
  assert.deepEqual(v, P.sol, wat + ': hints lossen alles op');
}
assert.equal(PICS.length, 60); assert.equal(new Set(PICS.map(p => p.n)).size, 60);
for (const t of process.argv[2] ? [process.argv[2]] : ['si', 'gw', 'wo', 'vk']) {
  const t0 = Date.now(), seen = new Set();
  for (let no = 0; no < 60; no++) { const lv = Math.floor(no / 15), P = t === 'vk' ? C.picture(PICS[no]) : C.generate(t, CIJFER[t][lv], hash(t) + no * 104723); assert.equal(P.n, CIJFER[t][lv].n); whole(P, `${t} puzzel ${no + 1}`); seen.add(JSON.stringify(P.sol) + JSON.stringify(P.clue)); }
  assert.equal(seen.size, 60, t + ': alle vaste puzzels verschillen');
  for (let i = 0; i < 40; i++) whole(C.generate(t, CIJFER[t][i % 4], 900 + i * 31), `${t} los ${i}`);
  const P = C.generate(t, CIJFER[t][1], 5), v = P.sol.map(() => -1), c = P.sol.findIndex((x, c) => !(P.given && P.given[c] !== undefined)); v[c] = t === 'gw' || t === 'vk' ? 1 - P.sol[c] : P.sol[c] % P.n + 1; assert.equal(C.nextHint(P, v).wrong, c);
  P.sol[c] = v[c]; assert(C.verify(P).length, t + ': kapotte puzzel wordt afgekeurd'); console.log(`PASS ${t}: 60 vaste en 40 losse puzzels, één oplossing, zonder gokken (${Date.now() - t0} ms)`);
}
