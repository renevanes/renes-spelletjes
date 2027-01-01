  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* ================= instellingen en voortgang ================= */
  const opt = Object.assign({ sound: true, dim: true, initials: true, names: true, follow: true, sc: 0 }, store.get('pd.settings', {})); if (!SCENES[opt.sc]) opt.sc = 0;
  const saveOpt = () => store.set('pd.settings', opt);
  if (opt.music === undefined) opt.music = opt.sound !== false; Sfx.gate('pd', () => opt.music !== false);
  const sfx = n => { if (opt.sound) Sfx.play('pd' + n); };
  const stats = Object.assign({ solved: 0, cases: {}, best: {}, clean: 0, expert: 0, daily: {}, dailyWon: 0, time: 0 }, store.get('pd.stats', {}));
  const saveStats = () => store.set('pd.stats', stats);
  const dayStr = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const fmtTime = s => { s = Math.max(0, Math.round(Number.isFinite(s) ? s : 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const starsHtml = k => [1, 2, 3].map(i => `<i class="${i <= k ? 'on' : ''}">★</i>`).join('');
  const RULES = [
    'In elke <b>rij</b> en elke <b>kolom</b> staat precies één persoon. Het slachtoffer telt mee.',
    'Elke <b>aanwijzing</b> is waar. Bij <b>direct naast, boven of onder</b> delen de vakjes een rand in dezelfde ruimte. Schuin telt niet.',
    'Staat Bram in kolom 3? <b>Precies één kolom rechts</b> betekent kolom 4. <b>Eén of meer kolommen rechts</b> betekent kolom 4, 5 of verder. Voor rijen werkt het net zo.',
    'Op een stoel, bank, bed, ligstoel, troon, kussen of kleed en in een plas mag iemand staan. Andere voorwerpen houden een vakje <b>bezet</b>.',
    'De <b>dader</b> is de enige die samen met het slachtoffer in één ruimte was.'
  ];
  const MORE = [
    'Kies een persoon en tik op een vakje. Tik op een geplaatst poppetje om het te kiezen en nog eens om het weg te halen.',
    'Met <b>Potlood</b> zet je een letter neer voor wie er misschien staat. Een vakje lang ingedrukt houden doet hetzelfde. Een <b>Kruisje</b> betekent dat hier niemand staat.',
    '<b>☑ Controleer</b> kijkt alleen geplaatste poppetjes na. Groen is goed, rood is fout. Potloodletters en kruisjes blijven je eigen notities. Tik opnieuw of doe een zet om de controle te sluiten. Dit kost geen hint of ster.',
    'Staat iedereen goed? Met <b>Zaak bekijken</b> kun je alle aanwijzingen teruglezen. Tik op een poppetje om de aanwijzing te zien. Alleen in de verdachtenlijst kun je iemand beschuldigen.',
    'Vast? <b>💡</b> legt uit wie je nu kunt plaatsen en waarom. Je hoeft nooit te gokken.'
  ];

  /* ================= stand =================
     P: de puzzel, G: dit spel. Het scherm wordt altijd helemaal uit P en G opgebouwd. */
  let P = null, G = null, X = null, sel = -1, mode = 'put', hint = null, bad = [], fresh = -1, FACE = [];
  const scr = $('#pd'), main = $('#pdMain'), box = $('#pdBox'), grid = $('#pdGrid'), tag = $('#pdName');
  const newG = daily => ({ at: new Array(P.n).fill(-1), notes: {}, x: {}, undo: [], hints: 0, miss: 0, time: 0, phase: 'play', daily: daily || null });
  const live = () => !!(P && G && G.phase !== 'done');
  const started = () => live() && (G.undo.length > 0 || G.phase === 'ask');
  const colOf = p => p === P.n - 1 ? RING[8] : RING[p], who = c => G.at.indexOf(c), row = c => Math.floor(c / P.n), col = c => c % P.n;
  const titleOf = (p = P) => SCENES[p.sc].cases[p.no >= 0 ? p.no : p.seed % 10];
  const portrait = p => FACE[p] + (opt.initials ? `<span class="pd-initial" aria-hidden="true" style="background:${shade(colOf(p), -.4)}">${letterOf(P, p)}</span>` : '');
  const icon = window.ReneGlyphs.icon, eye = icon('eye');
  // Gebruik de eigen tekeningen ook als de browser het pictogramlettertype niet laadt.
  scr.querySelectorAll('[data-pd-icon]').forEach(b => b.insertAdjacentHTML('afterbegin', icon(b.dataset.pdIcon)));
  $('#pdEndView').innerHTML = eye + '<span>Zaak bekijken</span>';
  // De fase blijft 'ask' of 'done'. Terugkijken is alleen een andere weergave.
  let looking = false;

  let nameTimer;
  function showName(p) {
    clearTimeout(nameTimer); tag.hidden = true;
    if (!opt.names || p < 0 || G.at[p] < 0 || (!looking && G.phase !== 'play')) return;
    const c = G.at[p];
    tag.textContent = nameOf(P, p);
    tag.style.setProperty('--center', col(c) + .5);
    tag.style.setProperty('--row', row(c));
    tag.classList.toggle('below', row(c) === 0);
    tag.hidden = false;
    nameTimer = setTimeout(() => { tag.hidden = true; }, 2200);
  }

  function fit() {
    if (current !== 'pd' || !P) return;
    const land = innerWidth > innerHeight * 1.1; scr.classList.toggle('land', land);
    const m = main.getBoundingClientRect(); if (m.width < 60 || m.height < 60) return;
    const gs = Math.floor(Math.max(160, land ? Math.min(m.height - 28, m.width * .58) : Math.min(m.width - 16, m.height * (m.height < 620 ? .55 : .6), 760)) / P.n) * P.n;
    box.style.width = box.style.height = gs + 'px'; box.style.setProperty('--cs', gs / P.n + 'px');
  }
  function buildBoard() {
    X = ctx(P); FACE = P.who.map((_, p) => face(castOf(P, p), p, { v: p === P.n - 1 }));
    const b = boardSvg(P); $('#pdBase').innerHTML = b.base; $('#pdLabels').innerHTML = b.labels;
    grid.style.gridTemplate = `repeat(${P.n},1fr)/repeat(${P.n},1fr)`;
    box.style.setProperty('--n', P.n);
    grid.innerHTML = Array.from({ length: P.n * P.n }, (_, c) => `<button data-c="${c}"${b.aboveLabel.has(c) ? ' data-above-label' : ''}></button>`).join('');
  }
  // Beoordeel alleen geplaatste personen. Notities op alle vakjes zouden de oplossing verraden.
  let reviewing = false;
  const verdict = p => reviewing && p >= 0 && G.at[p] >= 0 ? (G.at[p] === P.sol[p] ? 'right' : 'wrong') : '';
  const verdictText = v => v === 'right' ? ', goed' : v === 'wrong' ? ', fout' : '';
  const resultIcon = v => v ? `<span class="pd-result ${v}" role="img" aria-label="${v === 'right' ? 'Goed' : 'Fout'}">${icon(v === 'right' ? 'check' : 'cross')}</span>` : '';
  function clearReview() {
    if (!reviewing) return;
    reviewing = false; clearTimeout(toastT); $('#pdToast').classList.remove('show');
  }
  function checkMoves() {
    if (!G || G.phase !== 'play' || anyModal()) return;
    hideHint();
    if (reviewing) { clearReview(); render(); return; }
    const placed = G.at.filter(c => c >= 0).length;
    if (!placed) { render(); toast('Plaats eerst een poppetje. Potloodletters en kruisjes tellen niet mee.'); return; }
    reviewing = true; render();
    const good = G.at.filter((_, p) => verdict(p) === 'right').length;
    toast(`Geplaatste poppetjes · ${good} goed, ${placed - good} fout.`, 3500);
  }
  function render(selected = false) {
    if (!P || !G) return;
    const n = P.n, rows = new Set(), cols = new Set(); G.at.forEach(c => { if (c >= 0) { rows.add(row(c)); cols.add(col(c)); } });
    let noteLines = 2;  // Eén regelhoogte voor het hele bord, ook als een vakje een derde regel nodig heeft.
    [...grid.children].forEach((b, c) => {
      const p = who(c), dim = !looking && p < 0 && opt.dim && (rows.has(row(c)) || cols.has(col(c))), notes = p < 0 && !dim ? (G.notes[c] || []).filter(q => G.at[q] < 0) : [], ob = P.objs.find(o => o.c.includes(c));
      const v = verdict(p);
      b.className = [dim ? 'dim' : '', p >= 0 && p === sel ? 'sel' : '', p >= 0 && (reviewing ? v === 'wrong' : bad.includes(p)) ? 'bad' : '', hint && hint.start && hint.start.includes(c) && p < 0 ? 'can' : ''].join(' ').trim();
      const piece = p >= 0 ? `<span class="pd-piece${fresh === p ? ' new' : ''}">${portrait(p)}</span>` : G.x[c] ? '<span class="pd-x"></span>' : '';
      const pencil = notes.map(q => `<i style="--c:${shade(colOf(q), -.22)}">${letterOf(P, q)}</i>`).join('');
      noteLines = Math.max(noteLines, Math.ceil(notes.length / 3));
      b.innerHTML = piece + (pencil ? `<span class="pd-notes">${pencil}</span>` : '') + resultIcon(v);
      const noteText = notes.map(q => `, potlood ${nameOf(P, q)}`).join('');
      b.setAttribute('aria-label', `Rij ${row(c) + 1}, kolom ${col(c) + 1}, ${roomOf(P, P.rooms[c]).n}${ob ? ', ' + OBJ[ob.t].a.replace(/^een /, '') : ''}${p >= 0 ? ', ' + nameOf(P, p) : ''}${G.x[c] ? ', kruisje' : ''}${verdictText(v)}${noteText}`);
    });
    grid.style.setProperty('--note-lines', noteLines);
    showName(selected ? sel : fresh); fresh = -1;
    $('#pdTitle').textContent = titleOf()[0];
    $('#pdSub').textContent = G.daily ? `Zaak van de dag · ${SCENES[P.sc].name}` : P.no >= 0 ? `${SCENES[P.sc].name} · zaak ${P.no + 1}` : `${SCENES[P.sc].name} · ${LEVELS[P.lv].name.toLowerCase()}`;
    if (opt.names && sel >= 0 && G.phase === 'play') $('#pdSub').textContent = `${nameOf(P, sel)} geselecteerd`;
    const ask = !looking && G.phase !== 'play';
    scr.classList.toggle('looking', looking);
    $('#pdList').hidden = ask; $('#pdTools').hidden = G.phase !== 'play'; $('#pdAsk').hidden = !ask;
    $('#pdReturn').hidden = !looking;
    if (looking) {
      $('#pdSub').textContent = opt.names && sel >= 0 ? `${nameOf(P, sel)} · ${roomOf(P, P.rooms[G.at[sel]]).n}` : 'Tik op een persoon voor de aanwijzing';
      $('#pdReturn').innerHTML = window.ReneGlyphs.icon('chevron') + (G.phase === 'done' ? 'Terug naar uitslag' : 'Terug naar daderkeuze');
    }
    document.querySelectorAll('#pdTools [data-m]').forEach(b => { b.classList.toggle('on', b.dataset.m === mode); b.setAttribute('aria-pressed', b.dataset.m === mode); }); $('#pdUndo').disabled = !G.undo.length;
    $('#pdCheck').setAttribute('aria-pressed', String(reviewing));
    if (!ask) {
      const el = $('#pdList'), top = el.scrollTop;
      el.innerHTML = [...Array(n).keys()].map(p => {
        const placed = G.at[p] >= 0, v = verdict(p);
        const state = reviewing ? (v === 'wrong' ? ' bad' : v ? ' good' : '') : bad.includes(p) ? ' bad' : '';
        const status = resultIcon(v) || (placed && !looking ? `<span class="ok" role="img" aria-label="Geplaatst">${icon('marker')}</span>` : '');
        const role = p === n - 1 ? ' · Slachtoffer' : G.phase === 'done' && p === G.res.k ? ' · Dader' : '';
        const place = looking ? `<span class="pd-place">${roomOf(P, P.rooms[G.at[p]]).n}${role}</span>` : '';
        return `<button class="pd-row${p === sel ? ' on' : ''}${placed ? ' done' : ''}${state}${p === n - 1 ? ' vic' : ''}" data-p="${p}" aria-pressed="${p === sel}"><span class="fc">${portrait(p)}</span><span class="tx"><b>${nameOf(P, p)}</b> ${esc(clueText(P, p))}.${place}</span>${status}</button>`;
      }).join('');
      el.scrollTop = top;
      if (selected && sel >= 0 && opt.follow) el.children[sel].scrollIntoView({ block: 'nearest', inline: 'nearest' });
    } else if (G.phase === 'ask') {
      const v = nameOf(P, n - 1);
      $('#pdAsk').innerHTML = `<div class="pd-question"><h4>Wie is de dader?</h4><button id="pdView">${eye}Zaak bekijken</button></div><p>Kies hieronder wie er alleen was met ${v}.</p><div class="pd-sus">${[...Array(n - 1).keys()].map(p => `<button data-p="${p}" class="${(G.no || []).includes(p) ? 'no' : ''}"><span class="fc">${portrait(p)}</span>${nameOf(P, p)}</button>`).join('')}</div>`;
    } else if (G.res) {
      const k = G.res.k, r = P.rooms[P.sol[n - 1]];
      $('#pdAsk').innerHTML = `<h4>${nameOf(P, k)} is de dader!</h4><p>${cap1(roomOf(P, r).l)} waren alleen ${nameOf(P, k)} en ${nameOf(P, n - 1)}.</p>`;
    }
    clockText();
  }
  const clockText = () => { $('#pdClock').textContent = fmtTime(G ? G.time : 0); };
  let toastT = 0; function toast(t, ms = 2600) { const el = $('#pdToast'); Meld(el, t); el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), ms); }
  const shake = el => { if (!el) return; el.classList.remove('pd-shake'); void el.offsetWidth; el.classList.add('pd-shake'); };

  /* ================= klok ================= */
  let clockT = 0, last = 0;
  function tick() { const t = performance.now(), dt = (t - last) / 1000; last = t; if (current === 'pd' && live() && !document.hidden && !anyModal() && dt > 0 && dt < 5) G.time += dt; if (G) clockText(); }
  function startClock() { last = performance.now(); clearInterval(clockT); clockT = setInterval(tick, 500); }
  function stopClock() { if (clockT) tick(); clearInterval(clockT); clockT = 0; }

  /* ================= spelen ================= */
  function begin(p, daily, silent) {
    if (!p) { toast('Deze zaak kon niet worden gemaakt. Probeer een andere.'); openStart(); return; }
    clearTimeout(endT); P = p; G = newG(daily); sel = -1; mode = 'put'; clean(); buildBoard(); fit(); render(); $('#pdList').scrollTop = 0; startClock(); save();
    if (!silent) openCase();
  }
  function clean() { looking = false; clearReview(); hint = null; bad = []; $('#pdHintBox').classList.remove('show'); $('#pdSpot').className = ''; $('#pdSpot').innerHTML = ''; $('#pdConf').innerHTML = ''; clearTimeout(toastT); $('#pdToast').classList.remove('show'); }
  function make(fn, daily) { closeModals(); toast('Het dossier wordt klaargelegd…', 4000); setTimeout(() => { if (current === 'pd') begin(fn(), daily); }, 40); }
  const startCase = (sc, no) => make(() => caseOf(CASES, sc, no));
  const startFree = lv => make(() => generate(lv, (Math.random() * 4294967296) >>> 0));
  const startDaily = () => { const d = dayStr(); make(() => generate(1 + dailySeed(d) % 2, dailySeed(d)), d); };
  function openCase() {
    const t = titleOf(), V = P.n - 1, v = castOf(P, V);
    $('#pdCaseNo').textContent = $('#pdSub').textContent; $('#pdCaseTitle').textContent = t[0];
    $('#pdCaseVic').innerHTML = `${FACE[V]}<span>Slachtoffer<b>${v.n}, ${v.j}</b>${P.n - 1} verdachten</span>`;
    $('#pdCaseText').textContent = t[1].replace(/\{V\}/g, v.n); $('#pdCaseRules').hidden = stats.solved > 0; openModal('pdCaseModal');
  }
  const snap = () => { G.undo.push(JSON.stringify([G.at, G.notes, G.x])); if (G.undo.length > 60) G.undo.shift(); };
  function change(fn) { clearReview(); snap(); fn(); bad = []; hideHint(); render(); save(); }
  function undo() { if (!G || G.phase !== 'play' || !G.undo.length) return; clearReview(); [G.at, G.notes, G.x] = JSON.parse(G.undo.pop()); bad = []; hideHint(); sfx('Note'); render(); save(); }
  function pick(p) {
    if (!G || (!looking && G.phase !== 'play')) return;
    // Laat de starttip de gekozen aanwijzing op kleine schermen niet bedekken.
    if (!reviewing) { clearTimeout(toastT); $('#pdToast').classList.remove('show'); }
    sel = sel === p ? -1 : p; sfx('Pick'); render(true);
  }
  function put(p, c) {
    if (X.block[c]) { const o = P.objs.find(o => o.c.includes(c)); refuse(c, `Hier staat ${OBJ[o.t].a}. Daar kan niemand staan.`); return false; }
    const q = G.at.findIndex((d, i) => d >= 0 && i !== p && (row(d) === row(c) || col(d) === col(c)));
    if (q >= 0) { refuse(c, `${nameOf(P, q)} staat al in deze ${row(G.at[q]) === row(c) ? 'rij' : 'kolom'}.`); shake(grid.children[G.at[q]].firstChild); return false; }
    change(() => { G.at[p] = c; delete G.x[c]; fresh = p; sel = -1; }); sfx('Put'); vibrate(10); full(); return true;
  }
  function refuse(c, t) { sfx('No'); toast(t); shake(grid.children[c]); }
  function note(p, c) { if (X.block[c] || who(c) >= 0) return; change(() => { const l = G.notes[c] || []; G.notes[c] = l.includes(p) ? l.filter(q => q !== p) : [...l, p].sort((a, b) => a - b); if (!G.notes[c].length) delete G.notes[c]; }); sfx('Note'); }
  function tapCell(c, long) {
    if (!G || !P) return; const p = who(c);
    if (looking) { if (p >= 0) pick(p); return; }
    if (G.phase === 'ask') { if (p >= 0) lookAtCase(p); return; }
    if (G.phase !== 'play') return;
    if (mode === 'x' && !long) { if (p >= 0) return; if (X.block[c]) { refuse(c, 'Hier kan toch al niemand staan.'); return; } change(() => { if (G.x[c]) delete G.x[c]; else G.x[c] = 1; }); sfx('Note'); return; }
    if (p >= 0 && !long) { if (p === sel) { change(() => { G.at[p] = -1; }); sfx('Note'); } else pick(p); return; }
    if (sel < 0) { toast('Kies eerst een persoon in de lijst.'); return; }
    if (mode === 'note' || long) { if (G.at[sel] >= 0) toast(`${nameOf(P, sel)} staat al op de plattegrond.`); else note(sel, c); return; }
    put(sel, c);
  }
  function full() {
    if (G.at.some(c => c < 0)) return; bad = G.at.flatMap((c, p) => c !== P.sol[p] ? [p] : []);
    if (bad.length) { sfx('No'); render(); toast(`Nog niet alles klopt. Kijk nog eens naar ${bad.length > 3 ? 'de aanwijzingen met een rode rand' : list(bad.map(p => nameOf(P, p)))}.`, 4200); return; }
    G.phase = 'ask'; sel = -1; sfx('Full'); render(); $('#pdAsk').scrollTop = 0; save();
  }
  function accuse(p) {
    if (!G || looking || G.phase !== 'ask') return;
    if (p !== killerOf(P)) { if ((G.no = G.no || []).includes(p)) return; G.no.push(p); G.miss++; sfx('No'); render(); shake($(`#pdAsk [data-p="${p}"]`)); toast(`${nameOf(P, p)} was ${roomOf(P, P.rooms[P.sol[p]]).l}, niet bij ${nameOf(P, P.n - 1)}.`); save(); return; }
    finish(p);
  }
  let endT = 0;
  function finish(k) {
    const g = G, t = Math.max(1, Math.round(G.time)), st = Math.max(1, 3 - (G.hints + G.miss > 0) - (G.hints + G.miss > 3)), lv = LEVELS[P.lv].id, prev = stats.best[lv];
    G.phase = 'done'; stopClock(); stats.solved++; stats.time += t; if (st === 3) stats.clean++; if (P.lv === 3) stats.expert++;
    if (!prev || t < prev) stats.best[lv] = t; if (P.no >= 0) { const id = P.sc + '-' + P.no, o = stats.cases[id]; stats.cases[id] = { s: Math.max(st, o ? o.s : 0), t: Math.min(t, o ? o.t : t) }; }
    if (G.daily && !stats.daily[G.daily]) { stats.daily[G.daily] = t; stats.dailyWon++; const l = Object.keys(stats.daily).sort(); while (l.length > 60) delete stats.daily[l.shift()]; }
    G.res = { t, st, k, rec: !!prev && t < prev };
    stats.lastSolved = { P, res: G.res, daily: G.daily, hints: G.hints, miss: G.miss, x: G.x };
    saveStats(); clearTimeout(saveT); store.del('pd.save');
    const n = P.n, r = P.rooms[P.sol[n - 1]]; let d = ''; for (let c = 0; c < n * n; c++) if (P.rooms[c] !== r) d += `M${col(c) * 100} ${row(c) * 100}h100v100h-100z`;
    $('#pdSpot').innerHTML = `<svg viewBox="0 0 ${n * 100} ${n * 100}"><path d="${d}" fill="#140d24" fill-opacity=".72"/></svg>`; requestAnimationFrame(() => { $('#pdSpot').className = 'on'; });
    render();
    $('#pdToast').classList.remove('show'); sfx('Win'); vibrate(30); glans(); endT = setTimeout(() => { if (G === g && current === 'pd') openEnd(); }, 2400);
  }
  const glans = () => WinGlans($('#pdConf'));
  function lookAtCase(p = -1) {
    if (!G || (G.phase !== 'ask' && !(G.phase === 'done' && G.res))) return;
    clearTimeout(endT); clearTimeout(toastT); $('#pdToast').classList.remove('show');
    closeModals(); looking = true; sel = p; render(p >= 0);
    if (p < 0) $('#pdList').scrollTop = 0;
    $('#pdReturn').focus({ preventScroll: true });
  }
  function returnFromCase() {
    if (!looking) return;
    looking = false; sel = -1; render();
    if (G.phase === 'done') openEnd();
    else { $('#pdAsk').scrollTop = 0; $('#pdView').focus({ preventScroll: true }); }
  }
  function lastSolved() {
    const s = stats.lastSolved;
    if (live() || !s?.res || verify(s.P).length || !titleOf(s.P) || s.res.k !== killerOf(s.P)) return null;
    if (![s.hints, s.miss, s.res.t, s.res.st].every(v => Number.isInteger(v) && v >= 0)) return null;
    return s;
  }
  function lookAtLast() {
    const s = lastSolved(); if (!s) return;
    P = s.P; G = { ...newG(s.daily), phase: 'done', at: P.sol.slice(), x: s.x || {}, time: s.res.t, res: s.res, hints: s.hints, miss: s.miss };
    clean(); buildBoard(); fit(); lookAtCase();
  }
  const nextNo = sc => { for (let i = 0; i < 10; i++) if (!stats.cases[sc + '-' + i]) return i; return -1; }, doneIn = sc => [...Array(10).keys()].filter(i => stats.cases[sc + '-' + i]).length;
  function openEnd() {
    const { t, st, k, rec } = G.res, c = castOf(P, k), next = P.no >= 0 ? nextNo(P.sc) : -1;
    $('#pdEndFace').innerHTML = FACE[k]; $('#pdEndStars').innerHTML = starsHtml(st);
    $('#pdEndText').innerHTML = `<b>${c.n}, ${c.j}</b>, heeft bekend. Het motief: ${MOTIVES[P.seed % MOTIVES.length]}.`;
    $('#pdEndStats').innerHTML = [[fmtTime(t), rec ? 'Nieuw record' : 'Tijd'], [G.hints, G.hints === 1 ? 'Hint' : 'Hints'], [G.miss, 'Verkeerd beschuldigd']].map(([b, l]) => `<div><b>${b}</b><small>${l}</small></div>`).join('');
    $('#pdEndNext').textContent = P.no >= 0 ? next >= 0 ? `Zaak ${next + 1} ▶` : 'Andere locatie ▶' : 'Nieuwe zaak ▶'; openModal('pdEndModal');
  }

  /* ================= hint: wie kun je nu plaatsen, en waarom ================= */
  function useHint() {
    if (looking || !live() || anyModal() || hint) return; clearReview(); clearTimeout(toastT); $('#pdToast').classList.remove('show');
    if (G.phase === 'ask') { G.hints++; toast(`Zoek ${nameOf(P, P.n - 1)} op de plattegrond. Wie staat er in dezelfde ruimte?`, 4000); save(); return; }
    const h = nextHint(P, G.at); if (!h) return; G.hints++; hint = h; sel = h.wrong ?? h.p; sfx('Hint'); render(true);
    const fc = p => FACE[p]; $('#pdHintBox').innerHTML = h.wrong !== undefined
      ? `<div class="pd-hh">${fc(h.wrong)}<span>${nameOf(P, h.wrong)} staat niet goed</span></div><ul><li>Hier loopt het spoor dood. Haal ${nameOf(P, h.wrong)} weg en kijk opnieuw.</li></ul><div class="pd-hb"><button data-h="no">Laat staan</button><button data-h="go" class="primary">Haal weg</button></div>`
      : `<div class="pd-hh">${fc(h.p)}<span>${nameOf(P, h.p)} kun je nu plaatsen</span></div><ul>${h.why.map(w => `<li>${esc(w)}</li>`).join('')}<li>Er blijft één vakje over.</li></ul><div class="pd-hb"><button data-h="no">Zelf zoeken</button><button data-h="go" class="primary">Zet neer</button></div>`;
    $('#pdHintBox').scrollTop = 0; $('#pdHintBox').classList.add('show'); save();
  }
  function hideHint() { hint = null; $('#pdHintBox').classList.remove('show'); }
  $('#pdHintBox').addEventListener('click', e => { const b = e.target.closest('[data-h]'); if (!b || !hint) return; const h = hint; hideHint(); if (b.dataset.h === 'no') { render(); return; } if (h.wrong !== undefined) { change(() => { G.at[h.wrong] = -1; }); sfx('Note'); } else put(h.p, h.c); });

  /* ================= bediening ================= */
  let holdT = 0, held = false, hp = null;
  grid.addEventListener('pointerdown', e => { const b = e.target.closest('[data-c]'); held = false; clearTimeout(holdT); if (!b || G?.phase !== 'play') return; hp = [e.clientX, e.clientY]; holdT = setTimeout(() => { held = true; vibrate(12); tapCell(+b.dataset.c, true); }, 420); });
  grid.addEventListener('pointermove', e => { if (hp && Math.hypot(e.clientX - hp[0], e.clientY - hp[1]) > 12) clearTimeout(holdT); });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) grid.addEventListener(t, () => clearTimeout(holdT));
  grid.addEventListener('contextmenu', e => e.preventDefault());
  grid.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (held) { held = false; return; } if (b) tapCell(+b.dataset.c); });
  $('#pdList').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) { hideHint(); pick(+b.dataset.p); } });
  $('#pdAsk').addEventListener('click', e => { if (e.target.closest('#pdView')) { lookAtCase(); return; } const b = e.target.closest('[data-p]'); if (b) accuse(+b.dataset.p); });
  $('#pdEndView').addEventListener('click', () => lookAtCase());
  $('#pdReturn').addEventListener('click', returnFromCase);
  $('#pdLast').addEventListener('click', lookAtLast);
  $('#pdTools').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) { mode = b.dataset.m; sfx('Pick'); render(); } });
  $('#pdCheck').addEventListener('click', checkMoves);
  $('#pdUndo').addEventListener('click', undo); $('#pdHint').addEventListener('click', useHint); $('#pdBack').addEventListener('click', () => leave());
  $('#pdMenu').addEventListener('click', () => { if (!live()) return; hideHint(); render(); $('#pdPInfo').textContent = `${titleOf()[0]} · ${G.at.filter(c => c >= 0).length} van ${P.n} geplaatst`; renderOpts(); openModal('pdPauseModal'); });
  window.addEventListener('resize', () => { if (current === 'pd') setTimeout(fit, 60); });

  /* ================= bewaren ================= */
  let saveT = 0;
  function saveNow() { clearTimeout(saveT); if (live()) store.set('pd.save', { P, G: Object.assign({}, G, { undo: G.undo.slice(-20) }) }); }
  const save = () => { clearTimeout(saveT); saveT = setTimeout(saveNow, 250); };   // snel achter elkaar tikken is één keer schrijven
  document.addEventListener('visibilitychange', () => { if (current !== 'pd') return; if (document.hidden) { tick(); saveNow(); } else last = performance.now(); });
  function restoreSaved(sv) {
    if (!sv || !sv.P || !sv.G || verify(sv.P).length) return false;
    P = sv.P; X = ctx(P); G = Object.assign(newG(), sv.G); const N = P.n * P.n, okC = c => Number.isInteger(c) && c >= 0 && c < N && !X.block[c];
    G.at = [...Array(P.n).keys()].map(p => Array.isArray(sv.G.at) && okC(sv.G.at[p]) ? sv.G.at[p] : -1);
    G.at = G.at.map((c, p, l) => c >= 0 && l.some((d, q) => q < p && d >= 0 && (row(d) === row(c) || col(d) === col(c))) ? -1 : c);
    if (!Number.isFinite(G.time) || G.time < 0) G.time = 0; if (!Array.isArray(G.undo)) G.undo = []; for (const k of ['notes', 'x']) if (!G[k] || typeof G[k] !== 'object') G[k] = {};
    G.phase = G.at.every(c => c >= 0) && !wrongOnes(P, G.at, X).length ? 'ask' : 'play'; sel = -1; mode = 'put'; clean(); buildBoard(); return true;
  }

  /* ================= startvenster ================= */
  const ICON = ['piano', 'tent', 'dino', 'stuurwiel', 'tractor', 'sneeuwpop', 'camera', 'harnas'];
  const optHtml = () => [
    ['sound', 'Geluidseffecten'], ['music', 'Achtergrondmuziek'], ['dim', 'Bezette rijen en kolommen verdonkeren'],
    ['initials', 'Beginletters op portretten'], ['names', 'Naam bij kiezen en plaatsen'], ['follow', 'Naar de aanwijzing scrollen']
  ].map(([k, l]) => `<div class="opt"><div class="opt-label">${l}</div><div class="seg">${[[true, 'Aan'], [false, 'Uit']].map(([v, t]) => `<button data-k="${k}" data-v="${v}" class="${(opt[k] !== false) === v ? 'on' : ''}">${t}</button>`).join('')}</div></div>`).join('');
  const renderOpts = () => { $('#pdOpts').innerHTML = $('#pdPOpts').innerHTML = optHtml(); };
  function renderStart() {
    const lastCase = lastSolved();
    $('#pdLast').hidden = !lastCase;
    if (lastCase) $('#pdLast').innerHTML = `${eye}<span class="tx"><b>Laatste zaak terugkijken</b><small>${esc(titleOf(lastCase.P)[0])} · ${fmtTime(lastCase.res.t)}</small></span>`;
    const img = $('#pdHeroImg'); if (!img.src && typeof GameIcons !== 'undefined') img.src = GameIcons.url('pd');
    const lv = live(); $('#pdCont').hidden = !lv; if (lv) $('#pdCont').innerHTML = `<span class="ic">🕵️</span><span class="tx"><b>Verder met de zaak</b><small>${esc(titleOf()[0])} · ${G.at.filter(c => c >= 0).length}/${P.n} geplaatst · ${fmtTime(G.time)}</small></span><em>Verder ▶</em>`;
    const d = dayStr(), done = stats.daily[d]; $('#pdDaily').innerHTML = `<span class="ic">📅</span><span class="tx"><b>Zaak van de dag</b><small>${esc(new Date().toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' }))}</small></span><em>${done ? '✓ ' + fmtTime(done) : 'Speel ▶'}</em>`;
    $('#pdDaily').classList.toggle('done', !!done);
    $('#pdScenes').innerHTML = SCENES.map((s, i) => `<button data-sc="${i}" class="${i === opt.sc ? 'on' : ''}"><span class="ic" style="background:${s.c[0]}"><svg viewBox="0 0 ${(OBJ[ICON[i]].w || 1) * 100} 100"><g ${STR}>${ART[ICON[i]]}</g></svg></span><span class="tx">${s.name}<small>${doneIn(i)} van 10</small></span></button>`).join('');
    const nx = nextNo(opt.sc), n = doneIn(opt.sc); $('#pdCasesLbl').textContent = 'Zaken: ' + SCENES[opt.sc].name;
    $('#pdCases').innerHTML = SCENES[opt.sc].cases.map((c, i) => { const r = stats.cases[opt.sc + '-' + i], open = r || i < n + 3; return `<button data-no="${i}" class="${open ? i === nx ? 'next' : '' : 'lock'}" aria-label="Zaak ${i + 1}: ${esc(c[0])}, ${LEVELS[CASE_LV[i]].name}${open ? '' : ', op slot'}">${open ? `${i + 1}<small>${r ? starsHtml(r.s) : ''}</small>` : `<span class="lk">${i + 1}</span>`}</button>`; }).join('');
    $('#pdFree').innerHTML = LEVELS.map((L, i) => `<button data-lv="${i}"><b>${L.name}</b><small>${L.desc}</small><em>${stats.best[L.id] ? '🏆 ' + fmtTime(stats.best[L.id]) : '&nbsp;'}</em></button>`).join('');
    renderOpts(); $('#pdStats').innerHTML = [['Opgelost', stats.solved], ['Zonder hulp', stats.clean], ['Dagzaken', stats.dailyWon]].map(([l, v]) => `<div class="stat"><b>${v}</b><small>${l}</small></div>`).join('');
    $('#pdGo').textContent = `Zaak ${(nx < 0 ? 0 : nx) + 1} ▶`;
  }
  document.querySelectorAll('.pd-rules').forEach(u => { u.innerHTML = (u.id === 'pdCaseRules' ? RULES : RULES.concat(MORE)).map(t => `<li>${t}</li>`).join(''); });
  function openStart() { hideHint(); renderStart(); openModal('pdStartModal'); }
  async function sure(fn) { if (started() && !(await askConfirm('Nieuwe zaak?', 'Je stopt met de zaak waar je nu aan werkt.', 'Nieuwe zaak'))) { openStart(); return; } fn(); }
  const onOpt = e => { const b = e.target.closest('[data-k]'); if (!b) return; if (b.dataset.k === 'dim') clearReview(); opt[b.dataset.k] = b.dataset.v === 'true'; saveOpt(); renderOpts(); if (P && G) render(); Sfx.refresh && Sfx.refresh(); };
  $('#pdOpts').addEventListener('click', onOpt); $('#pdPOpts').addEventListener('click', onOpt);
  $('#pdScenes').addEventListener('click', e => { const b = e.target.closest('[data-sc]'); if (b) { opt.sc = +b.dataset.sc; saveOpt(); renderStart(); } });
  $('#pdCases').addEventListener('click', e => { const b = e.target.closest('[data-no]'); if (!b) return; if (b.classList.contains('lock')) { shake(b); return; } sure(() => startCase(opt.sc, +b.dataset.no)); });
  $('#pdFree').addEventListener('click', e => { const b = e.target.closest('[data-lv]'); if (b) sure(() => startFree(+b.dataset.lv)); });
  $('#pdDaily').addEventListener('click', () => { if (live() && G.daily === dayStr()) { closeModals(); last = performance.now(); return; } sure(startDaily); });
  $('#pdGo').addEventListener('click', () => sure(() => startCase(opt.sc, Math.max(0, nextNo(opt.sc)))));
  $('#pdCont').addEventListener('click', () => { closeModals(); last = performance.now(); });
  $('#pdStartBack').addEventListener('click', () => leave());
  $('#pdCaseGo').addEventListener('click', () => { closeModals(); last = performance.now(); if (!stats.solved) toast('Kies een persoon in de lijst en tik op een vakje.', 4000); }); $('#pdCaseBack').addEventListener('click', () => { closeModals(); openStart(); });
  $('#pdPResume').addEventListener('click', () => { closeModals(); last = performance.now(); }); $('#pdPQuit').addEventListener('click', () => leave()); $('#pdPCases').addEventListener('click', () => { closeModals(); openStart(); });
  $('#pdPRestart').addEventListener('click', async () => { closeModals(); if (started() && !(await askConfirm('Opnieuw beginnen?', 'Alle personen en aantekeningen gaan van de plattegrond.', 'Opnieuw'))) return; begin(P, G.daily, true); });
  $('#pdEndMenu').addEventListener('click', () => { closeModals(); openStart(); });
  $('#pdEndNext').addEventListener('click', () => { if (P.no < 0) { startFree(P.lv); return; } const x = nextNo(P.sc); if (x >= 0) startCase(P.sc, x); else { closeModals(); openStart(); } });

  function enter() {
    show('pd'); if (!live()) { P = G = null; const sv = store.get('pd.save', null); if (sv) { let ok = false; try { ok = restoreSaved(sv); } catch (e) { /* onleesbaar */ } if (!ok) { P = G = null; store.del('pd.save'); } } }
    if (live()) { fit(); render(); startClock(); requestAnimationFrame(fit); }
    else { P = caseOf(CASES, opt.sc, Math.max(0, nextNo(opt.sc))); G = newG(); G.phase = 'play'; clean(); sel = -1; buildBoard(); fit(); render(); G.phase = 'done'; openStart(); }
  }
  function leave() {
    if (looking) { returnFromCase(); return; }
    if (hint) { hideHint(); render(); return; }
    stopClock(); saveNow(); clearTimeout(endT); closeModals(); clean(); if (!live()) P = G = null; show('menu'); refreshMenu();
  }

  /* ================= voor de tests ================= */
  window.__pd = {
    get P() { return P; }, get G() { return G; }, get sel() { return sel; }, get hint() { return hint; }, stats: () => stats, LEVELS, CASES, SCENES, generate, verify, killerOf, wrongOnes, caseOf, cur: () => current, clockOn: () => !!clockT,
    begin: (lv, seed) => { closeModals(); begin(generate(lv, seed), null, true); }, startCase, tapCell, pick, undo, useHint, accuse, enter, leave, setMode: m => { mode = m; render(); },
    check() {                                                       // het beeld moet precies bij de stand passen
      const o = []; if (!P || !G) return o; if (grid.children.length !== P.n * P.n) o.push('vakjes'); if (!Number.isFinite(G.time)) o.push('tijd');
      [...grid.children].forEach((b, c) => { if (!!b.querySelector('.pd-piece') !== (who(c) >= 0)) o.push('stuk ' + c); if (who(c) < 0 && !!b.querySelector('.pd-x') !== !!G.x[c]) o.push('kruis ' + c); });
      G.at.forEach((c, p) => { if (c >= 0 && X.block[c]) o.push('op voorwerp ' + p); }); if (G.phase === 'play' && document.querySelectorAll('#pdList .done').length !== G.at.filter(c => c >= 0).length) o.push('lijst'); return o;
    },
  };
  return { enter, leave, hasSave: () => !!store.get('pd.save', null) };
