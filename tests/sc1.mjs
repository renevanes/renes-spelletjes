// Shortcuts on the home screen (Android bridge mocked): from the long-press menu of a game, from the list, and opening the app through one.
import assert from 'node:assert/strict';
import { appBrowser, appPage } from './browser-util.mjs';
const b = await appBrowser();
try {
  const { context, errors } = await appPage(b);
  await context.addInitScript(() => {
    window.__calls = [];
    window.Android = { setShortcuts: j => __calls.push(['set', JSON.parse(j).map(x => x.id)]), canPinShortcut: () => true, pinShortcut: (id, label, png) => { __calls.push(['pin', id, label, png.length]); return true; }, setBarColor() {}, keepScreenOn() {}, vibrate() {} };
  });
  const p = context.pages()[0]; await p.reload(); await p.waitForTimeout(1200);
  const screen = () => p.evaluate(() => document.querySelector('.screen.active').id), pins = () => p.evaluate(() => __calls.filter(c => c[0] === 'pin'));
  // long-press a game
  await p.locator('#tileZs').scrollIntoViewIfNeeded();
  const t = await p.locator('#tileZs').boundingBox();
  await p.mouse.move(t.x + 40, t.y + 30); await p.mouse.down(); await p.waitForTimeout(800); await p.mouse.up(); await p.waitForTimeout(300);
  assert.ok(await p.isVisible('#tileModal') && await screen() === 'menu', 'lang drukken opent het menu van het spel, niet het spel');
  await p.click('#tilePin'); await p.waitForTimeout(200);
  let made = await pins();
  assert.deepEqual(made.map(c => c.slice(0, 3)), [['pin', 'zs', 'Zeeslag']]); assert.ok(made[0][3] > 1000, 'met pictogram');
  // the list of all games
  await p.tap('.dash-nav-mobile [data-dash="home"]'); await p.click('#scBtn'); await p.click('#scList button[data-pin="lg"]');
  await p.waitForFunction(() => __calls.filter(c => c[0] === 'pin').length === 2);      // the picture is made first
  assert.equal((await pins())[1][1], 'lg'); await p.click('#scModal [data-close]');
  // opening through a shortcut; the games played last become the shortcuts of the app icon
  for (const [id, scr] of [['rs', 'rs'], ['patience', 'patience']]) { await p.evaluate(i => openGame(i), id); await p.waitForTimeout(600); assert.equal(await screen(), scr); }
  await p.waitForTimeout(1200);
  assert.deepEqual((await p.evaluate(() => __calls.filter(c => c[0] === 'set').pop()[1])).slice(0, 2), ['patience', 'rs']);
  assert.deepEqual(errors, []);
  console.log('PASS snelkoppelingen');
} finally { await b.close(); }
