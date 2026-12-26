/* ---------- cijferpuzzels: puzzels maken, oplossen en uitleggen (geen scherm; draait ook in Node, zie load.mjs) ----------
   Vier soorten, één opzet. Een rij of kolom heet hier een lijn: k < n is rij k, anders kolom k - n. Elk vakje heeft een verzameling
   mogelijke waarden (bit v = waarde v): si 1-9 · wo 1-n · gw 1 = houden, 0 = weg · vk 1 = gekleurd, 0 = leeg.
   Per soort loopt een kleine automaat over een lijn (begin, stap, klaar); filter() bewaart alleen waarden die in een goede lijn passen.
   Een puzzel is pas goed als dat alleen al alles oplost: dan is er één oplossing en hoeft niemand te gokken. */
const CijferCore = (() => {
  const rngOf = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const shuffle = (l, r) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const range = n => [...Array(n).keys()], sum = l => l.reduce((a, b) => a + b, 0), one = m => m !== 0 && (m & (m - 1)) === 0, valOf = m => 31 - Math.clz32(m), high = m => m ? 31 - Math.clz32(m) : 0;
  const cellsOf = (n, k) => range(n).map(i => k < n ? k * n + i : i * n + k - n), linesOf = (n, c) => [Math.floor(c / n), n + c % n];
  const runs = l => { const o = []; let k = 0; for (const v of l) { if (v) k++; else if (k) { o.push(k); k = 0; } } if (k) o.push(k); return o; };
  const seen = l => { let m = 0, k = 0; for (const v of l) if (v > m) { m = v; k++; } return k; };
  /* P: { t: soort, n, clue: per lijn (si/gw totaal, vk rijtje aantallen, wo [van voren, van achteren], 0 = niet gegeven), num: cijfers (gw), given: { vakje: waarde }, sol } */
  const all = P => P.t === 'si' ? 1022 : P.t === 'wo' ? (2 << P.n) - 2 : 3;
  function auto(P, k) {
    const c = P.clue[k], n = P.n;
    if (P.t === 'si') return { s: 0, step: (m, i, v) => m >> v & 1 ? -1 : m | 1 << v, ok: m => { let t = 0; for (let v = 1; v < 10; v++) if (m >> v & 1) t += v; return t === c; } };
    if (P.t === 'gw') { const a = cellsOf(n, k).map(x => P.num[x]); return { s: 0, step: (t, i, v) => { t += v ? a[i] : 0; return t > c ? -1 : t; }, ok: t => t === c }; }
    if (P.t === 'wo') return { s: 0, step: (s, i, v) => {         // toestand: gebruikte hoogtes + 256 × gezien van voren + 4096 × gezien van achteren
      const m = s & 255; if (m >> v & 1) return -1; const rest = all(P) & ~(m | 1 << v); return s + (1 << v) + (v > high(m) ? 256 : 0) + (v > high(rest) ? 4096 : 0); },
      ok: s => (!c[0] || (s >> 8 & 15) === c[0]) && (!c[1] || s >> 12 === c[1]) };
    const pat = [0]; c.forEach((r, i) => { if (i) pat.push(0); for (let j = 0; j < r; j++) pat.push(1); }); pat.push(0); const L = pat.length - 1;   // vk: 0* 111 0+ 1 0*
    return { s: 0, step: (s, i, v) => v ? (pat[s + 1] === 1 ? s + 1 : -1) : pat[s] === 0 ? s : pat[s + 1] === 0 ? s + 1 : -1, ok: s => c.length ? s >= L - 1 : s === 0 };
  }
  function filter(P, k, dom) {                                      // nieuwe mogelijkheden voor de vakjes van lijn k, of null als niets past
    const A = auto(P, k), cs = cellsOf(P.n, k), n = P.n, F = [new Set([A.s])];
    for (let i = 0; i < n; i++) { const t = new Set(); for (const s of F[i]) for (let m = dom[cs[i]]; m; m &= m - 1) { const x = A.step(s, i, valOf(m & -m)); if (x >= 0) t.add(x); } F.push(t); }
    let good = new Set([...F[n]].filter(A.ok)); if (!good.size) return null; const out = new Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) { const g = new Set(); for (const s of F[i]) for (let m = dom[cs[i]]; m; m &= m - 1) { const v = valOf(m & -m); if (good.has(A.step(s, i, v))) { g.add(s); out[i] |= 1 << v; } } good = g; }
    return out;
  }
  const domOf = (P, vals) => range(P.n * P.n).map(c => P.given && P.given[c] !== undefined ? 1 << P.given[c] : vals && vals[c] >= 0 ? 1 << vals[c] : all(P));
  function solve(P, vals) {
    const n = P.n, dom = domOf(P, vals), q = range(2 * n), inq = new Array(2 * n).fill(true);
    while (q.length) { const k = q.shift(); inq[k] = false; const f = filter(P, k, dom); if (!f) return null; cellsOf(n, k).forEach((c, i) => { if (f[i] !== dom[c]) { dom[c] = f[i]; const o = linesOf(n, c)[k < n ? 1 : 0]; if (!inq[o]) { inq[o] = true; q.push(o); } } }); }
    return dom;
  }
  const solved = P => { const d = solve(P); return !!d && d.every(one); };
  const clueOf = P => range(2 * P.n).map(k => { const l = cellsOf(P.n, k).map(c => P.sol[c]); return P.t === 'si' ? sum(l) : P.t === 'gw' ? sum(cellsOf(P.n, k).map(c => P.sol[c] ? P.num[c] : 0)) : P.t === 'vk' ? runs(l) : [seen(l), seen([...l].reverse())]; });

  function latin(n, top, r) {                                       // raster zonder dubbele waarden in een rij of kolom
    const g = new Array(n * n).fill(0), go = c => { if (c === n * n) return true; for (const v of shuffle(range(top).map(i => i + 1), r)) { let ok = true; for (let i = c % n; i < c; i += n) if (g[i] === v) ok = false; for (let i = c - c % n; i < c; i++) if (g[i] === v) ok = false; if (ok) { g[c] = v; if (go(c + 1)) return true; } } g[c] = 0; return false; };
    go(0); return g;
  }
  const MAKE = {
    si(L, r) {
      const n = L.n, P = { t: 'si', n, sol: latin(n, 9, r), given: {} }; P.clue = clueOf(P); P.sol.forEach((v, c) => { P.given[c] = v; });
      const gone = []; for (const c of shuffle(range(n * n), r)) { delete P.given[c]; if (solved(P)) gone.push(c); else P.given[c] = P.sol[c]; }
      gone.slice(0, L.extra).forEach(c => { P.given[c] = P.sol[c]; }); return P;
    },
    gw(L, r) {
      const n = L.n; for (let t = 0; t < 60; t++) {
        const P = { t: 'gw', n, num: range(n * n).map(() => 1 + Math.floor(r() * 9)), sol: range(n * n).map(() => r() < L.keep ? 1 : 0) };
        if (range(2 * n).some(k => { const s = sum(cellsOf(n, k).map(c => P.sol[c])); return s < 1 || s === n; })) continue;
        for (let i = 0; i < 60; i++) { P.clue = clueOf(P); const d = solve(P), open = range(n * n).filter(c => !one(d[c])); if (!open.length) return P; shuffle(open, r).slice(0, Math.max(1, open.length >> 2)).forEach(c => { P.num[c] = 1 + Math.floor(r() * 9); }); }
      } return null;
    },
    wo(L, r) {
      const n = L.n; for (let t = 0; t < 80; t++) {
        const P = { t: 'wo', n, sol: latin(n, n, r), given: {} }; P.clue = clueOf(P); if (!solved(P)) continue;
        let left = 4 * n; for (const x of shuffle(range(4 * n), r)) { if (left <= L.clues) break; const k = x >> 1, e = x & 1, v = P.clue[k][e]; P.clue[k][e] = 0; if (solved(P)) left--; else P.clue[k][e] = v; } return P;
      } return null;
    },
    vk(L, r) {                                                      // losse puzzel: een gespiegeld patroon
      const n = L.n; for (let t = 0; t < 400; t++) {
        const h = Math.ceil(n / 2), a = range(n * n).map(() => 0); for (let y = 0; y < n; y++) for (let x = 0; x < h; x++) a[y * n + x] = r() < .56 ? 1 : 0;
        const at = (y, x) => y < 0 || y >= n || x < 0 ? 0 : a[y * n + (x < h ? x : n - 1 - x)], b = [];
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x < h ? x : n - 1 - x, s = at(y - 1, X) + at(y + 1, X) + at(y, X - 1) + at(y, X + 1); b.push(n < 6 ? at(y, X) : s >= 3 ? 1 : s <= 1 ? 0 : at(y, X)); }
        const P = { t: 'vk', n, sol: b }, tot = sum(b); if (tot < n * n * .4 || tot > n * n * .75) continue; P.clue = clueOf(P); if (P.clue.every(c => c.length) && solved(P)) return P;
      } return null;
    },
  };
  function generate(t, L, seed) { for (let i = 0; i < 20; i++) { const P = MAKE[t](L, rngOf(seed + i * 7919)); if (P) { P.seed = seed; return P; } } return null; }
  function picture(p) { const n = p.r.length, P = { t: 'vk', n, sol: p.r.join('').split('').map(c => c === '.' ? 0 : 1), pic: p.r.join(''), name: p.n }; P.clue = clueOf(P); return P; }

  /* hint: { wrong: vakje } of { k: lijn, cells: [[vakje, waarde]], deep: ook andere lijnen nodig } */
  function nextHint(P, vals) {
    const n = P.n, bin = P.t === 'gw' || P.t === 'vk', bad = vals.findIndex((v, c) => v >= 0 && v !== P.sol[c]); if (bad >= 0) return { wrong: bad };
    let dom = domOf(P, vals); const open = dom.map(m => !one(m)); if (!open.some(Boolean)) return null;
    for (let round = 0; round < 60; round++) {
      let best = null; const next = dom.slice();
      for (let k = 0; k < 2 * n; k++) {
        const f = filter(P, k, dom); if (!f) return null; const cs = cellsOf(n, k), hit = cs.map((c, i) => [c, i]).filter(([c, i]) => open[c] && one(f[i])).map(([c, i]) => [c, valOf(f[i])]);
        const free = cs.filter(c => open[c]).length; if (hit.length && (!best || free < best.free)) best = { k, free, deep: round > 0, cells: bin ? hit : hit.slice(0, 1) };
        cs.forEach((c, i) => { next[c] &= f[i]; });
      }
      if (best) return best; dom = next;
    } return null;
  }
  function verify(P) {                                              // fouten in een puzzel (ook voor bewaarde spellen)
    try {
      const n = P.n; if (!MAKE[P.t] || !(n >= 3 && n <= 12) || P.sol.length !== n * n || P.sol.some(v => !(all(P) >> v & 1))) return ['vorm'];
      if (P.t === 'gw' && (P.num.length !== n * n || P.num.some(v => !(v >= 1 && v <= 9)))) return ['cijfers'];
      const c = clueOf(P); for (let k = 0; k < 2 * n; k++) if (P.t === 'wo' ? P.clue[k].some((v, e) => v && v !== c[k][e]) : JSON.stringify(P.clue[k]) !== JSON.stringify(c[k])) return ['rand ' + k];
      for (const x in P.given || {}) if (P.given[x] !== P.sol[x]) return ['gegeven ' + x]; const d = solve(P); return d && d.every((m, c) => m === 1 << P.sol[c]) ? [] : ['niet zonder gokken op te lossen'];
    } catch (e) { return [e.message]; }
  }
  return { generate, picture, nextHint, verify, solve, cellsOf, linesOf, runs, seen, range, sum, rngOf };
})();
