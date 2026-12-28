// Sounds are made per game, in a Worker: scrolling the main screen never waits for them.
//   node tests/geluid.mjs        (default build/web/index.html, or APP_HTML)
import { chromium } from 'playwright';
import { appBrowser, appPage, appURL, phone } from './browser-util.mjs';
let bad = 0;
const ok = (name, cond, extra = '') => { if (!cond) bad++; console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${extra !== '' ? ' ' + extra : ''}`); };
const state = p => p.evaluate(() => __sfx._state());
const made = async (p, n) => { for (let i = 0; i < 60; i++) { const s = await state(p); if (s.bank.length >= n && !s.todo) return s; await p.waitForTimeout(250); } return state(p); };
const soundOn = c => c.addInitScript(() => localStorage.setItem('app.cfg', '{"seen":"9.99"}'));
const launch = { args: ['--autoplay-policy=no-user-gesture-required'] };
const b = await appBrowser(launch);

{
  const { page: p, errors } = await appPage(b);
  await soundOn(p); await p.reload(); await p.waitForTimeout(800);
  const orphans = await p.evaluate(() => { const used = new Set(GAMES.flatMap(g => __sfx._soundsOf(g.id))); return Object.keys(__sfx._G).filter(n => !used.has(n)); });
  ok('elk geluid hoort bij een spel (naam begint met het id, of staat in ALSO)', !orphans.length, orphans.join(' '));
  await p.evaluate(() => document.querySelector('#menu .games').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
  ok('een aanraking op het hoofdscherm start nog geen geluid', (await state(p)).ac === null);
  await p.evaluate(() => document.querySelector('[data-category="puzzles"]').click()); await p.waitForTimeout(1500);
  let s = await state(p);
  ok('na een tik op het hoofdscherm: geluid aan, geen spelgeluiden gemaakt', !!s.ac && s.bank.length === 0, s.bank.length);
  await p.evaluate(() => openGame('gw'));
  const want = await p.evaluate(() => __sfx._soundsOf('gw').sort());
  s = await made(p, want.length);
  ok('spel openen: precies de geluiden van dat spel, in de Worker', s.worker && JSON.stringify([...s.bank].sort()) === JSON.stringify(want), s.bank.join(' '));
  ok('de geluiden zijn heel: hoorbaar, zonder NaN, met een zacht einde', await p.evaluate(() => __sfx._soundsOf('gw').every(n => { const d = __sfx._buf(n).getChannelData(0); let pk = 0; for (const x of d) { if (x !== x) return false; pk = Math.max(pk, Math.abs(x)); } return pk > .7 && pk < .9 && Math.abs(d[d.length - 1]) < .01; })));
  ok('een geluid van een ander spel wordt bij gebruik gemaakt', await p.evaluate(() => { __sfx.play('mjWin'); return __sfx._state().bank.includes('mjWin'); }));
  ok('geen fouten', !errors.length, errors.join(' | '));
}
{   // without a Worker the page makes them itself, in small steps
  const { page: p, errors } = await appPage(b);
  await soundOn(p); await p.addInitScript(() => { window.Worker = class { constructor() { throw new Error('nee'); } }; }); await p.reload(); await p.waitForTimeout(800);
  await p.evaluate(() => { openGame('gw'); __sfx.play('gwPick'); });
  const n = await p.evaluate(() => __sfx._soundsOf('gw').length), s = await made(p, n);
  ok('zonder Worker komen alle geluiden er ook', !s.worker && s.bank.length === n, s.bank.length);
  ok('geen fouten zonder Worker', !errors.length, errors.join(' | '));
}
await b.close();
{   // from file://, like in the app
  const raw = await chromium.launch({ ...launch, executablePath: b.browserType().executablePath() }).catch(() => chromium.launch({ ...launch, executablePath: '/opt/pw-browsers/chromium' }));
  const p = await (await raw.newContext(phone)).newPage(); await soundOn(p);
  await p.goto(appURL); await p.waitForTimeout(800);
  await p.evaluate(() => { openGame('gw'); __sfx.play('gwPick'); });
  const n = await p.evaluate(() => __sfx._soundsOf('gw').length), s = await made(p, n);
  ok('de Worker werkt ook vanaf file://', s.worker && s.bank.length === n, s.bank.length);
  await raw.close();
}
console.log(bad ? `${bad} mislukt` : 'alles goed');
process.exitCode = bad ? 1 : 0;
