// Check the hand-off without sending a report, touching the real clipboard or opening an external site.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { appBrowser, appPage } from './browser-util.mjs';

// On Android 11+ the root consumes the insets, so it must include the keyboard when sizing the WebView.
const java = readFileSync(new URL('../app/src/main/java/nl/rene/spelletjes/MainActivity.java', import.meta.url), 'utf8');
assert(/insets\.getInsets\([^;]*WindowInsets\.Type\.ime\(\)/.test(java), 'Toetsenbord ontbreekt bij de schermranden');

const browser = await appBrowser();
async function checkKeyboard(p, height) {
  const original = p.viewportSize();
  await p.tap('#fbText');
  // Simulate the smaller WebView. Playwright would scroll an obscured field into view on fill/tap.
  await p.setViewportSize({ width: original.width, height });
  await p.waitForFunction(h => {
    const field = document.getElementById('fbText'), r = field.getBoundingClientRect();
    const sheet = field.closest('.sheet').getBoundingClientRect();
    return innerHeight === h && document.activeElement === field && r.height > 0 &&
      r.top >= Math.max(0, sheet.top) && r.bottom <= Math.min(innerHeight, sheet.bottom);
  }, height);
  await p.keyboard.insertText('Eerste regel\nTweede regel');
  await p.setViewportSize(original);
  assert.equal(await p.inputValue('#fbText'), 'Eerste regel\nTweede regel');
}
async function checkFit(p) {
  await p.waitForSelector('#feedbackModal.show');
  const clipped = await p.locator('#feedbackModal .sheet').evaluate(s => {
    const box = s.getBoundingClientRect();
    return [s, ...s.querySelectorAll('button,textarea,select')].filter(el => {
      const r = el.getBoundingClientRect();
      return r.width && (r.left < box.left - 1 || r.right > box.right + 1 ||
        el.scrollWidth > el.clientWidth + 1 || (el.tagName === 'BUTTON' && r.height < 40));
    }).map(el => el.id || el.textContent.trim());
  });
  assert.deepEqual(clipped, []);
}
try {
  const { page: p, context, errors } = await appPage(browser, { start: true, viewport: { width: 360, height: 740 } });
  p.setDefaultTimeout(7000);
  await p.evaluate(() => {
    HTMLAnchorElement.prototype.click = function () { window.issueLink = [this.href, this.target, this.rel]; };
    Object.defineProperty(navigator, 'share', { configurable: true, value: async () => { throw new DOMException('cancel', 'AbortError'); } });
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { window.copied = t; } } });
    localStorage.setItem('app.errors', JSON.stringify([{ m: 'NIET DELEN' }]));
  });
  await p.tap('#feedbackBtn');
  assert.equal(await p.inputValue('#fbGame'), '');
  assert.equal(await p.locator('#fbGame option').count(), await p.evaluate(() => GAMES.length + 1));
  assert.deepEqual(await p.locator('#fbKinds button').allTextContents(), ['Bug', 'Idee', 'Vraag', 'Anders']);
  await checkFit(p);
  await checkKeyboard(p, 320);
  await p.fill('#fbText', '   ');
  assert(await p.isDisabled('#fbNext'));
  await p.tap('#fbKinds [data-kind="1"]');
  await p.selectOption('#fbGame', 'pd');
  const message = 'Een optie voor A & B + 10% #1?\nÉén <knop> voor beide.';
  await p.fill('#fbText', message);
  await p.tap('#fbNext');
  await checkFit(p);
  const review = await p.inputValue('#fbPreview');
  assert.match(review, /^\[Idee\] Plaats Delict\nGames [\d.]+ · Webversie\n\n/);
  assert(review.endsWith(message) && !review.includes('NIET DELEN'));
  assert.match(await p.innerText('#fbPublic'), /openbaar/);
  assert.equal(await p.evaluate(() => window.issueLink), undefined);
  await p.tap('#fbGithub');
  const [href, target, rel] = await p.evaluate(() => window.issueLink);
  const url = new URL(href);
  assert.equal(url.origin + url.pathname, 'https://github.com/renevanes/renes-spelletjes/issues/new');
  assert.equal(url.searchParams.get('body'), review);
  assert.match(url.searchParams.get('title'), /^\[Idee\] Plaats Delict/);
  assert.equal(target, '_blank');
  assert(rel.includes('noopener'));
  await p.tap('#fbShare');
  await p.getByText('Delen geannuleerd.').waitFor();
  await p.tap('#fbCopy');
  assert.equal(await p.evaluate(() => window.copied), review);
  await p.evaluate(() => window.appBack());
  assert.equal(await p.inputValue('#fbText'), message);
  await p.tap('#fbClose');
  assert.equal(await p.inputValue('#fbText'), '');
  console.log('Feedback via Start, openbare GitHub-link, annuleren, kopiëren en terug werken.');

  await p.evaluate(() => {
    window.Android = { shareText(title, text) { window.shared = { title, text }; } };
    document.documentElement.classList.add('light', 'big-text');
    navigator.clipboard.writeText = async () => { throw new Error('Geen toegang'); };
    document.execCommand = () => false;
  });
  await p.setViewportSize({ width: 740, height: 360 });
  await p.evaluate(() => { document.getElementById('menu').scrollTop = 0; });
  await p.tap('#setBtn');
  await p.tap('#fbOpenSettings');
  await checkFit(p);
  await checkKeyboard(p, 150);
  await p.fill('#fbText', 'Het geluid stopt.');
  await p.tap('#fbNext');
  await p.tap('#fbShare');
  const shared = await p.evaluate(() => window.shared);
  assert.equal(shared.text, await p.inputValue('#fbPreview'));
  assert.match(shared.text, /^\[Bug\] Games algemeen\nGames [\d.]+ · Android-app/);
  await p.tap('#fbCopy');
  await p.getByText('Kopieer zelf de geselecteerde tekst.').waitFor();
  await p.tap('#fbClose');
  assert(await p.isVisible('#setModal.show'));
  assert.deepEqual(errors, []);
  await context.close();
  console.log('Delen op Android, handmatig kopiëren, grote tekst en terug naar Instellingen werken.');

  const game = await appPage(browser);
  const q = game.page;
  q.setDefaultTimeout(9000);
  await q.locator('#tilePd').click({ delay: 650 });
  await q.tap('#tileFeedback');
  assert.equal(await q.inputValue('#fbGame'), 'pd');
  await q.evaluate(() => window.appBack());
  assert(await q.isVisible('#tileModal.show'));
  await q.tap('#tileModal [data-close]');
  await q.tap('#tilePd');
  await q.tap('#pdGo');
  await q.tap('#pdCaseGo');
  await q.tap('#pdMenu');
  await q.tap('#pdPauseModal .fb-game');
  assert.equal(await q.inputValue('#fbGame'), 'pd');
  await q.keyboard.press('Escape');
  assert(await q.isVisible('#pdPauseModal.show'));
  await q.tap('#pdPResume');
  await q.evaluate(() => document.getElementById('errOverlay').classList.add('show'));
  await q.tap('#errFeedback');
  assert.equal(await q.inputValue('#fbGame'), 'pd');
  await q.tap('#fbClose');
  await q.tap('#errGo');
  assert.deepEqual(game.errors, []);
  await game.context.close();
  console.log('Spelnaam en terugkeer vanuit de tegel, het pauzemenu en het foutscherm werken.');

  const locked = await appPage(browser, { start: true });
  const a = locked.page;
  a.setDefaultTimeout(6000);
  await a.evaluate(() => localStorage.setItem('app.cfg', JSON.stringify({ seen: '9.99', mute: true, pin: 'locked' })));
  await a.reload();
  await a.tap('#feedbackBtn');
  await a.waitForSelector('#pinModal.show');
  assert(!(await a.isVisible('#feedbackModal')));
  await a.evaluate(() => window.appBack());
  assert.equal(await a.locator('#feedbackModal.show, #pinModal.show').count(), 0);
  assert.deepEqual(locked.errors, []);
  console.log('Het ouderslot beschermt Feedback.');
} finally {
  await browser.close();
}
