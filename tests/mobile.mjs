import fs from 'node:fs';
// Phone layout: the main screen opens at the top, tiles and bars fit, the start dialogs have one way back,
// and no dialog (pause, result, options, settings) has a cut-off button, also with a wide font.
//   node tests/mobile.mjs        (default build/web/index.html, or APP_HTML)
import { appBrowser } from './browser-util.mjs';
const target = 'file://' + (process.env.APP_HTML || new URL('../build/web/index.html', import.meta.url).pathname);
const b = await appBrowser();
const errs = [], res = [];
const ok = (name, cond, extra = '') => { res.push(!!cond); console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${extra !== '' ? ' ' + extra : ''}`); };
async function run(w, h) {
  const p = await (await b.newContext({ start: true, viewport: { width: w, height: h }, isMobile: true, hasTouch: true })).newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(() => { localStorage.setItem('app.cfg', '{"seen":"9.99","mute":true}'); localStorage.setItem('recent', '["sd","lg","wz","patience"]'); });
  await p.goto(target); await p.waitForTimeout(1200);
  const ev = (f, a) => p.evaluate(f, a), n = `${w}x${h}:`;
  const S = await ev(() => { const m = document.getElementById('menu'), vis = s => !!document.querySelector(s)?.getClientRects().length, c = [...document.querySelectorAll('.recent-row .recent-card')].filter(x => x.getClientRects().length);
    return { start: m.classList.contains('vw-start') && vis('#allGames') && !vis('.games') && !vis('.game-search'), wide: m.scrollWidth <= innerWidth, cols: new Set(c.map(x => Math.round(x.getBoundingClientRect().left))).size, cut: c.filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent),
      nav: Math.abs(document.querySelector('.dash-nav-mobile').getBoundingClientRect().bottom - innerHeight) < 1 }; });
  ok(`${n} startpagina: vier op een rij, niets afgekapt, onderbalk onderaan`, S.start && S.wide && S.cols === 4 && !S.cut.length && S.nav, JSON.stringify(S));
  await p.tap('.dash-nav-mobile [data-dash="games"]'); await p.waitForTimeout(200);
  ok(`${n} hoofdscherm opent bovenaan`, (await ev(() => document.getElementById('menu').scrollTop)) === 0);
  const m = await ev(() => { const r = [...document.querySelectorAll('.games .tile:not([hidden])')].map(t => t.getBoundingClientRect()), wd = r.map(x => x.width), nav = document.querySelector('.dash-nav-mobile').getBoundingClientRect();
    return { cols: new Set(r.map(x => Math.round(x.left))).size, even: Math.max(...wd) - Math.min(...wd) < 1, tall: Math.max(...r.map(x => x.height)), nav: Math.abs(nav.bottom - innerHeight) < 1, wide: document.getElementById('menu').scrollWidth <= innerWidth,
      cut: [...document.querySelectorAll('.games .tile h2')].filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent) }; });
  ok(`${n} tegels even groot, minstens drie naast elkaar`, m.even && m.cols >= 3 && m.tall < 170, JSON.stringify(m));
  ok(`${n} alle zichtbare speliconen laden met een eigen formaat`, await ev(async () => {
    const images = [...document.querySelectorAll('.games .tile:not([hidden]) .tile-img')];
    await Promise.all(images.map(i => i.decode().catch(() => {})));
    return images.length > 0 && images.every(i => i.complete && i.naturalWidth > 0 && i.naturalHeight > 0);
  }));
  ok(`${n} onderbalk onderaan, niets steekt uit, geen naam afgekapt`, m.nav && m.wide && !m.cut.length, m.cut.join());
  await ev(() => { document.getElementById('menu').scrollTop = 9999; }); await p.tap('.dash-nav-mobile [data-dash="games"]'); await p.waitForTimeout(900);
  ok(`${n} Spellen gaat terug naar boven`, (await ev(() => document.getElementById('menu').scrollTop)) === 0);
  await p.tap('.dash-nav-mobile [data-dash="trophy"]'); await p.waitForTimeout(200);
  ok(`${n} Trofeeën opent`, await ev(() => document.getElementById('trophyModal').classList.contains('show')));
  await ev(() => window.appBack()); await p.waitForTimeout(200);
  await p.tap('#setBtn'); await p.waitForSelector('#setBody .set-grid');
  ok(`${n} instellingen passen zonder scrollen, alle knoppen minstens 48 px`, await ev(() => {
    const sheet = document.querySelector('#setModal .sheet'), buttons = [...sheet.querySelectorAll('[data-page]')];
    return sheet.scrollHeight <= sheet.clientHeight + 1 && sheet.scrollWidth <= sheet.clientWidth + 1 && buttons.length === 8 &&
      buttons.every(e => e.offsetWidth >= 48 && e.offsetHeight >= 48 && e.scrollWidth <= e.clientWidth + 1 && e.querySelector('.glyph'));
  }));
  await p.tap('#setBody [data-page="geluid"]');
  ok(`${n} muziek en effecten hebben drie en vier benoemde volumeknoppen`, await ev(() =>
    ['music', 'sfxVol'].every((key, i) => {
      const buttons = [...document.querySelectorAll(`#setBody [data-app="${key}"]`)];
      return buttons.length === i + 3 && buttons.filter(b => b.getAttribute('aria-pressed') === 'true').length === 1 &&
        buttons.every(b => b.getAttribute('aria-label') && b.offsetWidth >= 48 && b.offsetHeight >= 48);
    })));
  await ev(() => { window.appBack(); window.appBack(); }); await p.waitForTimeout(200);
  const bad = [];
  for (const id of await ev(() => [...document.querySelectorAll('button.tile[id^="tile"]')].map(t => t.id))) {
    await ev(id => document.getElementById(id).click(), id); await p.waitForTimeout(500);
    bad.push(...await ev(id => { const d = document.querySelector('.modal.show[id$="StartModal"]'); if (!d) return []; const o = [], s = d.querySelector('.sheet'), vis = x => x.getClientRects().length;
      if ([...d.querySelectorAll('.nav-top,[id$="StartBack"],#rkStartMenu')].filter(vis).length !== 1) o.push(id + ': niet precies één terugknop');
      if (s.scrollWidth > s.clientWidth + 1) o.push(id + ': venster breder dan het scherm');
      for (const x of d.querySelectorAll('.nav-top,.sticky-actions .btn,.seg button,[class$="-levels"] button')) { if (!vis(x)) continue; const r = x.getBoundingClientRect(); if (r.right > innerWidth + 1 || r.left < 0) o.push(`${id}: ${x.id || x.textContent.trim()} buiten beeld`); if (r.height < 40 || r.width < 40) o.push(`${id}: ${x.id || x.textContent.trim()} te klein (${Math.round(r.width)}x${Math.round(r.height)})`); }
      const t = d.querySelector('.nav-top'); s.scrollTop = 9999; const q = t.getBoundingClientRect(), c = s.getBoundingClientRect(); if (q.top < c.top - 1 || q.bottom > c.bottom) o.push(id + ': terugknop weg na scrollen');
      return o; }, id));
    for (let i = 0; i < 5 && (await ev(() => document.querySelector('.screen.active').id)) !== 'menu'; i++) { await ev(() => { if (document.getElementById('askModal').classList.contains('show')) document.getElementById('askYes').click(); else window.appBack(); }); await p.waitForTimeout(200); }
  }
  ok(`${n} startvensters: één terugknop, alles in beeld en groot genoeg`, !bad.length, bad.slice(0, 12).join(' | '));
  await p.close();
}
// alle andere vensters met een lange titel en tekst erin: geen knop steekt uit of is afgekapt, en verder gaan staat boven de rest
async function dialogs(w, h, font) {
  const p = await (await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true })).newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => localStorage.setItem('app.cfg', '{"seen":"9.99","mute":true}'));
  await p.goto(target); await p.waitForTimeout(900);
  if (font) await p.addStyleTag({ content: `*{font-family:"${font}"!important}` });
  const r = await p.evaluate(() => {
    document.documentElement.classList.add('reduced-motion');
    const bad = [], all = [...document.querySelectorAll('.modal:not([id$="StartModal"]):not(#modal)')];
    for (const d of all) {
      d.classList.add('show');
      const s = d.querySelector('.sheet'), box = s.getBoundingClientRect(), btns = [...d.querySelectorAll('.btn')].filter(x => x.getClientRects().length), of = x => x.id || x.textContent.trim();
      for (const x of btns) {
        const q = x.getBoundingClientRect();
        if (q.right > box.right + 1 || q.left < box.left - 1 || x.scrollWidth > x.clientWidth + 1) bad.push(`${d.id}: ${of(x)} afgesneden`);
        if (q.height < 40) bad.push(`${d.id}: ${of(x)} te laag (${Math.round(q.height)})`);
      }
      if (s.scrollWidth > s.clientWidth + 1) bad.push(`${d.id}: venster breder dan het scherm`);
      if (innerHeight > 520 && /End|Win|win/.test(d.id)) for (const x of btns.filter(x => x.matches('.row > .primary'))) for (const y of x.parentElement.children) if (y !== x && y.getClientRects().length && y.getBoundingClientRect().top < x.getBoundingClientRect().bottom) bad.push(`${d.id}: ${of(x)} staat niet bovenaan`);
      d.classList.remove('show');
    }
    return { bad, n: all.length };
  });
  ok(`${w}x${h}${font ? ' breed lettertype' : ''}: ${r.n} tussenvensters zonder afgesneden knoppen`, r.n > 60 && !r.bad.length, r.bad.slice(0, 12).join(' | '));
  await p.close();
}
// het pauzemenu van een lopend spel: past zonder scrollen, en een tik ergens op de regel zet een schakelaar om
async function pauze(w, h) {
  const p = await (await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true })).newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => localStorage.setItem('app.cfg', '{"seen":"9.99","mute":true}'));
  await p.goto(target); await p.waitForTimeout(900);
  await p.evaluate(() => document.getElementById('tileLg').click()); await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelector('#lgStartModal .btn.primary').click()); await p.waitForTimeout(700);
  await p.tap('#lgMenu'); await p.waitForTimeout(500);
  const st = () => p.evaluate(() => { const s = document.querySelector('#lgMenuModal .sheet'), g = [...document.querySelectorAll('#lgMOpts .sw')]; return { fit: s.scrollHeight <= s.clientHeight + 1, n: g.length, on: g.map(x => x.querySelector('.aan').classList.contains('on')), h: Math.min(...g.map(x => x.parentElement.offsetHeight)) }; });
  const a = await st(), r = await p.evaluate(() => { const q = [...document.querySelectorAll('#lgMOpts .sw-row')][1].getBoundingClientRect(); return [q.left + 30, q.top + q.height / 2]; });
  await p.touchscreen.tap(...r); await p.waitForTimeout(200); const c = await st(); await p.touchscreen.tap(...r); await p.waitForTimeout(200); const d = await st();
  ok(`${w}x${h}: pauzemenu past zonder scrollen, schakelaars minstens 44px`, a.fit && a.n === 4 && a.h >= 44, JSON.stringify(a));
  ok(`${w}x${h}: tik op de regel zet de schakelaar om en terug`, c.on[1] !== a.on[1] && d.on[1] === a.on[1] && c.n === 4, JSON.stringify([a.on, c.on, d.on]));
  await p.close();
}
// eigen pictogrammen: elk emoji dat de app gebruikt is getekend (tools/iconen/tekeningen.py), anders toont de telefoon het standaardteken
{
  const src = fs.readFileSync(new URL('../app/src/main/assets/index.html', import.meta.url), 'utf8');
  const range = src.match(/font-family:"Games Iconen"[^}]*unicode-range:([^}]*)\}/), own = new Set(range ? range[1].split(',').map(u => String.fromCodePoint(parseInt(u.slice(2), 16))) : []);
  const mist = [...new Set(src.match(/\p{Emoji_Presentation}/gu))].filter(c => !own.has(c));
  ok('elk emoji heeft een eigen pictogram', own.size > 300 && !mist.length, mist.join(' '));
  const zonder = [...src.matchAll(/font-family:("Inter"|system-ui)[^;}]*/g)].map(m => src.slice(Math.max(0, m.index - 60), m.index + 40));
  ok('elke stijl gebruikt het eigen pictogrammen-lettertype', !zonder.length, zonder.join(' | '));
}
// meldingen en tips: één vorm, teken in een vakje, binnen beeld, ook met een lange tekst
async function meldingen(w, h) {
  const p = await (await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true })).newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => localStorage.setItem('app.cfg', '{"seen":"9.99","mute":true}'));
  await p.goto(target); await p.waitForTimeout(600);
  const r = await p.evaluate(() => {
    const fout = [], ids = [...document.querySelectorAll('.screen [id$="Toast"],.screen .ark-tip')];
    for (const e of ids) {
      const s = e.closest('.screen'); document.querySelectorAll('.screen').forEach(x => x.classList.toggle('active', x === s));
      Meld(e, 'Tip: dubbeltik op de tafel of knijp met twee vingers om in te zoomen. Met één vinger schuif je het bord.'); e.classList.add('show');
      const q = e.getBoundingClientRect(), i = e.querySelector('.meld-i');
      if (!i || i.textContent !== '💡' || !e.textContent.includes('Dubbeltik') || q.left < 4 || q.right > innerWidth - 4 || q.top < 0 || q.bottom > innerHeight || q.height > (q.width < 250 ? 170 : 110) || q.width < 200) fout.push(e.id + ' ' + [q.left, q.right, q.height].map(Math.round));
      e.classList.remove('show');
    }
    const d = document.createElement('div'); Meld(d, '2 fouten <b>'); const kaal = d.textContent === '2 fouten <b>' && !d.querySelector('.meld-i');
    Meld(d, '✓ Alle 3 kloppen'); return { n: ids.length, fout, kaal, teken: d.querySelector('.meld-i')?.textContent };
  });
  ok(`${w}x${h}: ${r.n} meldingen passen en hebben hun pictogram`, r.n > 20 && !r.fout.length && r.kaal && r.teken === '✓', JSON.stringify(r));
  await p.close();
}
await Promise.all([meldingen(360, 740), meldingen(740, 360)]);
await Promise.all([pauze(360, 740), pauze(412, 915)]);
await Promise.all([dialogs(360, 740), dialogs(360, 740, 'DejaVu Sans'), dialogs(740, 360)]);
await Promise.all([run(360, 740), run(412, 915)]);
await b.close();
if (errs.length) console.log('console/page errors: ' + errs.join(' | '));
console.log(`${res.filter(Boolean).length} geslaagd, ${res.filter(x => !x).length} mislukt`);
process.exit(res.every(Boolean) && !errs.length ? 0 : 1);
