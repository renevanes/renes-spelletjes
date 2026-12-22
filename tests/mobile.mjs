// Phone layout: the main screen opens at the top, tiles and bars fit, and the start dialogs have one way back and no cut-off buttons.
//   node tests/mobile.mjs        (default build/web/index.html, or APP_HTML)
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';
const target = 'file://' + (process.env.APP_HTML || new URL('../build/web/index.html', import.meta.url).pathname);
const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined) });
const errs = [], res = [];
const ok = (name, cond, extra = '') => { res.push(!!cond); console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${extra !== '' ? ' ' + extra : ''}`); };
async function run(w, h) {
  const p = await (await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true })).newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(() => { localStorage.setItem('app.cfg', '{"seen":"9.99","mute":true}'); localStorage.setItem('recent', '["sd","lg"]'); });
  await p.goto(target); await p.waitForTimeout(1200);
  const ev = (f, a) => p.evaluate(f, a), n = `${w}x${h}:`;
  ok(`${n} hoofdscherm opent bovenaan`, (await ev(() => document.getElementById('menu').scrollTop)) === 0);
  const m = await ev(() => { const r = [...document.querySelectorAll('.games .tile')].map(t => t.getBoundingClientRect()), wd = r.map(x => x.width), nav = document.querySelector('.dash-nav-mobile').getBoundingClientRect();
    return { cols: new Set(r.map(x => Math.round(x.left))).size, even: Math.max(...wd) - Math.min(...wd) < 1, tall: Math.max(...r.map(x => x.height)), nav: Math.abs(nav.bottom - innerHeight) < 1, wide: document.getElementById('menu').scrollWidth <= innerWidth,
      cut: [...document.querySelectorAll('.games .tile h2')].filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent) }; });
  ok(`${n} tegels even groot, minstens drie naast elkaar`, m.even && m.cols >= 3 && m.tall < 170, JSON.stringify(m));
  ok(`${n} onderbalk onderaan, niets steekt uit, geen naam afgekapt`, m.nav && m.wide && !m.cut.length, m.cut.join());
  await ev(() => { document.getElementById('menu').scrollTop = 9999; }); await p.tap('.dash-nav-mobile [data-dash="games"]'); await p.waitForTimeout(900);
  ok(`${n} Spellen gaat terug naar boven`, (await ev(() => document.getElementById('menu').scrollTop)) === 0);
  await p.tap('.dash-nav-mobile [data-dash="trophy"]'); await p.waitForTimeout(200);
  ok(`${n} Trofeeën opent`, await ev(() => document.getElementById('trophyModal').classList.contains('show')));
  await ev(() => window.appBack()); await p.waitForTimeout(200);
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
await Promise.all([run(360, 740), run(412, 915)]);
await b.close();
if (errs.length) console.log('console/page errors: ' + errs.join(' | '));
console.log(`${res.filter(Boolean).length} geslaagd, ${res.filter(x => !x).length} mislukt`);
process.exit(res.every(Boolean) && !errs.length ? 0 : 1);
