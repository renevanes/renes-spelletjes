import { existsSync } from 'node:fs';
import { chromium, devices } from 'playwright';

// The browser for every test: PW_CHROMIUM, the preinstalled one, or the one from `npx playwright install`.
// A file:// address is opened as http://localhost/… (answered from the same file, no server): on file:// Chromium sometimes starts with an
// empty localStorage after a reload when an init script reads the storage, so save/resume tests failed at random.
export async function appBrowser(options = {}) {
  const browser = await chromium.launch({ ...options, executablePath: process.env.PW_CHROMIUM || (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined) });
  const newContext = browser.newContext.bind(browser);
  // The app opens on the start page; most tests want the tiles, so they begin on the page with all games, every tile at once (not with `start: true`).
  browser.newContext = async ({ start, ...o } = {}) => {
    const context = await newContext(o);
    if (!start) await context.addInitScript(() => { window.__menuStep = 1e3; addEventListener('DOMContentLoaded', () => window.__menuView?.('all')); });
    const newPage = context.newPage.bind(context);
    await context.route(ORIGIN + '**', route => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      return existsSync(path) ? route.fulfill({ path }) : route.fulfill({ status: 204 });
    });
    context.newPage = async () => {
      const page = await newPage(), goto = page.goto.bind(page);
      // Options in a menu can be on another page of it ("bladen"): a test that clicks one opens that page first (tests/menus.mjs tests the pages themselves).
      for (const f of ['click', 'tap']) { const doe = page[f].bind(page); page[f] = async (sel, o) => { await page.evaluate(s => { try { window.__bladToon?.(document.querySelector(s)); } catch (e) {} }, sel).catch(() => {}); return doe(sel, o); }; }
      const loc = Object.getPrototypeOf(page.locator('body'));
      if (!loc.bladToon) { loc.bladToon = true; for (const f of ['click', 'tap', 'check', 'uncheck']) { const doe = loc[f]; loc[f] = async function (...a) { await this.evaluateAll(e => { window.__bladToon?.(e[0]); }).catch(() => {}); return doe.apply(this, a); }; } }
      page.goto = (url, opts) => goto(url.startsWith('file:///') ? ORIGIN + url.slice(8) : url, opts);
      return page;
    };
    return context;
  };
  browser.newPage = async o => (await browser.newContext(o)).newPage();
  return browser;
}
const ORIGIN = 'http://localhost/';
export const appURL = 'file://' + (process.env.APP_HTML || new URL('../build/web/index.html', import.meta.url).pathname);
export const phone = devices['Pixel 7'];
export async function appPage(browser, options = {}) {
  const context = await browser.newContext({ ...phone, ...options });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.addInitScript(() => {
    if (!localStorage.getItem('app.cfg')) localStorage.setItem('app.cfg', JSON.stringify({ seen: '9.99', mute: true }));
  });
  await page.goto(appURL);
  return { context, page, errors };
}
