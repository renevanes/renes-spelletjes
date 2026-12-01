// Styles (Instellingen → Weergave → Stijl: Klassiek, Luchtig, Speels, Kleurrijk) in light and dark, and the night mode.
//   node tests/themes.mjs        (default build/web/index.html, or APP_HTML)
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';
const target = 'file://' + (process.env.APP_HTML || new URL('../build/web/index.html', import.meta.url).pathname);
const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined) });
const errs = [], res = [];
const ok = (name, cond, extra = '') => { res.push(!!cond); console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${extra !== '' ? ' ' + extra : ''}`); };
const open = async cfg => {
  const p = await (await b.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true })).newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(c => { if (!sessionStorage.getItem('i')) { localStorage.clear(); localStorage.setItem('app.cfg', JSON.stringify(Object.assign({ seen: '9.99', mute: true }, c))); localStorage.setItem('recent', '["lg","sd","wz","patience"]'); sessionStorage.setItem('i', 1); } }, cfg);
  await p.goto(target); await p.waitForTimeout(1100); return p;
};
const look = p => p.evaluate(() => {
  const cs = e => getComputedStyle(e), m = document.getElementById('menu'), tiles = [...document.querySelectorAll('#menu .tile')].slice(0, 8);
  return { bg: cs(m).backgroundImage + cs(m).backgroundColor, tiles: new Set(tiles.map(t => cs(t).backgroundColor)).size, art: new Set(tiles.map(t => cs(t.querySelector('.art')).backgroundColor)).size, ink: cs(m.querySelector('.tile h2')).color, cls: document.documentElement.className };
});
const base = {};
for (const theme of ['licht', 'donker']) {
  for (const style of ['klassiek', 'luchtig', 'speels', 'kleur']) {
    const p = await open({ style, theme }), L = await look(p);
    if (style === 'klassiek') base[theme] = L.bg;
    ok(`${style} ${theme}: eigen achtergrond`, style === 'klassiek' ? !/st-/.test(L.cls) : L.bg !== base[theme] && L.cls.includes('st-' + style), L.cls);
    ok(`${style} ${theme}: ${theme === 'licht' ? 'licht' : 'donker'} thema`, L.cls.includes('light') === (theme === 'licht'));
    if (style === 'kleur') ok(`${style} ${theme}: elk spel in zijn eigen kleur`, L.tiles >= 4, String(L.tiles));
    if (style === 'luchtig') ok(`${style} ${theme}: gekleurd vlak achter de iconen`, L.art >= 4, String(L.art));
    await p.close();
  }
}
// the 🎨 button on the main screen: no settings (and no PIN) needed
{
  const q = await open({ pin: 'x' });
  ok('🎨 knop bovenaan het hoofdscherm', await q.evaluate(() => { const t = document.getElementById('themeBtn'), m = document.getElementById('muteBtn'); return t.getClientRects().length > 0 && t.getBoundingClientRect().right <= m.getBoundingClientRect().left + 1; }));
  await q.evaluate(() => document.getElementById('themeBtn').click()); await q.waitForTimeout(250);
  ok('opent Thema met stijlen en licht of donker, zonder pincode', await q.evaluate(() => document.getElementById('themeModal').classList.contains('show') && !document.getElementById('pinModal').classList.contains('show') && document.querySelectorAll('#themeBody .style-pick button').length === 4 && document.querySelectorAll('#themeBody [data-app="theme"]').length === 4));
  await q.evaluate(() => document.querySelector('#themeBody [data-val=\'"speels"\']').click()); await q.waitForTimeout(150);
  await q.evaluate(() => document.querySelector('#themeBody [data-app="theme"][data-val=\'"licht"\']').click()); await q.waitForTimeout(150);
  ok('kiezen werkt meteen (achter het venster te zien) en wordt bewaard', await q.evaluate(() => { const c = document.documentElement.classList, a = JSON.parse(localStorage.getItem('app.cfg')); return c.contains('st-speels') && c.contains('light') && a.style === 'speels' && a.theme === 'licht' && document.querySelector('#themeBody .style-pick .on').dataset.val === '"speels"'; }));
  await q.screenshot({ path: new URL('../build/gfx/theme_btn.png', import.meta.url).pathname });
  await q.evaluate(() => window.appBack()); await q.waitForTimeout(200);
  ok('terug sluit het venster', !(await q.evaluate(() => document.getElementById('themeModal').classList.contains('show'))));
  await q.close();
}
// choose in the settings
const p = await open({});
await p.evaluate(() => document.getElementById('setBtn').click()); await p.waitForTimeout(300);
await p.evaluate(() => document.querySelector('[data-page="weergave"]').click()); await p.waitForTimeout(200);
ok('Weergave: vier stijlen om te kiezen', (await p.evaluate(() => document.querySelectorAll('.style-pick button').length)) === 4);
await p.evaluate(() => document.querySelector('.style-pick [data-val=\'"kleur"\']').click()); await p.waitForTimeout(200);
ok('Kleurrijk gekozen: meteen toegepast en bewaard', await p.evaluate(() => document.documentElement.classList.contains('st-kleur') && JSON.parse(localStorage.getItem('app.cfg')).style === 'kleur' && document.querySelector('.style-pick .on').dataset.val === '"kleur"'));
await p.evaluate(() => document.querySelector('[data-app="theme"][data-val=\'"nacht"\']').click()); await p.waitForTimeout(200);
ok('Nacht: donker en een warme laag over alles', await p.evaluate(() => { const h = document.documentElement, a = getComputedStyle(document.body, '::after'); return h.classList.contains('night') && !h.classList.contains('light') && a.position === 'fixed' && a.pointerEvents === 'none' && a.backgroundColor !== 'rgba(0, 0, 0, 0)'; }));
await p.evaluate(() => document.querySelector('#setModal .set-back').click()); await p.waitForTimeout(150);
ok('overzicht toont stijl en nacht', /kleurrijk · nacht/.test(await p.evaluate(() => document.querySelector('[data-page="weergave"] small').textContent)));
await p.evaluate(() => window.appBack()); await p.waitForTimeout(200);
// the night layer does not block taps in a game
await p.evaluate(() => document.getElementById('tileSd').click()); await p.waitForTimeout(800);
ok('Nacht: spel opent en is te bedienen', await p.evaluate(() => { const r = document.querySelector('.screen.active').getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return document.querySelector('.screen.active').id !== 'menu' && !!e && e !== document.body; }));
await p.evaluate(() => window.appBack()); await p.waitForTimeout(200);
await p.evaluate(() => { if (document.querySelector('.screen.active').id !== 'menu') window.appBack(); }); await p.waitForTimeout(200);
await p.evaluate(() => document.getElementById('setBtn').click()); await p.waitForTimeout(300);
await p.evaluate(() => document.querySelector('[data-page="weergave"]').click()); await p.waitForTimeout(200);
await p.evaluate(() => document.querySelector('.style-pick [data-val=\'"klassiek"\']').click()); await p.evaluate(() => document.querySelector('[data-app="theme"][data-val=\'"auto"\']').click()); await p.waitForTimeout(200);
ok('terug naar Klassiek en Automatisch', await p.evaluate(() => !/st-|night/.test(document.documentElement.className)));
console.log(errs.length ? 'console/page errors: ' + errs.join(' | ') : 'console/page errors: geen');
console.log(`${res.filter(Boolean).length} geslaagd, ${res.filter(x => !x).length} mislukt`);
await b.close();
process.exit(res.every(Boolean) && !errs.length ? 0 : 1);
