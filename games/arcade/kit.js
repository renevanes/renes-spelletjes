/* ================================================================
   ARCADEKIT – what Planetensmelt, Bergkoerier and Spinnezwaai share: a full-screen canvas, a fixed-step loop that
   stops when nothing is played, particles, the start / pause / end dialogs, options, stars and save/resume.
   A game passes hooks: load(mode, lv, saved), step(), draw(c, W, H, dt), down/move/up(x, y, id), hud(), snapshot(), info().
   ================================================================ */
const ArcadeKit = cfg => {
  const id = cfg.id, q = s => $('#' + id + s), scr = $('#' + id), stage = q('Stage'), cv = q('Cv'), c = cv.getContext('2d', { alpha: false });
  const opt = Object.assign({ sound: true, shake: true, vib: true }, store.get(id + '.settings', {}));
  if (opt.music === undefined) opt.music = opt.sound !== false;
  Sfx.gate(id, () => opt.music !== false);
  const stats = Object.assign({ stars: {}, best: 0, runs: 0 }, cfg.stats || {}, store.get(id + '.stats', {}));
  const saveStats = () => store.set(id + '.stats', stats);
  const sfx = (n, a, pan) => { if (opt.sound) Sfx.play(id + n, a, pan); };
  const vib = ms => { if (opt.vib) vibrate(ms); };
  const calm = () => document.documentElement.classList.contains('reduced-motion');
  const NL = cfg.levels, STEP = 1 / (cfg.hz || 120);
  const K = { opt, stats, saveStats, sfx, vib, c, W: 0, H: 0, dpr: 1, t: 0, slow: 1, view: 'start', mode: '', lv: 0 };
  let raf = 0, last = 0, acc = 0, quality = 0, endT = 0, result = null, slowN = 0, frN = 0, frT = 0, manual = false, frames = [];

  /* ---------- effects: pooled particles in the units of the game ---------- */
  const glows = {};
  const glow = col => glows[col] || (glows[col] = (() => {
    const g = document.createElement('canvas'); g.width = g.height = 64; const x = g.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, col); r.addColorStop(.35, col); r.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = .9; x.fillStyle = r; x.fillRect(0, 0, 64, 64); return g;
  })());
  const FX = {
    P: [], T: [], shake: 0,
    clear() { FX.P.length = FX.T.length = 0; FX.shake = 0; },
    // k: glow | dot | smoke | ring | conf | line;  s -> s1 size, a alpha, life seconds, g gravity, drag
    add(o) { if (FX.P.length > (quality > 1 ? 160 : 380)) FX.P.shift(); o.t = 0; o.life = o.life || .6; o.vx = o.vx || 0; o.vy = o.vy || 0; o.a = o.a == null ? 1 : o.a; if (o.s1 == null) o.s1 = 0; FX.P.push(o); },
    burst(k, x, y, n, v, s, col, o = {}) {
      if (quality > 1) n = Math.ceil(n / 2);
      for (let i = 0; i < n; i++) { const a = o.dir == null ? Math.random() * 6.283 : o.dir + (Math.random() - .5) * (o.spread || 1), w = v * (.35 + Math.random() * .75); FX.add(Object.assign({ k, x, y, vx: Math.cos(a) * w, vy: Math.sin(a) * w, s: s * (.6 + Math.random() * .7), col: Array.isArray(col) ? col[Math.floor(Math.random() * col.length)] : col, life: .4 + Math.random() * .5, rot: Math.random() * 6 }, o)); }
    },
    ring(x, y, s, s1, col, life = .5) { FX.add({ k: 'ring', x, y, s, s1, col, life, a: .9 }); },
    text(x, y, txt, col = '#fff', s = 1) { if (FX.T.length > 12) FX.T.shift(); FX.T.push({ x, y, txt, col, s, t: 0 }); },
    bump(v) { if (opt.shake && !calm()) FX.shake = Math.min(1, FX.shake + v); },
    off() { const s = FX.shake * FX.shake * 14; return s < .1 ? [0, 0] : [Math.sin(K.t * 71) * s, Math.cos(K.t * 83) * s]; },
    step(dt) {
      FX.shake = Math.max(0, FX.shake - dt * 1.9);
      for (let i = FX.P.length - 1; i >= 0; i--) { const p = FX.P[i]; p.t += dt; if (p.t >= p.life) { FX.P[i] = FX.P[FX.P.length - 1]; FX.P.pop(); continue; } const d = p.drag ? Math.exp(-p.drag * dt) : 1; p.vx *= d; p.vy = p.vy * d + (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      for (let i = FX.T.length - 1; i >= 0; i--) { FX.T[i].t += dt; if (FX.T[i].t > 1.1) FX.T.splice(i, 1); }
    },
    draw(c, px) {                                                 // px = one screen pixel in game units
      for (const p of FX.P) {
        const u = p.t / p.life, s = p.s + (p.s1 - p.s) * u; if (s <= 0) continue; c.globalAlpha = p.a * (1 - u * u);
        if (p.k === 'glow') { c.globalCompositeOperation = 'lighter'; c.drawImage(glow(p.col), p.x - s, p.y - s, s * 2, s * 2); c.globalCompositeOperation = 'source-over'; }
        else if (p.k === 'smoke') c.drawImage(glow(p.col), p.x - s, p.y - s, s * 2, s * 2);
        else if (p.k === 'ring') { c.strokeStyle = p.col; c.lineWidth = Math.max(px, (p.w || .16) * (1 - u) * Math.max(p.s, p.s1) * .5); c.beginPath(); c.arc(p.x, p.y, s, 0, 7); c.stroke(); }
        else if (p.k === 'line') { c.strokeStyle = p.col; c.lineWidth = s; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .05, p.y - p.vy * .05); c.stroke(); }
        else if (p.k === 'conf') { c.save(); c.translate(p.x + Math.sin(p.t * 5 + p.rot) * s, p.y); c.rotate(p.rot + p.t * 4); c.scale(1, Math.cos(p.t * 9 + p.rot)); c.fillStyle = p.col; c.fillRect(-s, -s * .55, s * 2, s * 1.1); c.restore(); }
        else { c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, s, 0, 7); c.fill(); }
      }
      for (const t of FX.T) {
        const u = t.t / 1.1, z = (u < .15 ? .5 + u / .15 * .7 : 1.2 - Math.min(1, (u - .15) / .15) * .2) * t.s * (document.documentElement.classList.contains('big-text') ? 1.25 : 1);
        c.save(); c.globalAlpha = u > .7 ? (1 - u) / .3 : 1; c.translate(t.x, t.y - px * 46 * u); c.scale(px * z, px * z); c.font = '900 22px "Games Iconen",system-ui,sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = 'rgba(10,14,30,.75)'; c.strokeText(t.txt, 0, 0); c.fillStyle = t.col; c.fillText(t.txt, 0, 0); c.restore();
      }
      c.globalAlpha = 1;
    },
    confetti(x, y, w, px) { const col = ['#ff6b81', '#ffd166', '#5ce1a5', '#5cb8ff', '#c79bff', '#fff']; for (let i = 0; i < 70; i++) FX.add({ k: 'conf', x: x + (Math.random() - .5) * w, y, vx: (Math.random() - .5) * px * 260, vy: -px * (180 + Math.random() * 380), g: px * 520, drag: .8, s: px * (4 + Math.random() * 4), s1: px * 4, col: col[i % 6], life: 1.6 + Math.random(), rot: Math.random() * 6 }); },
  };
  // a scenery strip that repeats sideways: only the part that is in view is drawn, starting at its first filled row (st.top)
  K.strip = (im, off, y, w, h) => { const top = im.top || 0, y0 = Math.max(top, Math.ceil(-y)), y1 = Math.min(im.height, Math.floor(h - y)); if (y1 <= y0) return; for (let x = 0, o = ((off % im.width) + im.width) % im.width; x < w; o = 0) { const n = Math.min(im.width - o, w - x); c.drawImage(im, o, y0, n, y1 - y0, x, y + y0, n + .5, y1 - y0); x += n; } };
  // a small picture that is drawn once and then reused: R = half its size in game units, z = pixels per unit
  let sprites = {};
  K.sprite = (key, R, z, paintIt) => { z = Math.min(160, Math.ceil(z * K.dpr)); if (z > 160) z = 160; key += z; let im = sprites[key]; if (!im) { im = sprites[key] = document.createElement('canvas'); im.width = im.height = Math.ceil(R * 2 * z); const g = im.getContext('2d'); g.scale(z, z); g.translate(R, R); paintIt(g); } return im; };
  K.dropSprites = () => { sprites = {}; };
  // the first row with anything on it, looked up on a small copy
  K.crop = im => { const t = document.createElement('canvas'); t.width = 60; t.height = Math.ceil(im.height / 8); const g = t.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, 60, t.height); const d = g.getImageData(0, 0, 60, t.height).data; let i = 3; while (i < d.length && !d[i]) i += 4; im.top = Math.max(0, (Math.floor(i / 240) - 1) * 8); return im; };
  K.fx = FX; K.glow = glow; K.quality = () => quality;

  /* ---------- size and loop ---------- */
  function fit() {
    const r = stage.getBoundingClientRect(); if (r.width < 20 || r.height < 20) return;
    K.dpr = Math.min([1.75, 1.35, 1, .8][quality], devicePixelRatio || 1); K.W = r.width; K.H = r.height;
    cv.width = Math.round(r.width * K.dpr); cv.height = Math.round(r.height * K.dpr);
    if (cfg.resize) cfg.resize(K.W, K.H); if (!raf) paint(0);
  }
  addEventListener('resize', () => { if (current === id) setTimeout(fit, 60); });
  function paint(dt) { if (!K.W) return; c.setTransform(K.dpr, 0, 0, K.dpr, 0, 0); c.globalAlpha = 1; cfg.draw(c, K.W, K.H, dt); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; }
  const live = () => current === id && K.view === 'play' && !anyModal() && !manual && !document.hidden;
  function kick() { if (!raf && live()) { last = 0; raf = requestAnimationFrame(loop); } }
  function loop(ts) {
    raf = 0; if (!live()) return;
    const ms = last ? Math.min(100, Math.max(0, ts - last)) : 16.7; last = ts; frames.push(ts); if (frames.length > 600) frames.splice(0, 300);
    raf = requestAnimationFrame(loop);
    advance(ms / 1000); paint(ms / 1000); if (cfg.hud) cfg.hud();
    // too slow for more than a second: draw fewer pixels (two steps at once when it is far too slow)
    frT += ms; frN++; if (frT >= 1200) { const avg = frT / frN; frN = frT = 0; slowN = avg > 19.5 ? slowN + 1 : 0; if (quality < 3 && (slowN >= 2 || avg > 30)) { quality = Math.min(3, quality + (avg > 45 ? 2 : 1)); slowN = 0; fit(); } }
  }
  function advance(dt) {
    K.t += dt; K.slow += (1 - K.slow) * Math.min(1, dt * 3.5); FX.step(dt);
    acc = Math.min(acc + dt * K.slow, .1);
    while (acc >= STEP) { acc -= STEP; cfg.step(STEP); }
    if (result) { endT -= dt; if (endT <= 0) showEnd(); }
  }
  K.slowmo = v => { if (!calm()) K.slow = Math.min(K.slow, v); };

  /* ---------- playing ---------- */
  function start(mode, lv, saved) {
    closeModals(); K.mode = mode; K.lv = lv; K.view = 'play'; result = null; acc = 0; K.slow = 1; FX.clear();
    if (!saved) { stats.runs++; saveStats(); store.del(id + '.save'); }
    scr.classList.add('play'); fit(); cfg.load(mode, lv, saved || null); if (cfg.hud) cfg.hud(); Sfx.track(id, cfg.track || id); paint(0); kick();
  }
  function saveNow() { if (K.view !== 'play' || result) return; const d = cfg.snapshot(); if (d) store.set(id + '.save', { mode: K.mode, lv: K.lv, d }); else store.del(id + '.save'); }
  // r: { win, stars, title, rows: [[value, label]], text, delay }
  K.finish = r => {
    if (result) return; result = r; q('Tip').classList.remove('show'); endT = r.delay == null ? 1.6 : r.delay; store.del(id + '.save');
    if (K.mode === 'level' && r.win) { stats.stars[K.lv] = Math.max(stats.stars[K.lv] || 0, r.stars); }
    if (K.mode === 'endless') { r.rec = r.score > (stats.best || 0); if (r.rec) stats.best = r.score; }
    saveStats(); sfx(r.win || r.rec ? 'Win' : 'Lose'); vib(r.win ? 30 : 50);
  };
  K.over = () => !!result;
  function showEnd() {
    const r = result; if (!r || current !== id) return; K.view = 'end';
    q('EndStars').innerHTML = K.mode === 'level' && r.win ? [1, 2, 3].map(k => `<span class="${r.stars >= k ? 'on' : ''}" style="animation-delay:${k * .16}s">★</span>`).join('') : `<em>${r.icon || (r.rec ? '🏆' : '💥')}</em>`;
    q('EndTitle').textContent = r.rec ? 'Nieuw record!' : r.title;
    q('EndText').innerHTML = `<div class="ark-res">${r.rows.map(([v, l]) => `<div><b>${v}</b><small>${l}</small></div>`).join('')}</div>${r.text ? `<p>${r.text}</p>` : ''}`;
    const next = K.mode === 'level' && r.win && K.lv + 1 < NL;
    q('EndBtns').innerHTML = `<button class="btn${next ? '' : ' primary'}" data-e="again">↻ Opnieuw</button><button class="btn" data-e="menu">Levels</button>${next ? '<button class="btn primary" data-e="next">Volgende ▶</button>' : ''}`;
    openModal(id + 'EndModal');
  }
  q('EndBtns').addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (!b) return; sfx('Tap'); if (b.dataset.e === 'menu') openStart(); else start(K.mode, K.lv + (b.dataset.e === 'next' ? 1 : 0)); });

  /* ---------- touch ---------- */
  const at = (f, e) => { if (!live() || result || !cfg[f]) return; const r = stage.getBoundingClientRect(); cfg[f](e.clientX - r.left, e.clientY - r.top, e.pointerId); };
  cv.addEventListener('pointerdown', e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (er) {} at('down', e); });
  // no browser gestures from the canvas: a swipe let go while moving counts as a fling, and the browser then swallows the next tap on a button
  cv.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  cv.addEventListener('pointermove', e => at('move', e)); cv.addEventListener('pointerup', e => at('up', e));
  cv.addEventListener('pointercancel', () => { if (cfg.release) cfg.release(); });
  document.addEventListener('keydown', e => { if (current !== id || K.view !== 'play') return; if ((e.code === 'Escape' || e.code === 'KeyP') && !anyModal()) { openPause(); return; } if (live() && cfg.key && cfg.key(e.code, true, e.repeat)) e.preventDefault(); });
  document.addEventListener('keyup', e => { if (current === id && cfg.key) cfg.key(e.code, false); });

  /* ---------- dialogs ---------- */
  const OPTS = [['sound', 'Geluidseffecten'], ['music', 'Achtergrondmuziek'], ['shake', 'Schermschudden'], ['vib', 'Trillen']];
  const optRows = () => OPTS.map(([k, l]) => `<div class="opt"><div class="opt-label">${l}</div><div class="seg">${[[true, 'Aan'], [false, 'Uit']].map(([v, t]) => `<button data-k="${k}" data-v="${v}" class="${opt[k] === v ? 'on' : ''}">${t}</button>`).join('')}</div></div>`).join('');
  for (const w of ['Opts', 'POpts']) q(w).addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (!b) return; opt[b.dataset.k] = b.dataset.v === 'true'; store.set(id + '.settings', opt); Sfx.refresh(); sfx('Tap'); q(w).innerHTML = optRows(); });
  const open = i => i === 0 || !!stats.stars[i - 1] || !!stats.stars[i];
  const sum = () => Object.values(stats.stars).reduce((a, b) => a + b, 0);
  function openStart() {
    if (cfg.release) cfg.release(); closeModals(); K.view = 'start'; result = null; FX.clear(); scr.classList.remove('play');
    const sv = store.get(id + '.save', null), nx = Array.from({ length: NL }, (_, i) => i).find(i => open(i) && !stats.stars[i]);
    q('Resume').hidden = !sv; if (sv) q('Resume').innerHTML = `<span><b>Verder spelen</b><small>${sv.mode === 'level' ? 'Level ' + (sv.lv + 1) : cfg.endless} · ${cfg.info(sv.d)}</small></span><em>Verder ▶</em>`;
    q('Endless').innerHTML = `<span><b>${cfg.endless}</b><small>${stats.best ? 'Record: ' + fmtNum(stats.best) + ' ' + cfg.unit : cfg.endlessNote}</small></span><em>Spelen ▶</em>`;
    q('Levels').innerHTML = Array.from({ length: NL }, (_, i) => { const s = stats.stars[i] || 0, o = open(i); return `<button data-i="${i}" class="${o ? '' : 'lock'}${i === nx ? ' next' : ''}" aria-label="Level ${i + 1}${o ? '' : ' op slot'}">${o ? `<b>${i + 1}</b><span>${[1, 2, 3].map(k => `<i class="${s >= k ? 'on' : ''}">★</i>`).join('')}</span>` : `<b class="lk">${i + 1}</b><span></span>`}</button>`; }).join('');
    q('Opts').innerHTML = optRows();
    q('Stats').innerHTML = [[Object.keys(stats.stars).length + '/' + NL, 'Levels'], [sum(), 'Sterren'], [fmtNum(stats.best || 0), 'Record']].map(([v, l]) => `<div class="stat"><b>${v}</b><small>${l}</small></div>`).join('');
    cfg.load('demo', 0, null); fit(); paint(0); Sfx.track(id, cfg.track || id); openModal(id + 'StartModal');
  }
  q('Levels').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; const i = +b.dataset.i; if (!open(i)) { sfx('Lose'); menuToast(`Haal eerst level ${i}.`, 1600); return; } sfx('Tap'); start('level', i); });
  q('Endless').addEventListener('click', () => { sfx('Tap'); start('endless', 0); });
  q('Resume').addEventListener('click', () => { const s = store.get(id + '.save', null); if (s) { sfx('Tap'); start(s.mode, s.lv, s.d); } });
  q('StartBack').addEventListener('click', quit);
  function openPause() {
    if (K.view !== 'play' || result) return; if (cfg.release) cfg.release(); saveNow();
    q('PInfo').textContent = (K.mode === 'level' ? 'Level ' + (K.lv + 1) : cfg.endless) + ' · ' + cfg.info(cfg.snapshot() || {});
    q('POpts').innerHTML = optRows(); openModal(id + 'PauseModal');
  }
  q('Pause').addEventListener('click', () => { sfx('Tap'); openPause(); });
  q('PResume').addEventListener('click', () => { closeModals(); kick(); });
  q('PRestart').addEventListener('click', () => start(K.mode, K.lv)); q('PMenu').addEventListener('click', openStart); q('PQuit').addEventListener('click', quit);
  // closing a dialog in any other way (tap outside, back button) must also wake the loop
  new MutationObserver(() => { if (current === id && K.view === 'play' && !anyModal()) kick(); }).observe(q('PauseModal'), { attributes: true, attributeFilter: ['class'] });

  function enter() { show(id); requestAnimationFrame(() => { if (current === id) fit(); }); openStart(); }
  function quit() { saveNow(); if (raf) cancelAnimationFrame(raf); raf = 0; if (cfg.release) cfg.release(); closeModals(); K.view = 'start'; result = null; scr.classList.remove('play'); show('menu'); refreshMenu(); }
  function leave() { if (K.view === 'play' && !result) { setTimeout(() => { if (current === id && !anyModal()) openPause(); }, 0); return; } if (K.view === 'end' || result) { setTimeout(() => { if (current === id) openStart(); }, 0); return; } quit(); }
  document.addEventListener('visibilitychange', () => { if (current !== id) return; if (document.hidden) { if (K.view === 'play' && !result && !anyModal()) openPause(); } else kick(); });
  // test hooks
  K.test = { K, start, openStart, openPause, quit, frames: () => frames.slice(), running: () => !!raf, manual(v) { manual = !!v; if (!v) kick(); }, run(sec, blind) { for (let i = 0; i < sec * 60 && K.view === 'play'; i++) { advance(1 / 60); if (!blind) paint(1 / 60); } if (blind) paint(1 / 60); if (cfg.hud) cfg.hud(); }, result: () => result, fx: FX };
  window['__' + id] = K.test;
  K.api = { enter, leave, hasSave: () => !!store.get(id + '.save', null) };
  return K;
};
