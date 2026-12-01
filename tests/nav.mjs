// Navigation back to the main screen is the same in every game:
//   - the start dialog of a game has "‹ Hoofdscherm" at the top and "🏠 Hoofdscherm" at the bottom (no vague "Menu")
//   - during play the ‹ in the top bar goes to the main screen, and so does the Android back button
//   node tests/nav.mjs        (default build/web/index.html, or APP_HTML)
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';
const target = 'file://' + (process.env.APP_HTML || new URL('../build/web/index.html', import.meta.url).pathname);
const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined) });
const errs = [], res = [];
const ok = (name, cond, extra = '') => { res.push(!!cond); console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${extra !== '' ? ' ' + extra : ''}`); };
const p = await (await b.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true })).newPage();
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.addInitScript(() => { if (!sessionStorage.getItem('i')) { localStorage.clear(); localStorage.setItem('app.cfg', '{"seen":"9.99","mute":true}'); sessionStorage.setItem('i', 1); } });
await p.goto(target); await p.waitForTimeout(900);
const ev = (f, a) => p.evaluate(f, a), wait = ms => p.waitForTimeout(ms);
const scr = () => ev(() => document.querySelector('.screen.active').id);
const home = async () => { for (let i = 0; i < 6 && (await scr()) !== 'menu'; i++) { await ev(() => { if (document.getElementById('askModal').classList.contains('show')) document.getElementById('askYes').click(); else window.appBack(); }); await wait(250); } };
const ids = await ev(() => [...document.querySelectorAll('button.tile[id^="tile"]')].map(t => t.id));
let starts = 0, topOk = 0, bottomOk = 0, vague = [], backOk = 0, barOk = 0, bars = 0;
for (const id of ids) {
  await ev(id => document.getElementById(id).click(), id); await wait(1000);
  const m = await ev(() => { const m = document.querySelector('.modal.show[id$="StartModal"]'); if (!m) return null; const t = m.querySelector('.sheet > .nav-top'), r = t && t.getBoundingClientRect(), bb = m.querySelector('[id$="StartBack"],#rkStartMenu');
    return { id: m.id, top: !!t && r.height > 30 && r.top >= 0 && r.top - t.parentElement.getBoundingClientRect().top < 40, txt: t && t.textContent, bottom: bb && bb.textContent, menu: [...m.querySelectorAll('button')].filter(x => x.getClientRects().length && x.textContent.trim() === 'Menu').length }; });
  if (m) {
    starts++; if (m.top && /Hoofdscherm/.test(m.txt)) topOk++; if (/🏠 Hoofdscherm/.test(m.bottom)) bottomOk++; if (m.menu) vague.push(m.id);
    await ev(() => document.querySelector('.modal.show[id$="StartModal"] .sheet > .nav-top')?.click()); await wait(400);
    if ((await scr()) === 'menu') backOk++; else errs.push(`${id}: ‹ Hoofdscherm ging niet naar het hoofdscherm`);
    await home();
    await ev(id => document.getElementById(id).click(), id); await wait(700);
  }
  // the ‹ in the top bar (when the game shows one): back to the main screen
  const bar = await ev(() => { const s = document.querySelector('.screen.active'); const bt = [...s.querySelectorAll('button[id$="Back"]')].find(x => x.title === 'Naar het hoofdscherm' && x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden'); return bt ? bt.id : null; });
  if (bar) {
    bars++;
    await ev(() => document.querySelectorAll('.modal.show').forEach(m => m.classList.remove('show')));
    await ev(id => document.getElementById(id).click(), bar); await wait(400);
    await ev(() => { if (document.getElementById('askModal').classList.contains('show')) document.getElementById('askYes').click(); }); await wait(250);
    if ((await scr()) === 'menu') barOk++; else errs.push(`${id}: ‹ (${bar}) ging naar ${await scr()}`);
  }
  await home();
}
ok(`alle ${starts} startvensters: bovenaan "‹ Hoofdscherm"`, topOk === starts, `${topOk}/${starts}`);
ok('alle startvensters: onderaan "🏠 Hoofdscherm"', bottomOk === starts, `${bottomOk}/${starts}`);
ok('nergens meer een vage knop "Menu" in een startvenster', !vague.length, vague.join(','));
ok('‹ Hoofdscherm brengt je echt naar het hoofdscherm', backOk === starts, `${backOk}/${starts}`);
ok(`‹ in de bovenbalk (${bars} spellen) gaat naar het hoofdscherm`, bars >= 20 && barOk === bars, `${barOk}/${bars}`);
ok('knoppen in eindvensters heten Hoofdscherm of Spelmenu', await ev(() => ['zsEndMenu', 'winMenu', 'kjEndMenu', 'tdEndMenu', 'ahWinMenu', 'lgMQuit'].every(id => document.getElementById(id).textContent.includes('Hoofdscherm')) && ['wqEndMenu', 'lgEndMenu', 'wzEndMenu', 'bvPauseMenu'].every(id => document.getElementById(id).textContent.includes('Spelmenu'))));
await ev(() => document.getElementById('tileSd').click()); await wait(700);
await p.screenshot({ path: new URL('../build/gfx/nav_start.png', import.meta.url).pathname });
console.log(errs.length ? 'console/page errors: ' + errs.join(' | ') : 'console/page errors: geen');
console.log(`${res.filter(Boolean).length} geslaagd, ${res.filter(x => !x).length} mislukt`);
await b.close();
process.exit(res.every(Boolean) && !errs.length ? 0 : 1);
