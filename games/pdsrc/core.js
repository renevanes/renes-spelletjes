  /* ================= de puzzel: maken, oplossen, uitleggen (zonder scherm; draait ook in Node) =================
     P = { v, n, sc, no, lv, seed, rooms:[vakje -> ruimte], rn:[ruimte -> nummer in SCENES[sc].rooms], objs:[{t,c}], who:[nummer in CAST], sol:[persoon -> vakje], clues:[persoon -> onderdelen] }
     Persoon n-1 is het slachtoffer. In elke rij en elke kolom is precies één persoon. De dader is de enige die bij het slachtoffer in de ruimte is.
     Een puzzel wordt pas goedgekeurd als solve() hem met alleen logische stappen oplost. Daarmee is er altijd precies één oplossing en is gokken nooit nodig. */
  const CORE_V = 1, LETTERS = 'ABCDEFGH';
  const LEVELS = [
    { id: 'mk', name: 'Makkelijk', desc: '5 of 6 personen', n: [5, 6], tech: 2, min: 0, max: 9 },
    { id: 'nm', name: 'Normaal', desc: '6 of 7 personen', n: [6, 7], tech: 2, min: 5, max: 16 },
    { id: 'ml', name: 'Moeilijk', desc: '8 personen', n: [8, 8], tech: 3, min: 11, max: 40 },
    { id: 'ex', name: 'Expert', desc: '9 personen', n: [9, 9], tech: 3, min: 18, max: 99, hall: 1 },
  ];
  const CASE_LV = [0, 0, 1, 1, 1, 2, 2, 2, 3, 3], CASE_N = [5, 6, 6, 7, 7, 8, 8, 8, 9, 9], ROOMS_N = { 5: 4, 6: 5, 7: 5, 8: 7, 9: 8 };
  function rng(seed) { let a = seed >>> 0; const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.int = k => Math.floor(f() * k); f.pick = l => l[f.int(l.length)]; f.mix = l => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = f.int(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; }; return f; }
  const hashStr = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const nb4 = (n, c) => { const r = Math.floor(c / n), k = c % n, o = []; if (r) o.push(c - n); if (r < n - 1) o.push(c + n); if (k) o.push(c - 1); if (k < n - 1) o.push(c + 1); return o; };

  /* ---------- plattegrond ---------- */
  function connected(n, rooms, r) {
    const cells = []; for (let c = 0; c < n * n; c++) if (rooms[c] === r) cells.push(c);
    if (!cells.length) return false; const seen = new Set([cells[0]]), q = [cells[0]];
    while (q.length) for (const d of nb4(n, q.pop())) if (rooms[d] === r && !seen.has(d)) { seen.add(d); q.push(d); }
    return seen.size === cells.length;
  }
  function floorplan(R, n, k) {
    let rects = [[0, 0, n, n]];                                     // rij, kolom, hoogte, breedte
    while (rects.length < k) {
      rects.sort((a, b) => b[2] * b[3] - a[2] * a[3]);
      const i = R() < .75 ? 0 : Math.min(1, rects.length - 1), [r, c, h, w] = rects[i], ver = w > h ? true : h > w ? false : R() < .5, len = ver ? w : h;
      if (len < 4) { if (rects.every(q => Math.max(q[2], q[3]) < 4)) return null; rects.push(rects.shift()); const j = rects.findIndex(q => Math.max(q[2], q[3]) >= 4); rects.unshift(rects.splice(j, 1)[0]); if (Math.max(rects[0][2], rects[0][3]) < 4) return null; const [r2, c2, h2, w2] = rects.shift(), v2 = w2 >= h2, s2 = 2 + R.int((v2 ? w2 : h2) - 3); rects.push(v2 ? [r2, c2, h2, s2] : [r2, c2, s2, w2], v2 ? [r2, c2 + s2, h2, w2 - s2] : [r2 + s2, c2, h2 - s2, w2]); continue; }
      const s = 2 + R.int(len - 3); rects.splice(i, 1);
      rects.push(ver ? [r, c, h, s] : [r, c, s, w], ver ? [r, c + s, h, w - s] : [r + s, c, h - s, w]);
    }
    const rooms = new Array(n * n).fill(0); rects.forEach(([r, c, h, w], i) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) rooms[(r + y) * n + c + x] = i; });
    // een paar nissen: een hoekje van een ruimte gaat naar de buurruimte
    const size = i => rooms.filter(x => x === i).length;
    for (let t = 0, done = 0; t < 40 && done < 1 + n / 3; t++) {
      const c = R.int(n * n), a = rooms[c], b = R.pick(nb4(n, c).map(d => rooms[d]).filter(x => x !== a).concat([-1])); if (b < 0) continue;
      const row = Math.floor(c / n), col = c % n, w = 1 + R.int(2), h = w === 1 ? 2 : 1 + R.int(2), cells = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (row + y < n && col + x < n && rooms[(row + y) * n + col + x] === a) cells.push((row + y) * n + col + x);
      if (cells.length < 2 || size(a) - cells.length < 5) continue;
      const old = rooms.slice(); cells.forEach(x => { rooms[x] = b; });
      const thin = [a, b].some(i => { for (let x = 0; x < n * n; x++) if (rooms[x] === i && nb4(n, x).filter(d => rooms[d] === i).length < 2) return true; return false; });
      if (!connected(n, rooms, a) || !connected(n, rooms, b) || thin) { for (let x = 0; x < n * n; x++) rooms[x] = old[x]; } else done++;
    }
    return rooms;
  }

  /* ---------- aanwijzingen ----------
     over één persoon:   room r · either r r2 · on t · by t · has t (ruimte met t) · row/col i · rim · alone
     over twee personen: same q · dy q d / dx q d (precies d rijen of kolommen verschil) · up/down/left/right q */
  const REL = { same: 1, dy: 1, dx: 1, up: 1, down: 1, left: 1, right: 1 };
  function ctx(P) {
    const n = P.n, N = n * n, on = new Array(N).fill(null), block = new Uint8Array(N), by = Array.from({ length: N }, () => new Set()), has = P.rn.map(() => new Set());
    for (const o of P.objs) for (const c of o.c) { if (OBJ[o.t].on) on[c] = o.t; else block[c] = 1; has[P.rooms[c]].add(o.t); for (const d of nb4(n, c)) if (P.rooms[d] === P.rooms[c] && !o.c.includes(d)) by[d].add(o.t); }
    return { n, N, on, block, by, has, rooms: P.rooms, nr: P.rn.length, row: c => Math.floor(c / n), col: c => c % n };
  }
  function unary(X, k, c) {
    const r = X.rooms[c];
    switch (k.t) {
      case 'room': return r === k.r; case 'either': return r === k.r || r === k.r2; case 'on': return X.on[c] === k.o; case 'by': return X.by[c].has(k.o); case 'has': return X.has[r].has(k.o);
      case 'row': return X.row(c) === k.i; case 'col': return X.col(c) === k.i; case 'rim': return X.row(c) === 0 || X.col(c) === 0 || X.row(c) === X.n - 1 || X.col(c) === X.n - 1;
    } return true;
  }
  function pair(X, k, c, d) {                                       // c: de persoon van de aanwijzing, d: de ander
    switch (k.t) {
      case 'same': return X.rooms[c] === X.rooms[d]; case 'dy': return X.row(d) - X.row(c) === k.d; case 'dx': return X.col(d) - X.col(c) === k.d;
      case 'up': return X.row(c) < X.row(d); case 'down': return X.row(c) > X.row(d); case 'left': return X.col(c) < X.col(d); case 'right': return X.col(c) > X.col(d);
    } return true;
  }
  // klopt een hele opstelling (persoon -> vakje)? geeft de personen terug bij wie iets niet klopt
  function wrongOnes(P, at, X = ctx(P)) {
    const bad = new Set(), n = P.n;
    for (let p = 0; p < n; p++) {
      const c = at[p]; if (c == null || c < 0) { bad.add(p); continue; } if (X.block[c]) bad.add(p);
      for (let q = 0; q < p; q++) if (at[q] >= 0 && (X.row(at[q]) === X.row(c) || X.col(at[q]) === X.col(c))) { bad.add(p); bad.add(q); }
      for (const k of P.clues[p] || []) { if (REL[k.t] ? !(at[k.q] >= 0 && pair(X, k, c, at[k.q])) : k.t === 'alone' ? at.some((d, q) => q !== p && d >= 0 && X.rooms[d] === X.rooms[c]) : !unary(X, k, c)) bad.add(p); }
    }
    const v = at[n - 1]; if (v >= 0 && at.filter((d, q) => q !== n - 1 && d >= 0 && X.rooms[d] === X.rooms[v]).length !== 1) bad.add(n - 1);
    return [...bad].sort((a, b) => a - b);
  }
  const killerOf = P => P.sol.findIndex((c, p) => p !== P.n - 1 && P.rooms[c] === P.rooms[P.sol[P.n - 1]]);

  /* ---------- oplossen zoals een mens ----------
     start: al geplaatste personen. trace: elke stap met { p, cells, why } voor de uitleg bij een hint. */
  function solve(P, { start = [], tech = 3, stopAt = 0, X = ctx(P) } = {}) {
    const { n, N } = X, V = n - 1, all = [...Array(n).keys()], dom = [], at = new Array(n).fill(-1), trace = [], use = { rel: 0, room: 0, line: 0, hall: 0 };
    for (const p of all) { const d = new Uint8Array(N); for (let c = 0; c < N; c++) d[c] = !X.block[c] && (P.clues[p] || []).every(k => REL[k.t] || k.t === 'alone' || unary(X, k, c)) ? 1 : 0; dom.push(d); }
    const cellsOf = p => { const o = []; for (let c = 0; c < N; c++) if (dom[p][c]) o.push(c); return o; };
    const cut = (p, f, why) => { const out = []; for (let c = 0; c < N; c++) if (dom[p][c] && f(c)) { dom[p][c] = 0; out.push(c); } if (out.length) trace.push({ p, cells: out, why }); return out.length > 0; };
    const put = (p, c) => { at[p] = c; for (let d = 0; d < N; d++) if (d !== c) dom[p][d] = 0; dom[p][c] = 1; for (const q of all) if (q !== p && at[q] < 0) cut(q, d => X.row(d) === X.row(c) || X.col(d) === X.col(c), { k: 'line', q: p }); };
    start.forEach((c, p) => { if (c >= 0) { at[p] = -2; } });
    start.forEach((c, p) => { if (c >= 0) put(p, c); });
    let placed = 0, dead = false;
    const aloneP = all.filter(p => (P.clues[p] || []).some(k => k.t === 'alone'));
    const subsets = (l, k) => { const o = []; const go = (i, s) => { if (s.length === k) { o.push(s); return; } for (let j = i; j < l.length; j++) go(j + 1, [...s, l[j]]); }; go(0, []); return o; };
    function step() {
      const cs = all.map(cellsOf); if (cs.some(l => !l.length)) { dead = true; return false; }
      for (const p of all) if (at[p] < 0 && cs[p].length === 1) { trace.push({ p, put: cs[p][0] }); put(p, cs[p][0]); placed++; return true; }
      // iemand die een ander noemt
      for (const p of all) for (const k of P.clues[p] || []) if (REL[k.t]) {
        const q = k.q, a = cs[p], b = cs[q], ok = (c, d) => X.row(c) !== X.row(d) && X.col(c) !== X.col(d) && pair(X, k, c, d);
        if (cut(p, c => !b.some(d => ok(c, d)), { k: 'rel', a: p, q, c: k }) || cut(q, d => !a.some(c => ok(c, d)), { k: 'rel', a: p, q, c: k })) { use.rel++; return true; }
      }
      // wie in welke ruimte kan zijn
      const rs = cs.map(l => new Set(l.map(c => X.rooms[c]))), only = (p, r) => rs[p].size === 1 && rs[p].has(r), hit = () => { use.room++; return true; };
      for (const p of aloneP) for (const r of rs[p]) {
        const q = all.find(q => q !== p && only(q, r)); if (q !== undefined) { if (cut(p, c => X.rooms[c] === r, { k: 'alone', a: p, q, r })) return hit(); }
        if (only(p, r)) for (const o of all) if (o !== p && cut(o, c => X.rooms[c] === r, { k: 'alone', a: p, r })) return hit();
      }
      for (const r of rs[V]) {
        const others = all.filter(q => q !== V), fix = others.filter(q => only(q, r)), can = others.filter(q => rs[q].has(r) && !aloneP.includes(q));
        if ((fix.length > 1 || !can.length) && cut(V, c => X.rooms[c] === r, { k: 'vic', r, m: fix.length > 1 ? 'vol' : 'leeg' })) return hit();
        if (only(V, r)) {
          if (fix.length === 1) for (const o of others) if (o !== fix[0] && cut(o, c => X.rooms[c] === r, { k: 'vic', r, m: 'bezet', q: fix[0] })) return hit();
          if (can.length === 1 && cut(can[0], c => X.rooms[c] !== r, { k: 'vic', r, m: 'enige' })) return hit();
        }
      }
      // een rij of kolom waar nog maar één persoon kan
      for (const [ax, nm] of [[X.row, 'rij'], [X.col, 'kolom']]) {
        const ln = cs.map(l => new Set(l.map(ax)));
        for (let i = 0; i < n; i++) { const can = all.filter(p => ln[p].has(i)); if (!can.length) { dead = true; return false; } if (can.length === 1 && cut(can[0], c => ax(c) !== i, { k: 'last', nm, i })) { use.line++; return true; } }
        for (const p of all) if (at[p] < 0 && ln[p].size === 1) { const i = [...ln[p]][0]; for (const o of all) if (o !== p && cut(o, c => ax(c) === i, { k: 'claim', nm, i, q: p })) { use.line++; return true; } }
      }
      if (tech < 3) return false;
      const free = all.filter(p => at[p] < 0);
      for (const k of [2, 3]) for (const [ax, nm] of [[X.row, 'rijen'], [X.col, 'kolommen']]) {
        const ln = cs.map(l => new Set(l.map(ax)));
        for (const s of subsets(free.filter(p => ln[p].size <= k), k)) { const u = new Set(s.flatMap(p => [...ln[p]])); if (u.size < k) { dead = true; return false; } if (u.size === k) for (const o of free) if (!s.includes(o) && cut(o, c => u.has(ax(c)), { k: 'hall', nm, s, i: [...u].sort((a, b) => a - b) })) { use.hall++; return true; } }
      }
      return false;
    }
    let g = 0; while (!(stopAt && placed >= stopAt) && at.some(c => c < 0) && g++ < 2000 && step()) { /* volgende stap */ }
    const ok = !dead && at.every(c => c >= 0) && !wrongOnes(P, at, X).length;
    return { ok, at, dom, trace, use, dead, score: use.rel + use.room + use.line + use.hall * 2 };
  }

  /* ---------- een puzzel maken ---------- */
  function scene(R, n, sc, sceneRooms) {
    const rooms = floorplan(R, n, ROOMS_N[n]); if (!rooms) return null;
    const nr = ROOMS_N[n], cellsIn = r => { const o = []; for (let c = 0; c < n * n; c++) if (rooms[c] === r) o.push(c); return o; };
    // wie waar staat: overal één per rij en kolom, en één ruimte met precies twee personen
    let sol = null;
    for (let t = 0; t < 30 && !sol; t++) {
      const perm = R.mix([...Array(n).keys()]), cells = perm.map((c, r) => r * n + c), cnt = new Array(nr).fill(0); cells.forEach(c => cnt[rooms[c]]++);
      const two = cnt.map((k, i) => k === 2 ? i : -1).filter(i => i >= 0); if (!two.length || cnt.filter(k => k).length < nr - 2) continue;
      const m = R.pick(two), duo = R.mix(cells.filter(c => rooms[c] === m)), rest = R.mix(cells.filter(c => rooms[c] !== m).concat([duo[0]])); sol = [...rest, duo[1]];
    }
    if (!sol) return null;
    const rn = R.mix(sceneRooms.map((_, i) => i)).slice(0, nr), objs = [], used = new Set(), S = new Set(sol);
    for (let r = 0; r < nr; r++) {
      const cells = cellsIn(r), pool = [...new Set(sceneRooms[rn[r]].o)], want = Math.max(2, Math.round(cells.length * .36)); let k = 0, seats = 0; const cnt = {};
      for (let t = 0; t < 60 && k < want; t++) {
        const o = R.pick(pool), d = OBJ[o], w = d.w || 1; if ((cnt[o] || 0) >= (w > 1 || cells.length < 9 && pool.length > 4 ? 1 : 2) || (d.on && seats > 1)) continue;
        let c = R.pick(cells); if (d.on && w === 1 && R() < .55) { const h = cells.filter(x => S.has(x)); if (h.length) c = R.pick(h); }
        const cs = w === 2 ? [c, c + 1] : [c]; if (w === 2 && (c % n === n - 1 || rooms[c + 1] !== r)) continue;
        if (cs.some(x => used.has(x) || (!d.on && S.has(x)))) continue;
        cs.forEach(x => used.add(x)); objs.push({ t: o, c: cs }); cnt[o] = (cnt[o] || 0) + 1; k += w; if (d.on) seats++;
      }
    }
    return { rooms, rn, objs, sol };
  }
  function factsOf(P, X, p) {                                       // alles wat waar is over persoon p en gezegd mag worden
    const c = P.sol[p], r = X.rooms[c], n = P.n, V = n - 1, K = killerOf(P), o = [], add = (t, w, x = {}) => o.push(Object.assign({ t }, x, { w }));
    add('room', 3, { r }); if (X.on[c]) add('on', 9, { o: X.on[c] }); for (const t of X.by[c]) add('by', 8, { o: t });
    for (const t of X.has[r]) if (P.rn.filter((_, i) => X.has[i].has(t)).length > 1) add('has', 1.5, { o: t });
    if (X.row(c) === 0 || X.row(c) === n - 1) add('row', 2.5, { i: X.row(c) }); if (X.col(c) === 0 || X.col(c) === n - 1) add('col', 2.5, { i: X.col(c) });
    if (X.row(c) === 0 || X.col(c) === 0 || X.row(c) === n - 1 || X.col(c) === n - 1) add('rim', 1);
    P.rn.forEach((_, i) => { if (i !== r) add('either', 1.6 / P.rn.length * 2, { r: Math.min(r, i), r2: Math.max(r, i) }); });
    if (!P.sol.some((d, q) => q !== p && X.rooms[d] === r)) add('alone', 6);
    for (let q = 0; q < n; q++) if (q !== p) {
      const d = P.sol[q], y = X.row(d) - X.row(c), x = X.col(d) - X.col(c);
      if (X.rooms[d] === r && q !== V && p !== K && q !== K) add('same', 7, { q });
      add('dy', Math.abs(y) < 3 ? 1.5 : .6, { q, d: y }); add('dx', Math.abs(x) < 3 ? 1.5 : .6, { q, d: x }); add(y > 0 ? 'up' : 'down', .5, { q }); add(x > 0 ? 'left' : 'right', .5, { q });
    }
    return o;
  }
  const STRONG = { mk: 1.7, nm: 1.1, ml: .8, ex: .65 };
  function generate(lv, seed, { n = 0, sc = -1, no = -1, tries = 400 } = {}) {
    const L = LEVELS[lv], R = rng(seed); if (sc < 0) sc = R.int(SCENES.length); if (!n) n = R.pick(L.n);
    for (let t = 0; t < tries; t++) {
      const S = scene(R, n, sc, SCENES[sc].rooms); if (!S) continue;
      const P = { v: CORE_V, n, sc, no, lv, seed, rooms: S.rooms, rn: S.rn, objs: S.objs, who: [], sol: S.sol, clues: [] };
      const X = ctx(P), F = []; for (let p = 0; p < n - 1; p++) F.push(factsOf(P, X, p));
      const usedT = {}, pickFact = (p, have) => {
        const l = F[p].filter(f => !have.some(h => h.t === f.t || (h.t === 'room' && ['either', 'has', 'same'].includes(f.t)) || (f.t === 'room' && ['either', 'has', 'same'].includes(h.t)) || (['on', 'by'].includes(h.t) && f.t === 'has') || (f.t === 'rim' && ['row', 'col'].includes(h.t)) || (h.t === 'rim' && ['row', 'col'].includes(f.t)) || (REL[h.t] && REL[f.t] && h.q === f.q && (h.t + f.t).match(/dyup|updy|dydown|downdy|dxleft|leftdx|dxright|rightdx/)))
          && !(REL[f.t] && (P.clues[f.q] || []).some(k => REL[k.t] && k.q === p)));
        let s = 0; const ws = l.map(f => { let w = f.w * (REL[f.t] ? 1 / STRONG[L.id] * (lv ? 1 : .4) : STRONG[L.id]); w /= 1 + (usedT[f.t + (f.o || '')] || 0) * .8 + (usedT[f.t] || 0) * .25; s += w; return w; });
        let x = R() * s; for (let i = 0; i < l.length; i++) { x -= ws[i]; if (x <= 0) { const f = l[i]; usedT[f.t] = (usedT[f.t] || 0) + 1; usedT[f.t + (f.o || '')] = (usedT[f.t + (f.o || '')] || 0) + 1; const g = Object.assign({}, f); delete g.w; return g; } } return null;
      };
      for (let p = 0; p < n - 1; p++) P.clues[p] = [pickFact(p, [])];
      P.clues[n - 1] = [];
      let s = solve(P, { tech: L.tech, X });
      for (let g = 0; g < 26 && !s.ok; g++) {                       // nog niet op te lossen: iemand die vastzit vertelt meer
        const open = [...Array(n - 1).keys()].filter(p => s.at[p] < 0), l = open.filter(p => P.clues[p].length < 2), p = R.pick(l.length ? l : open.length ? open : [R.int(n - 1)]);
        if (P.clues[p].length < 2) { const f = pickFact(p, P.clues[p]); if (f) P.clues[p].push(f); } else { P.clues[p] = [pickFact(p, [])]; const f = pickFact(p, P.clues[p]); if (f) P.clues[p].push(f); }
        s = solve(P, { tech: L.tech, X });
      }
      if (!s.ok) continue;
      for (const p of R.mix([...Array(n - 1).keys()])) if (P.clues[p].length > 1) for (const i of R.mix([0, 1])) {   // niet meer vertellen dan nodig
        const old = P.clues[p]; P.clues[p] = [old[1 - i]]; const q = solve(P, { tech: L.tech, X }); if (q.ok) { s = q; break; } P.clues[p] = old;
      }
      if (s.score < L.min || s.score > L.max || (L.hall && !s.use.hall)) continue;
      const two = P.clues.filter(k => k.length > 1).length; if (two > Math.ceil(n * .6)) continue;
      const ORD = { room: 0, either: 0, has: 1, on: 1, by: 2 }; P.clues.forEach(k => k.sort((a, b) => (ORD[a.t] ?? 5) - (ORD[b.t] ?? 5)));
      for (let p = 0; p < n - 1; p++) P.who.push(R.int(CAST[LETTERS[p]].length)); P.who.push(R.int(CAST.V.length));
      P.score = s.score; P.tries = t; return P;
    }
    return null;
  }
  // is dit een hele, eerlijke puzzel? (voor bewaarde spellen en tests)
  function verify(P) {
    try {
      const n = P.n, N = n * n, bad = [];
      if (!(n >= 5 && n <= 9) || P.rooms.length !== N || P.sol.length !== n || P.who.length !== n || P.clues.length !== n || !SCENES[P.sc] || !LEVELS[P.lv]) return ['vorm'];
      if (!P.objs.every(o => OBJ[o.t]) || !P.rn.every(r => SCENES[P.sc].rooms[r]) || !P.who.every((w, p) => castOf(P, p))) bad.push('namen');
      if (wrongOnes(P, P.sol).length) bad.push('oplossing'); if (!solve(P).ok) bad.push('niet logisch op te lossen'); return bad;
    } catch (e) { return ['kapot']; }
  }
  const letterOf = (P, p) => p === P.n - 1 ? 'V' : LETTERS[p], castOf = (P, p) => CAST[letterOf(P, p)][P.who[p]], nameOf = (P, p) => castOf(P, p).n, roomOf = (P, r) => SCENES[P.sc].rooms[P.rn[r]];

  /* ---------- tekst ---------- */
  const LINE = { 0: ['de bovenste rij', 'de linkerkolom'], 1: ['de onderste rij', 'de rechterkolom'] };
  function partText(P, k) {
    const q = k.q !== undefined ? nameOf(P, k.q) : '', a = Math.abs(k.d || 0), many = (s, m) => a === 1 ? `precies één ${s}` : `precies ${a} ${m}`;
    switch (k.t) {
      case 'room': return 'was ' + roomOf(P, k.r).l; case 'either': return `was ${roomOf(P, k.r).l} of ${roomOf(P, k.r2).l}`; case 'on': return OBJ[k.o].on; case 'by': return 'was direct naast, boven of onder ' + OBJ[k.o].a; case 'has': return `was in een ruimte met ${OBJ[k.o].a}`;
      case 'row': return 'was in ' + LINE[k.i ? 1 : 0][0]; case 'col': return 'was in ' + LINE[k.i ? 1 : 0][1]; case 'rim': return 'was aan de rand van de plattegrond'; case 'alone': return 'was helemaal alleen in een ruimte'; case 'same': return `was in dezelfde ruimte als ${q}`;
      case 'dy': return `was ${many('rij', 'rijen')} ${k.d > 0 ? 'boven' : 'onder'} ${q}`; case 'dx': return `was ${many('kolom', 'kolommen')} ${k.d > 0 ? 'links' : 'rechts'} van ${q}`;
      case 'up': return `was één of meer rijen boven ${q}`; case 'down': return `was één of meer rijen onder ${q}`; case 'left': return `was één of meer kolommen links van ${q}`; case 'right': return `was één of meer kolommen rechts van ${q}`;
    } return '';
  }
  function clueText(P, p) {
    if (p === P.n - 1) return 'was alleen met de dader in een ruimte';
    const t = P.clues[p].map(k => partText(P, k)); if (t.length < 2) return t[0];
    const a = P.clues[p][0], b = P.clues[p][1]; if (a.t === 'room' && ['on', 'by'].includes(b.t)) return `${t[1]} ${roomOf(P, a.r).l}`;
    if (a.t === 'either') return `${t[1]}, en ${t[0]}`;                // anders is niet duidelijk waar 'of' bij hoort
    return `${t[0]} en ${t[1].replace(/^was /, a.t === 'on' ? 'was ' : '')}`;
  }
  const list = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' en ' + l[l.length - 1], cap1 = s => s[0].toUpperCase() + s.slice(1);
  function whyText(P, p, w) {
    const nm = q => nameOf(P, q), me = nm(p);
    switch (w.k) {
      case 'rel': return w.a === p ? `Kijk waar ${nm(w.q)} nog kan zijn; dan vallen er vakjes voor ${me} af.` : `${nm(w.a)} ${partText(P, w.c)}. Kijk waar ${nm(w.a)} nog kan zijn; dan vallen er vakjes voor ${me} af.`;
      case 'alone': return w.a === p ? `${me} was alleen. ${cap1(roomOf(P, w.r).l)} was ${nm(w.q)} al, dus daar was ${me} niet.` : `${nm(w.a)} was ${roomOf(P, w.r).l}, en helemaal alleen. Daar was ${me} dus niet.`;
      case 'vic': return w.m === 'vol' ? `${cap1(roomOf(P, w.r).l)} waren al twee anderen. ${me} was met maar één persoon, dus niet daar.` : w.m === 'leeg' ? `${cap1(roomOf(P, w.r).l)} kan niemand anders zijn, dus daar was ${me} niet.` : w.m === 'bezet' ? `${nm(P.n - 1)} en ${nm(w.q)} waren samen ${roomOf(P, w.r).l}. Daar kan niemand anders bij.` : `${nm(P.n - 1)} was ${roomOf(P, w.r).l} met één ander. Alleen ${me} kan dat nog zijn.`;
      case 'last': return `In ${w.nm} ${w.i + 1} kan alleen ${me} nog staan, en in elke ${w.nm} moet iemand staan.`;
      case 'claim': return `${nm(w.q)} kan alleen nog in ${w.nm} ${w.i + 1} staan. Die ${w.nm} is dus bezet.`;
      case 'hall': return `${list(w.s.map(nm))} bezetten samen ${w.nm} ${list(w.i.map(x => x + 1))}. Daar is geen plek meer voor ${me}.`;
    } return '';
  }
  // de eerstvolgende persoon die logisch te plaatsen is, met de redenen
  function nextHint(P, at) {
    const wrong = at.findIndex((c, p) => c >= 0 && c !== P.sol[p]); if (wrong >= 0) return { wrong };
    const X = ctx(P), s = solve(P, { start: at, stopAt: 1, X }), e = s.trace.find(t => t.put !== undefined); if (!e) return null;
    const p = e.p, own = s.trace.filter(t => t.p === p && t.why), lines = own.filter(t => t.why.k === 'line').map(t => t.why.q), why = [];
    why.push(`${nameOf(P, p)} ${clueText(P, p)}.`);
    if (lines.length) why.push(`De rij en kolom van ${list([...new Set(lines)].map(q => nameOf(P, q)))} ${lines.length > 1 ? 'zijn' : 'is'} al bezet.`.replace('De rij en kolom van', lines.length > 1 ? 'De rijen en kolommen van' : 'De rij en kolom van').replace(' is al bezet', ' zijn al bezet'));
    const seen = new Set(); for (const t of own) if (t.why.k !== 'line') { const x = whyText(P, p, t.why); if (!seen.has(x)) { seen.add(x); why.push(x); } }
    const start = []; for (let c = 0; c < X.N; c++) if (!X.block[c] && P.clues[p].every(k => REL[k.t] || k.t === 'alone' || unary(X, k, c))) start.push(c);
    return { p, c: e.put, why: why.length > 5 ? [...why.slice(0, 2), ...why.slice(-3)] : why, start };
  }
  // een vaste zaak: locatie sc, nummer no (0-9), met het in games/pdgen.mjs uitgezochte zaad
  const caseOf = (seeds, sc, no) => generate(CASE_LV[no], seeds[sc][no], { n: CASE_N[no], sc, no });
  const dailySeed = d => hashStr('plaatsdelict-' + d);
