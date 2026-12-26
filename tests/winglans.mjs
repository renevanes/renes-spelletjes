// Level gehaald: in elk van de 17 spellen verschijnen de lichtlinten (WinGlans) en verdwijnen ze vanzelf weer.
//   node tests/winglans.mjs [id ...]     (standaard build/web/index.html, of APP_HTML; SHOT=map bewaart een beeld per spel)
import { existsSync } from 'node:fs'; import { chromium } from 'playwright';
const target = 'file://' + (process.env.APP_HTML || new URL('../build/web/index.html', import.meta.url).pathname), SHOT = process.env.SHOT;
const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined) }); let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${x !== '' ? ' ' + x : ''}`); };
// how each game reaches its win: real moves where a stored solution exists, otherwise the game's own win event
const cijfer = i => `const g = __${i}; g.startNo(0); setTimeout(() => { for (let c = 0; c < g.P.sol.length; c++) if (g.G.phase === 'play' && g.G.v[c] !== g.P.sol[c]) { if (g.mode === 'put') { g.tapCell(c); g.digit(g.P.sol[c]); } else g.mark(c, g.P.sol[c]); } }, 300)`;
const arcade = (i, t) => `__${i}.start('level', 0); setTimeout(() => __${i}.S.ev.push({ t: '${t}' }), 300)`;
const WIN = {
  ls: `const M = __ls; M.startLevel(1); for (const [s, t] of M.decMoves(M.L.s)) { M.tapTube(s); M.tapTube(t); }`,
  bh: `const M = __bh; M.startLevel(1); for (const v of M.levelOf(1).s) M.tapVehicle(v);`,
  bs: `const M = __bs, keep = M.LV[0]; M.LV[0] = { id: 1, w: 0, name: 'test', goal: 'clear', pal: [0, 1], seed: 1, cl: 0, lim: 60, st: [10, 20], rows: ['00.........'] }; M.startLevel(1); M.LV[0] = keep; M.S.cur = { k: 'n', c: 0 };
    const T = setInterval(() => { if (!M.canShoot()) return; clearInterval(T); for (let a = .2; a < 2.9; a += .002) { const t = M.core.trace(M.S, a, false), q = M.core.snap(M.S, t.x, t.y); if (q && (q[0] === 0 && q[1] === 2 || q[0] === 1 && q[1] === 0)) { const c = M.aimClient(a, 5); for (const e of ['pointerdown', 'pointerup']) document.getElementById('bsStage').dispatchEvent(new PointerEvent(e, { clientX: c.x, clientY: c.y, pointerId: 9, bubbles: true, cancelable: true, pointerType: 'touch', isPrimary: true })); return; } } }, 100)`,
  wz: `const M = __wz; M.begin(0, 7, 'dieren'); setTimeout(() => { for (const w of M.P.words) M.commit(M.cellsOf(w, M.P.n)); const L = M.leftover(), left = [...M.G.tiles]; for (const ch of M.P.secret.replace(/ /g, '')) { const i = left.findIndex(t => L[t] === ch); M.tapTile(left.splice(i, 1)[0]); } }, 500)`,
  wq: `const M = __wq, T = setInterval(() => { if (!M.GEO && !M.FL) return; clearInterval(T); closeAll(); M.startQuiz(Object.assign(M.cfgOf(), { mode: 'vlag', len: 10 })); M.G.okMain = M.G.main; M.finish(); }, 100)`,
  pd: `const M = __pd; M.startCase(0, 0); closeAll(); setTimeout(() => { closeAll(); for (let q = 0; q < M.P.n; q++) { M.pick(q); M.tapCell(M.P.sol[q]); } setTimeout(() => M.accuse(M.killerOf(M.P)), 200); }, 300)`,
  ms: `const M = __ms; M.newGame('makkelijk'); M.reveal(0); setTimeout(() => { const S = M.S; for (let i = 0; i < S.mine.length; i++) if (!S.mine[i] && S.st[i] === 0) M.reveal(i); }, 200)`,
  gw: cijfer('gw'), wo: cijfer('wo'), si: cijfer('si'), vk: cijfer('vk'), pn: arcade('pn', 'won'), bk: arcade('bk', 'finish'), sw: arcade('sw', 'win'),
  wk: `__wk.startLevel(0); __wk.endIntro(); setTimeout(() => { const M = __wk; M.R.event(M.L, M.S, { t: 'cheer', a: {} }); }, 400)`,
  dr: `__dr.startLevel(0); setTimeout(() => { __dr.R.event(__dr.S, { t: 'finish', a: null }); }, 400)`,
  kp: `__kp.load(0); const T = setInterval(() => { __kp.skip(); if (__kp.state === 'aim') { __kp.S.rac = 0; __kp.shoot(45, .3); clearInterval(T); } }, 100)`,
};
async function one(id) {
  const p = await (await b.newContext({ viewport: { width: 412, height: 860 }, deviceScaleFactor: SHOT ? 2 : 1, isMobile: true, hasTouch: true })).newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('app.cfg', '{"seen":"9.99","mute":true}'); }); await p.goto(target); await p.waitForTimeout(700);
  await p.evaluate(() => { window.closeAll = () => document.querySelectorAll('.modal.show').forEach(m => m.classList.remove('show')); window.__seen = []; new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(n => n.className === 'glans' && __seen.push(n.parentNode.id)))).observe(document.body, { childList: true, subtree: true }); });
  await p.evaluate(id => document.getElementById('tile' + id[0].toUpperCase() + id[1]).click(), id); await p.waitForTimeout(700);
  await p.evaluate(src => { closeAll(); new Function(src)(); }, WIN[id]).catch(e => errs.push(e.message));
  const seen = await p.waitForFunction(() => __seen.length, null, { timeout: 15000 }).then(() => true, () => false); await p.waitForTimeout(900);
  const px = await p.evaluate(() => { const c = document.querySelector('.glans canvas'); if (!c) return 0; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) n++; return n; });
  if (SHOT) await p.screenshot({ path: `${SHOT}/${id}.png` }); await p.waitForTimeout(2800);
  const left = await p.evaluate(() => document.querySelectorAll('.glans').length); ok(`${id}: lichtlinten na de winst, daarna weer weg`, seen && px > 300 && !left && !errs.length, JSON.stringify({ seen, px, left, errs })); await p.context().close();
}
const ids = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(WIN); await Promise.all([0, 1, 2].map(async () => { while (ids.length) await one(ids.shift()); }));
await b.close(); console.log(bad ? `${bad} mislukt` : 'ALLES GOED'); process.exit(bad ? 1 : 0);
