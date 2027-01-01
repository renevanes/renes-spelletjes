// Plaats Delict in de browser, met echte tikken.   node games/pd1.mjs [index.html]   (standaard build/web/index.html, of APP_HTML)
import { appBrowser } from '../tests/browser-util.mjs';
const target = 'file://' + (process.argv[2] || process.env.APP_HTML || new URL('../build/web/index.html', import.meta.url).pathname), SHOT = process.env.SHOT;
const b = await appBrowser(), errs = [], res = [];
const ok = (n, c, x = '') => { res.push(!!c); console.log(`${c ? 'PASS' : 'FAIL'} ${n}${x !== '' ? ' ' + x : ''}`); };
async function page(w, h, cfg = '{"seen":"9.99","mute":true}', opslag = null) {
  const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  p.on('pageerror', e => errs.push(e.stack || e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(c => { if (!localStorage.getItem('app.cfg')) localStorage.setItem('app.cfg', c); }, cfg);
  if (opslag) await p.addInitScript(o => { if (!localStorage.getItem('pd.test')) for (const [k, v] of Object.entries(o)) localStorage.setItem(k, v); localStorage.setItem('pd.test', '1'); }, opslag);
  await p.goto(target); await p.waitForFunction(() => window.__pd); await p.waitForTimeout(500);
  p.shot = n => SHOT ? p.screenshot({ path: `${SHOT}/${n}.png` }) : 0; return p;
}
const ev = (p, f, a) => p.evaluate(f, a), shown = (p, id) => ev(p, id => document.getElementById(id).classList.contains('show'), id);
const cell = (p, c) => p.tap(`#pdGrid [data-c="${c}"]`), person = (p, q) => p.tap(`#pdList [data-p="${q}"]`);
async function spelen() {
  let p = await page(412, 915); await ev(p, () => document.getElementById('tilePd').click()); await p.waitForTimeout(400);
  ok('startvenster', await shown(p, 'pdStartModal')); await p.shot('start');
  await ev(p, () => document.getElementById('pdGo').click()); await p.waitForTimeout(500);
  ok('dossier met spelregels', await shown(p, 'pdCaseModal') && await ev(p, () => __pd.P.no === 0 && __pd.P.sc === 0 && !document.getElementById('pdCaseRules').hidden)); await p.shot('dossier');
  await p.tap('#pdCaseGo'); await p.waitForTimeout(300);
  const { sol, n, block, killer } = await ev(p, () => ({ sol: __pd.P.sol, n: __pd.P.n, block: __pd.P.objs.find(o => !['stoel', 'bank', 'bed', 'kleed', 'ligstoel', 'troon', 'plas', 'kussen'].includes(o.t)).c[0], killer: __pd.killerOf(__pd.P) }));
  await person(p, 0); await cell(p, block); ok('voorwerp houdt een vakje bezet', await ev(p, () => __pd.G.at[0] === -1 && document.getElementById('pdToast').classList.contains('show')));
  await cell(p, sol[0]); ok('persoon geplaatst', await ev(p, () => __pd.G.at[0] === __pd.P.sol[0] && __pd.sel === -1));
  await person(p, 1); const same = await ev(p, () => { const P = __pd.P, r = Math.floor(P.sol[0] / P.n); for (let c = r * P.n; c < r * P.n + P.n; c++) if (c !== P.sol[0] && !P.objs.some(o => o.c.includes(c))) return c; });
  await cell(p, same); ok('tweede in dezelfde rij wordt geweigerd', await ev(p, () => __pd.G.at[1] === -1));
  await p.tap('#pdTools [data-m="note"]'); await cell(p, sol[1]); ok('potlood zet een letter', await ev(p, () => (__pd.G.notes[__pd.P.sol[1]] || []).includes(1) && document.querySelectorAll('.pd-notes i').length === 1));
  await p.tap('#pdTools [data-m="x"]'); await cell(p, sol[2]); ok('kruisje', await ev(p, () => !!__pd.G.x[__pd.P.sol[2]]));
  await p.tap('#pdUndo'); ok('ongedaan maken', await ev(p, () => !__pd.G.x[__pd.P.sol[2]])); await p.tap('#pdTools [data-m="put"]');
  await p.tap('#pdHint'); await p.waitForTimeout(400); ok('hint met uitleg', await ev(p, () => __pd.hint && document.querySelectorAll('#pdHintBox li').length > 1)); await p.shot('hint');
  await p.tap('#pdHintBox [data-h="go"]'); await p.waitForTimeout(100); ok('hint plaatst goed', await ev(p, () => __pd.G.at.filter((c, i) => c === __pd.P.sol[i]).length === 2));
  ok('beeld klopt', !(await ev(p, () => __pd.check())).length); await p.waitForTimeout(300);
  await ev(p, () => window.appBack()); ok('terug naar het menu, tegel Doorgaan', await ev(p, () => __pd.cur() === 'menu' && document.getElementById('tilePd').classList.contains('has-save') && !__pd.clockOn()));
  // de app opnieuw starten met wat er bewaard is (herladen in dezelfde testbrowser raakt soms localStorage kwijt, nog voor de app start)
  const opslag = await ev(p, () => Object.assign({}, localStorage)); await p.context().close(); p = await page(412, 915, undefined, opslag); await ev(p, () => document.getElementById('tilePd').click()); await p.waitForTimeout(400);
  ok('verder na opnieuw starten', await ev(p, () => __pd.G.at.filter(c => c >= 0).length === 2 && __pd.G.hints === 1 && !document.querySelector('.modal.show')));
  for (let q = 0; q < n; q++) if (await ev(p, q => __pd.G.at[q] < 0, q)) { await person(p, q); await cell(p, sol[q]); }
  ok('alles goed: wie is de dader?', await ev(p, () => __pd.G.phase === 'ask')); await p.waitForTimeout(400); await p.shot('dader');
  const unchanged = () => ev(p, () => JSON.stringify([__pd.P, __pd.G.at, __pd.G.x, __pd.G.notes, __pd.G.no, __pd.G.miss, __pd.G.hints, __pd.G.res, __pd.stats()]));
  const before = await unchanged();
  await p.tap('#pdView'); await cell(p, sol[killer]); await cell(p, sol[killer]); await person(p, n - 1);
  ok('terugkijken vóór de keuze is alleen-lezen en verklapt de dader niet', before === await unchanged() && await ev(p, () =>
    __pd.G.phase === 'ask' && document.querySelector('#pdTools').hidden && document.querySelector('#pdAsk').hidden &&
    document.querySelectorAll('#pdList .pd-place').length === __pd.P.n && !document.querySelector('#pdList').textContent.includes('· Dader') &&
    document.querySelector('#pdList .on.vic') && document.querySelector('#pdGrid .sel .pd-piece') && __pd.clockOn()));
  await p.shot('aanwijzingen'); await p.tap('#pdReturn');
  await cell(p, sol[killer]);
  ok('tik op de plattegrond opent de aanwijzing zonder beschuldiging', await p.locator('#pdReturn').isVisible() && await ev(p, k => __pd.sel === k && __pd.G.miss === 0, killer));
  await ev(p, () => window.appBack());
  ok('terugknop herstelt daderkeuze', await p.locator('#pdView').isVisible() && before === await unchanged());
  await p.tap(`#pdAsk [data-p="${(killer + 1) % (n - 1)}"]`); ok('verkeerd beschuldigd', await ev(p, () => __pd.G.miss === 1 && __pd.G.phase === 'ask'));
  await p.tap('#pdView'); await p.tap('#pdBack');
  ok('eerdere verdenking blijft staan', await p.locator('#pdAsk .no').count() === 1 && await ev(p, () => __pd.G.miss === 1));
  await p.tap(`#pdAsk [data-p="${killer}"]`); await p.waitForTimeout(1200); await p.shot('ontmaskerd'); await p.waitForTimeout(1700);
  ok('zaak opgelost', await shown(p, 'pdEndModal') && await ev(p, () => __pd.stats().cases['0-0'].s === 2 && !localStorage.getItem('pd.save') && !Object.keys(localStorage).some(k => k.endsWith('pd.save')))); await p.shot('einde');
  const solved = await unchanged(), time = await ev(p, () => __pd.G.time);
  await p.tap('#pdEndView'); await cell(p, sol[killer]); await p.waitForTimeout(350); await p.shot('opgelost');
  ok('opgeloste zaak zonder verduistering, met dader en stilstaande klok', await ev(p, time =>
    __pd.G.phase === 'done' && __pd.G.time === time && !__pd.clockOn() && !document.querySelector('#pdSpot').getClientRects().length &&
    document.querySelector('#pdList .on .pd-place').textContent.includes('· Dader') && !document.querySelector('.modal.show'), time));
  await ev(p, () => window.appBack()); await p.tap('#pdEndView'); await p.tap('#pdReturn');
  ok('uitslag blijft gelijk na herhaald terugkijken', await shown(p, 'pdEndModal') && solved === await unchanged());
  const saved = await ev(p, () => Object.assign({}, localStorage));
  const other = await page(740, 360, undefined, saved);
  await ev(other, () => document.getElementById('tilePd').click()); await other.tap('#pdLast'); await other.shot('laatste');
  ok('laatste zaak na herstart zonder nieuwe score of open spel', await ev(other, sol =>
    __pd.G.phase === 'done' && __pd.stats().solved === 1 && __pd.G.at.every((c, i) => c === sol[i]) &&
    !__pd.clockOn() && !Object.keys(localStorage).some(k => k.endsWith('pd.save')), sol));
  await other.tap('#pdReturn'); await other.tap('#pdEndMenu');
  ok('terug naar de zaken', await shown(other, 'pdStartModal')); await other.context().close();
  await p.tap('#pdEndNext'); await p.waitForTimeout(500); ok('volgende zaak', await ev(p, () => __pd.P.no === 1)); await p.context().close();
}
async function herkenning() {
  let p = await page(360, 640);
  await ev(p, () => document.getElementById('tilePd').click());
  await p.tap('#pdStartModal .blad-top');
  const toggle = (id, k) => p.tap(`#${id} [data-k="${k}"]:not(.on)`);
  const keys = ['initials', 'names', 'follow'];
  ok('herkenning standaard aan', await ev(p, keys => keys.every(k => document.querySelector(`#pdOpts [data-k="${k}"].on`)?.dataset.v === 'true'), keys));
  await p.shot('instellingen');
  await toggle('pdOpts', 'names');
  const sol = await ev(p, () => { __pd.begin(3, 77); return __pd.P.sol; });
  await person(p, 0); await cell(p, sol[0]);
  ok('naam apart uit, beginletter blijft', await ev(p, () => document.querySelector('#pdName').hidden && document.querySelector('#pdGrid .pd-initial')?.textContent === 'A'));
  await p.tap('#pdMenu'); await toggle('pdPOpts', 'names'); await p.tap('#pdPResume');
  await person(p, 8); await cell(p, sol[8]);
  ok('naam bij plaatsing op de bovenste rij', await ev(p, () => {
    const tag = document.querySelector('#pdName'), piece = document.querySelector(`#pdGrid [data-c="${__pd.P.sol[8]}"]`);
    const r = tag.getBoundingClientRect(), c = piece.getBoundingClientRect();
    return !tag.hidden && tag.textContent === document.querySelector('#pdList [data-p="8"] b').textContent &&
      r.top >= c.bottom && Math.abs(r.left + r.right - c.left - c.right) < 2;
  }));
  await ev(p, () => { document.querySelector('#pdList').scrollTop = 0; });
  await cell(p, sol[8]); await p.waitForTimeout(350); await p.shot('naam');
  ok('selectie toont dezelfde letter, kleur, naam en aanwijzing', await ev(p, () => {
    const list = document.querySelector('#pdList'), item = list.querySelector('.on'), tag = document.querySelector('#pdName');
    const a = document.querySelector('#pdGrid .sel .pd-initial'), b = item.querySelector('.pd-initial');
    return list.scrollTop > 0 && item.getBoundingClientRect().bottom <= list.getBoundingClientRect().bottom + 1 &&
      a.textContent === 'V' && a.textContent === b.textContent && a.style.background === b.style.background &&
      !tag.hidden && tag.textContent === item.querySelector('b').textContent && document.querySelector('#pdSub').textContent.includes(tag.textContent);
  }));
  await cell(p, sol[0]);
  ok('naam wisselt en blijft binnen het bord aan de rand', await ev(p, () => {
    const tag = document.querySelector('#pdName'), board = document.querySelector('#pdBox').getBoundingClientRect(), r = tag.getBoundingClientRect();
    return !tag.hidden && tag.textContent === document.querySelector('#pdList [data-p="0"] b').textContent && r.left >= board.left && r.right <= board.right;
  }));
  await p.waitForSelector('#pdName', { state: 'hidden', timeout: 5000 });
  await p.tap('#pdMenu'); for (const k of keys) await toggle('pdPOpts', k);
  await p.tap('#pdPResume'); await ev(p, () => __pd.leave());
  const opslag = await ev(p, () => Object.assign({}, localStorage)); await p.context().close();
  p = await page(360, 640, undefined, opslag); await ev(p, () => document.getElementById('tilePd').click()); await cell(p, sol[8]);
  ok('instellingen bewaard, geen letters of naam en lijst blijft staan', await ev(p, () =>
    __pd.sel === 8 && !document.querySelector('#pd .pd-initial') && document.querySelector('#pdName').hidden &&
    document.querySelector('#pdList').scrollTop === 0 && !document.querySelector('#pdSub').textContent.includes('geselecteerd')));
  await p.context().close();
}
async function controleren() {
  const p = await page(360, 740);
  const sol = await ev(p, () => { document.getElementById('tilePd').click(); __pd.begin(3, 77); return __pd.P.sol; });
  ok('hint en alle vijf gereedschappen hebben een eigen tekening zonder lettertype', await ev(p, () => {
    const buttons = [...document.querySelectorAll('#pdTools button,#pdHint')];
    return buttons.length === 6 && buttons.every(b => b.querySelector('svg path')?.getBoundingClientRect().width > 5);
  }));
  const check = () => p.tap('#pdCheck'), text = () => p.locator('#pdToast').innerText();
  const snapshot = () => ev(p, () => JSON.stringify([__pd.G.at, __pd.G.x, __pd.G.notes, __pd.G.undo, __pd.G.hints, __pd.G.miss, __pd.G.phase, __pd.sel]));
  // Vergelijk ook de voorleestekst en alle markeringen van de genoteerde vakjes.
  const marks = () => ev(p, () => [...document.querySelectorAll('#pdGrid button')].filter(b => b.querySelector('.pd-notes,.pd-x')).map(b => b.outerHTML).join(''));
  const aligned = () => ev(p, () => {
    const groups = [...document.querySelectorAll('#pdGrid .pd-notes')];
    const positions = groups.map(group => {
      const cell = group.closest('button').getBoundingClientRect(), last = group.lastElementChild.getBoundingClientRect();
      return [last.top - cell.top, cell.bottom - last.bottom];
    });
    return positions.length > 1 && positions.every(([top, bottom]) =>
      Math.abs(top - positions[0][0]) < .5 && Math.abs(bottom - positions[0][1]) < .5);
  });
  await check();
  ok('geen controle van een leeg bord', (await text()).includes('eerst') && await p.locator('#pdCheck').getAttribute('aria-pressed') === 'false');
  await person(p, 0); await cell(p, sol[0]);
  await check();
  ok('één goed poppetje, lege vakjes tellen niet mee', (await text()).includes('1 goed, 0 fout') && await p.locator('#pdGrid .pd-result').count() === 1);
  await check();
  ok('tweede tik sluit de controle', await p.locator('#pd .pd-result').count() === 0);
  await person(p, 1); await cell(p, sol[7]);
  await p.tap('#pdTools [data-m="note"]');
  await person(p, 2); await cell(p, sol[2]); await person(p, 3); await cell(p, sol[2]);
  await p.tap('#pdTools [data-m="x"]'); await cell(p, sol[8]); await cell(p, 1);
  await ev(p, () => { document.querySelector('#pdList').scrollTop = 0; });
  const before = await snapshot(), marked = await marks();
  await check(); await p.waitForTimeout(300); await p.shot('controle');
  ok('alleen poppetjes beoordeeld op een bord met potloodletters en kruisjes', marked === await marks() && await ev(p, sol => {
    const has = (c, s) => !!document.querySelector(`#pdGrid [data-c="${c}"] ${s}`);
    return has(sol[0], '.pd-result.right') && has(sol[7], '.pd-result.wrong') &&
      has(1, '.pd-x') && has(sol[8], '.pd-x') && has(sol[2], '.pd-notes') &&
      document.querySelectorAll('#pdGrid .pd-result').length === 2 &&
      document.querySelector('#pdList [data-p="0"] .pd-result.right') && !!document.querySelector('#pdList [data-p="1"] .pd-result.wrong');
  }, sol) && (await text()).includes('1 goed, 1 fout') && !(await text()).includes('potlood'));
  ok('controle verandert geen zetten, selectie, hints of score', before === await snapshot());
  await p.tap('#pdUndo');
  ok('ongedaan maken verwijdert de echte laatste zet en de markeringen', await ev(p, () => !__pd.G.x[1] && !document.querySelector('#pd .pd-result,.pd-notes .wrong')));
  await check(); await cell(p, sol[8]);
  ok('nieuwe zet sluit de controle', await ev(p, () => !document.querySelector('#pd .pd-result,.pd-notes .wrong,#pdToast.show')));
  await p.tap('#pdTools [data-m="put"]'); await cell(p, sol[7]); await cell(p, sol[1]); await check();
  ok('verbeterd poppetje krijgt groen', (await text()).includes('2 goed, 0 fout') && await p.locator('#pdList .pd-result.right').count() === 2);
  await ev(p, () => { __pd.leave(); __pd.enter(); });
  ok('geen oude controle na hervatten', await p.locator('#pdCheck').getAttribute('aria-pressed') === 'false' && await p.locator('#pd .pd-result').count() === 0);
  for (const mode of ['note', 'x']) {
    await ev(p, mode => {
      __pd.begin(0, 77); __pd.setMode(mode); __pd.pick(0);
      for (let c = 0; c < __pd.P.n ** 2; c++) __pd.tapCell(c);
    }, mode);
    const all = await marks(), saved = await snapshot();
    if (mode === 'note') {
      ok('potloodletters op één hoogte met en zonder kamernaam', await aligned());
      ok('potloodletters blijven vrij van de ruimtenamen', await ev(p, () => {
        const labels = [...document.querySelectorAll('#pdLabels rect, #pdLabels text')].map(e => e.getBoundingClientRect());
        const notes = [...document.querySelectorAll('#pdGrid .pd-notes i')];
        return labels.length && notes.some(i => i.closest('[data-above-label]')) && notes.every(i => {
          const r = i.getBoundingClientRect();
          return r.height > 0 && labels.every(l => l.bottom <= r.top || l.top >= r.bottom || l.right <= r.left || l.left >= r.right);
        });
      }));
    }
    await check();
    ok(`overal ${mode === 'note' ? 'dezelfde letter' : 'een kruisje'} verklapt geen enkel vakje`,
      await p.locator('#pdGrid .pd-notes,#pdGrid .pd-x').count() > 5 && all === await marks() && saved === await snapshot() &&
      await p.locator('#pd .pd-result').count() === 0 && await p.locator('#pdCheck').getAttribute('aria-pressed') === 'false' &&
      (await text()).includes('Plaats eerst een poppetje'));
  }
  await ev(p, () => {
    __pd.begin(3, 77); __pd.setMode('note');
    for (let q = 0; q < 9; q++) {
      __pd.pick(q);
      for (let k = q; k < 9; k++) __pd.tapCell(__pd.P.sol[k]);
    }
  });
  ok('één tot negen potloodletters delen dezelfde onderste regel', await p.locator('#pdGrid .pd-notes i').count() === 45 && await aligned());
  await p.context().close();
}
async function maten() {                                            // elke maat: niets buiten beeld, vakjes groot genoeg
  for (const [w, h, big] of [[360, 640], [412, 915], [915, 412], [740, 360], [600, 430, 1], [412, 915, 1], [820, 1180]]) {
    const p = await page(w, h, big ? '{"seen":"9.99","mute":true,"big":true,"bigText":true}' : undefined); if (big) await ev(p, () => document.documentElement.classList.add('big-text'));
    await ev(p, () => { document.getElementById('tilePd').click(); __pd.begin(3, 77); }); await p.waitForTimeout(500);
    await ev(p, () => { const P = __pd.P; [0, 3, 5].forEach(q => { __pd.pick(q); __pd.tapCell(P.sol[q]); }); __pd.setMode('note'); __pd.pick(1); __pd.tapCell(P.sol[1]); __pd.pick(2); __pd.tapCell(P.sol[1]); __pd.setMode('x'); __pd.tapCell(P.sol[2]); }); await p.waitForTimeout(500); await p.shot(`spel-${w}x${h}${big ? '-groot' : ''}`);
    const r = await ev(p, () => { const g = document.getElementById('pdBox').getBoundingClientRect(), l = document.getElementById('pdList').getBoundingClientRect(), c = document.querySelector('#pdGrid button').getBoundingClientRect(), t = [...document.querySelectorAll('#pdTools button')]; return { in: g.left >= 0 && g.right <= innerWidth && g.bottom <= innerHeight && l.right <= innerWidth, cel: Math.round(c.width), lijst: Math.round(l.height), knop: t.every(x => x.scrollWidth <= x.clientWidth + 1 && x.getBoundingClientRect().right <= innerWidth && x.clientHeight >= 44), zij: document.getElementById('pdList').scrollWidth <= document.getElementById('pdList').clientWidth + 1, check: __pd.check() }; });
    ok(`${w}x${h}${big ? ' grote tekst' : ''}: past`, r.in && r.cel >= 30 && r.lijst > 90 && r.knop && r.zij && !r.check.length, JSON.stringify(r)); await p.context().close();
  }
}
async function fuzz() {                                             // willekeurig tikken, ongedaan maken, hints, weg en terug
  const p = await page(412, 915); await ev(p, () => document.getElementById('tilePd').click());
  const r = await ev(p, async () => {
    const bad = [], R = k => Math.floor(Math.random() * k);
    for (let g = 0; g < 8; g++) { __pd.begin(g % 4, 100 + g); for (let i = 0; i < 160 && __pd.G && __pd.G.phase !== 'done'; i++) {
      const k = R(12), P = __pd.P; if (k < 6) __pd.tapCell(R(P.n * P.n), k === 0); else if (k < 9) __pd.pick(R(P.n)); else if (k === 9) __pd.undo(); else if (k === 10) { __pd.useHint(); const b = document.querySelector(`#pdHintBox [data-h="${R(3) ? 'go' : 'no'}"]`); if (__pd.hint) b.click(); } else if (R(3)) __pd.setMode(['put', 'note', 'x'][R(3)]); else { __pd.leave(); if (__pd.cur() !== 'pd') __pd.enter(); }
      if (__pd.G && __pd.G.phase === 'ask' && R(2)) __pd.accuse(R(P.n - 1)); const c = __pd.check(); if (c.length) bad.push(g + ':' + i + ' ' + c); }
      if (__pd.G && __pd.G.phase === 'play') { for (let i = 0; i < 40 && __pd.G.phase === 'play'; i++) { if (!__pd.hint) __pd.useHint(); if (!__pd.hint) break; document.querySelector('#pdHintBox [data-h="go"]').click(); } if (__pd.G.phase !== 'ask') bad.push(g + ': niet af te maken met hints'); }
    } return bad; });
  ok('fuzz: beeld en stand blijven gelijk, elk spel is af te maken', !r.length, r.slice(0, 5).join(' | ')); await p.context().close();
}
await Promise.all([spelen(), herkenning(), controleren(), maten(), fuzz()]); await b.close();
if (errs.length) console.log('fouten: ' + errs.join(' | ')); console.log(`${res.filter(Boolean).length} geslaagd, ${res.filter(x => !x).length} mislukt`); process.exit(res.every(Boolean) && !errs.length ? 0 : 1);
