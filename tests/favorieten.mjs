// Favourites: hold a game in the menu to add or remove it, or tick games in the Kiezen window.
//   node tests/favorieten.mjs        (default build/web/index.html, or APP_HTML; SHOTS=dir saves screenshots)
import assert from 'node:assert/strict';
import { appBrowser, appPage } from './browser-util.mjs';

const shots = process.env.SHOTS, browser = await appBrowser();
try {
  const { page: p, errors } = await appPage(browser);
  const shot = async n => { if (shots) { await p.waitForTimeout(400); await p.screenshot({ path: `${shots}/${n}.png` }); } };
  const pinned = () => p.evaluate(() => JSON.parse(localStorage.getItem('app.cfg') || '{}').pinned || []);
  const screen = () => p.locator('.screen.active').getAttribute('id');
  const hold = async (sel, move = 0) => {
    const el = p.locator(sel); await el.scrollIntoViewIfNeeded();
    const r = await el.boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2;
    await p.mouse.move(x, y); await p.mouse.down(); if (move) await p.mouse.move(x, y + move);
    await p.waitForTimeout(700); await p.mouse.up(); await p.waitForTimeout(150);
  };
  const page = to => p.evaluate(t => document.querySelector(`#menu [data-dash="${t}"]`).click(), to);     // home = start, games = all games
  await page('home');
  assert.ok(await p.locator('#favoritesEmpty').isVisible());
  await shot('leeg');

  await page('games');
  // hold a tile: the menu opens (the game does not), one tap adds it
  await hold('#tileSd');
  assert.ok(await p.locator('#tileModal.show').isVisible());
  assert.equal(await screen(), 'menu');
  assert.equal(await p.locator('#tileName').innerText(), 'Sudoku');
  await shot('ingedrukt');
  await p.locator('#tileFav').click();
  assert.deepEqual(await pinned(), ['sd']);
  assert.match(await p.locator('#menuToast').innerText(), /Sudoku/);
  assert.ok(await p.locator('#tileSd .fav-star').isVisible());
  assert.equal(await p.locator('#favoritesRow [data-open="sd"]').count(), 1);
  await page('home'); assert.equal(await p.locator('#favoritesEmpty').isVisible(), false); await page('games');

  // moving the finger (scrolling) is not holding
  await hold('#tileLg', 30);
  assert.equal(await p.locator('#tileModal.show').count(), 0);
  if (await screen() !== 'menu') { await p.evaluate(() => { window.appBack(); window.appBack(); }); }

  // the Kiezen window: several taps in a row, the list keeps its place
  await page('home'); await p.locator('#chooseFavorites').click();
  await shot('kiezen');
  const last = p.locator('#favoriteChoices button').last(); await last.scrollIntoViewIfNeeded();
  const top = await p.locator('#favoritesModal .sheet').evaluate(e => e.scrollTop);
  await last.click(); await p.locator('[data-favorite="rk"]').click(); await p.locator('[data-favorite="wq"]').click();
  assert.equal(await last.getAttribute('aria-pressed'), 'true');
  await last.click();
  assert.equal(await last.getAttribute('aria-pressed'), 'false');
  await last.scrollIntoViewIfNeeded();
  assert.ok(Math.abs(await p.locator('#favoritesModal .sheet').evaluate(e => e.scrollTop) - top) < 80);
  assert.deepEqual((await pinned()).sort(), ['rk', 'sd', 'wq']);
  await shot('gekozen');
  await p.locator('#favoritesModal [data-close]').click();
  await shot('gevuld');

  // hold a card in the row to remove it; a normal tap still opens the game
  await hold('#favoritesRow [data-open="sd"]');
  assert.match(await p.locator('#tileFav').innerText(), /Uit favorieten/);
  await p.locator('#tileFav').click();
  assert.deepEqual((await pinned()).sort(), ['rk', 'wq']);
  await p.locator('#favoritesRow [data-open="wq"]').click();
  assert.equal(await screen(), 'wq');
  assert.deepEqual(errors, []);
  console.log('PASS favorieten');
} finally { await browser.close(); }
