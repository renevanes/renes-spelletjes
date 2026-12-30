// Tablet (html.tablet): bigger tiles, cards, bars and windows, and everything still fits on the screen, portrait and landscape.
//   node tests/tablet.mjs        (default build/web/index.html, or APP_HTML)
import { appBrowser, appURL } from './browser-util.mjs';
const b = await appBrowser(), errs = [], res = [];
const ok = (name, cond, extra = '') => { res.push(!!cond); console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${extra !== '' ? ' ' + extra : ''}`); };
const SIZES = [['tablet staand', 800, 1280, true], ['tablet liggend', 1280, 800, true], ['kleine tablet staand', 600, 960, true, 'groot'], ['kleine tablet liggend', 960, 600, true], ['telefoon', 412, 915, false], ['telefoon liggend', 915, 412, false]];
await Promise.all(SIZES.map(async ([nm, w, h, tab, text]) => {
  const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true })).newPage();
  p.on('pageerror', e => errs.push(`${nm}: ${e.message}`));
  await p.addInitScript(t => { localStorage.setItem('app.cfg', JSON.stringify({ seen: '9.99', mute: true, text: t || 'normaal' })); localStorage.setItem('kj.settings', '{"speed":"turbo"}'); }, text);
  await p.goto(appURL); await p.waitForTimeout(700);
  ok(`${nm}: html.tablet ${tab ? 'aan' : 'uit'}`, tab === await p.evaluate(() => document.documentElement.classList.contains('tablet')));
  if (tab) {
    const m = await p.evaluate(() => { const e = document.getElementById('menu'); return { art: Math.round(document.querySelector('#tileKj .art').getBoundingClientRect().width), scroll: e.scrollWidth - e.clientWidth }; });
    ok(`${nm}: grote spelpictogrammen, geen zijwaarts scrollen`, m.art >= 125 && m.art < 220 && m.scroll <= 1, JSON.stringify(m));
    // every window of the app fits on the screen
    await p.addStyleTag({ content: '.modal .sheet{animation:none!important;transition:none!important}' });   // where it ends, not where its entrance starts
    const bad = await p.evaluate(() => [...document.querySelectorAll('.modal')].filter(d => {
      const was = d.classList.contains('show'); d.classList.add('show'); const s = d.querySelector('.sheet'), r = s && s.getBoundingClientRect(); if (!was) d.classList.remove('show');
      return r && r.height > 0 && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1);
    }).map(d => d.id));
    ok(`${nm}: elk venster past op het scherm`, !bad.length, bad.join(' '));
    await p.tap('#setBtn'); await p.waitForSelector('#setBody .set-grid');
    ok(`${nm}: alle acht onderwerpen passen naast of onder elkaar`, await p.evaluate(() => {
      const sheet = document.querySelector('#setModal .sheet'), rows = [...sheet.querySelectorAll('[data-page]')];
      return rows.length === 8 && sheet.scrollWidth <= sheet.clientWidth + 1 && rows.every(r => {
        const label = r.querySelector('b'), rect = r.getBoundingClientRect();
        return rect.height >= 48 && rect.width >= 48 && label.scrollWidth <= label.clientWidth + 1 && label.scrollHeight <= label.clientHeight + 1;
      });
    }));
    await p.tap('#setBody [data-page="weergave"]');
    ok(`${nm}: vier lichtstanden met pictogram en één selectie`, await p.evaluate(() =>
      document.querySelectorAll('#setBody .modes button .glyph').length === 4 &&
      document.querySelectorAll('#setBody .modes [aria-pressed="true"]').length === 1));
    await p.evaluate(() => { window.appBack(); window.appBack(); });
  }
  await p.evaluate(() => document.getElementById('tileKj').click()); await p.waitForTimeout(900);
  // a slow computer is still dealing now: measure when the hand has been lying still for 0.6 s
  await p.waitForFunction(() => {
    const now = __kj.G.hands[0].map(c => { const r = document.querySelector(`.card.kj[data-id="${c}"]`).getBoundingClientRect(); return [r.left, r.top].map(Math.round); }).join();
    if (now !== window.__hand) { window.__hand = now; window.__handAt = performance.now(); }
    return performance.now() - window.__handAt > 600;
  }, null, { polling: 100, timeout: 10000 });
  const k = await p.evaluate(() => {
    const G = __kj.G, box = document.getElementById('kjBoard').getBoundingClientRect(), r = G.hands[0].map(c => document.querySelector(`.card.kj[data-id="${c}"]`).getBoundingClientRect());
    return { cw: Math.round(r[0].width), inside: r.every(x => x.left >= -1 && x.right <= box.right + 1 && x.bottom <= box.bottom + 1), trump: Math.round(document.getElementById('kjTrump').getBoundingClientRect().width) };
  });
  ok(`${nm}: klaverjassen, kaarten in beeld${tab ? ' en groot' : ''}`, k.inside && (!tab || (k.cw >= Math.min(w, h) * .18 && k.trump >= 54)), JSON.stringify(k));
  // Sudoku: the board and all its buttons are on the screen
  await p.goto(appURL); await p.waitForTimeout(500);
  await p.evaluate(() => { document.getElementById('tileSd').click(); }); await p.waitForTimeout(300);
  await p.click('#sdStartModal .btn.primary'); await p.waitForTimeout(500);
  const s = await p.evaluate(() => ({ board: Math.round(document.getElementById('sdBoard').getBoundingClientRect().width), out: ['sdBoard', 'sdTools', 'sdPad'].filter(i => { const r = document.getElementById(i).getBoundingClientRect(); return r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1; }) }));
  ok(`${nm}: sudoku past op het scherm`, !s.out.length && (!tab || s.board >= Math.min(w, h) * .75), JSON.stringify(s));
  await p.close();
}));
ok('geen fouten', !errs.length, errs.join(' | '));
console.log(`${res.filter(Boolean).length} geslaagd, ${res.filter(x => !x).length} mislukt`);
await b.close();
process.exitCode = res.every(Boolean) ? 0 : 1;
