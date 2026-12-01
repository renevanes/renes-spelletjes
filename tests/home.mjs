// Main screen: "Laatst gespeeld" and the choice which parts are shown (Instellingen → Hoofdscherm).
//   node tests/home.mjs        (default build/web/index.html, or APP_HTML)
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';
const target = 'file://' + (process.env.APP_HTML || new URL('../build/web/index.html', import.meta.url).pathname);
const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined) });
const errs = [], res = [];
const ok = (name, cond, extra = '') => { res.push(!!cond); console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${extra !== '' ? ' ' + extra : ''}`); };
const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.addInitScript(() => { if (!sessionStorage.getItem('i')) { localStorage.clear(); localStorage.setItem('app.cfg', '{"seen":"9.99","mute":true}'); localStorage.setItem('recent', JSON.stringify(['lg', 'sd', 'wz', 'patience', 'klaverjas', 'td'])); sessionStorage.setItem('i', 1); } });
await p.goto(target); await p.waitForTimeout(1000);
const ev = (f, a) => p.evaluate(f, a), wait = ms => p.waitForTimeout(ms);
const shown = sel => ev(s => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none'; }, sel);
const recent = () => ev(() => [...document.querySelectorAll('#recentRow .recent-card')].filter(e => e.getClientRects().length).map(e => e.dataset.open));

ok('Laatst gespeeld: de laatste 4, nieuwste eerst', JSON.stringify(await recent()) === '["lg","sd","wz","patience"]', JSON.stringify(await recent()));
ok('rustig begin: geen Verder-knop, geen ondertitel, geen telregel', !(await shown('#continueBtn')) && !(await shown('#menu header > p')) && !(await shown('#gameCount')));
await ev(() => document.querySelector('[data-category="puzzles"]').click()); await wait(100);
ok('met een filter staat Alles tonen er wel', await shown('#resetGameFilters'));
await ev(() => document.getElementById('resetGameFilters').click()); await wait(100);
ok('tabbladen Recent, Favorieten, Vandaag; Recent staat open, boven het zoeken', await ev(() => { const t = [...document.querySelectorAll('.hm-tabs [data-tab]')].filter(b => !b.hidden).map(b => b.dataset.tab).join(), on = document.querySelector('.hm-tabs .on')?.dataset.tab, r = document.getElementById('recentSection').getBoundingClientRect(), s = document.querySelector('.game-search').getBoundingClientRect(); return t === 'recent,fav,daily' && on === 'recent' && r.bottom <= s.top; }));
ok('maar één rij tegelijk', (await shown('#recentSection')) && !(await shown('#favoritesSection')) && !(await shown('#dailySection')));
await ev(() => document.querySelector('[data-tab="daily"]').click()); await wait(150);
ok('tab Vandaag: alleen Vandaag zichtbaar, keuze bewaard', (await shown('#dailySection')) && !(await shown('#recentSection')) && (await ev(() => JSON.parse(localStorage.getItem('app.cfg')).home.tab === 'daily')));
await ev(() => document.querySelector('[data-tab="fav"]').click()); await wait(150);
ok('tab Favorieten: met Kiezen', (await shown('#favoritesSection')) && (await shown('#chooseFavorites')));
await ev(() => document.querySelector('[data-tab="recent"]').click()); await wait(150);
ok('vier op een rij, alles in beeld', await ev(() => { const c = [...document.querySelectorAll('#recentRow .recent-card')]; return c.length === 4 && new Set(c.map(e => Math.round(e.getBoundingClientRect().top))).size === 1 && c.every(e => e.getBoundingClientRect().right <= innerWidth); }));

// tap a recent game: it opens; back in the menu it is first
await ev(() => document.querySelector('#recentRow [data-open="wz"]').click()); await wait(700);
ok('tik opent het spel', await ev(() => document.querySelector('.screen.active').id !== 'menu'));
await ev(() => window.appBack()); await wait(300); await ev(() => { if (document.querySelector('.screen.active').id !== 'menu') window.appBack(); }); await wait(400);
ok('na spelen: dat spel staat vooraan', (await recent())[0] === 'wz', JSON.stringify(await recent()));

// settings
await ev(() => document.getElementById('setBtn').click()); await wait(400);
ok('instellingen: overzicht met onderwerpen, geen lange lijst', (await ev(() => document.querySelectorAll('#setBody .set-row').length)) === 8 && !(await ev(() => !!document.querySelector('#setBody [data-app]'))));
ok('elke rij laat kort de stand zien', await ev(() => [...document.querySelectorAll('#setBody .set-row small')].every(e => e.textContent.trim().length > 3)) && (await ev(() => document.querySelector('#setBody [data-page="hoofd"] small').textContent)).includes('Laatst gespeeld: 4'));
await ev(() => document.querySelector('#setBody [data-page="hoofd"]').click()); await wait(200);
ok('Hoofdscherm opent een eigen pagina met terugknop', (await ev(() => document.querySelector('#setModal h3').textContent)).includes('Hoofdscherm') && await ev(() => !!document.querySelector('#setModal .set-back') && document.activeElement === document.querySelector('#setModal .set-back')));
ok('instellingen: blok Hoofdscherm met schakelaars', (await ev(() => document.querySelectorAll('#setHome .hm-row').length)) === 11);
const tapHome = async (k, v) => { await ev(([k, v]) => document.querySelector(`#setHome [data-home="${k}"]${v != null ? `[data-val="${v}"]` : ''}`).click(), [k, v]); await wait(120); };
await tapHome('recentN', 2); ok('aantal 2: twee spellen', (await recent()).length === 2);
await tapHome('recentN', 8); ok('aantal 8: zes (meer is er nog niet gespeeld)', (await recent()).length === 6, JSON.stringify(await recent()));
await tapHome('recentN', 0); ok('Uit: Laatst gespeeld weg', !(await shown('#recentSection')));
// off by default: switching them on shows them
for (const [k, sel] of Object.entries({ cont: '#continueBtn', count: '#gameCount', sub: '#menu header > p' })) {
  const before = await shown(sel); await tapHome(k);
  ok(`${k}: standaard uit, aan te zetten`, !before && (await shown(sel)));
}
// a tab that is switched off disappears from the tabs
await tapHome('fav'); ok('Favorieten uit (Recent al uit): alleen Vandaag, zonder tabbladen, met kop', !(await shown('.hm-tabs')) && (await shown('#dailySection')) && (await shown('#dailyHeading')) && !(await shown('#favoritesSection')));
await tapHome('daily'); ok('Vandaag ook uit: niets meer van de drie', !(await shown('.hm-tabs')) && !(await shown('#dailySection')) && !(await shown('#favoritesSection')) && !(await shown('#recentSection')));
const PARTS = { cont: '#continueBtn', search: '.game-search', cats: '.category-filters', count: '#gameCount', games: '#menu .games', links: '.menu-links', theme: '#themeBtn', version: '#menu .version', sub: '#menu header > p' };
for (const [k, sel] of Object.entries(PARTS)) {
  const before = await shown(sel);
  await tapHome(k);
  ok(`${k}: verbergen`, before && !(await shown(sel)) && (await ev(k => JSON.parse(localStorage.getItem('app.cfg')).home[k] === false, k)));
}
ok('schakelaars staan uit', (await ev(() => document.querySelectorAll('#setHome .hm-row.on').length)) === 0);
// remembered: stored in app.cfg (a page reload is not used: headless Chromium sometimes drops localStorage writes over a reload)
ok('bewaard in de instellingen', await ev(() => { const h = JSON.parse(localStorage.getItem('app.cfg')).home; return h.recentN === 0 && ['cont', 'fav', 'daily', 'search', 'cats', 'count', 'games', 'links', 'theme', 'version', 'sub'].every(k => h[k] === false); }));
await ev(() => document.querySelector('#setModal [data-s="homeAll"]').click()); await wait(200);
ok('Alles weer tonen', (await shown('.games')) && (await shown('#continueBtn')) && (await recent()).length === 4 && (await shown('.game-search')) && (await shown('.hm-tabs')));
// a hidden game is not in Laatst gespeeld
// back (Android back button) goes to the overview, not out of the settings
await ev(() => window.appBack()); await wait(200);
ok('terug: naar het overzicht, instellingen blijven open', await ev(() => document.getElementById('setModal').classList.contains('show') && document.querySelectorAll('#setBody .set-row').length === 8 && document.activeElement?.dataset.page === 'hoofd'));
ok('overzicht toont de nieuwe stand', (await ev(() => document.querySelector('#setBody [data-page="hoofd"] small').textContent)).includes('alles zichtbaar'));
await ev(() => document.querySelector('#setBody [data-page="spellen"]').click()); await wait(200);
await ev(() => document.querySelector('#setOrder [data-g="wz"] [data-o="hide"]').click()); await wait(200);
await ev(() => document.querySelector('#setModal .set-back').click()); await wait(150);
ok('Spellen: stand in het overzicht', (await ev(() => document.querySelector('#setBody [data-page="spellen"] small').textContent)).includes('1 verborgen'));
await ev(() => window.appBack()); await wait(200);
ok('terug in het overzicht sluit de instellingen', !(await ev(() => document.getElementById('setModal').classList.contains('show'))));
ok('verborgen spel staat niet bij Laatst gespeeld', !(await recent()).includes('wz') && (await recent()).length === 4, JSON.stringify(await recent()));
await p.screenshot({ path: new URL('../build/gfx/home.png', import.meta.url).pathname });
console.log(errs.length ? 'console/page errors: ' + errs.join(' | ') : 'console/page errors: geen');
console.log(`${res.filter(Boolean).length} geslaagd, ${res.filter(x => !x).length} mislukt`);
await b.close();
process.exit(res.every(Boolean) && !errs.length ? 0 : 1);
