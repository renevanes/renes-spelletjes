// Back-up test: starts the games that were once left out of the back-up, makes a back-up through the settings, restores it in an empty
// app and continues every game. Also checks that every storage key in the app is part of the back-up. Run: node tests/backup.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { appBrowser, appPage } from './browser-util.mjs';

// every game (its keys are listed in WIPE) and every literal key of the app must be known; these two are only caches
const CACHE = ['app.boot', 'app.hues'];
const src = readFileSync(new URL('../app/src/main/assets/index.html', import.meta.url), 'utf8');
const wipe = src.match(/const WIPE = (\{.*?\});/)[1];
const keys = new Set([...wipe.matchAll(/'([a-z]+\.[a-z]+)'/g), ...src.matchAll(/\bstore\.(?:get|set|del)\(\s*['"]([\w.]+)['"]/g)].map(m => m[1]));
for (const [, id] of wipe.matchAll(/'([a-z]+)\.(?:stats|progress|data)'/g)) if (id !== 'rs') keys.add(id + '.settings');
assert.ok(keys.size > 80, 'keys found: ' + keys.size);

const browser = await appBrowser();
try {
  const { page: p, errors } = await appPage(browser, { acceptDownloads: true });
  const unknown = await p.evaluate(ks => ks.filter(k => !RenePersistence.keyInfo(k).valid), [...keys].filter(k => !CACHE.includes(k)));
  assert.deepEqual(unknown, [], 'opslag die niet in de back-up komt (zet het spel in tools/lib/persistence.js en index.html)');

  const T = id => id[0].toUpperCase() + id[1];
  const open = async (q, id) => { await q.evaluate(t => document.getElementById('tile' + t).click(), T(id)); await q.waitForTimeout(400); };
  const toMenu = async q => { for (let i = 0; i < 6 && await q.evaluate(() => document.querySelector('.screen.active').id !== 'menu' || !!document.querySelector('.modal.show')); i++) { await q.evaluate(() => window.appBack()); await q.waitForTimeout(150); } };
  const play = {
    wz: () => { __wz.begin(1, 77); const w = __wz.P.words[0]; __wz.useHint(); return !!w; },
    lg: async () => { __lg.startNew('makkelijk'); for (let i = 0; i < 60 && (!__lg.S || __lg.busy()); i++) await new Promise(r => setTimeout(r, 100)); __lg.save(); return true; },
    zr: () => { __zr.startSkirmish({ fac: 2, opp: 2, diff: 0, size: 'klein', cry: 2500, seed: 4242 }); __zr.step(60); __zr.saveGame(); return true; },
    wk: () => { __wk.startLevel(0); __wk.endIntro(); __wk.step(40); return true; },
    dr: () => { __dr.startLevel(0); __dr.step(40); return true; },
    pn: () => { __pn.start('level', 0); return true; }, bk: () => { __bk.start('level', 0); return true; }, sw: () => { __sw.start('endless', 0); return true; },
  };
  const ids = Object.keys(play);
  for (const id of ids) {
    await open(p, id); await p.evaluate(play[id]); await p.waitForTimeout(500);
    if (['pn', 'bk', 'sw'].includes(id)) await p.evaluate(id => window['__' + id].quit(), id);
    if (['zr', 'wk', 'dr'].includes(id)) await p.evaluate(id => { window['__' + id].openPause(); window['__' + id].quit(); }, id);
    await toMenu(p);
  }
  // progress of a second player and a ghost of Dakrenner
  await p.evaluate(() => { localStorage.setItem('dr.ghost', '{"0":{"v":1,"h":1,"f":900,"rle":[[1,2]]}}'); localStorage.setItem('p_pabc.pn.stats', '{"stars":{"0":3},"best":5,"runs":2}'); localStorage.setItem('wz.stats', '{"solved":12}'); });
  const dump = q => q.evaluate(() => Object.fromEntries(Object.entries(RenePersistence.snapshot(localStorage))));
  const saved = await dump(p);
  for (const id of ids) assert.ok(saved[id + (id === 'dr' ? '.run' : '.save')], id + ': spel bewaard');

  // the real button in the settings
  await p.locator('#setBtn').click(); await p.locator('#setBody [data-page="updates"]').click();
  const [dl] = await Promise.all([p.waitForEvent('download'), p.locator('#setModal [data-s="backup"]').click()]);
  const file = readFileSync(await dl.path(), 'utf8');

  const { page: q, errors: errors2 } = await appPage(browser);
  await q.evaluate(text => { window.res = window.onBackupLoaded(text); }, file);
  await q.locator('#askYes').click(); await q.evaluate(() => window.res);
  const back = await dump(q);
  for (const k of Object.keys(saved)) if (/^(p_pabc\.)?(wz|lg|zr|wk|dr|pn|bk|sw)\./.test(k)) assert.equal(back[k], saved[k], k);
  await q.waitForTimeout(1500);                                   // the app reloads itself
  // Chromium sometimes drops all localStorage of a file:// page on a reload: put it back then
  if (!await q.evaluate(() => localStorage.getItem('wz.save'))) { await q.evaluate(d => { for (const k in d) localStorage.setItem(k, d[k]); }, back); await q.reload(); await q.waitForTimeout(800); }
  for (const id of ids) {
    assert.ok(await q.evaluate(t => document.getElementById('tile' + t).classList.contains('has-save'), T(id)), id + ': Doorgaan op de tegel');
    await open(q, id);
    const cont = { zr: '#zrContinue', wk: '#wkContinue', dr: '#drContinue', wz: '#wzCont', pn: '#pnResume', bk: '#bkResume', sw: '#swResume' }[id];
    if (cont) await q.evaluate(c => { const e = document.querySelector(c); if (e.offsetParent) e.click(); }, cont);
    await q.waitForTimeout(400);
    assert.ok(await q.evaluate(id => { const t = window['__' + id]; return id === 'wz' ? t.P.seed === 77 && t.G.hints === 1 : id === 'zr' ? t.S.t >= 60 : id === 'wk' ? t.S.t >= 40 : id === 'dr' ? t.G.lv === 0 && t.G.view === 'play' : id === 'lg' ? !!t.S && !t.S.done : t.K.view === 'play'; }, id), id + ': gaat verder');
    if (!['wz', 'lg'].includes(id)) await q.evaluate(id => window['__' + id].quit(), id);
    await toMenu(q);
  }
  assert.deepEqual([...errors, ...errors2], []);
  console.log(`PASS: back-up en terugzetten van ${ids.length} spellen, ${keys.size} opslagsleutels gecontroleerd`);
} finally { await browser.close(); }
