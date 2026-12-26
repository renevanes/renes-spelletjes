// New games: label "Nieuw" on the tile and a filter "Nieuw", for 30 days after the release day in GAMES (added).
//   node tests/nieuw.mjs        (default build/web/index.html, or APP_HTML; SHOTS=dir saves screenshots)
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';
const target = 'file://' + (process.env.APP_HTML || new URL('../build/web/index.html', import.meta.url).pathname);
const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined) });
const res = [], errs = [];
const ok = (name, cond, extra = '') => { res.push(!!cond); console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${extra ? ' ' + extra : ''}`); };
async function open(day, cfg = {}, view = { width: 390, height: 844 }) {
  const p = await (await b.newContext({ viewport: view, isMobile: view.width < 900, hasTouch: true, deviceScaleFactor: 2 })).newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.clock.setFixedTime(new Date(day + 'T12:00:00Z'));
  await p.addInitScript(c => localStorage.setItem('app.cfg', JSON.stringify({ seen: '9.99', mute: true, ...c })), cfg);
  await p.goto(target); await p.waitForTimeout(1200);
  return p;
}
const marked = p => p.evaluate(() => [...document.querySelectorAll('.games .tile')].filter(t => t.querySelector('.new-badge')).map(t => t.id).sort().join());
const shown = p => p.evaluate(() => [...document.querySelectorAll('.games .tile')].filter(t => !t.hidden).map(t => t.id).sort().join());
const chip = p => p.locator('[data-category="new"]').isVisible();
// expected from the release days in GAMES, so a later new game doesn't break this test
const expected = (p, day) => p.evaluate(t => GAMES.filter(g => g.added && t - Date.parse(g.added) < 30 * 864e5).map(g => g.tile).sort().join(), Date.parse(day + 'T12:00:00Z'));

let p = await open('2026-12-27', { pinned: ['pd'] });
const now = await expected(p, '2026-12-27');
ok('de nieuwe spellen hebben het label', ['tileBk', 'tilePd', 'tilePn', 'tileSw'].every(t => now.includes(t)) && await marked(p) === now, await marked(p));
ok('label valt binnen de tegel en niet over de favorietenster', await p.evaluate(() => { const t = document.getElementById('tilePd'), r = x => x.getBoundingClientRect(), n = r(t.querySelector('.new-badge')), s = r(t.querySelector('.fav-star')), q = r(t); return n.width > 0 && s.width > 0 && n.left >= q.left && n.right <= s.left && n.top >= q.top; }));
if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/menu.png' });
const ids = await p.evaluate(() => Object.fromEntries(GAMES.map(g => [g.tile, g.id])));
const inSoort = new Set();
for (const c of ['cards', 'puzzles', 'action', 'strategy', 'multiplayer']) { await p.evaluate(c => document.querySelector(`[data-category="${c}"]`).click(), c); (await shown(p)).split(',').forEach(t => inSoort.add(t)); }
const los = Object.keys(ids).filter(t => !inSoort.has(t));
ok('elk spel staat onder minstens één soort', !los.length, los.join());
await p.tap('[data-category="new"]');
ok('filter Nieuw toont alleen de nieuwe spellen', await shown(p) === now, await shown(p));
if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/filter.png' });
await p.close();
p = await open('2027-01-23');
ok('na 30 dagen vervalt het label per spel', await marked(p) === await expected(p, '2027-01-23') && !(await marked(p)).includes('tilePn') && (await marked(p)).includes('tilePd'), await marked(p)); await p.close();
p = await open('2099-01-01');
ok('zonder nieuwe spellen geen label en geen filter', await marked(p) === '' && !(await chip(p))); await p.close();
p = await open('2026-12-27', { hidden: now.split(',').map(t => ids[t]) });
ok('verborgen nieuwe spellen geven geen filter', !(await chip(p))); await p.close();
if (process.env.SHOTS) for (const [n, c, v] of [['licht', { theme: 'light' }], ['kleur', { style: 'kleur' }], ['lijst', { layout: 'lijst' }], ['breed', {}, { width: 1100, height: 800 }]]) {
  p = await open('2026-12-27', c, v); await p.evaluate(() => document.getElementById('tilePd').scrollIntoView({ block: 'center' })); await p.screenshot({ path: `${process.env.SHOTS}/${n}.png` }); await p.close();
}
ok('geen fouten', !errs.length, errs.join(' | '));
await b.close(); process.exit(res.every(Boolean) ? 0 : 1);
