/* ================================================================
   CIJFERPUZZELS (games/cijfer, gebouwd door games/cijfer/build.py): Sommen invullen (si), Getallen wegstrepen (gw), Wolkenkrabbers (wo) en
   Vakjes kleuren (vk) delen dit scherm. Elk spel is CijferSpel(id, naam). Puzzels: core.js, moeilijkheid: levels.js, plaatjes: pics.js.
   ================================================================ */
const CijferSpel = (T, NAME) => {
  const C = CijferCore, LV = CIJFER[T], PER = CIJFER.per, TOTAL = LV.length * PER, BIN = T === 'gw' || T === 'vk', $i = n => $('#' + T + n);
  const PAL = { r: '#e2574c', o: '#f08a3c', y: '#f2b632', g: '#58a94f', d: '#2f7a4d', b: '#3f7fd6', l: '#8cc6f2', n: '#94633c', k: '#2c3142', w: '#b9c2d3', p: '#ee8fb4', v: '#8d6fd8', s: '#ecc99b' };
  const TXT = {
    si: { rules: ['Zet in elk leeg vakje een cijfer van <b>1 tot en met 9</b>.', 'Elke rij en elke kolom telt op tot het <b>totaal aan de buitenkant</b>.', 'In een rij of kolom komt een cijfer maar <b>één keer</b> voor.'], more: ['Tik op een vakje en daarna op een cijfer. Met <b>Potlood</b> zet je kleine cijfers neer om te onthouden wat nog kan.'],
      ex: { t: 'si', n: 3, sol: [4, 1, 7, 2, 5, 3, 6, 8, 9], given: { 0: 4, 4: 5, 8: 9 } }, start: 'Tik op een leeg vakje en kies een cijfer.' },
    gw: { rules: ['Alle cijfers staan er al, maar het zijn er <b>te veel</b>.', 'Streep cijfers weg tot elke rij en kolom optelt tot het <b>totaal aan de buitenkant</b>.'], more: ['Onder het totaal staat hoeveel er nog af moet. Met <b>Houden</b> zet je een kring om een cijfer dat zeker blijft staan; een vakje lang ingedrukt houden doet hetzelfde.'],
      ex: { t: 'gw', n: 3, num: [5, 3, 8, 2, 7, 4, 6, 1, 9], sol: [1, 0, 1, 0, 1, 1, 1, 1, 0] }, start: 'Tik op een cijfer om het weg te strepen.' },
    wo: { rules: ['In elk vakje staat een toren. In een rij of kolom komt elke <b>hoogte</b> één keer voor.', 'Het cijfer aan de buitenkant zegt <b>hoeveel torens je ziet</b> vanaf die kant.', 'Een hoge toren verbergt alle <b>lagere torens erachter</b>.'], more: ['Tik op een vakje en daarna op een hoogte. Met <b>Potlood</b> zet je kleine cijfers neer. Staat er buiten niets, dan weet je dat aantal niet.'],
      ex: { t: 'wo', n: 4, sol: [2, 1, 4, 3, 3, 4, 1, 2, 1, 3, 2, 4, 4, 2, 3, 1], given: {} }, start: 'Tik op een vakje en kies een hoogte.' },
    vk: { rules: ['Kleur vakjes tot er een <b>plaatje</b> ontstaat.', 'De cijfers aan de buitenkant zeggen hoeveel vakjes je <b>achter elkaar</b> kleurt.', 'Staan er meer cijfers, dan zit er tussen de groepjes minstens <b>één leeg vakje</b>.'], more: ['Veeg om meer vakjes tegelijk te kleuren. Met <b>Kruisje</b> onthoud je welke vakjes leeg blijven; een vakje lang ingedrukt houden doet hetzelfde.'],
      ex: { t: 'vk', n: 5, sol: [0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0, 0, 0, 1, 0, 0] }, start: 'Tik op een vakje om het te kleuren, of veeg.' },
  }[T];
  const MODES = { si: [['put', 'Cijfer'], ['note', '✎ Potlood']], wo: [['put', 'Hoogte'], ['note', '✎ Potlood']], gw: [['0', '✕ Wegstrepen'], ['1', '○ Houden']], vk: [['1', '■ Kleuren'], ['0', '✕ Kruisje']] }[T];
  const OPTS = [['sound', 'Geluidseffecten'], ['music', 'Achtergrondmuziek'], T === 'vk' ? ['auto', 'Kruisjes in een volle rij'] : T === 'wo' ? ['mark', 'Goed en fout aan de rand tonen'] : ['mark', 'Tonen hoeveel er nog over is']];

  /* ---------- instellingen en voortgang ---------- */
  const opt = Object.assign({ sound: true, mark: true, auto: true, lv: 0 }, store.get(T + '.settings', {})); if (!LV[opt.lv]) opt.lv = 0;
  if (opt.music === undefined) opt.music = opt.sound !== false; Sfx.gate(T, () => opt.music !== false);
  const saveOpt = () => store.set(T + '.settings', opt), sfx = n => { if (opt.sound) Sfx.play(T + n); };
  const stats = Object.assign({ solved: 0, clean: 0, expert: 0, done: {}, best: {}, daily: {}, dailyWon: 0, time: 0 }, store.get(T + '.stats', {}));
  const dayStr = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const fmtTime = s => { s = Math.max(0, Math.round(Number.isFinite(s) ? s : 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const starsHtml = k => [1, 2, 3].map(i => `<i class="${i <= k ? 'on' : ''}">★</i>`).join('');
  const puzzleOf = no => { if (T === 'vk') return C.picture(PICS[no]); return C.generate(T, LV[Math.floor(no / PER)], hash(T) + no * 104723); };
  const nextNo = lv => { for (let i = lv * PER; i < (lv + 1) * PER; i++) if (!stats.done[i]) return i; return -1; };

  /* ---------- stand: P is de puzzel, G dit spel (v = waarde per vakje, -1 = open). Het beeld wordt altijd uit P en G opgebouwd. ---------- */
  let P = null, G = null, sel = -1, mode = MODES[0][0], hint = null, endT = 0, okLines = 0;
  const box = $i('Box'), stage = $i('Stage'), scr = $('#' + T);
  const given = c => !!(P.given && P.given[c] !== undefined), live = () => !!(P && G && G.phase === 'play'), started = () => live() && G.undo.length > 0;
  const newG = x => Object.assign({ v: P.sol.map((v, c) => given(c) ? v : -1), notes: {}, undo: [], hints: 0, time: 0, phase: 'play', lv: 0, no: -1, daily: null }, x);
  const lineName = k => k < P.n ? `Rij ${k + 1}` : `Kolom ${k - P.n + 1}`, lijst = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' en ' + l[l.length - 1];

  function lineState(P, v, k) {                                     // { ok, bad, left } van een rij of kolom
    const cs = C.cellsOf(P.n, k), l = cs.map(c => v[c]), full = l.every(x => x >= 0), clue = P.clue[k];
    if (P.t === 'si') { const s = C.sum(l.filter(x => x > 0)), left = clue - s; return { ok: full && !left, bad: left < 0 || (full && left > 0) || (!full && left <= 0), left }; }
    if (P.t === 'gw') { const left = C.sum(cs.map(c => v[c] === 0 ? 0 : P.num[c])) - clue; return { ok: !left, bad: left < 0, left }; }
    if (P.t === 'wo') { const a = C.seen(l), b = C.seen([...l].reverse()), e = [!full ? 0 : !clue[0] || a === clue[0] ? 1 : -1, !full ? 0 : !clue[1] || b === clue[1] ? 1 : -1]; return { ok: full && e[0] + e[1] === 2, bad: e.includes(-1), e }; }
    const ok = JSON.stringify(C.runs(l.map(x => x === 1))) === JSON.stringify(clue); return { ok, bad: false };
  }
  /* ---------- tekenen; board() maakt ook het voorbeeld in de uitleg ---------- */
  const sides = P => P.t === 'wo' ? [1, 1] : P.t === 'vk' ? [1, 0] : [0, 1];
  function board(P, tag) {
    const n = P.n, [a, b] = sides(P); let h = '';
    for (let k = 0; k < 2 * n; k++) for (const e of a && b ? [0, 1] : [0]) {
      const pos = k < n ? `grid-area:${k + 1 + a}/${a && !e ? 1 : n + 1 + a}` : `grid-area:${a && !e ? 1 : n + 1 + a}/${k - n + 1 + a}`; h += `<${tag} class="cz-k ${k < n ? 'rij' : 'kol'}" data-k="${k}" data-e="${e}" style="${pos}"></${tag}>`;
    }
    const st = n % 4 ? 5 : 4;
    for (let c = 0; c < n * n; c++) { const y = Math.floor(c / n), x = c % n; h += `<${tag} class="cz-c${(x + 1) % st === 0 && x < n - 1 ? ' vr' : ''}${(y + 1) % st === 0 && y < n - 1 ? ' vb' : ''}" data-c="${c}" style="grid-area:${y + 1 + a}/${x + 1 + a}"></${tag}>`; }
    return h;
  }
  function paint(el, P, v, x = {}) {
    const n = P.n, set = (b, cls, html) => { const s = cls + '|' + html; if (b._s === s) return false; b._s = s; const keep = b.className.match(/ v[rb]\b/g); b.className = cls + (keep ? keep.join('') : ''); b.innerHTML = html; return true; };
    const selL = x.sel >= 0 ? C.linesOf(n, x.sel) : [], hl = x.hint && x.hint.k !== undefined ? C.cellsOf(n, x.hint.k) : [], hc = x.hint ? x.hint.wrong !== undefined ? [x.hint.wrong] : x.hint.cells.map(q => q[0]) : [];
    const dup = new Set(); if (!BIN) for (let k = 0; k < 2 * n; k++) { const cs = C.cellsOf(n, k); cs.forEach((c, i) => cs.forEach((d, j) => { if (i !== j && v[c] > 0 && v[c] === v[d]) dup.add(c); })); }
    for (const b of el.children) {
      if (b.dataset.k !== undefined) {
        const k = +b.dataset.k, e = +b.dataset.e, clue = P.clue[k], s = x.st[k], g = P.t === 'wo' ? s.e[e] : s.ok ? 1 : s.bad ? -1 : 0, show = x.mark !== false;
        const html = P.t === 'vk' ? (clue.length ? clue : [0]).map(r => `<i>${r}</i>`).join('') : P.t === 'wo' ? clue[e] || '' : `<b>${clue}</b>${show && !x.mini ? `<small>${s.ok ? '✓' : s.left > 0 ? 'nog ' + s.left : s.left < 0 ? '+' + -s.left : ''}</small>` : ''}`;
        set(b, `cz-k ${k < n ? 'rij' : 'kol'}${show && g > 0 && !x.mini && (P.t !== 'wo' || clue[e]) ? ' ok' : show && g < 0 ? ' bad' : ''}${selL.includes(k) || x.hint && x.hint.k === k ? ' hl' : ''}`, html);
        if (!x.mini) b.setAttribute('aria-label', `${k < n ? 'Rij' : 'Kolom'} ${k % n + 1}: ${P.t === 'wo' ? clue[e] ? clue[e] + ' torens te zien' : 'aantal onbekend' : P.t === 'vk' ? clue.join(', ') || 0 : 'totaal ' + clue}`); continue;
      }
      const c = +b.dataset.c, w = v[c], gv = !!(P.given && P.given[c] !== undefined), nt = w < 0 && x.notes && x.notes[c] || [];
      const cls = ['cz-c', gv ? 'vast' : '', w >= 0 ? 'v' + w : '', c === x.sel ? 'sel' : '', selL.length && selL.some(k => C.cellsOf(n, k).includes(c)) || hl.includes(c) ? 'lijn' : '', dup.has(c) ? 'dup' : '', hc.includes(c) ? 'wijs' : '', !BIN && x.sel >= 0 && w > 0 && w === v[x.sel] ? 'gelijk' : ''].filter(Boolean).join(' ');
      const html = P.t === 'vk' ? (w === 1 ? '<span class="in"></span>' : w === 0 && !x.mini ? '<span class="kr"></span>' : '') : `<span class="in">${P.t === 'gw' ? `<b>${P.num[c]}</b>` : w > 0 ? (P.t === 'wo' ? `<i class="tor" style="--h:${w / n}"></i>` : '') + `<b>${w}</b>` : nt.length ? `<span class="nt">${nt.map(q => `<i>${q}</i>`).join('')}</span>` : ''}</span>`;
      const ch = set(b, cls, html); if (ch && !x.mini) b.setAttribute('aria-label', `Rij ${Math.floor(c / n) + 1}, kolom ${c % n + 1}: ${P.t === 'gw' ? P.num[c] + (w === 0 ? ', weg' : w === 1 ? ', houden' : '') : P.t === 'vk' ? ['kruisje', 'gekleurd'][w] || 'open' : w > 0 ? w : 'leeg'}`);
    }
  }
  function size(el, P, W, H, max) {                                 // grootste vakjes die passen
    const n = P.n, [a, b] = sides(P); let cs = max, kw = 0, kh = 0, fs = 0;
    for (; cs > 12; cs -= .5) {
      if (P.t === 'vk') { fs = Math.max(12, Math.min(17, cs * .5)); kw = Math.max(...P.clue.slice(0, n).map(c => c.length)) * fs * .92 + 10; kh = Math.max(...P.clue.slice(n).map(c => c.length)) * fs * 1.12 + 8; }
      else { kw = kh = P.t === 'wo' ? Math.max(24, Math.min(38, cs * .6)) : Math.max(44, Math.min(64, cs)); fs = P.t === 'wo' ? 18 : Math.min(22, cs * .42); }
      if (n * cs + (a + b) * kw <= W && n * cs + (a + b) * kh <= H) break;
    }
    const t = (h, k) => `${a ? k + 'px ' : ''}repeat(${n},${cs}px)${b ? ' ' + k + 'px' : ''}`; el.style.gridTemplateColumns = t(0, kw); el.style.gridTemplateRows = t(0, kh); el.style.setProperty('--cs', cs + 'px'); el.style.setProperty('--fs', fs + 'px');
  }
  function fit() {
    if (current !== T || !P) return; const land = innerWidth > innerHeight * 1.1; scr.classList.toggle('land', land);
    const r = stage.getBoundingClientRect(); if (r.width < 60 || r.height < 60) return; size(box, P, r.width - 16, r.height - 12, 84);
  }
  function build() { box.className = 'cz-box cz-' + T; box.innerHTML = board(P, 'button'); fit(); }
  function render() {
    if (!P || !G) return; const st = C.range(2 * P.n).map(k => lineState(P, G.v, k)); okLines = st.filter(s => s.ok).length;
    paint(box, P, G.v, { sel, hint, notes: G.notes, st, mark: T === 'vk' || opt.mark !== false });
    $i('Title').textContent = G.daily ? 'Puzzel van de dag' : G.no >= 0 ? `Puzzel ${G.no + 1}` : 'Losse puzzel'; $i('Sub').textContent = `${CIJFER.names[G.lv]} · ${P.n} bij ${P.n}`;
    scr.querySelectorAll('[data-m]').forEach(b => { b.classList.toggle('on', b.dataset.m === mode); b.setAttribute('aria-pressed', b.dataset.m === mode); }); $i('Undo').disabled = !G.undo.length;
    if (!BIN) { const used = sel >= 0 && !given(sel) ? new Set(C.linesOf(P.n, sel).flatMap(k => C.cellsOf(P.n, k)).filter(c => c !== sel).map(c => G.v[c])) : new Set(); $i('Keys').querySelectorAll('[data-d]').forEach(b => { const d = +b.dataset.d; b.classList.toggle('uit', used.has(d)); b.classList.toggle('on', sel >= 0 && d > 0 && (mode === 'note' ? (G.notes[sel] || []).includes(d) : G.v[sel] === d)); }); }
    clockText();
  }
  function keys() { if (BIN) return; const m = T === 'wo' ? P.n : 9; $i('Keys').className = 'cz-keys' + (m > 7 ? ' twee' : ''); $i('Keys').innerHTML = C.range(m).map(i => `<button data-d="${i + 1}">${i + 1}</button>`).join('') + '<button data-d="0" aria-label="Vakje leegmaken">⌫</button>'; }
  const clockText = () => { $i('Clock').textContent = fmtTime(G ? G.time : 0); };
  let toastT = 0; function say(t, ms = 2600) { const el = $i('Toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), ms); }
  const shake = el => { if (!el) return; el.classList.remove('cz-shake'); void el.offsetWidth; el.classList.add('cz-shake'); };

  /* ---------- klok en bewaren ---------- */
  let clockT = 0, last = 0, saveT = 0;
  function tick() { const t = performance.now(), dt = (t - last) / 1000; last = t; if (current === T && live() && !document.hidden && !anyModal() && dt > 0 && dt < 5) G.time += dt; if (G) clockText(); }
  function startClock() { last = performance.now(); clearInterval(clockT); clockT = setInterval(tick, 500); }
  function stopClock() { if (clockT) tick(); clearInterval(clockT); clockT = 0; }
  function saveNow() { clearTimeout(saveT); if (live()) store.set(T + '.save', { P, G: Object.assign({}, G, { undo: G.undo.slice(-20) }) }); }
  const save = () => { clearTimeout(saveT); saveT = setTimeout(saveNow, 250); };
  document.addEventListener('visibilitychange', () => { if (current !== T) return; if (document.hidden) { tick(); saveNow(); } else last = performance.now(); });
  function restoreSaved(sv) {
    if (!sv || !sv.P || !sv.G || sv.P.t !== T || C.verify(sv.P).length) return false;
    P = sv.P; const N = P.n * P.n, top = T === 'si' ? 9 : P.n, okV = v => Number.isInteger(v) && (BIN ? v === 0 || v === 1 : v >= 1 && v <= top), okL = l => Array.isArray(l) && l.length === N, clean = l => l.map((v, c) => given(c) ? P.sol[c] : okV(v) ? v : -1), okN = o => o && typeof o === 'object' ? o : {};
    G = newG(sv.G); if (!okL(G.v)) return false; G.v = clean(G.v); G.notes = okN(G.notes); for (const k in G.notes) if (!Array.isArray(G.notes[k])) delete G.notes[k];
    G.undo = (Array.isArray(G.undo) ? G.undo : []).filter(s => { try { const u = JSON.parse(s); return okL(u[0]) && okN(u[1]) === u[1]; } catch (e) { return false; } });
    if (!Number.isFinite(G.time) || G.time < 0) G.time = 0; if (!LV[G.lv]) G.lv = 0; if (!Number.isInteger(G.no) || G.no >= TOTAL) G.no = -1; G.phase = 'play'; sel = -1; mode = MODES[0][0]; clean0(); keys(); build(); return !won();
  }

  /* ---------- spelen ---------- */
  function clean0() { hint = null; $i('Hintbox').classList.remove('show'); $i('Conf').innerHTML = ''; clearTimeout(toastT); $i('Toast').classList.remove('show'); scr.classList.remove('klaar'); }
  function begin(p, x) {
    if (!p) { say('Deze puzzel kon niet worden gemaakt. Probeer een andere.'); return; }
    clearTimeout(endT); closeModals(); P = p; G = newG(x); sel = -1; mode = MODES[0][0]; clean0(); keys(); build(); render(); requestAnimationFrame(fit); startClock(); save();
    if (!stats.solved && !opt.uitleg) { opt.uitleg = 1; saveOpt(); openModal(T + 'HelpModal'); } else if (stats.solved < 2) say(TXT.start, 3500);
  }
  const startNo = no => begin(puzzleOf(no), { no, lv: Math.floor(no / PER) });
  const startFree = lv => begin(C.generate(T, LV[lv], (Math.random() * 4294967296) >>> 0), { lv });
  const startDaily = () => { const d = dayStr(), s = hash(T + d), lv = 1 + s % 2; begin(C.generate(T, LV[lv], s), { lv, daily: d }); };
  const snap = () => { G.undo.push(JSON.stringify([G.v, G.notes])); if (G.undo.length > 80) G.undo.shift(); };
  function undo() { if (!live() || !G.undo.length) return; [G.v, G.notes] = JSON.parse(G.undo.pop()); hideHint(); sfx('Note'); render(); save(); }
  const won = () => T === 'gw' ? G.v.every((v, c) => (v === 0) === (P.sol[c] === 0)) : T === 'vk' ? G.v.every((v, c) => (v === 1) === (P.sol[c] === 1)) : G.v.every((v, c) => v === P.sol[c]);
  function after(snd) {                                             // na elke zet: beeld, geluid, klaar?
    const was = okLines; hint = null; $i('Hintbox').classList.remove('show'); render(); if (won()) { finish(); return; } sfx(okLines > was && opt.mark !== false ? 'Line' : snd); save();
    if (!BIN && G.v.every(v => v > 0)) { sfx('No'); say('Nog niet alles klopt. Met de hint zoek je de fout.', 4000); }
  }
  function digit(d) {
    if (!live()) return; if (sel < 0) { say('Tik eerst op een vakje.'); return; } if (given(sel)) { say('Dit cijfer hoort bij de opgave en ligt vast.'); shake(cellEl(sel)); return; }
    const c = sel; if (d === 0) { if (G.v[c] < 0 && !G.notes[c]) return; snap(); G.v[c] = -1; delete G.notes[c]; after('Note'); return; }
    if (mode === 'note') { snap(); G.v[c] = -1; const l = G.notes[c] || []; G.notes[c] = l.includes(d) ? l.filter(q => q !== d) : [...l, d].sort(); if (!G.notes[c].length) delete G.notes[c]; after('Note'); return; }
    snap(); if (G.v[c] === d) G.v[c] = -1; else { G.v[c] = d; delete G.notes[c]; for (const k of C.linesOf(P.n, c)) for (const q of C.cellsOf(P.n, k)) if (G.notes[q]) { G.notes[q] = G.notes[q].filter(x => x !== d); if (!G.notes[q].length) delete G.notes[q]; } }
    vibrate(8); after('Put');
  }
  function crosses(c) { if (T !== 'vk' || opt.auto === false) return; for (const k of C.linesOf(P.n, c)) if (lineState(P, G.v, k).ok) for (const q of C.cellsOf(P.n, k)) if (G.v[q] < 0) G.v[q] = 0; }
  const cellEl = c => box.querySelector(`[data-c="${c}"]`);
  function mark(c, m) { if (!live()) return; snap(); G.v[c] = G.v[c] === m ? -1 : m; if (T === 'vk' && G.v[c] === 1) crosses(c); vibrate(8); after(G.v[c] < 0 ? 'Note' : 'Put'); }
  function tapCell(c) { if (!live()) return; if (BIN) { mark(c, +mode); return; } hideHint(); sel = sel === c ? -1 : c; sfx('Pick'); render(); }
  function tapClue(k, e) {
    if (!live()) return; const s = lineState(P, G.v, k), q = P.clue[k], nm = lineName(k), kant = (k < P.n ? ['links', 'rechts'] : ['boven', 'onderen'])[e];
    say(T === 'si' ? `${nm} telt op tot ${q}. ${s.ok ? 'Dat klopt.' : s.left < 0 ? `Dat is nu ${-s.left} te veel.` : `Nog ${s.left} te gaan.`}` : T === 'gw' ? `${nm} telt op tot ${q}. ${s.ok ? 'Dat klopt.' : s.left < 0 ? `Er is ${-s.left} te veel weggestreept.` : `Er moet nog ${s.left} af.`}`
      : T === 'wo' ? (q[e] ? `${nm}: van ${kant} zie je ${q[e]} ${q[e] === 1 ? 'toren' : 'torens'}.` : `${nm}: het aantal van ${kant} weet je niet.`) : q.length ? `${nm}: ${q.length === 1 ? `${q[0]} achter elkaar` : `groepjes van ${lijst(q)}`}.` : `${nm} blijft leeg.`, 3200);
  }
  function finish() {
    const g = G, t = Math.max(1, Math.round(G.time)), st = G.hints ? G.hints > 3 ? 1 : 2 : 3, prev = stats.best[G.lv];
    G.phase = 'done'; stopClock(); clearTimeout(saveT); store.del(T + '.save'); stats.solved++; stats.time += t; if (st === 3) stats.clean++; if (G.lv === 3) stats.expert++; if (!prev || t < prev) stats.best[G.lv] = t;
    if (G.no >= 0) { const o = stats.done[G.no]; stats.done[G.no] = { s: Math.max(st, o ? o.s : 0), t: Math.min(t, o ? o.t : t) }; }
    if (G.daily && !stats.daily[G.daily]) { stats.daily[G.daily] = t; stats.dailyWon++; const l = Object.keys(stats.daily).sort(); while (l.length > 60) delete stats.daily[l.shift()]; }
    store.set(T + '.stats', stats); G.res = { t, st, rec: !!prev && t < prev }; sel = -1; if (BIN) G.v = P.sol.slice(); render(); scr.classList.add('klaar');
    box.querySelectorAll('.cz-c').forEach(b => { const c = +b.dataset.c, i = b.querySelector('.in'); if (!i) return; i.style.animationDelay = (Math.floor(c / P.n) + c % P.n) * 45 + 'ms'; if (P.pic) i.style.background = PAL[P.pic[c]]; });
    $i('Toast').classList.remove('show'); sfx('Win'); vibrate(30); const cl = ['#f2b632', '#ee8fb4', '#8cc6f2', '#8d6fd8', '#58a94f'];
    $i('Conf').innerHTML = C.range(36).map(i => `<i style="left:${(Math.random() * 100).toFixed(1)}%;background:${cl[i % 5]};animation-duration:${(2 + Math.random() * 1.4).toFixed(2)}s;animation-delay:${(Math.random() * .5).toFixed(2)}s;--dx:${((Math.random() - .5) * 80).toFixed(0)}px;--r:${(360 + Math.random() * 720).toFixed(0)}deg"></i>`).join('');
    endT = setTimeout(() => { if (G === g && current === T) openEnd(); }, 2100);
  }
  const picSvg = (p, col) => { const r = p.r || C.range(P.n).map(y => P.sol.slice(y * P.n, y * P.n + P.n).map(v => v ? '#' : '.').join('')), n = r.length; return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" aria-hidden="true">${r.map((l, y) => [...l].map((q, x) => q === '.' ? '' : `<path fill="${PAL[q] || col}" d="M${x} ${y}h1v1h-1z"/>`).join('')).join('')}</svg>`; };
  function openEnd() {
    const { t, st, rec } = G.res, nx = G.no >= 0 ? nextNo(G.lv) : -1; $i('EndStars').innerHTML = starsHtml(st);
    if (T === 'vk') $i('EndPic').innerHTML = picSvg(P.pic ? PICS[G.no] : {}, '#58a94f'); $i('EndPic').hidden = T !== 'vk';
    $i('EndTitle').textContent = P.name || 'Opgelost!'; $i('EndText').textContent = st === 3 ? 'Helemaal zelf opgelost, zonder hint.' : `Opgelost met ${G.hints} ${G.hints === 1 ? 'hint' : 'hints'}.`;
    $i('EndStats').innerHTML = [[fmtTime(t), rec ? 'Nieuw record' : 'Tijd'], [fmtTime(stats.best[G.lv]), 'Beste tijd'], [stats.solved, 'Opgelost']].map(([b, l]) => `<div><b>${b}</b><small>${l}</small></div>`).join('');
    $i('EndNext').textContent = G.no >= 0 && nx >= 0 ? `Puzzel ${nx + 1} ▶` : G.no >= 0 ? 'Kies een puzzel ▶' : 'Nieuwe puzzel ▶'; openModal(T + 'EndModal');
  }

  /* ---------- hint: één rij of kolom waarin nu iets vastligt, en waarom ---------- */
  function why(h) {
    const k = h.k, q = P.clue[k], cs = C.cellsOf(P.n, k), nm = lineName(k), s = lineState(P, G.v, k), open = cs.filter(c => G.v[c] < 0).length, cross = k < P.n ? 'kolommen' : 'rijen', d = h.cells[0][1];
    if (T === 'si') return [`${nm} telt op tot ${q}. ${open === P.n ? '' : `Er staat al ${q - s.left}. `}Dus nog ${s.left} over ${open} ${open === 1 ? 'vakje' : 'vakjes'}.`, h.deep ? `Kijk ook naar de ${cross}: die sluiten cijfers uit. Dan past hier alleen een ${d}.` : `Op dit vakje past dan alleen een ${d}.`];
    if (T === 'wo') { const z = (k < P.n ? ['links', 'rechts'] : ['boven', 'onderen']).map((w, e) => q[e] ? `van ${w} ${q[e]}` : '').filter(Boolean); return [z.length ? `${nm}: je ziet ${z.join(' en ')}.` : `${nm}: elke hoogte komt één keer voor.`, h.deep ? `Kijk ook wat er in de ${cross} nog kan. Dan past hier alleen hoogte ${d}.` : `Op dit vakje past dan alleen hoogte ${d}.`]; }
    const A = h.cells.filter(x => x[1]).map(x => x[0]), B = h.cells.filter(x => !x[1]).map(x => x[0]), deep = h.deep ? [`Kijk ook wat er in de ${cross} nog kan.`] : [];
    if (T === 'gw') return [`${nm} telt op tot ${q}. ${s.left > 0 ? `Er moet nog ${s.left} af.` : 'Dat klopt al.'}`, ...deep, `Hoe je het ook uitrekent: ${[B.length ? `${lijst(B.map(c => P.num[c]))} ${B.length > 1 ? 'gaan' : 'gaat'} weg` : '', A.length ? `${lijst(A.map(c => P.num[c]))} ${A.length > 1 ? 'blijven' : 'blijft'} staan` : ''].filter(Boolean).join(' en ')}.`];
    return [q.length ? `${nm} heeft ${q.length === 1 ? `één groepje van ${q[0]}` : `groepjes van ${lijst(q)}`}.` : `${nm} blijft helemaal leeg.`, ...deep, `Hoe je ze ook legt: ${[A.length ? `${A.length} ${A.length > 1 ? 'vakjes zijn' : 'vakje is'} zeker gekleurd` : '', B.length ? `${B.length} ${B.length > 1 ? 'vakjes blijven' : 'vakje blijft'} zeker leeg` : ''].filter(Boolean).join(' en ')}.`];
  }
  function useHint() {
    if (!live() || anyModal() || hint) return; clearTimeout(toastT); $i('Toast').classList.remove('show'); const h = C.nextHint(P, G.v); if (!h) return;
    G.hints++; hint = h; sel = -1; sfx('Hint'); render(); const w = h.wrong !== undefined;
    $i('Hintbox').innerHTML = `<b>${w ? 'Dit vakje klopt niet' : 'Kijk naar ' + lineName(h.k).toLowerCase()}</b>${(w ? ['Hier loopt het spoor dood. Maak het vakje leeg en kijk opnieuw.'] : why(h)).map(t => `<p>${t}</p>`).join('')}<div class="cz-hb"><button data-h="no">${w ? 'Laat staan' : 'Zelf invullen'}</button><button data-h="go" class="primary">${w ? 'Maak leeg' : 'Vul in'}</button></div>`;
    $i('Hintbox').classList.add('show'); save();
  }
  function hideHint() { hint = null; $i('Hintbox').classList.remove('show'); }
  $i('Hintbox').addEventListener('click', e => {
    const b = e.target.closest('[data-h]'); if (!b || !hint || !live()) return; const h = hint; hideHint(); if (b.dataset.h === 'no') { render(); return; }
    snap(); if (h.wrong !== undefined) G.v[h.wrong] = -1; else for (const [c, v] of h.cells) { G.v[c] = v; delete G.notes[c]; } if (T === 'vk' && h.cells) h.cells.forEach(x => { if (x[1]) crosses(x[0]); }); after('Put');
  });

  /* ---------- bediening: tikken, vegen (vk) en lang indrukken ---------- */
  let D = null, holdT = 0;
  const cellAt = e => { const b = document.elementFromPoint(e.clientX, e.clientY), q = b && b.closest && b.closest('[data-c]'); return q && box.contains(q) ? +q.dataset.c : -1; };
  box.addEventListener('pointerdown', e => {
    clearTimeout(holdT); D = null; const b = e.target.closest('[data-c]'); if (!b || !live() || (e.pointerType === 'mouse' && e.button)) return; const c = +b.dataset.c; D = { c, x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
    try { box.releasePointerCapture(e.pointerId); b.releasePointerCapture(e.pointerId); } catch (x) { /* niet vastgehouden */ }
    if (BIN) holdT = setTimeout(() => { if (D && !D.moved) { D = null; mark(c, 1 - +mode); vibrate(12); } }, 420);
  });
  window.addEventListener('pointermove', e => {
    if (!D || e.pointerId !== D.id || current !== T || !live()) return; if (!D.moved && Math.hypot(e.clientX - D.x, e.clientY - D.y) < 10) return; clearTimeout(holdT); if (T !== 'vk') { D.moved = true; return; }
    const n = P.n; let c = cellAt(e); if (c < 0) return;
    if (!D.moved) { if (c === D.c) return; D.moved = true; D.from = G.v[D.c]; D.to = D.from === +mode ? -1 : +mode; D.row = Math.abs(e.clientX - D.x) >= Math.abs(e.clientY - D.y); D.at = D.c; snap(); hideHint(); G.v[D.c] = D.to; }
    c = D.row ? Math.floor(D.c / n) * n + c % n : Math.floor(c / n) * n + D.c % n; const step = D.row ? 1 : n; let ch = false;   // de streek blijft in één rij of kolom
    for (let q = D.at; ; q += Math.sign(c - D.at) * step) { if (G.v[q] === D.from) { G.v[q] = D.to; ch = true; } if (q === c) break; } D.at = c; if (ch) sfx('Pick'); render();
  });
  const up = e => {
    clearTimeout(holdT); const d = D; if (!d || e.pointerId !== d.id) return; D = null; if (current !== T || !live()) return; if (T === 'vk' && d.moved) { const n = P.n; if (d.to === 1) C.cellsOf(n, d.row ? Math.floor(d.c / n) : n + d.c % n).forEach(crosses); after('Put'); return; }
    if (e.type === 'pointerup' && !d.moved) tapCell(d.c);
  };
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); box.addEventListener('contextmenu', e => e.preventDefault());
  box.addEventListener('click', e => { const k = e.target.closest('[data-k]'), b = e.target.closest('[data-c]'); if (k) tapClue(+k.dataset.k, +k.dataset.e); else if (b && e.detail === 0) tapCell(+b.dataset.c); });
  $i('Side').addEventListener('click', e => { const m = e.target.closest('[data-m]'), d = e.target.closest('[data-d]'); if (m) { mode = m.dataset.m; sfx('Pick'); render(); } else if (d) digit(+d.dataset.d); });
  document.addEventListener('keydown', e => { if (current !== T || !live() || anyModal() || BIN) return; if (/^[1-9]$/.test(e.key) && +e.key <= (T === 'wo' ? P.n : 9)) digit(+e.key); else if (e.key === 'Backspace' || e.key === 'Delete') digit(0); });
  $i('Undo').addEventListener('click', undo); $i('Hint').addEventListener('click', useHint); $i('Back').addEventListener('click', () => leave());
  $i('Menu').addEventListener('click', () => { if (!live()) return; hideHint(); render(); $i('PInfo').textContent = `${$i('Title').textContent} · ${CIJFER.names[G.lv].toLowerCase()}, ${P.n} bij ${P.n}`; renderOpts(); openModal(T + 'PauseModal'); });
  window.addEventListener('resize', () => { if (current === T) setTimeout(fit, 60); });

  /* ---------- vensters ---------- */
  const renderOpts = () => { $i('Opts').innerHTML = $i('POpts').innerHTML = OPTS.map(([k, l]) => `<div class="opt"><div class="opt-label">${l}</div><div class="seg">${[[true, 'Aan'], [false, 'Uit']].map(([v, t]) => `<button data-k="${k}" data-v="${v}" class="${(opt[k] !== false) === v ? 'on' : ''}">${t}</button>`).join('')}</div></div>`).join(''); };
  document.querySelectorAll(`[data-cz="${T}"]`).forEach(u => {
    const X = Object.assign({}, TXT.ex), n = X.n; X.clue = C.range(2 * n).map(k => { const l = C.cellsOf(n, k).map(c => X.sol[c]); return T === 'si' ? C.sum(l) : T === 'gw' ? C.sum(C.cellsOf(n, k).map(c => X.sol[c] * X.num[c])) : T === 'vk' ? C.runs(l) : [C.seen(l), C.seen([...l].reverse())]; });
    u.innerHTML = `<div class="cz-box cz-mini cz-${T}">${board(X, 'span')}</div><p class="cz-ex">Zo ziet een opgeloste puzzel eruit.</p><ul>${TXT.rules.concat(u.dataset.all ? TXT.more : []).map(t => `<li>${t}</li>`).join('')}</ul>`;
    paint(u.firstChild, X, X.sol, { mini: true, st: C.range(2 * n).map(k => lineState(X, X.sol, k)) }); size(u.firstChild, X, 230, 190, 50);
  });
  function renderStart() {
    const img = $i('HeroImg'); if (!img.src && typeof GameIcons !== 'undefined') img.src = GameIcons.url(T);
    const lv = live(), go = '<em>Speel ▶</em>'; $i('Cont').hidden = !lv; if (lv) $i('Cont').innerHTML = `<span class="ic">🧩</span><span class="tx"><b>Verder puzzelen</b><small>${$i('Title').textContent} · ${P.n} bij ${P.n} · ${fmtTime(G.time)}</small></span><em>Verder ▶</em>`;
    const done = stats.daily[dayStr()]; $i('Daily').innerHTML = `<span class="ic">📅</span><span class="tx"><b>Puzzel van de dag</b><small>${new Date().toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' })}</small></span>${done ? `<em>✓ ${fmtTime(done)}</em>` : go}`; $i('Daily').classList.toggle('done', !!done);
    const n = LV[opt.lv].n, nx = nextNo(opt.lv), from = opt.lv * PER, dn = C.range(PER).filter(i => stats.done[from + i]).length;
    $i('Lv').innerHTML = CIJFER.names.map((t, i) => `<button data-lv="${i}" class="${i === opt.lv ? 'on' : ''}">${t}</button>`).join(''); $i('Lbl').textContent = `${n} bij ${n} vakjes · ${dn} van ${PER} opgelost`;
    $i('Nos').innerHTML = C.range(PER).map(i => { const no = from + i, r = stats.done[no]; return `<button data-no="${no}" class="${no === nx ? 'next' : ''}" aria-label="Puzzel ${no + 1}${r ? ', opgelost, ' + r.s + ' sterren' : ''}">${r && T === 'vk' ? picSvg(PICS[no]) : no + 1}<small>${r ? starsHtml(r.s) : ''}</small></button>`; }).join('');
    $i('Free').innerHTML = `<span class="ic">🎲</span><span class="tx"><b>Losse puzzel</b><small>${CIJFER.names[opt.lv]}, elke keer een nieuwe${T === 'vk' ? ' figuur' : ''}</small></span>${go}`;
    renderOpts(); $i('Stats').innerHTML = [['Opgelost', stats.solved], ['Zonder hint', stats.clean], ['Dagpuzzels', stats.dailyWon]].map(([l, v]) => `<div class="stat"><b>${v}</b><small>${l}</small></div>`).join(''); $i('Go').textContent = `Puzzel ${(nx < 0 ? from : nx) + 1} ▶`;
  }
  function openStart() { hideHint(); renderStart(); openModal(T + 'StartModal'); }
  async function sure(fn) { if (started() && !(await askConfirm('Nieuwe puzzel?', 'Je stopt met de puzzel waar je nu aan werkt.', 'Nieuwe puzzel'))) { openStart(); return; } fn(); }
  const onOpt = e => { const b = e.target.closest('[data-k]'); if (!b) return; opt[b.dataset.k] = b.dataset.v === 'true'; saveOpt(); renderOpts(); render(); Sfx.refresh && Sfx.refresh(); }, resume = () => { closeModals(); last = performance.now(); };
  const on = (n, fn) => $i(n).addEventListener('click', fn), pick = (n, a, fn) => on(n, e => { const b = e.target.closest(`[data-${a}]`); if (b) fn(+b.dataset[a]); });
  on('Opts', onOpt); on('POpts', onOpt); pick('Lv', 'lv', v => { opt.lv = v; saveOpt(); renderStart(); }); pick('Nos', 'no', no => sure(() => startNo(no)));
  on('Free', () => sure(() => startFree(opt.lv))); on('Daily', () => { if (live() && G.daily === dayStr()) { resume(); return; } sure(startDaily); }); on('Go', () => { const nx = nextNo(opt.lv); sure(() => startNo(nx < 0 ? opt.lv * PER : nx)); });
  on('Cont', resume); on('StartBack', () => leave()); on('HelpGo', () => { resume(); say(TXT.start, 3500); }); on('PResume', resume); on('PQuit', () => leave()); on('PList', () => { closeModals(); openStart(); });
  on('PRestart', async () => { closeModals(); if (started() && !(await askConfirm('Opnieuw beginnen?', 'Alles wat je hebt ingevuld gaat weg.', 'Opnieuw'))) return; begin(P, { no: G.no, lv: G.lv, daily: G.daily }); });
  on('EndMenu', () => { closeModals(); openStart(); }); on('EndNext', () => { if (G.no < 0) { startFree(G.lv); return; } const nx = nextNo(G.lv); if (nx >= 0) startNo(nx); else { closeModals(); openStart(); } });

  function enter() {
    show(T); if (!live()) { P = G = null; const sv = store.get(T + '.save', null); if (sv) { let ok = false; try { ok = restoreSaved(sv); } catch (e) { /* onleesbaar */ } if (!ok) { P = G = null; store.del(T + '.save'); } } }
    if (live()) { fit(); render(); startClock(); requestAnimationFrame(fit); }
    else { P = puzzleOf(Math.max(opt.lv * PER, nextNo(opt.lv))); G = newG({ lv: opt.lv, phase: 'done' }); clean0(); sel = -1; keys(); build(); render(); openStart(); }
  }
  function leave() { if (hint) { hideHint(); render(); return; } clearTimeout(holdT); D = null; stopClock(); saveNow(); clearTimeout(endT); closeModals(); clean0(); if (!live()) P = G = null; show('menu'); refreshMenu(); }

  window['__' + T] = {                                              // voor de tests
    get P() { return P; }, get G() { return G; }, get sel() { return sel; }, get hint() { return hint; }, get mode() { return mode; }, stats: () => stats, cur: () => current, clockOn: () => !!clockT, TOTAL, puzzleOf, startNo, startFree, startDaily, tapCell, mark, digit, undo, useHint, enter, leave, setMode: m => { mode = m; render(); },
    check() {                                                       // het beeld moet precies bij de stand passen
      const o = []; if (!P || !G) return o; const cs = [...box.querySelectorAll('.cz-c')]; if (cs.length !== P.n * P.n) o.push('vakjes'); if (!Number.isFinite(G.time)) o.push('tijd');
      cs.forEach((b, c) => { const m = b.className.match(/ v(\d)/); if ((m ? +m[1] : -1) !== G.v[c]) o.push('vakje ' + c); if (given(c) && G.v[c] !== P.sol[c]) o.push('gegeven ' + c); if (!BIN && G.v[c] > 0 && b.querySelector('b').textContent !== String(G.v[c])) o.push('cijfer ' + c); }); return o;
    },
  };
  return { enter, leave, hasSave: () => !!store.get(T + '.save', null) };
};
/* ---------- einde cijferpuzzels ---------- */
