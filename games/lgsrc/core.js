  /* ================= core.js: puzzle model, logical solver, generator, Dutch clue text, hints, marks (no DOM) ================= */
  const NO = 1, YES = 2, AUTO = 3;          // marks: 0 empty, 1 ✗, 2 ✓, 3 ✗ set automatically
  const LEVELS = {
    beginner: { name: 'Beginner', K: 3, N: 3, max: 1, ord: [0, 0], w: { is: 2, not: 5, nor: 2.5 } },
    makkelijk: { name: 'Makkelijk', K: 3, N: 4, max: 1, ord: [0, 1], w: { is: 3, not: 5, nor: 2, ext: 1.2 } },
    normaal: { name: 'Normaal', K: 4, N: 4, max: 2, ord: [1, 1], w: { is: 1.5, not: 3, nor: 2, or: 3, cmp: 3, ext: .8, list: 1 }, need: [2, 0] },
    moeilijk: { name: 'Moeilijk', K: 4, N: 5, max: 3, ord: [1, 2], w: { is: .8, not: 2, nor: 2, or: 3, cmp: 3, dif: 2.2, nb: 1.4, list: 1.2, pair: 1.6, ext: .5 }, need: [2, 1] },
    expert: { name: 'Expert', K: 5, N: 5, max: 3, ord: [2, 2], w: { is: .3, not: 1.4, nor: 2, or: 3, cmp: 3, dif: 3, nb: 1.8, ift: 1.4, list: 1.6, pair: 2, ext: .4 }, need: [3, 3], maxIs: 1 },
    meester: { name: 'Meester', K: 5, N: 6, max: 3, ord: [2, 3], w: { not: 1.2, nor: 1.6, or: 3, cmp: 2.6, dif: 2.6, nb: 2.4, ift: 2.4, list: 1.6, pair: 2.2, ext: .3 }, need: [5, 5], maxIs: 0 },
  };
  const LVL_KEYS = Object.keys(LEVELS);
  const CLUE_LVL = { is: 1, not: 1, nor: 1, ext: 1, or: 2, cmp: 2, list: 2, dif: 3, pair: 3, nb: 3, ift: 3 };
  // removal order when minimising: simple clues go first, so the harder ones stay
  const SIMPLE = { is: 0, ext: 1, not: 2, nor: 3, list: 4, or: 5, cmp: 6, pair: 7, dif: 8, nb: 9, ift: 10 };

  function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const hashStr = s => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
  const shuffle = (R, a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (R, a) => a[Math.floor(R() * a.length)];
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  const joinOr = a => a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' of ' + a[a.length - 1];
  const joinEn = a => a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' en ' + a[a.length - 1];
  // the daily puzzle: a seed from the date and a level per weekday (Sunday = 0)
  const DAILY_LVL = ['moeilijk', 'makkelijk', 'normaal', 'normaal', 'moeilijk', 'normaal', 'expert'];
  const dailyFor = date => ({ seed: hashStr('logigram:' + date), lvl: DAILY_LVL[new Date(date + 'T12:00:00').getDay()] });

  /* ---------- building a puzzle: categories, items, a hidden solution ---------- */
  function makeItem(cat, raw, grp) {
    if (cat.ord) return null;
    if (cat.color) return { n: raw[0], adj: raw[1], sw: raw[2], lab: raw[0], sh: raw[0] };
    const [n, g, em, sh] = raw, it = { n, g: g || '', em: em || '', lab: sh || n, sh: sh || n };
    return it;
  }
  function pickCats(R, grp, L, opts = {}) {
    const pool = CATS.filter(c => c.g.includes(grp));
    for (let t = 0; t < 50; t++) {
      let nOrd = L.ord[0] + Math.floor(R() * (L.ord[1] - L.ord[0] + 1));
      const ord = shuffle(R, pool.filter(c => c.ord)), plain = shuffle(R, pool.filter(c => !c.ord));
      const out = [];
      // a puzzle with a street: the houses in a row are always one of the kinds
      if (opts.rij) { out.push(CAT.rij); nOrd = Math.max(nOrd, 1); }
      const ok = c => !out.some(o => (o.ex || []).includes(c.id) || (c.ex || []).includes(o.id));
      for (const c of ord) if (out.length < nOrd && ok(c)) out.push(c);
      for (const c of plain) if (out.length < L.K - 1 && ok(c)) out.push(c);
      if (out.length === L.K - 1) return shuffle(R, out);
    }
    throw new Error('geen categorieën');
  }
  function buildBase(R, lvl, opts = {}) {
    const L = LEVELS[lvl], K = L.K, N = L.N, grp = R() < .62 ? 'c' : 'a';
    const names = shuffle(R, NAMES[grp].slice()).slice(0, N).sort((a, b) => a.localeCompare(b, 'nl'));
    const cats = [{ id: 'naam', anchor: true, label: GROUP[grp].label, pl: GROUP[grp].pl, items: names.map(n => ({ n, lab: n, sh: n })) }];
    for (const C of pickCats(R, grp, L, opts)) {
      let items;
      if (C.ord) {
        const vals = C.ord.vals[grp](R, N);
        items = vals.map(v => ({ n: C.ord.n(v), val: v, lab: C.ord.lab(v), sh: C.ord.sh(v) }));
      } else {
        items = shuffle(R, C.items.slice()).slice(0, N).map(r => makeItem(C, r, grp));
        if (!C.color) items.sort((a, b) => a.lab.localeCompare(b.lab, 'nl'));
        else items.sort((a, b) => C.items.findIndex(r => r[0] === a.n) - C.items.findIndex(r => r[0] === b.n));
      }
      cats.push({ id: C.id, ord: !!C.ord, label: C.label, pl: C.pl, items });
    }
    // the hidden solution: ent[g] = the person (index in category 0) that item g belongs to
    const ent = [];
    for (let c = 0; c < K; c++) { const p = c ? shuffle(R, [...Array(N).keys()]) : [...Array(N).keys()]; for (let i = 0; i < N; i++) ent.push(p[i]); }
    return { v: 1, lvl, K, N, grp, cats, ent, clues: [], rij: !!opts.rij };
  }
  const catOf = (P, g) => Math.floor(g / P.N);
  const itemOf = (P, g) => P.cats[catOf(P, g)].items[g % P.N];
  const inv = P => { const r = []; for (let c = 0; c < P.K; c++) { r.push([]); for (let i = 0; i < P.N; i++) r[c][P.ent[c * P.N + i]] = c * P.N + i; } return r; };
  const ordCats = P => P.cats.map((c, i) => c.ord ? i : -1).filter(i => i >= 0);
  // ordered kinds where "naast" means something (positions without gaps: houses in a row, days, finish places)
  const nbCats = P => ordCats(P).filter(o => CAT[P.cats[o].id].ord.nb);

  /* ---------- Dutch phrases ---------- */
  function fill(t, it) {
    const g = it.g, def = g === 'pl' ? 'de ' + it.n : g ? g + ' ' + it.n : it.n, ind = g === 'pl' ? it.n : g ? 'een ' + it.n : it.n;
    return t.replace(/\{n\}/g, it.n).replace(/\{def\}/g, def).replace(/\{ind\}/g, ind).replace(/\{adj\}/g, it.adj || '');
  }
  const tpl = (P, x) => typeof x === 'object' && x ? x[P.grp] : x;
  // predicate [verb, complement, tail] about the person who has item g
  function pred(P, g, yes = true) {
    const c = P.cats[catOf(P, g)], it = itemOf(P, g);
    if (c.anchor) return ['is', yes ? it.n : 'niet ' + it.n, ''];
    const C = CAT[c.id];
    return [C.v, fill(yes ? C.o : C.no, it), C.p || ''];
  }
  const sent = a => a.filter(Boolean).join(' ');
  function ref(P, g) {
    const c = P.cats[catOf(P, g)], it = itemOf(P, g);
    if (c.anchor) return it.n;
    const C = CAT[c.id];
    if (C.ord && C.ord.refFirst && it.val === 1) return C.ord.refFirst;
    return fill(tpl(P, C.ref), it);
  }
  // short name of an item, for hints and the summary: Anna, de kat, Delft, rood, 8 jaar
  function nm(P, g) {
    const c = P.cats[catOf(P, g)], it = itemOf(P, g);
    if (c.anchor || c.ord) return it.lab;
    if (it.g === 'de' || it.g === 'het') return it.g + ' ' + it.n;
    if (it.g === 'pl') return 'de ' + it.n;
    return it.n;
  }
  // "Anna heeft een kat" / "degene uit Delft woont niet op nummer 4" (the person's name is the subject when it can be)
  function stmt(P, x, y, yes, capital = true) {
    if (catOf(P, y) === 0 && catOf(P, x) !== 0) [x, y] = [y, x];
    const s = ref(P, x) + ' ' + sent(pred(P, y, yes));
    return capital ? cap(s) : s;
  }
  // "heeft een kat of een hond", "woont niet in Delft en ook niet in Gouda"
  function twoOf(P, b1, b2, kind) {
    const c = P.cats[catOf(P, b1)], C = CAT[c.id], i1 = itemOf(P, b1), i2 = itemOf(P, b2);
    if (C[kind]) return sent([C.v, C[kind](i1, i2), C.p]);
    if (kind === 'nor') return sent([C.v, `${fill(C.no, i1)} en ook ${fill(C.no, i2)}`, C.p]);
    return sent([C.v, `${fill(C.o, i1)} of ${fill(C.o, i2)}`, C.p]);
  }
  // "als"-clause (verb last) and the "dan"-clause (verb first): "als Anna een appel meeneemt, dan woont Bram in Delft"
  const SEP = ['mee', 'op', 'uit'];
  function subClause(P, x, y) {
    if (catOf(P, y) === 0 && catOf(P, x) !== 0) [x, y] = [y, x];
    const [v, o, p] = pred(P, y), subj = ref(P, x);
    if (SEP.includes(p)) return sent([subj, o, p + v]);
    if (p === 'spelen') return sent([subj, o, v, p]);
    return sent([subj, o, p, v]);
  }
  function invClause(P, x, y) {
    if (catOf(P, y) === 0 && catOf(P, x) !== 0) [x, y] = [y, x];
    const [v, o, p] = pred(P, y);
    return sent([v, ref(P, x), o, p]);
  }
  function clueText(P, k) {
    const t = k.t, R = ref.bind(null, P);
    switch (t) {
      case 'is': return stmt(P, k.a, k.b, true) + '.';
      case 'not': return stmt(P, k.a, k.b, false) + '.';
      case 'nor': {
        const [b1, b2] = k.bs.slice().sort((x, y) => x - y);
        if (catOf(P, b1) === 0) return `${cap(R(b1))} ${sent(pred(P, k.a, false))}, en ${R(b2)} ook niet.`;
        return cap(R(k.a)) + ' ' + twoOf(P, b1, b2, 'nor') + '.';
      }
      case 'or': {
        const [b1, b2] = catOf(P, k.bs[0]) === catOf(P, k.bs[1]) ? k.bs.slice().sort((x, y) => x - y) : k.bs;
        if (catOf(P, b1) === catOf(P, b2)) {
          if (catOf(P, b1) === 0) return `${cap(R(k.a))} is ${R(b1)} of ${R(b2)}.`;
          return cap(R(k.a)) + ' ' + twoOf(P, b1, b2, 'or') + '.';
        }
        return `${cap(R(k.a))} ${sent(pred(P, b1))} of ${sent(pred(P, b2))}, maar niet allebei.`;
      }
      case 'ext': { const O = CAT[P.cats[catOf(P, k.b)].id].ord; return `${cap(R(k.a))} ${k.b % P.N === 0 ? O.min : O.max}.`; }
      case 'cmp': {
        const O = CAT[P.cats[k.o].id].ord, [x, y, ph] = k.f ? [k.b, k.a, O.gt] : [k.a, k.b, O.lt];
        return `${cap(R(x))} ${ph[0]} ${R(y)}${ph[1] ? ' ' + ph[1] : ''}.`;
      }
      case 'dif': {
        const O = CAT[P.cats[k.o].id].ord, [x, y, ph] = k.f ? [k.b, k.a, O.dlt(k.d)] : [k.a, k.b, O.dgt(k.d)];
        return `${cap(R(x))} ${ph[0]} ${R(y)}${ph[1] ? ' ' + ph[1] : ''}.`;
      }
      case 'nb': { const O = CAT[P.cats[k.o].id].ord; return `${cap(R(k.a))} ${O.nb} ${R(k.b)}.`; }
      case 'ift': return `Als ${subClause(P, k.a, k.b)}, dan ${invClause(P, k.c, k.e)}.`;
      case 'list': {
        const G = GROUP[P.grp], refs = k.xs.map(R), n = k.xs.length;
        if (n === P.N) return `De ${NUMW[n]} ${G.pl} zijn ${joinEn(refs)}.`;
        return `${cap(joinEn(refs))} zijn ${NUMW[n]} verschillende ${G.pl}.`;
      }
      case 'pair': {
        const [x1, x2] = k.xs, [y1, y2] = k.ys, C = CAT[P.cats[catOf(P, y1)].id];
        const o1 = fill(C.o, itemOf(P, y1)), o2 = fill(C.o, itemOf(P, y2));
        return `${cap(R(x1))} en ${R(x2)}: de een ${C.v} ${sent([o1, C.p])} en de ander ${C.pRep ? sent([o2, C.p]) : o2}.`;
      }
    }
    return '';
  }

  /* ---------- the truth of a clue for a complete assignment (ent: item -> person) ---------- */
  function holds(P, k, ent) {
    const N = P.N, valOf = (g, o) => { const e = ent[g]; for (let i = 0; i < N; i++) if (ent[o * N + i] === e) return P.cats[o].items[i].val; return NaN; };
    const posOf = (g, o) => { const e = ent[g]; for (let i = 0; i < N; i++) if (ent[o * N + i] === e) return i; return NaN; };
    switch (k.t) {
      case 'is': case 'ext': return ent[k.a] === ent[k.b];
      case 'not': return ent[k.a] !== ent[k.b];
      case 'nor': return ent[k.a] !== ent[k.bs[0]] && ent[k.a] !== ent[k.bs[1]];
      case 'or': return catOf(P, k.bs[0]) === catOf(P, k.bs[1]) ? (ent[k.a] === ent[k.bs[0]] || ent[k.a] === ent[k.bs[1]]) : ((ent[k.a] === ent[k.bs[0]]) !== (ent[k.a] === ent[k.bs[1]]));
      case 'cmp': return valOf(k.a, k.o) < valOf(k.b, k.o);
      case 'dif': return valOf(k.a, k.o) - valOf(k.b, k.o) === k.d;
      case 'nb': return ent[k.a] !== ent[k.b] && Math.abs(posOf(k.a, k.o) - posOf(k.b, k.o)) === 1;
      case 'ift': return ent[k.a] !== ent[k.b] || ent[k.c] === ent[k.e];
      case 'list': return new Set(k.xs.map(g => ent[g])).size === k.xs.length;
      case 'pair': { const e1 = ent[k.xs[0]], e2 = ent[k.xs[1]], f1 = ent[k.ys[0]], f2 = ent[k.ys[1]]; return e1 !== e2 && ((e1 === f1 && e2 === f2) || (e1 === f2 && e2 === f1)); }
    }
    return false;
  }

  /* ---------- the logical solver ----------
     State M (T x T, T = K·N, symmetric): 0 unknown, NO, YES for "item a and item b belong to the same person".
     Techniques, always the simplest one that makes progress first (level = difficulty):
       1  direct clues (is / is niet / niet A en ook niet B / de eerste-laatste), elimination inside a block, transfer through a ✓ to other blocks
       2  of-clues, ouder/jonger, lists (all different), "no common option" across a third category
       3  exact differences (precies N, direct voor/na), pairs (de een … de ander), lists that name everybody
     No guessing: every deduction follows from one clue or from the grid. Options:
       max   highest technique level         M     start state (copied)          clues  [[index, clue], …] (default all)
       first stop at the first new deduction and return it as {a, b, v, why, lvl}      trace  keep every step */
  function solve(P, o = {}) {
    const K = P.K, N = P.N, T = K * N, max = o.max ?? 3, M = o.M ? Int8Array.from(o.M) : new Int8Array(T * T);
    const clues = o.clues || P.clues.map((c, i) => [i, c]);
    const need = K * (K - 1) / 2 * N, used = [0, 0, 0, 0], steps = o.trace ? [] : null;
    let yes = 0, contra = false, stop = false, step = null, lvl = 1;
    for (let a = 0; a < T; a++) for (let b = a + 1; b < T; b++) if (M[a * T + b] === YES && ((a / N) | 0) !== ((b / N) | 0)) yes++;
    const C = g => (g / N) | 0;
    function ded(a, b, v, why) {
      if (stop) return false;
      const m = M[a * T + b];
      if (m === v) return false;
      if (m) { contra = true; stop = true; return false; }
      M[a * T + b] = M[b * T + a] = v; if (v === YES) yes++;
      used[lvl]++;
      if (steps) steps.push({ a, b, v, why, lvl });
      if (o.first) { step = { a, b, v, why, lvl }; stop = true; }
      return true;
    }
    const bad = () => { contra = true; stop = true; return false; };
    function elim() {
      let any = false;
      for (let ca = 0; ca < K; ca++) for (let cb = 0; cb < K; cb++) {
        if (ca === cb) continue;
        for (let i = 0; i < N; i++) {
          const x = ca * N + i; let nYes = 0, y1 = -1, nUnk = 0, unk = -1;
          for (let j = 0; j < N; j++) { const m = M[x * T + cb * N + j]; if (m === YES) { nYes++; y1 = cb * N + j; } else if (!m) { nUnk++; unk = cb * N + j; } }
          if (nYes > 1 || (!nYes && !nUnk)) return bad();
          if (nYes === 1 && nUnk) { for (let j = 0; j < N; j++) if (!M[x * T + cb * N + j]) any = ded(x, cb * N + j, NO, ['ey', x, y1]) || any; }
          else if (!nYes && nUnk === 1) any = ded(x, unk, YES, ['el', x, cb]) || any;
          if (stop) return any;
        }
      }
      return any;
    }
    function trans() {
      let any = false;
      for (let x = 0; x < T; x++) for (let y = (C(x) + 1) * N; y < T; y++) {
        if (M[x * T + y] !== YES) continue;
        const cx = C(x), cy = C(y);
        for (let z = 0; z < T; z++) {
          const cz = C(z); if (cz === cx || cz === cy) continue;
          const mx = M[x * T + z], my = M[y * T + z];
          if (mx && !my) any = ded(y, z, mx, ['tr', y, x, z]) || any;
          else if (my && !mx) any = ded(x, z, my, ['tr', x, y, z]) || any;
          else if (mx && my && mx !== my) return bad();
          if (stop) return any;
        }
      }
      return any;
    }
    function cross() {
      let any = false;
      for (let x = 0; x < T; x++) for (let y = (C(x) + 1) * N; y < T; y++) {
        if (M[x * T + y]) continue;
        const cx = C(x), cy = C(y);
        for (let cz = 0; cz < K; cz++) {
          if (cz === cx || cz === cy) continue;
          let okz = false;
          for (let j = 0; j < N; j++) { const z = cz * N + j; if (M[x * T + z] !== NO && M[y * T + z] !== NO) { okz = true; break; } }
          if (!okz) { any = ded(x, y, NO, ['cr', x, y, cz]) || any; break; }
        }
        if (stop) return any;
      }
      return any;
    }
    const opts = (g, oc) => { if (C(g) === oc) return [g % N]; const r = []; for (let k = 0; k < N; k++) if (M[g * T + oc * N + k] !== NO) r.push(k); return r; };
    function prop(ci, k, lv) {
      let any = false;
      const d = (a, b, v, why = ['c', ci]) => { any = ded(a, b, v, why) || any; };
      switch (k.t) {
        case 'is': case 'ext': if (lv === 1) d(k.a, k.b, YES); break;
        case 'not': if (lv === 1) d(k.a, k.b, NO); break;
        case 'nor': if (lv === 1) { d(k.a, k.bs[0], NO); d(k.a, k.bs[1], NO); } break;
        case 'or': {
          if (lv !== 2) break;
          const [b1, b2] = k.bs, cb = C(b1);
          if (cb === C(b2)) { for (let j = 0; j < N; j++) { const w = cb * N + j; if (w !== b1 && w !== b2) d(k.a, w, NO); } }
          else {
            d(b1, b2, NO);
            const m1 = M[k.a * T + b1], m2 = M[k.a * T + b2];
            if (m1) d(k.a, b2, m1 === YES ? NO : YES, ['cw', ci, k.a, b1, m1]);
            if (m2) d(k.a, b1, m2 === YES ? NO : YES, ['cw', ci, k.a, b2, m2]);
          }
          break;
        }
        case 'cmp': case 'dif': case 'nb': {
          if (lv !== CLUE_LVL[k.t]) break;
          if (C(k.a) !== C(k.b)) d(k.a, k.b, NO);
          const oc = k.o, V = P.cats[oc].items.map(it => it.val);
          const okA = (ka, pb) => k.t === 'cmp' ? pb.some(m => ka < m) : k.t === 'nb' ? pb.some(m => Math.abs(ka - m) === 1) : pb.some(m => V[ka] - V[m] === k.d);
          const okB = (kb, pa) => k.t === 'cmp' ? pa.some(m => m < kb) : k.t === 'nb' ? pa.some(m => Math.abs(m - kb) === 1) : pa.some(m => V[m] - V[kb] === k.d);
          const pa = opts(k.a, oc), pb = opts(k.b, oc);
          if (!pa.length || !pb.length) return bad();
          for (const ka of pa) if (!okA(ka, pb)) d(k.a, oc * N + ka, NO, ['co', ci, k.b]);
          const pa2 = opts(k.a, oc);
          for (const kb of pb) if (!okB(kb, pa2)) d(k.b, oc * N + kb, NO, ['co', ci, k.a]);
          break;
        }
        case 'list': {
          if (lv === 2) { for (let i = 0; i < k.xs.length; i++) for (let j = i + 1; j < k.xs.length; j++) if (C(k.xs[i]) !== C(k.xs[j])) d(k.xs[i], k.xs[j], NO); }
          else if (lv === 3 && k.xs.length === N) {
            for (let z = 0; z < T; z++) {
              if (k.xs.includes(z)) continue;
              let n = 0, last = -1;
              for (const L of k.xs) if (C(L) !== C(z) && M[z * T + L] !== NO) { n++; last = L; }
              if (!n) return bad();
              if (n === 1) d(z, last, YES, ['lc', ci, z]);
              if (stop) break;
            }
          }
          break;
        }
        case 'ift': {
          // als a hoort bij b, dan hoort c bij e: forwards when the first part is known, backwards when the second part is ruled out
          if (lv !== 3) break;
          if (M[k.a * T + k.b] === YES) d(k.c, k.e, YES, ['iw', ci, k.a, k.b, YES]);
          if (M[k.c * T + k.e] === NO) d(k.a, k.b, NO, ['iw', ci, k.c, k.e, NO]);
          break;
        }
        case 'pair': {
          if (lv !== 3) break;
          const [x1, x2] = k.xs, [y1, y2] = k.ys, A = C(x1), B = C(y1);
          for (let j = 0; j < N; j++) { const w = B * N + j; if (w !== y1 && w !== y2) { d(x1, w, NO); d(x2, w, NO); } }
          for (let j = 0; j < N; j++) { const w = A * N + j; if (w !== x1 && w !== x2) { d(w, y1, NO); d(w, y2, NO); } }
          const m = (p, q) => M[p * T + q];
          let ev = null, cs = 0;
          for (const [p, q, v, c] of [[x1, y1, YES, 1], [x2, y2, YES, 1], [x1, y2, NO, 1], [x2, y1, NO, 1], [x1, y2, YES, 2], [x2, y1, YES, 2], [x1, y1, NO, 2], [x2, y2, NO, 2]]) if (m(p, q) === v) { ev = [p, q, v]; cs = c; break; }
          if (cs) {
            const why = ['cw', ci, ev[0], ev[1], ev[2]];
            if (cs === 1) { d(x1, y1, YES, why); d(x2, y2, YES, why); d(x1, y2, NO, why); d(x2, y1, NO, why); }
            else { d(x1, y2, YES, why); d(x2, y1, YES, why); d(x1, y1, NO, why); d(x2, y2, NO, why); }
          }
          break;
        }
      }
      return any;
    }
    const clueTech = lv => () => { let any = false; for (const [ci, k] of clues) { if (CLUE_LVL[k.t] > lv && !(k.t === 'list' && lv === 3)) continue; any = prop(ci, k, lv) || any; if (stop) break; } return any; };
    const TECH = [[1, clueTech(1)], [1, elim], [1, trans], [2, clueTech(2)], [2, cross], [3, clueTech(3)]];
    while (!stop && (yes < need || o.full)) {
      let prog = false;
      for (const [lv, fn] of TECH) { if (lv > max) break; lvl = lv; if (fn()) { prog = true; break; } if (stop) break; }
      if (!prog) break;
    }
    return { M, solved: !contra && yes >= need, contra, step, steps, used, yes };
  }
  const known = M => { let n = 0; for (let i = 0; i < M.length; i++) if (M[i]) n++; return n; };

  /* ---------- random true clues ---------- */
  function randClue(P, R, t, I) {
    const K = P.K, N = P.N, ent = P.ent, ords = ordCats(P);
    const it = (c, e) => I[c][e], rc = (ex = []) => { const l = [...Array(K).keys()].filter(c => !ex.includes(c)); return l.length ? pick(R, l) : -1; };
    const re = (ex = []) => { const l = [...Array(N).keys()].filter(e => !ex.includes(e)); return pick(R, l); };
    const anchorFirst = () => R() < .55 ? 0 : rc();
    switch (t) {
      case 'is': { const e = re(), a = anchorFirst(), b = rc([a]); return { t, a: it(a, e), b: it(b, e) }; }
      case 'not': { const e1 = re(), e2 = re([e1]), a = anchorFirst(), b = rc([a]); return { t, a: it(a, e1), b: it(b, e2) }; }
      case 'nor': { const e = re(), a = rc(), b = R() < .35 && a !== 0 ? 0 : rc([a, 0]); if (b < 0) return null; const e1 = re([e]), e2 = re([e, e1]); return { t, a: it(a, e), bs: shuffle(R, [it(b, e1), it(b, e2)]) }; }
      case 'or': {
        const e = re(), a = anchorFirst();
        if (R() < .5) { const b = R() < .3 && a !== 0 ? 0 : rc([a, 0]); if (b < 0) return null; return { t, a: it(a, e), bs: shuffle(R, [it(b, e), it(b, re([e]))]) }; }
        const b = rc([a]), c = rc([a, b]); if (c < 0) return null;
        const bs = R() < .5 ? [it(b, e), it(c, re([e]))] : [it(b, re([e])), it(c, e)];
        return { t, a: it(a, e), bs: R() < .5 ? bs : bs.reverse() };
      }
      case 'ext': { if (!ords.length) return null; const o = pick(R, ords), k = R() < .5 ? 0 : N - 1, b = o * N + k, a = rc([o]); return { t, a: it(a, ent[b]), b }; }
      case 'cmp': case 'dif': {
        if (!ords.length) return null;
        const o = pick(R, ords), e1 = re(), e2 = re([e1]), ca = R() < .5 ? 0 : rc([o]), cb = R() < .5 ? ca : rc([o]);
        let a = it(ca, e1), b = it(cb, e2);
        const va = P.cats[o].items[it(o, e1) % N].val, vb = P.cats[o].items[it(o, e2) % N].val;
        let d = va - vb; if (d < 0) { [a, b] = [b, a]; d = -d; }
        return t === 'cmp' ? { t, a: b, b: a, o, f: R() < .5 ? 1 : 0 } : { t, a, b, o, d, f: R() < .5 ? 1 : 0 };
      }
      case 'nb': {
        const nbs = nbCats(P); if (!nbs.length) return null;
        const o = pick(R, nbs), i = Math.floor(R() * (N - 1)), [p1, p2] = shuffle(R, [ent[o * N + i], ent[o * N + i + 1]]);
        const ca = R() < .55 ? 0 : rc([o]), cb = R() < .5 ? ca : rc([o]);
        return { t, a: it(ca, p1), b: it(cb, p2), o };
      }
      case 'ift': {
        // a true "als ... dan ...": either both parts true, or both false (then it works backwards)
        const ca = anchorFirst(), cb = rc([ca]), cc = R() < .5 ? 0 : rc(), cd = rc([cc]);
        if (cd < 0 || cb < 0) return null;
        let a, b, c, e;
        if (R() < .5) { const p1 = re(), p2 = re(); a = it(ca, p1); b = it(cb, p1); c = it(cc, p2); e = it(cd, p2); }
        else { const p1 = re(), q1 = re([p1]), p2 = re(), q2 = re([p2]); a = it(ca, p1); b = it(cb, q1); c = it(cc, p2); e = it(cd, q2); }
        if ((a === c && b === e) || (a === e && b === c)) return null;
        return { t, a, b, c, e };
      }
      case 'list': {
        const n = LEVELS[P.lvl].max >= 3 && R() < .65 ? N : Math.max(3, N - 1);
        const es = shuffle(R, [...Array(N).keys()]).slice(0, n), used = {};
        const xs = es.map(e => { let c, tries = 0; do { c = Math.floor(R() * K); tries++; } while ((used[c] || 0) >= (c === 0 ? 1 : 1) && tries < 20); used[c] = (used[c] || 0) + 1; return it(c, e); });
        return { t, xs: shuffle(R, xs) };
      }
      case 'pair': {
        const A = R() < .85 ? 0 : rc(), B = rc([A, 0]); if (B < 0) return null;
        const e1 = re(), e2 = re([e1]);
        return { t, xs: [it(A, e1), it(A, e2)], ys: shuffle(R, [it(B, e1), it(B, e2)]) };
      }
    }
    return null;
  }
  const clueKey = k => k.t + ':' + [k.a, k.b, ...(k.bs || []).slice().sort(), ...(k.xs || []).slice().sort(), ...(k.ys || []).slice().sort(), k.d, k.c, k.e].join(',');

  /* ---------- the generator: add clues until the logic solver finishes, then drop every clue that is not needed ----------
     A generator function, so the app can run it in small slices (the screen never freezes) and Node can run it at once. */
  function* genIter(lvl, seed, opts = {}) {
    const L = LEVELS[lvl];
    let best = null;
    for (let attempt = 0; attempt < 14; attempt++) {
      const R = rng((seed + attempt * 0x9E3779B1) >>> 0);
      const P = buildBase(R, lvl, opts), I = inv(P), T = P.K * P.N;
      // a street puzzle leans on "naast", left and right
      const W = Object.assign({}, L.w); if (P.rij) { if (W.nb) W.nb *= 2.5; if (W.cmp) W.cmp *= 1.3; }
      const types = Object.keys(W).filter(t => (ordCats(P).length || !['ext', 'cmp', 'dif'].includes(t)) && (t !== 'nb' || nbCats(P).length)), wsum = types.reduce((s, t) => s + W[t], 0);
      const wpick = () => { let r = R() * wsum; for (const t of types) { r -= W[t]; if (r <= 0) return t; } return types[types.length - 1]; };
      let M = new Int8Array(T * T), chosen = [], keys = new Set(), fails = 0, solved = false;
      while (chosen.length < 70) {
        const k = randClue(P, R, wpick(), I); if (!k) continue;
        const key = clueKey(k); if (keys.has(key)) continue;
        if (!holds(P, k, P.ent)) throw new Error('onware aanwijzing ' + JSON.stringify(k));
        const r = solve(P, { M, clues: [...chosen.map((c, i) => [i, c]), [chosen.length, k]], max: L.max });
        if (r.contra) throw new Error('tegenspraak in de oplosser');
        if (known(r.M) === known(M) && fails++ < 300) continue;
        keys.add(key); chosen.push(k); M = r.M;
        if (r.solved) { solved = true; break; }
        if (chosen.length % 3 === 0) yield;
      }
      if (!solved) continue;
      yield;
      // minimise: try to drop each clue, simplest first
      let cur = chosen.map((c, i) => i);
      const order = cur.slice().sort((a, b) => (SIMPLE[chosen[a].t] - SIMPLE[chosen[b].t]) || (R() - .5));
      for (const i of order) {
        const trial = cur.filter(j => j !== i);
        if (solve(P, { clues: trial.map(j => [j, chosen[j]]), max: L.max }).solved) cur = trial;
        yield;
      }
      const clues = shuffle(R, cur.map(j => chosen[j]));
      P.clues = clues;
      const tr = solve(P, { max: L.max });
      const need = L.need || [0, 0], nIs = clues.filter(c => c.t === 'is').length;
      P.grade = { l1: tr.used[1], l2: tr.used[2], l3: tr.used[3], n: clues.length, attempt };
      const fits = tr.solved && tr.used[2] + tr.used[3] >= need[0] && tr.used[3] >= need[1] && (L.maxIs == null || nIs <= L.maxIs);
      const score = (tr.used[2] + 2 * tr.used[3]) - (L.maxIs != null ? Math.max(0, nIs - L.maxIs) * 5 : 0);
      if (tr.solved && (!best || score > best.score)) best = { P, score };
      if (fits) { best = { P }; break; }
    }
    if (!best) throw new Error('geen puzzel gevonden');
    const P = best.P;
    P.seed = seed >>> 0;
    for (const k of P.clues) k.txt = clueText(P, k);
    return P;
  }
  function generate(lvl, seed, opts) { const it = genIter(lvl, seed, opts); let r; while (!(r = it.next()).done); return r.value; }

  /* ---------- marks (the player's grid) ---------- */
  const T_ = P => P.K * P.N;
  const newMarks = P => new Array(T_(P) * T_(P)).fill(0);
  // the next mark for a tap: 'xv' empty → ✗ → ✓ → empty, 'vx' empty → ✓ → ✗ → empty, 'kies' the chosen pen (tap again to clear)
  function nextMark(cur, mode, pen) {
    if (mode === 'vx') return cur === 0 ? YES : cur === YES ? NO : 0;
    if (mode === 'kies') return (cur === pen || (pen === NO && cur === AUTO)) ? 0 : pen;
    return cur === 0 ? NO : cur === YES ? 0 : YES;
  }
  // set one cell; with auto, a ✓ crosses out the rest of its row and column inside the block (and takes those back when it goes)
  function setMark(P, mk, a, b, v, auto) {
    const T = T_(P), N = P.N, A = catOf(P, a), B = catOf(P, b), ch = [];
    const put = (x, y, nv) => { const o = mk[x * T + y]; if (o === nv) return; mk[x * T + y] = mk[y * T + x] = nv; ch.push([x, y, o, nv]); };
    const old = mk[a * T + b];
    put(a, b, v);
    if (auto && v === YES) {
      for (let j = 0; j < N; j++) { const y = B * N + j; if (y !== b && !mk[a * T + y]) put(a, y, AUTO); }
      for (let i = 0; i < N; i++) { const x = A * N + i; if (x !== a && !mk[x * T + b]) put(x, b, AUTO); }
    }
    if (old === YES && v !== YES) {
      const just = (x, y) => { for (let i = 0; i < N; i++) if (mk[(A * N + i) * T + y] === YES || mk[x * T + B * N + i] === YES) return true; return false; };
      for (let j = 0; j < N; j++) { const y = B * N + j; if (y !== b && mk[a * T + y] === AUTO && !just(a, y)) put(a, y, 0); }
      for (let i = 0; i < N; i++) { const x = A * N + i; if (x !== a && mk[x * T + b] === AUTO && !just(x, b)) put(x, b, 0); }
    }
    return ch;
  }
  const undoChanges = (P, mk, ch) => { const T = T_(P); for (let i = ch.length - 1; i >= 0; i--) { const [x, y, o] = ch[i]; mk[x * T + y] = mk[y * T + x] = o; } };
  const redoChanges = (P, mk, ch) => { const T = T_(P); for (const [x, y, , n] of ch) mk[x * T + y] = mk[y * T + x] = n; };
  const wrongMark = (P, mk, a, b) => { const m = mk[a * T_(P) + b], same = P.ent[a] === P.ent[b]; return (m === YES && !same) || ((m === NO || m === AUTO) && same); };
  // solved: every block with the names holds exactly the right ✓ marks
  function isSolved(P, mk) {
    const T = T_(P), N = P.N;
    for (let c = 1; c < P.K; c++) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const g = c * N + j; if ((mk[i * T + g] === YES) !== (P.ent[g] === i)) return false; }
    return true;
  }
  // all pairs of items in different categories, block by block (for drawing, saving and checks)
  function pairs(P) { const r = [], T = T_(P); for (let a = 0; a < T; a++) for (let b = (catOf(P, a) + 1) * P.N; b < T; b++) r.push([a, b]); return r; }
  const packMarks = (P, mk) => pairs(P).map(([a, b]) => mk[a * T_(P) + b]).join('');
  function unpackMarks(P, s) { const mk = newMarks(P), T = T_(P); pairs(P).forEach(([a, b], i) => { const v = +(s || '')[i] || 0; mk[a * T + b] = mk[b * T + a] = v > 3 ? 0 : v; }); return mk; }
  // what the player's ✓ marks already link together (directly or through other ✓): per person, per category, the item or -1
  function summary(P, mk) {
    const T = T_(P), N = P.N, par = [...Array(T).keys()], f = x => par[x] === x ? x : (par[x] = f(par[x]));
    for (const [a, b] of pairs(P)) if (mk[a * T + b] === YES) par[f(a)] = f(b);
    return [...Array(N).keys()].map(i => P.cats.map((c, ci) => { if (!ci) return i; const l = []; for (let j = 0; j < N; j++) if (f(ci * N + j) === f(i)) l.push(ci * N + j); return l.length === 1 ? l[0] : -1; }));
  }

  /* ---------- hints: the next logical step from what the player already has, with the reason in words ---------- */
  function hint(P, mk) {
    const T = T_(P);
    for (const pass of [0, 1]) for (const [a, b] of pairs(P)) if ((mk[a * T + b] === AUTO) === !!pass && wrongMark(P, mk, a, b)) return { k: 'err', a, b, v: mk[a * T + b] === YES ? YES : NO, text: mk[a * T + b] === YES ? 'Dit ✓ klopt niet. Haal het weg en kijk nog eens naar de aanwijzingen.' : 'Dit ✗ klopt niet. Haal het weg en kijk nog eens naar de aanwijzingen.', refs: [], clue: -1 };
    const M = new Int8Array(T * T); for (let i = 0; i < T * T; i++) M[i] = mk[i] === YES ? YES : mk[i] ? NO : 0;
    const r = solve(P, { M, first: true, max: 3, full: true });
    if (!r.step) return null;
    return Object.assign({ k: 'step' }, r.step, explain(P, r.step, r.M, mk));
  }
  /* every hint has three parts: a name (the technique), a tip (where to look, without the answer) and the full reasoning */
  function explain(P, s, M, mk) {
    const T = T_(P), N = P.N, w = s.why, st = (x, y, v, c = true) => stmt(P, x, y, v === YES, c), conclusion = st(s.a, s.b, s.v, false);
    const okOpts = (g, oc) => { const r = []; for (let k = 0; k < N; k++) if (M[g * T + oc * N + k] !== NO) r.push(oc * N + k); return r; };
    const G = GROUP[P.grp], q = ci => `„${P.clues[ci].txt.replace(/\.$/, '')}”`, A = n => `aanwijzing ${n + 1}`;
    const plOf = c => c === 0 ? 'namen' : P.cats[c].pl, sgOf = c => c === 0 ? 'naam' : P.cats[c].label.toLowerCase();
    const inRoster = (x, y) => mk && mk[x * T + y] ? 'dat staat al in je rooster' : 'dat volgt al uit de aanwijzingen';
    switch (w[0]) {
      case 'c': {
        const k = P.clues[w[1]];
        const why = k.t === 'or' && catOf(P, k.bs[0]) === catOf(P, k.bs[1]) ? ` De aanwijzing laat voor ${ref(P, k.a)} maar twee ${plOf(catOf(P, k.bs[0]))} over, dus alle andere vallen af.`
          : k.t === 'or' ? ` Precies één van de twee is waar, dus het gaat om twee verschillende personen.`
          : k.t === 'cmp' || k.t === 'dif' || k.t === 'nb' ? ` Een vergelijking gaat altijd over twee verschillende personen.`
          : k.t === 'list' ? ` De personen in deze aanwijzing zijn allemaal verschillend.`
          : k.t === 'pair' ? ` ${cap(joinEn(k.xs.map(x => ref(P, x))))} hebben samen ${joinEn(k.ys.map(y => nm(P, y)))}. Zij hebben dus geen andere ${plOf(catOf(P, k.ys[0]))}, en niemand anders heeft ${joinOr(k.ys.map(y => nm(P, y)))}.` : '';
        const tip = k.t === 'cmp' || k.t === 'dif' || k.t === 'nb' || k.t === 'list' || (k.t === 'or' && catOf(P, k.bs[0]) !== catOf(P, k.bs[1])) ? `Lees ${A(w[1])}: welke twee kunnen daardoor niet dezelfde persoon zijn?`
          : k.t === 'pair' ? `Lees ${A(w[1])}: wat betekent dat voor de anderen, en voor wat die twee verder hebben?`
          : k.t === 'or' ? `Lees ${A(w[1])}: welke ${plOf(catOf(P, k.bs[0]))} vallen daardoor af?`
          : `Lees ${A(w[1])} nog eens goed: daar staat iets in dat je direct in het rooster kunt zetten.`;
        return { name: 'Rechtstreeks uit een aanwijzing', tip,
          text: `${cap(A(w[1]))}: ${q(w[1])}.${why} Dus: ${conclusion}. Tip: zet zulke aanwijzingen meteen in het rooster en streep ze dan door.`, refs: [], clue: w[1] };
      }
      case 'cw': return { name: 'Aanwijzing + wat je al weet', tip: `Combineer ${A(w[1])} met wat je al weet over ${ref(P, w[2])}.`,
        text: `${st(w[2], w[3], w[4])} (${inRoster(w[2], w[3])}). ${cap(A(w[1]))} zegt ${q(w[1])}. Samen betekent dat: ${conclusion}. Tip: kijk bij een "of"-aanwijzing steeds of je één van de twee kanten al weet.`, refs: [[w[2], w[3]]], clue: w[1] };
      case 'co': {
        const k = P.clues[w[1]], other = w[2], oc = k.o, l = []; for (let j = 0; j < N; j++) if (M[other * T + oc * N + j] !== NO) l.push(oc * N + j);
        const tip = `${cap(A(w[1]))} vergelijkt ${ref(P, k.a)} en ${ref(P, k.b)}. Kijk welke ${P.cats[oc].pl} voor elk van de twee nog kunnen, en welke daardoor onmogelijk worden.`;
        const nbTip = k.t === 'nb' ? ` Tip: "naast" betekent één plek ernaast, links of rechts. Aan de rand heb je maar één buur.` : '';
        if (catOf(P, other) === oc || l.length === N) return { name: k.t === 'nb' ? 'Naast elkaar' : 'Vergelijken', tip, text: `${cap(A(w[1]))} zegt ${q(w[1])}. Daardoor kan dit niet: ${conclusion}.${nbTip || ' Tip: bij "ouder/jonger" of "meer/minder" vallen de uiterste waarden vaak als eerste af.'}`, refs: [], clue: w[1] };
        return { name: k.t === 'nb' ? 'Naast elkaar' : 'Vergelijken', tip,
          text: `Bij ${ref(P, other)} kan nog alleen ${joinOr(l.map(g => nm(P, g)))}. ${cap(A(w[1]))} zegt ${q(w[1])}. Dan past het niet meer: ${conclusion}.${nbTip || ' Tip: schrijf bij een vergelijking voor beide personen op wat nog kan en schuif ze tegen elkaar.'}`, refs: l.map(g => [other, g]), clue: w[1] };
      }
      case 'lc': {
        // a list clue that names everybody: z must be one of the named; all but one are ruled out
        const k = P.clues[w[1]], z = w[2], y = z === s.a ? s.b : s.a, zc = catOf(P, z);
        const why = L => {
          if (catOf(P, L) === zc) return `${ref(P, L)} (${zc === 0 ? 'dat is iemand anders' : `niemand heeft twee ${P.cats[zc].pl}`})`;
          return `${ref(P, L)} (${mk && mk[z * T + L] ? '✗ in je rooster' : 'dat volgt al uit de aanwijzingen'})`;
        };
        const others = k.xs.filter(L => L !== y), refs = others.filter(L => catOf(P, L) !== zc).map(L => [z, L]);
        return { name: 'Lijst met iedereen', tip: `${cap(A(w[1]))} noemt alle ${NUMW[k.xs.length]} ${G.pl}. Iedereen is dus één van deze ${NUMW[k.xs.length]}. Ga de ${plOf(zc)} langs die er niet in staan: bij welke past nog maar één persoon uit de lijst?`,
          text: `${cap(A(w[1]))} noemt alle ${NUMW[k.xs.length]} ${G.pl}: ${joinEn(k.xs.map(L => ref(P, L)))}. ${P.grp === 'c' ? 'Elk kind' : 'Elke vriend'} is dus precies één van deze ${NUMW[k.xs.length]}, ook ${ref(P, z)}. Maar ${ref(P, z)} is ${joinEn(others.map(L => 'niet ' + why(L)))}. Dan blijft er maar één over: ${ref(P, y)}. Dus: ${conclusion}. Tip: zie zo'n lijst als alle ${G.pl} op een rij. Tel bij elk ding dat er niet in staat, hoeveel personen uit de lijst nog kunnen; blijft er één over, dan heb je een ✓.`, refs, clue: w[1] };
      }
      case 'iw': {
        // "als ... dan ...": forwards (the first part is known) or backwards (the second part cannot be)
        const fwd = w[4] === YES;
        return { name: 'Als … dan …', tip: fwd ? `${cap(A(w[1]))} begint met "als". Weet je al of dat eerste deel klopt?` : `${cap(A(w[1]))}: kan het deel na "dan" nog wel kloppen?`,
          text: fwd ? `${cap(A(w[1]))} zegt ${q(w[1])}. Het eerste deel klopt: ${st(w[2], w[3], YES, false)} (${inRoster(w[2], w[3])}). Dan moet het tweede deel ook kloppen: ${conclusion}.`
            : `${cap(A(w[1]))} zegt ${q(w[1])}. Maar het deel na "dan" klopt niet: ${st(w[2], w[3], NO, false)} (${inRoster(w[2], w[3])}). Zou het eerste deel kloppen, dan moest het tweede deel ook kloppen. Het eerste deel klopt dus niet: ${conclusion}. Tip: bij "als … dan …" mag je ook achteruit redeneren.`,
          refs: [[w[2], w[3]]], clue: w[1] };
      }
      case 'ey': {
        const c = P.cats[catOf(P, w[2])];
        return { name: 'Eén ✓ per rij', tip: `Kijk bij ${ref(P, w[1])} naar de ${c.pl}: daar staat al een ✓.`,
          text: `${st(w[1], w[2], YES)}. Iedereen heeft maar één van de ${c.pl}, dus alle andere ${c.pl} vallen af: ${conclusion}. Tip: zet je een ✓, streep dan meteen de rest van die rij en kolom in het blokje weg.`, refs: [[w[1], w[2]]], clue: -1 };
      }
      case 'el': {
        const x = w[1], y = x === s.a ? s.b : s.a, c = P.cats[w[2]];
        return { name: 'Laatste vakje', tip: `Kijk bij ${ref(P, x)} naar de ${c.pl}: hoeveel zijn er nog over?`,
          text: `Bij ${ref(P, x)} zijn alle ${c.pl} behalve ${nm(P, y)} al weggestreept. In elke rij van een blokje hoort precies één ✓, dus die moet hier: ${conclusion}.`, refs: [], clue: -1 };
      }
      case 'tr': return { name: '✓ overnemen', tip: `${cap(ref(P, w[1]))} en ${ref(P, w[2])} zijn dezelfde persoon (✓). Wat weet je al over de een dat ook voor de ander geldt?`,
        text: `${st(w[1], w[2], YES)} en ${st(w[2], w[3], M[w[2] * T + w[3]], false)}. Een ✓ betekent: dezelfde persoon. Alles wat je van de een weet, geldt dus ook voor de ander: ${conclusion}. Tip: kijk na elke ✓ in de andere blokjes wat je kunt overnemen.`, refs: [[w[1], w[2]], [w[2], w[3]]], clue: -1 };
      case 'cr': {
        const [x, y, cz] = w.slice(1), ox = okOpts(x, cz), oy = okOpts(y, cz);
        return { name: 'Niets gemeenschappelijk', tip: `Vergelijk wat bij de ${P.cats[cz].pl} nog mogelijk is voor ${ref(P, x)} en voor ${ref(P, y)}.`,
          text: `Bij de ${P.cats[cz].pl} kan voor ${ref(P, x)} alleen nog ${joinOr(ox.map(g => nm(P, g)))}, en voor ${ref(P, y)} alleen nog ${joinOr(oy.map(g => nm(P, g)))}. Daar zit niets hetzelfde tussen, dus het kan niet dezelfde persoon zijn: ${conclusion}.`, refs: [...ox.map(g => [x, g]), ...oy.map(g => [y, g])], clue: -1 };
      }
    }
    return { name: 'Volgende stap', tip: 'Kijk nog eens naar de aanwijzingen en je rooster.', text: conclusion + '.', refs: [], clue: -1 };
  }

  const Core = { NO, YES, AUTO, LEVELS, LVL_KEYS, CLUE_LVL, rng, hashStr, dailyFor, buildBase, generate, genIter, solve, holds, clueText, stmt, ref, nm, pred, catOf, itemOf, inv,
    newMarks, nextMark, setMark, undoChanges, redoChanges, wrongMark, isSolved, pairs, packMarks, unpackMarks, summary, hint, explain, randClue, known };
