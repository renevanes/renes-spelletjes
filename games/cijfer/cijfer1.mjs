// Cijferpuzzels in de browser, met echte tikken.   node games/cijfer/cijfer1.mjs   (standaard build/web/index.html, of APP_HTML)
import { appBrowser, appURL } from '../../tests/browser-util.mjs';
const b = await appBrowser(), errs = [], res = [], IDS = ['si', 'gw', 'wo', 'vk'], T = i => i[0].toUpperCase() + i[1];
const ok = (n, c, x = '') => { res.push(!!c); console.log(`${c ? 'PASS' : 'FAIL'} ${n}${x !== '' ? ' ' + x : ''}`); };
async function page(w, h, opslag = {}, big) {
  const p = await (await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true })).newPage();
  p.on('pageerror', e => errs.push(e.stack || e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(o => { if (!localStorage.getItem('app.cfg')) for (const [k, v] of Object.entries(o)) localStorage.setItem(k, v); }, { 'app.cfg': `{"seen":"9.99","mute":true${big ? ',"big":true,"bigText":true' : ''}}`, ...opslag });
  await p.goto(appURL); await p.waitForFunction(() => window.__vk); await p.waitForTimeout(500); if (big) await p.evaluate(() => document.documentElement.classList.add('big-text')); return p;
}
const ev = (p, i, f, a) => p.evaluate(([i, src, a]) => new Function('g', 'i', 'a', 'return (' + src + ')(g, i, a)')(window['__' + i], i, a), [i, f.toString(), a]);
const shown = (p, id) => p.evaluate(id => document.getElementById(id).classList.contains('show'), id), open = async (p, i) => { await p.evaluate(t => document.getElementById('tile' + t).click(), T(i)); await p.waitForTimeout(400); };
async function spelen(i) {
  let p = await page(412, 915); const cell = c => p.tap(`#${i}Box [data-c="${c}"]`), bin = i === 'gw' || i === 'vk';
  await open(p, i); ok(i + ' startvenster', await shown(p, i + 'StartModal')); await p.tap(`#${i}Go`); await p.waitForTimeout(400);
  ok(i + ' eerste keer uitleg met voorbeeld', await shown(p, i + 'HelpModal')); await p.tap(`#${i}HelpGo`); await p.waitForTimeout(350);
  const { sol, vrij, n } = await ev(p, i, g => ({ sol: g.P.sol, n: g.P.n, vrij: g.P.sol.map((_, c) => c).filter(c => !(g.P.given && g.P.given[c] !== undefined)) })), v = c => ev(p, i, (g, i, c) => g.G.v[c], c);
  const c0 = bin ? sol.indexOf(i === 'gw' ? 0 : 1) : vrij[0], fout = bin ? sol.indexOf(i === 'gw' ? 1 : 0) : vrij[0];
  const zet = async (c, w) => { if (!bin) { if (await ev(p, i, g => g.sel) !== c) await cell(c); await p.tap(`#${i}Keys [data-d="${w}"]`); } else { await p.tap(`#${i}Side [data-m="${w}"]`); await cell(c); } };
  if (!bin) { await p.tap(`#${i}Keys [data-d="1"]`); ok(i + ' cijfer zonder vakje doet niets', !(await ev(p, i, g => g.G.undo.length)));
    await cell(c0); await p.tap(`#${i}Side [data-m="note"]`); await p.tap(`#${i}Keys [data-d="2"]`); ok(i + ' potlood', await ev(p, i, (g, i, c) => g.G.notes[c].join() === '2' && document.querySelectorAll('#' + i + 'Box .nt').length === 1, c0)); await p.tap(`#${i}Side [data-m="put"]`); }
  await zet(fout, bin ? 1 - sol[fout] : sol[fout] % n + 1); await p.tap(`#${i}Hint`); await p.waitForTimeout(350); ok(i + ' hint wijst een fout aan', await ev(p, i, (g, i, c) => g.hint.wrong === c, fout)); await p.tap(`#${i}Hintbox [data-h="go"]`); await p.waitForTimeout(300); ok(i + ' fout weggehaald', await v(fout) === -1);
  await zet(c0, sol[c0]); ok(i + ' vakje ingevuld', await v(c0) === sol[c0]); await p.tap(`#${i}Undo`); ok(i + ' ongedaan maken', await v(c0) === -1); await zet(c0, sol[c0]);
  await p.tap(`#${i}Box .cz-k[data-k="0"]`); ok(i + ' tik op de rand geeft uitleg', await p.evaluate(i => /Rij 1/.test(document.getElementById(i + 'Toast').textContent), i));
  if (i === 'vk') {                                                 // vegen: horizontaal, ook als de vinger wat afwijkt
    await ev(p, i, g => g.startNo(1)); await p.waitForTimeout(300); const q = await p.evaluate(() => [10, 14].map(c => { const r = document.querySelector(`#vkBox [data-c="${c}"]`).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }));
    await p.mouse.move(...q[0]); await p.mouse.down(); for (let s = 1; s <= 8; s++) await p.mouse.move(q[0][0] + (q[1][0] - q[0][0]) * s / 8, q[0][1] + (s === 8 ? 30 : 0)); await p.mouse.up();
    ok('vk vegen kleurt een hele rij in één zet', await ev(p, i, g => g.G.v.map((x, c) => x === 1 ? c : -1).filter(c => c >= 0).join() === '10,11,12,13,14' && g.G.undo.length === 1)); await ev(p, i, g => g.startNo(0)); await p.waitForTimeout(300); await zet(c0, sol[c0]);
  }
  await p.tap(`#${i}Menu`); await p.waitForTimeout(300); ok(i + ' pauze', await shown(p, i + 'PauseModal')); await p.tap(`#${i}PResume`); await p.waitForTimeout(300);
  const voor = await ev(p, i, g => g.G.v.join()); await p.evaluate(() => window.appBack()); await p.waitForTimeout(150);
  ok(i + ' terug naar het menu, tegel Doorgaan', await ev(p, i, (g, i) => g.cur() === 'menu' && !g.clockOn() && document.getElementById('tile' + i[0].toUpperCase() + i[1]).classList.contains('has-save')));
  const opslag = await p.evaluate(() => Object.assign({}, localStorage)); await p.context().close(); p = await page(412, 915, opslag); await open(p, i);   // zoals opnieuw starten
  ok(i + ' verder na opnieuw starten', await ev(p, i, (g, i, voor) => g.G.v.join() === voor && !document.querySelector('.modal.show'), voor));
  for (const c of vrij) if (await ev(p, i, g => g.G.phase) === 'play' && await v(c) < 0 && (i !== 'gw' || !sol[c]) && (i !== 'vk' || sol[c])) { if (bin) await cell(c); else await zet(c, sol[c]); }
  ok(i + ' opgelost', await ev(p, i, g => g.G.phase === 'done')); await p.waitForTimeout(2600);
  ok(i + ' eindvenster en voortgang', await shown(p, i + 'EndModal') && await ev(p, i, (g, i) => !!g.stats().done[0] && g.stats().solved === 1 && !Object.keys(localStorage).some(k => k.endsWith(i + '.save')))); await p.tap(`#${i}EndNext`); await p.waitForTimeout(400); ok(i + ' volgende puzzel', await ev(p, i, g => g.G.no === 1)); await p.context().close();
}
async function maten(w, h, big) {                                   // de grootste puzzel past, vakjes en knoppen zijn groot genoeg
  const p = await page(w, h, {}, big);
  for (const i of IDS) {
    await open(p, i); await ev(p, i, g => { g.stats().solved = 5; g.startNo(50); for (let c = 0; c < 9; c++) if (g.G.v[c] < 0) { if (g.mode === 'put') { g.tapCell(c); g.digit(g.P.sol[c]); } else g.mark(c, g.P.sol[c]); } }); await p.waitForTimeout(400);
    const r = await ev(p, i, (g, i) => { const B = document.getElementById(i + 'Box'), S = document.getElementById(i + 'Side').getBoundingClientRect(), q = B.getBoundingClientRect(), land = innerWidth > innerHeight * 1.1, k = [...document.querySelectorAll('#' + i + 'Side button')].map(x => x.getBoundingClientRect()), t = [...B.querySelectorAll('.cz-k')].map(x => [x, x.getBoundingClientRect()]);
      return { in: q.left >= 0 && q.right <= innerWidth && q.bottom <= innerHeight && (land ? q.right <= S.left + 1 : q.bottom <= S.top + 1) && S.bottom <= innerHeight + 1, cel: +B.querySelector('.cz-c').getBoundingClientRect().width.toFixed(1), knop: Math.min(...k.map(x => Math.min(x.width, x.height))), rand: t.filter(([x, r]) => [...x.children].some(y => { const z = y.getBoundingClientRect(); return z.left < r.left - 3 || z.right > r.right + 3 || z.top < r.top - 1 || z.bottom > r.bottom + 1; })).length, check: g.check() }; });
    ok(`${i} ${w}x${h}${big ? ' grote tekst' : ''}: past`, r.in && r.cel >= (i === 'vk' ? 20 : 34) && r.knop >= 40 && !r.rand && !r.check.length, JSON.stringify(r)); await ev(p, i, g => g.leave()); await p.waitForTimeout(100);
  }
  await p.context().close();
}
async function fuzz(i) {                                            // willekeurig tikken, ongedaan maken, hints, weg en terug; daarna altijd af te maken
  const p = await page(412, 915); await open(p, i);
  const r = await ev(p, i, async (g, i) => {
    const bad = [], R = k => Math.floor(Math.random() * k), hb = h => { const x = document.querySelector(`#${i}Hintbox [data-h="${h}"]`); if (x && g.hint) x.click(); }, bin = i === 'gw' || i === 'vk'; g.stats().solved = 5;
    for (let q = 0; q < 8; q++) {
      if (q % 2) g.startFree(q >> 1); else g.startNo(R(60));
      for (let k = 0; k < 150; k++) { if (!g.G || g.G.phase !== 'play') break; const N = g.P.n * g.P.n, x = R(12); if (x < 7) { if (bin) g.mark(R(N), R(2)); else { g.tapCell(R(N)); g.digit(R(g.P.n + 1)); } } else if (x < 8) g.undo(); else if (x < 9) { g.useHint(); hb(R(2) ? 'go' : 'no'); } else if (x < 10) g.setMode(bin ? String(R(2)) : ['put', 'note'][R(2)]); else if (x === 10 && !R(4)) { g.leave(); if (g.cur() !== i) g.enter(); } const c = g.check(); if (c.length) bad.push(q + ':' + k + ' ' + c); }
      for (let k = 0; k < 300 && g.G && g.G.phase === 'play'; k++) { if (g.hint) hb('no'); g.useHint(); hb('go'); } if (!g.G || g.G.phase !== 'done') bad.push(q + ': niet af te maken');
    }
    for (const raw of ['{"P":{},"G":{}}', '{"P":{"t":"' + i + '","n":4,"sol":[]},"G":{}}', '7']) { g.leave(); if (g.cur() === i) g.leave(); localStorage.setItem(i + '.save', raw); g.enter(); if (g.G && g.G.phase === 'play') bad.push('kapot spel geopend'); }
    return bad;
  });
  ok(i + ' fuzz: beeld en stand blijven gelijk, elk spel is af te maken', !r.length, r.slice(0, 5).join(' | ')); await p.context().close();
}
await Promise.all([spelen('si').then(() => spelen('gw')), spelen('wo').then(() => spelen('vk')), (async () => { for (const i of IDS) await fuzz(i); })(), (async () => { for (const m of [[360, 640], [412, 915], [740, 360], [360, 640, 1], [820, 1180]]) await maten(...m); })()]);
await b.close(); if (errs.length) console.log('fouten: ' + errs.join(' | ')); console.log(`${res.filter(Boolean).length} geslaagd, ${res.filter(x => !x).length} mislukt`); process.exit(res.every(Boolean) && !errs.length ? 0 : 1);
