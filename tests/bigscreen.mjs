// Larger displays (tablet, computer, the web version on GitHub Pages): the menu keeps a readable width,
// shows more games per row, and every game opens and closes without errors.
//   node tests/bigscreen.mjs        (default build/web/index.html, or APP_HTML)
import { appBrowser } from './browser-util.mjs';
const target = 'file://' + (process.env.APP_HTML || new URL('../build/web/index.html', import.meta.url).pathname);
const b = await appBrowser();
const errs = [], res = [];
const ok = (name, cond, extra = '') => { res.push(!!cond); console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${extra !== '' ? ' ' + extra : ''}`); };
const SIZES = [['computer', 1440, 900, false], ['breed scherm', 1920, 1080, false], ['tablet staand', 1024, 1366, true], ['telefoon liggend', 915, 412, true]];
for (const [nm, w, h, touch] of SIZES) {
  const p = await (await b.newContext({ start: true, viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch })).newPage();
  p.on('pageerror', e => errs.push(`${nm}: ${e.message}`)); p.on('console', m => { if (m.type() === 'error') errs.push(`${nm}: ${m.text()}`); });
  await p.addInitScript(() => { if (!sessionStorage.getItem('i')) { localStorage.clear(); localStorage.setItem('app.cfg', '{"seen":"9.99","mute":true}'); localStorage.setItem('recent', '["lg","sd","wz","patience"]'); sessionStorage.setItem('i', 1); } });
  await p.goto(target); await p.waitForTimeout(800);
  const side = await p.evaluate(() => { const [r, f] = ['recentSection', 'favoritesSection'].map(i => document.getElementById(i).getBoundingClientRect()); return f.left > r.right - 1 && Math.abs(f.top - r.top) < 2; });
  const recent = await p.evaluate(() => [...document.querySelectorAll('#recentRow .recent-card')].map(e => Math.round(e.getBoundingClientRect().top)));
  await p.click('#allGames'); await p.waitForTimeout(200);
  const L = await p.evaluate(() => {
    const g = document.querySelector('#menu .games'), r = g.getBoundingClientRect(), tiles = [...g.querySelectorAll('.tile')].filter(t => t.getClientRects().length);
    const cols = new Set(tiles.map(t => Math.round(t.getBoundingClientRect().left))).size;
    const m = document.getElementById('menu');
    return { width: r.width, cols, hscroll: m.scrollWidth > m.clientWidth + 1, h1: Math.round(document.querySelector('#menu h1').getBoundingClientRect().top), prof: Math.round(document.getElementById('profBtn').getBoundingClientRect().top) };
  });
  ok(`${nm}: menu niet breder dan 1180 px, geen zijwaarts scrollen`, L.width <= 1181 && !L.hscroll, JSON.stringify(L));
  ok(`${nm}: meer spellen naast elkaar (≥ 5)`, L.cols >= 5, String(L.cols));
  if (w >= 1000 || h <= 520) ok(`${nm}: start: laatst gespeeld links, favorieten rechts ernaast`, side);
  ok(`${nm}: Recent op één rij`, new Set(recent).size === 1, JSON.stringify(recent));
  if (h <= 520) ok(`${nm}: titel en speler op één regel`, Math.abs(L.h1 - L.prof) < 14, `${L.h1} / ${L.prof}`);
  if (nm === 'computer') {
    // every game opens and goes back to the menu on a computer screen
    const ids = await p.evaluate(() => [...document.querySelectorAll('button.tile[id^="tile"]')].map(t => t.id));
    let opened = 0;
    for (const id of ids) {
      await p.evaluate(id => document.getElementById(id).click(), id); await p.waitForTimeout(600);
      if ((await p.evaluate(() => document.querySelector('.screen.active').id)) !== 'menu') opened++;
      for (let i = 0; i < 5 && (await p.evaluate(() => document.querySelector('.screen.active').id)) !== 'menu'; i++) {
        await p.evaluate(() => { if (document.getElementById('askModal').classList.contains('show')) document.getElementById('askYes').click(); else window.appBack(); }); await p.waitForTimeout(250);
      }
    }
    ok(`${nm}: alle ${ids.length} spellen openen en sluiten`, opened === ids.length && (await p.evaluate(() => document.querySelector('.screen.active').id)) === 'menu', `${opened}/${ids.length}`);
  }
  await p.close();
}
console.log(errs.length ? 'console/page errors: ' + errs.join(' | ') : 'console/page errors: geen');
console.log(`${res.filter(Boolean).length} geslaagd, ${res.filter(x => !x).length} mislukt`);
await b.close();
process.exit(res.every(Boolean) && !errs.length ? 0 : 1);
