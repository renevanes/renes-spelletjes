// Main screen: "Laatst gespeeld" and the choice which parts are shown (Instellingen → Hoofdscherm).
//   node tests/home.mjs        (default build/web/index.html, or APP_HTML)
import { appBrowser } from './browser-util.mjs';
const target = 'file://' + (process.env.APP_HTML || new URL('../build/web/index.html', import.meta.url).pathname);
const b = await appBrowser();
const errs = [], res = [];
const ok = (name, cond, extra = '') => { res.push(!!cond); console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${extra !== '' ? ' ' + extra : ''}`); };
const ctx = await b.newContext({ start: true, viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.addInitScript(() => { if (!sessionStorage.getItem('i')) { localStorage.clear(); localStorage.setItem('app.cfg', '{"seen":"9.99","mute":true}'); localStorage.setItem('recent', JSON.stringify(['lg', 'sd', 'wz', 'patience', 'klaverjas', 'td'])); sessionStorage.setItem('i', 1); } });
await p.goto(target); await p.waitForTimeout(1000);
const ev = (f, a) => p.evaluate(f, a), wait = ms => p.waitForTimeout(ms);
const shown = sel => ev(s => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none'; }, sel);
const go = to => ev(t => document.querySelector(`#menu [data-dash="${t}"]`).click(), to);     // home = start, games = all games
const recent = () => ev(() => [...document.querySelectorAll('#recentRow .recent-card')].filter(e => e.getClientRects().length).map(e => e.dataset.open));

ok('Laatst gespeeld: de laatste 4, nieuwste eerst', JSON.stringify(await recent()) === '["lg","sd","wz","patience"]', JSON.stringify(await recent()));
ok('rustig begin: geen Verder-knop, geen ondertitel, geen telregel', !(await shown('#continueBtn')) && !(await shown('#menu header > p')) && !(await shown('#gameCount')));
ok('start: laatst gespeeld, favorieten, nieuw en de knop Alle spellen, geen tegels of zoekveld', (await shown('#recentSection')) && (await shown('#chooseFavorites')) && (await shown('#newSection')) && (await shown('#allGames')) && !(await shown('.games')) && !(await shown('.game-search')) && !(await shown('#dailySection')));
ok('Nieuw: hooguit acht spellen, nieuwste eerst', await ev(() => { const d = [...document.querySelectorAll('#newRow [data-open]')].map(e => GAMES.find(g => g.id === e.dataset.open).added); return d.length > 0 && d.length <= 8 && d.every((x, i) => x && (!i || d[i - 1] >= x)); }));
ok('onderbalk: Start is aan', (await ev(() => document.querySelector('.dash-nav-mobile .on').dataset.dash)) === 'home');
await p.tap('#allGames'); await wait(150);
ok('Alle spellen: zoeken, soorten en tegels, zonder de startonderdelen', (await shown('.games')) && (await shown('.game-search')) && (await shown('.category-filters')) && !(await shown('#recentSection')) && !(await shown('#newSection')) && !(await shown('#allGames')) && (await ev(() => document.querySelector('.dash-nav-mobile .on').dataset.dash)) === 'games');
await p.tap('[data-category="puzzles"]'); await wait(100);
ok('met een filter staat Alles tonen er wel', await shown('#resetGameFilters'));
await p.tap('#resetGameFilters'); await wait(100);
await p.tap('[data-category="daily"]'); await wait(100);
ok('Vandaag: alleen de puzzels van de dag', (await shown('#dailySection')) && !(await shown('.games')));
await p.fill('#gameSearch', 'sudoku'); await wait(100);
ok('zoeken vanuit Vandaag zoekt in alle spellen', (await shown('#tileSd')) && !(await shown('#dailySection')));
ok('terugknop: eerst naar de start, daar verlaat hij de app', await ev(() => window.appBack() === true && document.getElementById('menu').classList.contains('vw-start') && window.appBack() === false));
await p.tap('#allGames'); await wait(100);
ok('opnieuw openen begint zonder zoektekst', (await ev(() => document.getElementById('gameSearch').value)) === '' && (await shown('#tilePatience')));
await ev(() => document.getElementById('tileSd').click()); await wait(600); await ev(() => window.appBack()); await wait(200); await ev(() => { if (document.querySelector('.screen.active').id !== 'menu') window.appBack(); }); await wait(300);
ok('na een spel uit de lijst: terug in de lijst', await shown('.games'));
await go('home'); await wait(100); await ev(() => { localStorage.setItem('recent', JSON.stringify(['lg', 'sd', 'wz', 'patience', 'klaverjas', 'td'])); window.__homeRender(); }); await wait(100);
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
// every part: which page it is on, and whether it is shown at first
const PARTS = { cont: ['#continueBtn', 'home', 0], sub: ['#menu header > p', 'home', 0], count: ['#gameCount', 'games', 0], fav: ['#favoritesSection', 'home', 1], new: ['#newSection', 'home', 1], daily: ['[data-category="daily"]', 'games', 1], search: ['.game-search', 'games', 1], cats: ['.category-filters', 'games', 1], links: ['.menu-links', 'home', 1], theme: ['#themeBtn', 'home', 1], version: ['#menu .version', 'home', 1] };
for (const [k, [sel, at, on]] of Object.entries(PARTS)) {
  await go(at); const before = await shown(sel); await tapHome(k); const after = await shown(sel);
  ok(`${k}: ${on ? 'te verbergen' : 'standaard uit, aan te zetten'}`, before === !!on && after === !on);
  if (!on) await tapHome(k);
  ok(`${k}: keuze bewaard`, !(await shown(sel)) && (await ev(k => JSON.parse(localStorage.getItem('app.cfg')).home[k] === false, k)));
}
await go('home');
ok('de knop Alle spellen blijft altijd', await shown('#allGames'));
ok('schakelaars staan uit', (await ev(() => document.querySelectorAll('#setHome .hm-row.on').length)) === 0);
// remembered: stored in app.cfg (a page reload is not used: headless Chromium sometimes drops localStorage writes over a reload)
ok('bewaard in de instellingen', await ev(() => { const h = JSON.parse(localStorage.getItem('app.cfg')).home; return h.recentN === 0 && ['cont', 'fav', 'new', 'daily', 'search', 'cats', 'count', 'links', 'theme', 'version', 'sub'].every(k => h[k] === false); }));
await ev(() => document.querySelector('#setModal [data-s="homeAll"]').click()); await wait(200);
ok('Alles weer tonen', (await shown('#continueBtn')) && (await recent()).length === 4 && (await shown('#newSection')) && (await shown('#favoritesSection')));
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
