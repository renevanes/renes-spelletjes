// Klaverjas: after the bidding the table shows which suit is played and by whom, and waits for "Beginnen".
import { appBrowser, appPage } from './browser-util.mjs';
const b = await appBrowser();
let ok = true; const check = (n, c, x = '') => { console.log(c ? 'PASS' : 'FAIL', n, c && !/fits/.test(n) ? '' : x); if (!c) ok = false; };
const views = { staand: { width: 412, height: 839 }, liggend: { width: 839, height: 412 }, klein: { width: 320, height: 568 }, kleinliggend: { width: 568, height: 320 } };
await Promise.all(Object.entries(views).map(async ([tag, viewport]) => {
  const { page: p, errors } = await appPage(b, { viewport });
  await p.evaluate(() => localStorage.setItem('kj.settings', JSON.stringify({ speed: 'turbo', level: 'normaal', rounds: 4, lv2: true, names: ['Jij', 'Willemijntje', 'Maat', 'Rechts'] })));
  await p.reload(); await p.waitForTimeout(400);
  await p.evaluate(() => window.__menuView('all')); await p.tap('#tileKj');
  // deal in which seat `who` chooses suit s and `leader` leads
  const deal = (who, s) => p.evaluate(([who, s]) => {
    const K = __kj, G = K.G; Object.assign(G, { phase: 'bid', trump: null, chooser: null, announce: false, dealer: 0, leader: 1, turn: 1, bidTurn: 0, passes: who === 0 ? 3 : 4, bids: [] });
    if (who === 0) { K.step(); document.querySelector(`#kjBid [data-s="${s}"]`).click(); }
    else { Object.assign(G, { phase: 'play', trump: s, chooser: who, announce: true }); K.step(); }
  }, [who, s]);
  const box = () => p.evaluate(() => {
    const e = document.querySelector('#kjStart'), r = e.getBoundingClientRect(), t = document.querySelector('#kjBoard').getBoundingClientRect(), hand = Math.min(...__kj.G.hands[0].map(c => document.querySelector(`.card.kj[data-id="${c}"]`).getBoundingClientRect().top));
    return { on: e.classList.contains('show'), text: e.innerText, fits: r.left >= 0 && r.right <= innerWidth && r.top >= t.top && r.bottom <= hand, r: [r.top, r.bottom, t.top, hand].map(Math.round), mid: document.querySelector('#kjMid').innerText, n: __kj.G.played.length };
  });
  await p.waitForTimeout(300); await deal(0, 1);
  await p.evaluate(() => document.querySelector('#kjStartGo').click());
  await p.waitForTimeout(900); let s = await box();
  check(tag + ': own choice shown, a double tap does not skip it, nobody plays', s.on && /Jij speelt harten/.test(s.text) && s.n === 0, JSON.stringify(s));
  check(tag + ': panel fits above the hand', s.fits, JSON.stringify(s.r));
  if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${tag}-jij.png` });
  await p.evaluate(() => document.querySelector('#kjBack').click()); await p.waitForTimeout(200);
  await p.reload(); await p.waitForTimeout(400); await p.evaluate(() => window.__menuView('all')); await p.tap('#tileKj'); await p.waitForTimeout(500);
  s = await box(); check(tag + ': still waiting after leaving and coming back', s.on && s.n === 0, JSON.stringify(s));
  await p.tap('#kjStartGo'); await p.waitForTimeout(1200);
  s = await box(); check(tag + ': play starts after Beginnen', !s.on && s.n > 0, JSON.stringify(s));
  check(tag + ': top bar keeps the suit', /Jij speelt harten/.test(s.mid.replace(/\s+/g, ' ')), s.mid);
  if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${tag}-spel.png` });
  await p.evaluate(() => { __kj.G = null; }); await p.evaluate(() => localStorage.removeItem('kj.save')); await p.evaluate(() => document.querySelector('#tileKj').click()); await p.waitForTimeout(200);
  await deal(1, 3); await p.waitForTimeout(500); s = await box();
  check(tag + ': choice of a computer player shown and fits', s.on && /Willemijntje speelt klaveren/.test(s.text) && s.fits, JSON.stringify(s));
  if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${tag}-ander.png` });
  await p.evaluate(() => { document.documentElement.classList.add('big-text'); __kj.step(); }); await p.waitForTimeout(400); s = await box();
  check(tag + ': fits with big text', s.on && s.fits, JSON.stringify(s.r));
  if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${tag}-groot.png` });
  check(tag + ': no errors', !errors.length, JSON.stringify(errors));
}));
console.log(ok ? 'ALL PASS' : 'SOME FAILED'); await b.close(); process.exitCode = ok ? 0 : 1;
