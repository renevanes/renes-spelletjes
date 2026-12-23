  /* ================= ui.js: the sky, the planets with their faces, touch, HUD ================= */
  const TAU = Math.PI * 2, H = Core;
  const NAMES = ['Kiezel', 'Maantje', 'Roestbol', 'Mosbol', 'Zeebol', 'Zandreus', 'Wolkenreus', 'Ringbol', 'IJsreus', 'Vuurbol', 'Zon'];
  // [light, middle, dark, band / spot colour, kind]
  const LOOK = [['#d9dbe6', '#a3a8bd', '#5c617a', '#7f849c', 'crater'], ['#fff3d8', '#e8cfa0', '#94744a', '#c9a873', 'crater'], ['#ffb08a', '#e2603f', '#7d2420', '#b8432e', 'crater'], ['#c9f28a', '#6fbf4b', '#235f3a', '#4a9a3e', 'land'], ['#9be8ff', '#2f9be8', '#14408f', '#5fd08a', 'land'],
    ['#ffe39a', '#eda94a', '#8f4c1e', '#c97f2e', 'band'], ['#ffd2ec', '#e07ac0', '#6d2f86', '#fff0fa', 'band'], ['#dcc9ff', '#9a72ee', '#3f2596', '#6d4bd0', 'ring'], ['#e8fdff', '#7fdcec', '#23708f', '#ffffff', 'ice'], ['#ffd27a', '#f2662a', '#8a1c1c', '#ffb03a', 'lava'], ['#fffbe0', '#ffd23f', '#f08a1d', '#fff2a0', 'sun']];
  let S = Core.create(null, 7), V = new Map(), W = 400, Ht = 800, cx = 200, cy = 380, u = 25, ang = -Math.PI / 2, angV = ang, aiming = false, mode = '', LV = null, spr = [], sky = null, rock = null, shown = 0, rip = [], tipT = 0, mood = 0, blackT = 0, blackP = null, sprU = 0;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(2, Math.ceil(w)); c.height = Math.max(2, Math.ceil(h)); return c; };
  const rng = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

  /* ---------- pre-rendered pictures ---------- */
  function planetSprite(k, px) {
    const L = LOOK[k], r = Math.max(8, H.R[k] * px), n = Math.ceil(r * 2 + 4), tex = mk(n, n), sh = mk(n, n), q = rng(k * 977 + 31); let g = tex.getContext('2d');
    g.translate(n / 2, n / 2); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip(); g.fillStyle = L[1]; g.fillRect(-r, -r, r * 2, r * 2);
    if (L[4] === 'crater') for (let i = 0; i < 9; i++) { const a = q() * TAU, d = Math.sqrt(q()) * r * .85, s = r * (.09 + q() * .15), x = Math.cos(a) * d, y = Math.sin(a) * d; g.fillStyle = L[3]; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); g.strokeStyle = L[0]; g.globalAlpha = .5; g.lineWidth = r * .03; g.beginPath(); g.arc(x, y, s, .3, 2.6); g.stroke(); g.globalAlpha = 1; }
    if (L[4] === 'land') { for (let i = 0; i < 6; i++) { const a = q() * TAU, d = q() * r * .85, x = Math.cos(a) * d, y = Math.sin(a) * d; g.fillStyle = L[3]; g.beginPath(); for (let j = 0; j <= 9; j++) { const b = j / 9 * TAU, s = r * (.2 + .1 * Math.sin(b * 3 + i) + (j % 9 ? q() * .08 : 0)); g.lineTo(x + Math.cos(b) * s * 1.3, y + Math.sin(b) * s); } g.closePath(); g.fill(); } g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const y = (q() - .5) * 1.7 * r, x = (q() - .5) * r; g.lineWidth = r * (.05 + q() * .06); g.beginPath(); g.moveTo(x - r * .3, y); g.quadraticCurveTo(x, y - r * .1, x + r * .3, y); g.stroke(); } }
    if (/band|ring/.test(L[4])) { for (let i = 0; i < 7; i++) { const y = -r + (i + .5) * r * 2 / 7; g.fillStyle = i % 2 ? L[3] : L[0]; g.globalAlpha = .3 + q() * .35; g.beginPath(); g.moveTo(-r, y); for (let x = -r; x <= r; x += r / 6) g.lineTo(x, y + Math.sin(x / r * 5 + i) * r * .05); for (let x = r; x >= -r; x -= r / 6) g.lineTo(x, y + r * .17 + Math.sin(x / r * 4 + i * 2) * r * .05); g.fill(); } g.globalAlpha = .8; g.fillStyle = L[3]; g.beginPath(); g.ellipse(r * .45, r * .42, r * .2, r * .11, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
    if (L[4] === 'ice') { g.strokeStyle = L[3]; g.globalAlpha = .75; for (let i = 0; i < 12; i++) { let x = (q() - .5) * 2 * r, y = (q() - .5) * 2 * r; g.lineWidth = r * (.02 + q() * .04); g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (q() - .5) * r * .6; y += (q() - .5) * r * .6; g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1; }
    if (/lava|sun/.test(L[4])) for (let i = 0; i < 26; i++) { const a = q() * TAU, d = Math.sqrt(q()) * r, s = r * (.1 + q() * .2), x = Math.cos(a) * d, y = Math.sin(a) * d, gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, i % 3 ? L[3] : L[2]); gr.addColorStop(1, 'rgba(255,160,40,0)'); g.globalAlpha = .75; g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2); g.globalAlpha = 1; }
    g = sh.getContext('2d'); g.translate(n / 2, n / 2); let gr = g.createRadialGradient(-r * .38, -r * .42, r * .1, 0, 0, r * 1.02);
    const sun = L[4] === 'sun'; gr.addColorStop(0, 'rgba(255,255,255,.62)'); gr.addColorStop(.35, 'rgba(255,255,255,.06)'); gr.addColorStop(.7, sun ? 'rgba(255,140,20,.12)' : 'rgba(8,8,40,.18)'); gr.addColorStop(1, sun ? 'rgba(240,90,10,.5)' : 'rgba(8,8,40,.66)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
    g.strokeStyle = L[0]; g.globalAlpha = .75; g.lineWidth = Math.max(1, r * .06); g.beginPath(); g.arc(0, 0, r * .95, Math.PI * .95, Math.PI * 1.65); g.stroke();
    return { tex, sh, n, r };
  }
  function build() {
    if (sprU === u * K.dpr && sky) return; sprU = u * K.dpr; const px = sprU; spr = LOOK.map((_, k) => planetSprite(k, px));
    const r = H.ROCK * px, n = Math.ceil(r * 2.3), q = rng(5); rock = mk(n, n); let g = rock.getContext('2d'); g.translate(n / 2, n / 2); const gr = g.createLinearGradient(-r, -r, r, r); gr.addColorStop(0, '#8f93ad'); gr.addColorStop(1, '#34374e'); g.fillStyle = gr; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, s = r * (.88 + q() * .2); g.lineTo(Math.cos(a) * s, Math.sin(a) * s); } g.closePath(); g.fill(); g.fillStyle = 'rgba(20,22,40,.4)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc((q() - .5) * r * 1.2, (q() - .5) * r * 1.2, r * .16 * (.5 + q()), 0, TAU); g.fill(); }
  }
  function buildSky() {
    const d = Math.hypot(W, Ht) * 1.04, z = .75; sky = mk(d * z, d * z); const g = sky.getContext('2d'), q = rng(91); g.scale(z, z); g.fillStyle = '#0d0b26'; g.fillRect(0, 0, d, d);
    for (const [x, y, r, c] of [[.3, .3, .42, 'rgba(98,52,178,.55)'], [.72, .62, .45, 'rgba(24,92,158,.5)'], [.62, .2, .28, 'rgba(204,64,132,.32)'], [.25, .78, .32, 'rgba(24,142,142,.32)']]) { const gr = g.createRadialGradient(x * d, y * d, 0, x * d, y * d, r * d); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, d, d); }
    for (let i = 0; i < 420; i++) { const s = q() ** 5 * 1.9 + .35; g.globalAlpha = .3 + q() * .7; g.fillStyle = ['#fff', '#cfe0ff', '#ffe6c4', '#e3ccff'][Math.floor(q() * 4)]; g.beginPath(); g.arc(q() * d, q() * d, s, 0, TAU); g.fill(); } sky.d = d;
  }

  /* ---------- drawing ---------- */
  const view = b => { let v = V.get(b.id); if (!v) V.set(b.id, v = { s: b.hit ? .55 : .2, sv: 0, bl: 1 + Math.random() * 4, q: 0, qv: 0, qa: 0 }); return v; };
  function face(g, r, k, v, lx, ly, scared) {
    const e = r * .17, ex = r * .33, ey = -r * .02, m = Math.max(1, Math.hypot(lx, ly)); g.fillStyle = '#fff'; const shut = v.bl < .12;
    for (const s of [-1, 1]) { if (shut) { g.strokeStyle = '#1b1636'; g.lineWidth = r * .07; g.lineCap = 'round'; g.beginPath(); g.moveTo(s * ex - e * .8, ey); g.lineTo(s * ex + e * .8, ey); g.stroke(); continue; } g.fillStyle = '#fff'; g.beginPath(); g.ellipse(s * ex, ey, e, e * (scared ? 1.4 : 1.18), 0, 0, TAU); g.fill(); g.fillStyle = '#1b1636'; g.beginPath(); g.arc(s * ex + lx / m * e * .42, ey + ly / m * e * .42, e * (scared ? .42 : .6), 0, TAU); g.fill(); if (r > .5) { g.fillStyle = '#fff'; g.beginPath(); g.arc(s * ex + lx / m * e * .42 - e * .2, ey + ly / m * e * .42 - e * .25, e * .2, 0, TAU); g.fill(); } }
    g.strokeStyle = '#1b1636'; g.fillStyle = '#5a1530'; g.lineWidth = r * .07; g.lineCap = 'round'; g.beginPath();
    if (scared) { g.ellipse(0, r * .38, r * .11, r * .14, 0, 0, TAU); g.fill(); } else if (v.s > 1.06 || mood > 0) { g.moveTo(-r * .2, r * .24); g.quadraticCurveTo(0, r * .62, r * .2, r * .24); g.closePath(); g.fill(); g.stroke(); } else { g.moveTo(-r * .15, r * .28); g.quadraticCurveTo(0, r * .44, r * .15, r * .28); g.stroke(); }
    if (r > .7) { g.fillStyle = 'rgba(255,110,130,.35)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * r * .55, r * .24, r * .13, r * .08, 0, 0, TAU); g.fill(); } }
  }
  function planet(g, k, x, y, a, v, lx, ly, scared) {
    const P = spr[k], r = H.R[k], s = v.s; g.save(); g.translate(x, y); g.rotate(v.qa); g.scale(s * (1 - v.q), s * (1 + v.q)); g.rotate(-v.qa);
    if (k >= 9) { const gs = r * (1.75 + .09 * Math.sin(K.t * 3 + x)); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .55; g.drawImage(K.glow(k === 10 ? '#ffb92e' : '#ff5a1e'), -gs, -gs, gs * 2, gs * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    if (k === 10) { g.strokeStyle = '#ffd65a'; g.lineWidth = .16; g.lineCap = 'round'; for (let i = 0; i < 14; i++) { const b = i / 14 * TAU + K.t * .3, q = r * (1.09 + .05 * Math.sin(K.t * 4 + i * 2)); g.beginPath(); g.moveTo(Math.cos(b) * r, Math.sin(b) * r); g.lineTo(Math.cos(b) * q, Math.sin(b) * q); g.stroke(); } }
    const n = P.n / P.r * r, ring = LOOK[k][4] === 'ring', arc = (f, t) => { g.save(); g.rotate(-.35); g.scale(1, .27); for (const [q, w, c] of [[1.38, .26, 'rgba(230,214,255,.85)'], [1.2, .1, 'rgba(160,126,240,.8)']]) { g.strokeStyle = c; g.lineWidth = w * r * .7; g.beginPath(); g.arc(0, 0, r * q * .92, f, t); g.stroke(); } g.restore(); };
    if (ring) arc(Math.PI, TAU);
    g.save(); g.rotate(a); g.drawImage(P.tex, -n / 2, -n / 2, n, n); g.restore(); g.drawImage(P.sh, -n / 2, -n / 2, n, n); if (ring) arc(0, Math.PI);
    g.rotate(Math.max(-.35, Math.min(.35, Math.sin(a) * .35))); face(g, r, k, v, lx, ly, scared); g.restore();
  }
  function draw(c, w, h, dt) {
    const t = K.t; angV += Math.atan2(Math.sin(ang - angV), Math.cos(ang - angV)) * Math.min(1, dt * 18 || 1); mood = Math.max(0, mood - dt);
    c.save(); c.translate(w / 2, h / 2); c.rotate(t * .006); c.drawImage(sky, -sky.d / 2, -sky.d / 2, sky.d, sky.d); c.restore();
    for (let i = 0; i < 14; i++) { const a = .3 + .7 * Math.abs(Math.sin(t * (.6 + i * .09) + i * 2)), x = (i * 97.3 + 31) % w, y = (i * 173.7 + 60) % h, s = 5 * a; c.globalAlpha = a * .8; c.drawImage(K.glow('#dfe8ff'), x - s, y - s, s * 2, s * 2); } c.globalAlpha = 1;
    const [ox, oy] = K.fx.off(); c.translate(cx + ox, cy + oy); c.scale(u, u); const px = 1 / u;
    // the well in the middle: slow swirls that show where everything falls to
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = .5; c.drawImage(K.glow('#5a3ad0'), -3.4, -3.4, 6.8, 6.8); c.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 4; i++) { const f = 1 - ((t * .16 + i / 4) % 1); c.globalAlpha = Math.sin(f * Math.PI) * .22; c.strokeStyle = '#b9a4ff'; c.lineWidth = px * 1.5; c.beginPath(); c.arc(0, 0, f * H.RING, t * .5 + i, t * .5 + i + 4.4); c.stroke(); } c.globalAlpha = 1;
    // the ring you must stay inside
    const near = S.over > 0 ? 1 : Math.max(0, (shown - H.RING * .82) / (H.RING * .18)), al = .28 + near * .4 + (S.over > 0 ? .3 * Math.sin(t * 14) : 0);
    c.save(); c.rotate(t * .05); c.setLineDash([.34, .26]); c.lineWidth = px * (2 + near * 2.5); c.strokeStyle = near > .5 ? `rgba(255,92,110,${al})` : `rgba(170,190,255,${al})`; c.beginPath(); c.arc(0, 0, H.RING, 0, TAU); c.stroke(); c.restore(); c.setLineDash([]);
    if (S.over > 0) { c.strokeStyle = '#ff5c6e'; c.lineWidth = px * 6; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, H.RING, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, S.over / 2.4)); c.stroke(); }
    const ux = Math.cos(angV), uy = Math.sin(angV), L = H.LAUNCH, play = mode !== 'demo' && !K.over();
    if (play && !blackT) {
      const d = H.aim(S, angV), hx = ux * (L - d), hy = uy * (L - d); c.setLineDash([.1, .3]); c.lineDashOffset = -t * 1.6; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = px * 3; c.beginPath(); c.moveTo(ux * (L - 1), uy * (L - 1)); c.lineTo(hx, hy); c.stroke(); c.setLineDash([]); c.globalAlpha = .4; c.strokeStyle = '#fff'; c.lineWidth = px * 1.5; c.beginPath(); c.arc(hx, hy, H.R[S.cur], 0, TAU); c.stroke(); c.globalAlpha = 1;
    }
    // planets
    shown = 0; const lx = ux * L, ly = uy * L;
    for (const b of S.B) {
      const v = view(b), r = H.rad(b), sp = Math.hypot(b.vx, b.vy); if (b.hit) shown = Math.max(shown, Math.hypot(b.x, b.y) + r);
      const h2 = Math.min(dt, .033); v.sv += ((1 - v.s) * 260 - v.sv * 15) * h2; v.s += v.sv * h2; v.qv += (-v.q * 300 - v.qv * 14) * h2; v.q = Math.max(-.3, Math.min(.3, v.q + v.qv * h2)); v.bl -= dt; if (v.bl < 0) v.bl = 2 + Math.random() * 5; v.alive = t;
      if (!b.hit && dt && K.quality() < 3) K.fx.add({ k: 'glow', x: b.x, y: b.y, s: r * .8, s1: 0, a: .4, col: LOOK[Math.max(0, b.k)][1], life: .32 });
      if (b.k < 0) { const n = H.ROCK * 2.3; c.save(); c.translate(b.x, b.y); c.rotate(b.a); c.scale(v.s, v.s); c.drawImage(rock, -n / 2, -n / 2, n, n); if (b.hp < 2) { c.strokeStyle = '#ffcf7a'; c.lineWidth = px * 2; c.beginPath(); c.moveTo(-.4, -.35); c.lineTo(-.05, -.1); c.lineTo(-.15, .15); c.lineTo(.3, .45); c.moveTo(-.05, -.1); c.lineTo(.4, -.25); c.stroke(); } c.restore(); continue; }
      planet(c, b.k, b.x, b.y, b.a, v, lx - b.x, ly - b.y, S.over > .2 || (!b.hit && sp > 3));
    }
    if (V.size > 150) for (const [k, v] of V) if (v.alive !== t) V.delete(k);
    // the tug that carries the next planet around the ring
    if (play) {
      const r = H.R[S.cur], z = Math.min(1, 1 - S.wait / .42), bob = Math.sin(t * 4) * .05; c.save(); c.translate(ux * (L + bob), uy * (L + bob)); c.rotate(angV); const o = Math.min(r, .95) * .7;
      if (dt && K.quality() < 3 && Math.random() < .6) K.fx.add({ k: 'glow', x: ux * (L + o + .75), y: uy * (L + o + .75), vx: ux * 3 + (Math.random() - .5), vy: uy * 3 + (Math.random() - .5), s: .26, s1: 0, col: '#ff9d4a', life: .28 });
      c.strokeStyle = '#8f9fd8'; c.lineWidth = .11; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(o + .3, s * .2); c.quadraticCurveTo(o, s * (r * .85 + .25), -r * .1, s * (r + .08 + (1 - z) * .3)); c.stroke(); }
      c.fillStyle = '#eef2ff'; c.beginPath(); c.roundRect(o + .12, -.42, .72, .84, .28); c.fill(); c.fillStyle = '#a9b6ea'; c.beginPath(); c.roundRect(o + .5, -.42, .34, .84, .18); c.fill(); c.fillStyle = '#2b2f66'; c.beginPath(); c.arc(o + .36, 0, .19, 0, TAU); c.fill(); c.fillStyle = '#7fe6ff'; c.beginPath(); c.arc(o + .33, -.04, .12, 0, TAU); c.fill(); c.restore();
      if (z > 0) planet(c, S.cur, ux * (L + bob), uy * (L + bob), t * .4, { s: z * (1 + Math.sin(z * Math.PI) * .2), q: 0, qa: 0, bl: 1 }, -ux, -uy, false);
    }
    // black hole and gravity wave effects
    if (blackP) { blackP.t += dt; const f = Math.min(1, blackP.t / .7), s = Math.sin(f * Math.PI) * 1.5; c.save(); c.translate(blackP.x, blackP.y); c.rotate(-t * 9); for (let i = 0; i < 5; i++) { c.rotate(TAU / 5); c.strokeStyle = i % 2 ? '#c79bff' : '#6fd8ff'; c.lineWidth = .1; c.beginPath(); c.ellipse(0, 0, s * 1.35, s * .6, 0, 0, 2.4); c.stroke(); } c.fillStyle = '#05030f'; c.beginPath(); c.arc(0, 0, s * .7, 0, TAU); c.fill(); c.restore(); if (f < .6) planet(c, blackP.k < 0 ? 0 : blackP.k, blackP.x, blackP.y, blackP.t * 14, { s: 1 - f / .6, q: 0, qa: 0, bl: 1 }, 0, 0, true); if (f >= 1) blackP = null; }
    if (blackT) { c.strokeStyle = '#c79bff'; c.lineWidth = px * 2; for (const b of S.B) { c.globalAlpha = .5 + .4 * Math.sin(t * 7); c.beginPath(); c.arc(b.x, b.y, H.rad(b) + .1, 0, TAU); c.stroke(); } c.globalAlpha = 1; }
    K.fx.draw(c, px);
    // what comes next
    if (play) { c.setTransform(K.dpr, 0, 0, K.dpr, 0, 0); const land = w > h, x = land ? 46 : w - 44, y = h - (land ? 48 : 54); c.fillStyle = 'rgba(12,16,34,.55)'; c.beginPath(); c.arc(x, y, 31, 0, TAU); c.fill(); c.font = '700 11px system-ui,sans-serif'; c.textAlign = 'center'; c.fillStyle = 'rgba(255,255,255,.85)'; c.fillText('Straks', x, y - 37); const s = 21 / Math.max(.8, H.R[S.next]); c.translate(x, y); c.scale(s, s); planet(c, S.next, 0, 0, t * .3, { s: 1, q: 0, qa: 0, bl: 1 }, 0, -1, false); }
  }

  /* ---------- what happens ---------- */
  function events() {
    for (const e of S.ev) {
      const fx = K.fx, pan = Math.max(-.6, Math.min(.6, (e.x || 0) / 8));
      if (e.t === 'drop') K.sfx('Drop', 0, pan);
      else if (e.t === 'hit') { for (const i of [e.a, e.b]) { const v = V.get(i); if (v) { v.qa = Math.atan2(e.y, e.x); v.qv += Math.min(5, e.v * .32); } } K.sfx('Hit', 0, pan); if (e.v > 9) fx.burst('dot', e.x, e.y, 5, 3, .07, '#cdd6ff', { drag: 3 }); }
      else if (e.t === 'merge') {
        const col = LOOK[Math.min(e.k, 10)], r = H.R[e.k] || 4; K.sfx('Melt' + Math.min(6, 1 + Math.floor(e.k / 2)), 0, pan); if (e.combo > 1) K.sfx('Combo', 0, pan); K.vib(6 + e.k * 2); mood = .7;
        fx.ring(e.x, e.y, r * .6, r * 2 + .8, col[0], .5); fx.burst('glow', e.x, e.y, 8 + e.k * 2, 3 + r * 2, .2 + r * .09, [col[0], col[1], '#fff'], { drag: 2.4 }); fx.burst('line', e.x, e.y, 6 + e.k, 7 + r * 2, .07, col[0], { drag: 3 }); fx.add({ k: 'glow', x: e.x, y: e.y, s: r * 1.8, s1: r * .6, col: '#fff', life: .22 });
        fx.text(e.x, e.y - r * .4, '+' + e.p, col[0], Math.min(1.5, .85 + e.k * .05)); if (e.combo > 2) fx.text(0, -H.RING * .8, e.combo + '× op rij!', '#ffe08a', 1.35); if (e.k >= 5) fx.bump(.12 + e.k * .04);
        if (e.k >= 7 && e.k <= 10) { K.slowmo(.35); fx.text(e.x, e.y + 1, NAMES[e.k] + '!', '#fff', 1.4); }
      } else if (e.t === 'nova') { K.slowmo(.2); fx.bump(1); K.sfx('Nova'); for (let i = 0; i < 4; i++) fx.ring(e.x, e.y, 1, 9 + i * 2, ['#fff', '#ffd65a', '#ff8a5c', '#c79bff'][i], .7 + i * .22); fx.burst('glow', e.x, e.y, 70, 13, .55, ['#fff', '#ffd65a', '#ff8a5c', '#ff6bb0'], { drag: 1.4 }); fx.text(0, -2, 'Supernova! +1000', '#ffe08a', 1.7); for (const q of e.gone) fx.burst('glow', q.x, q.y, 5, 4, .2, '#fff'); }
      else if (e.t === 'rock') { K.sfx('Rock', 0, pan); fx.burst('dot', e.x, e.y, 14, 6, .16, ['#8f93ad', '#5c607c', '#c3c7dd'], { drag: 2 }); fx.text(e.x, e.y, '+10', '#c3c7dd'); }
      else if (e.t === 'gift') { K.sfx('Gift'); tip('Je krijgt een hulpje erbij.', 1800); }
      else if (e.t === 'hole') { K.sfx('Hole'); blackP = { x: e.x, y: e.y, k: e.k, t: 0 }; fx.bump(.25); }
      else if (e.t === 'wave') { K.sfx('Wave'); for (let i = 0; i < 3; i++) fx.ring(0, 0, .5, 5 + i * 1.6, ['#6fd8ff', '#9a72ee', '#fff'][i], .6 + i * .15); fx.bump(.5); }
      else if (e.t === 'lost') { stat(); K.slowmo(.4); fx.bump(.7); K.finish({ win: false, stars: 0, score: S.score, title: e.shots ? 'Geen planeten meer' : 'Buiten de ring!', rows: rows(), text: e.shots ? `Maak ${goalText()} met ${LV.shots} planeten.` : 'Een planeet bleef te lang buiten de ring.' }); }
      else if (e.t === 'won') { stat(); fx.confetti(0, H.RING * .9, H.RING * 1.6, 1 / u); K.finish({ win: true, score: S.score, stars: S.shots <= LV.three ? 3 : S.shots <= LV.two ? 2 : 1, title: 'Gelukt!', rows: rows(), text: S.shots <= LV.three ? '' : `Drie sterren: gebruik hooguit ${LV.three} planeten.` }); }
    }
    S.ev.length = 0;
  }
  const rows = () => [[fmtNum(S.score), 'punten'], [S.shots, 'planeten'], [S.best + '×', 'op rij']];
  const goalText = () => `${LV.n === 1 ? 'een' : LV.n + '×'} ${NAMES[LV.k]}`;
  function stat() { const s = K.stats; s.merges += Object.values(S.made).reduce((a, b) => a + b, 0); for (const k in S.made) s.top = Math.max(s.top, +k); s.nova += S.nova; s.combo = Math.max(s.combo, S.best); }
  let tt = 0; function tip(t, ms = 3200) { const e = $('#pnTip'); e.textContent = t; e.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('show'), ms); }
  let hudK = '';
  function hud() {
    const k = [S.score, S.shots, S.hole, S.wave, blackT, mode, LV && LV.k, S.made[LV && LV.k]].join(); if (k === hudK) return; hudK = k;
    $('#pnScore').innerHTML = `${fmtNum(S.score)} <small>punten</small>`; const g = $('#pnGoal'), n = $('#pnShots'); g.hidden = n.hidden = !LV;
    if (LV) { g.innerHTML = `<small>Maak</small> <img src="${icon(LV.k)}" alt="${NAMES[LV.k]}"> ${Math.min(LV.n, S.made[LV.k] || 0)}/${LV.n}`; n.innerHTML = `${LV.shots - S.shots} <small>over</small>`; }
    for (const [i, v] of [['Hole', S.hole], ['Wave', S.wave]]) { const b = $('#pn' + i); b.querySelector('i').textContent = v; b.classList.toggle('out', !v); } $('#pnHole').classList.toggle('on', !!blackT);
  }
  const icons = []; function icon(k) { return icons[k] || (icons[k] = (() => { const c = mk(56, 56), g = c.getContext('2d'); g.translate(28, 28); const s = 19 / H.R[k]; g.scale(s, s); planet(g, k, 0, 0, 0, { s: 1, q: 0, qa: 0, bl: 1 }, 0, -1, false); return c.toDataURL(); })()); }

  const K = ArcadeKit({
    id: 'pn', levels: LEVELS.length, hz: 120, endless: 'Eindeloos', endlessNote: 'Smelt door tot de ring vol is', unit: 'punten', stats: { merges: 0, top: 0, nova: 0, combo: 0 },
    load(m, lv, saved) {
      mode = m; LV = m === 'level' ? LEVELS[lv] : null; V = new Map(); blackT = 0; blackP = null; hudK = ''; $('#pnTip').classList.remove('show'); ang = angV = -Math.PI / 2;
      S = Core.create(LV, m === 'demo' ? 12 : (Math.random() * 1e9) | 0);
      if (saved) { Object.assign(S, saved, { ev: [], lv: LV }); S.B = saved.B.map(b => Object.assign({ vx: 0, vy: 0, w: 0, age: 1, hit: 1 }, b)); }
      if (m === 'demo') { const T = Core.create(null, 5); for (let k = 9; k >= 0; k--) T.B.push({ id: ++T.uid, k, x: Math.cos(k * 2.3) * (9 - k) * .75, y: Math.sin(k * 2.3) * (9 - k) * .75, vx: 0, vy: 0, a: k, w: 0, age: 1, hit: 1 }); for (let i = 0; i < 300; i++) Core.step(T, 1 / 120); T.ev = []; S = T; }
      for (const b of S.B) view(b).s = 1;
      if (m === 'level') tip(`Maak ${goalText()} met hooguit ${LV.shots} planeten.`, 4200); else if (m === 'endless' && !saved) tip('Draai met je vinger om de ring en laat los. Twee gelijke planeten smelten samen.', 4600);
    },
    resize(w, h) { W = w; Ht = h; const land = w > h; u = Math.min(w / 2 / 8.15, (h - (land ? 0 : 200)) / 2 / 8.15); cx = w / 2; cy = land ? h / 2 : h / 2 + 4; build(); buildSky(); },
    step(h) { if (mode === 'demo') return; Core.step(S, h); if (S.ev.length) events(); }, draw, hud,
    down(x, y) { const wx = (x - cx) / u, wy = (y - cy) / u; if (blackT) { if (Core.hole(S, wx, wy)) blackT = 0; else tip('Tik op een planeet om die te laten verdwijnen.', 1800); events(); return; } aiming = true; turn(wx, wy); },
    move(x, y) { if (aiming) turn((x - cx) / u, (y - cy) / u); }, up() { if (!aiming) return; aiming = false; angV = ang; if (Core.drop(S, ang)) events(); }, release() { aiming = false; blackT = 0; },
    key(k, on) { if (!on) return false; if (k === 'ArrowLeft') ang -= .12; else if (k === 'ArrowRight') ang += .12; else if (k === 'Space') { if (Core.drop(S, ang)) events(); } else return false; return true; },
    snapshot() { if (S.lost || S.won) return null; const o = Object.assign({}, S); delete o.ev; delete o.lv; o.B = S.B.map(b => ({ id: b.id, k: b.k, x: +b.x.toFixed(3), y: +b.y.toFixed(3), a: +b.a.toFixed(2), hp: b.hp })); return o; },
    info: d => fmtNum(d.score || 0) + ' punten',
  });
  function turn(x, y) { if (Math.hypot(x, y) > .8) ang = Math.atan2(y, x); }
  $('#pnHole').addEventListener('click', () => { if (K.over()) return; if (S.hole < 1) { tip('Smelt een grote planeet voor een nieuw hulpje.'); return; } blackT = blackT ? 0 : 1; K.sfx('Tap'); if (blackT) tip('Zwart gat: tik op de planeet die weg moet.'); hud(); });
  $('#pnWave').addEventListener('click', () => { if (K.over()) return; if (Core.wave(S)) events(); else tip('Smelt een grote planeet voor een nieuw hulpje.'); hud(); });
  Object.defineProperties(K.test, Object.getOwnPropertyDescriptors({ get S() { return S; }, Core, aimAt(a) { ang = angV = a; }, center: () => ({ x: cx, y: cy, u }) }));
  return K.api;
