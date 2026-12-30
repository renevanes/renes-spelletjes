// Menus without long scrolling: the option windows and start windows are split into pages ("bladen" in index.html).
// Checks per game, on a phone: every option is reachable, on exactly one page, inside the window; pages fit (nearly) without scrolling;
// back (‹ and the phone's back button) returns to the first page; switches with an explanation keep their knob at the right.
//   node tests/menus.mjs [WxH]        (default build/web/index.html, or APP_HTML)   SHOTS=dir saves a picture of every page
import { appBrowser, appURL } from './browser-util.mjs';
const [W, H] = (process.argv[2] || '360x740').split('x').map(Number), shots = process.env.SHOTS;
const b = await appBrowser(), errs = [], res = [];
const ok = (name, cond, extra = '') => { res.push(!!cond); console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${extra !== '' ? ' ' + extra : ''}`); };
const VOL = H > W ? 1.12 : 2.2;                                                  // an option page may be at most this many times the window height
async function open(tile, optBtn) {
  const p = await (await b.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true })).newPage();
  p.on('pageerror', e => errs.push(`${tile}: ${e.message}`));
  await p.addInitScript(() => localStorage.setItem('app.cfg', '{"seen":"9.99","mute":true}'));
  await p.goto(appURL); await p.waitForTimeout(500); await p.addStyleTag({ content: '.sheet{animation:none!important;transition:none!important}' });
  await p.evaluate(t => document.getElementById(t).click(), tile); await p.waitForTimeout(600);
  if (optBtn) { await p.evaluate(() => document.querySelector('.modal.show .btn.primary')?.click()); await p.waitForTimeout(700); await p.evaluate(o => { closeAll(); document.getElementById(o).click(); function closeAll() { document.querySelectorAll('.modal.show').forEach(m => m.classList.remove('show')); } }, optBtn); await p.waitForTimeout(400); }
  return p;
}
const meet = p => p.evaluate(() => {
  const m = document.querySelector('.modal.show'), s = m.querySelector('.sheet'), box = s.getBoundingClientRect(), vis = e => e.getClientRects().length > 0, fout = [];
  for (const e of s.querySelectorAll('[data-blad]')) if (vis(e) && (!e.querySelector(':scope > .glyph') || !e.querySelector('b')?.textContent || e.offsetHeight < 48)) fout.push(e.dataset.blad + ': pictogram, naam of tikvlak ontbreekt');
  for (const e of s.querySelectorAll('.sw-row .seg.sw')) if (vis(e)) {
    const switches = e.querySelectorAll('button[role="switch"]:not([inert])'), active = switches[0];
    if (switches.length !== 1 || !active.getAttribute('aria-label') || active.getAttribute('aria-checked') !== String(!!e.querySelector('.aan.on'))) fout.push('schakelaar zonder naam of met onjuiste stand');
  }
  for (const e of s.querySelectorAll('button,input,select,.opt-label,.stat')) if (vis(e)) { const q = e.getBoundingClientRect(); if (q.left < box.left - 1 || q.right > box.right + 1) fout.push((e.id || e.textContent.trim() || e.dataset.name) + ' steekt uit'); }
  for (const r of s.querySelectorAll('.sw-row')) if (vis(r)) { const q = r.getBoundingClientRect(), g = r.querySelector('.sw').getBoundingClientRect(), l = r.querySelector('.opt-label').getBoundingClientRect(); if (q.right - g.right > 20 || l.right > g.left + 1 || l.width < 120) fout.push(r.textContent.trim().slice(0, 30) + ': schakelaar verkeerd'); }
  return { id: m.id, h: s.scrollHeight / s.clientHeight, fout, kop: vis(s.querySelector('.blad-kop') || document.head), opts: [...s.querySelectorAll('.opt,.stats,.rk-auto-option,.rk-sound-options')].map((e, i) => vis(e) ? i : -1).filter(i => i >= 0), alle: s.querySelectorAll('.opt,.stats,.rk-auto-option,.rk-sound-options').length,
    rijen: [...s.querySelectorAll('.blad-top,[data-blad]')].filter(vis).map(e => e.dataset.blad || '⚙') };
});
async function menu(tile, optBtn) {
  const p = await open(tile, optBtn), fout = [];
  const foto = async n => { if (shots) await p.screenshot({ path: `${shots}/${tile}-${n}.png` }); };
  if (!(await p.evaluate(() => !!document.querySelector('.modal.show')))) { await p.close(); return; }
  const een = await meet(p), gezien = [...een.opts]; fout.push(...een.fout); await foto(0);
  if (een.kop) fout.push('begint niet op het eerste blad'); if (optBtn && een.h > VOL) fout.push(`eerste blad te lang (${een.h.toFixed(2)})`);
  for (const [i, r] of een.rijen.entries()) {
    await p.evaluate(r => (r === '⚙' ? document.querySelector('.modal.show .blad-top') : [...document.querySelectorAll('.modal.show [data-blad]')].find(x => x.dataset.blad === r)).click(), r); await p.waitForTimeout(80);
    const m = await meet(p); await foto(i + 1); fout.push(...m.fout.map(x => `${r}: ${x}`)); gezien.push(...m.opts);
    if (!m.kop || m.rijen.length) fout.push(`${r}: geen eigen blad`); if (m.h > VOL) fout.push(`${r}: te lang (${m.h.toFixed(2)})`);
    if (i % 2) await p.evaluate(() => window.appBack()); else await p.evaluate(() => document.querySelector('.modal.show .blad-kop .set-back').click());
    await p.waitForTimeout(50); const t = await p.evaluate(() => document.querySelector('.modal.show')?.id) === een.id ? await meet(p) : null;
    if (!t || t.kop || t.opts.join() !== een.opts.join()) { fout.push(`${r}: terug werkt niet`); break; }
  }
  const dubbel = gezien.filter((x, i) => gezien.indexOf(x) !== i);
  if (dubbel.length) fout.push('dubbel: ' + dubbel); if (gezien.length !== een.alle) fout.push(`${een.alle - gezien.length} onderdelen onbereikbaar`);
  ok(`${een.id}: ${een.rijen.length} bladen, eerste blad ${een.h.toFixed(2)}× het venster`, !fout.length, fout.join(' | '));
  await p.close();
}
const p0 = await open('tileKj'), tiles = await p0.evaluate(() => [...document.querySelectorAll('button.tile[id^="tile"]')].map(t => t.id)); await p0.close();
const werk = [...tiles.filter(t => !/tile(Kj|Patience)$/.test(t)).map(t => [t]), ['tileKj', 'kjOptBtn'], ['tilePatience', 'btnOptions'], ['tileTd', 'tdOptBtn'], ['tileAir', 'ahOptBtn'], ['tilePf', 'pfOptBtn']];
await Promise.all(Array.from({ length: 5 }, async () => { while (werk.length) await menu(...werk.shift()); }));
// an option on a page: changing it keeps that page open, and it is saved; reopening starts at the first page
{
  const p = await open('tileKj', 'kjOptBtn');
  ok('alleen de variant blijft in het overzicht', await p.evaluate(() =>
    document.querySelectorAll('#kjOptModal [data-blad] small').length === 1 &&
    document.querySelector('#kjOptModal [data-blad="Regels"] small')?.textContent === document.querySelector('#kjOptList [data-key="variant"].on')?.textContent));
  await p.tap('#kjOptModal [data-blad="Regels"]');
  const help = p.locator('#kjOptList .kj-help').first();
  const button = help.locator('summary'), wasClosed = !(await help.locator('div').isVisible());
  await button.tap();
  ok('uitleg bij een regel opent op verzoek', wasClosed && await help.locator('div').isVisible() && await button.getAttribute('aria-label') === 'Uitleg over Troefplicht');
  await p.evaluate(() => window.appBack());
  await p.tap('#kjOptModal [data-blad="Kaarten spelen"]'); await p.tap('#kjOptList [data-key="protect"]:not(.on)');
  const a = await p.evaluate(() => ({ v: JSON.parse(localStorage.getItem('kj.settings') || Object.entries(localStorage).find(([k]) => k.endsWith('kj.settings'))[1]).protect, t: document.querySelector('#kjOptModal .blad-kop h3').textContent }));
  ok('klaverjassen: optie wijzigen blijft op hetzelfde blad', a.v === false && a.t === 'Kaarten spelen', JSON.stringify(a));
  await p.tap('#kjOptModal [data-close]'); await p.waitForTimeout(100); await p.evaluate(() => document.getElementById('kjOptBtn').click()); await p.waitForTimeout(200);
  ok('opnieuw openen begint op het eerste blad', !(await meet(p)).kop); await p.close();
}
// long level lists: the part with the next level is shown, the other parts are one tap away
{
  const p = await open('tileLs'), z = () => p.evaluate(() => [...document.querySelectorAll('#lsLevels [data-n]')].filter(x => x.getClientRects().length).map(x => +x.dataset.n));
  const a = await z(); await p.tap('#lsStartModal [data-deel-nr="2"]'); const c = await z();
  ok('Kleurbuisjes: levels in delen van 30', a.length === 30 && a[0] === 1 && c.length === 30 && c[0] === 61, `${a[0]}… ${c[0]}…`); await p.close();
}
ok('geen fouten', !errs.length, errs.slice(0, 5).join(' | '));
console.log(`${res.filter(Boolean).length} geslaagd, ${res.filter(x => !x).length} mislukt`);
await b.close(); process.exitCode = res.every(Boolean) ? 0 : 1;
