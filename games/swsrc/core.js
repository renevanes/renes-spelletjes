  /* ================= core.js: a spider on a thread (no DOM, also runs in Node). y points up, the water is at 0. ================= */
  const Core = (() => {
    const H = 1 / 180, G = -12, REACH = 7.4, SR = .3, VMAX = 11.5;
    const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    // d: { seed, n (lanterns), gap, thorns, shrooms, move, world }
    function build(d) {
      const r = rng(d.seed), L = [], th = [], mu = [], dew = []; let x = 3.2, y = 9.2; L.push({ x, y, m: 0 });
      for (let i = 1; i < d.n; i++) {
        const g = d.gap * (.86 + r() * .3) * (d.grow ? Math.min(1.18, .92 + i / d.grow) : 1), y2 = Math.max(7.4, Math.min(11.4, y + (r() - .5) * 3.2)); const mid = x + g / 2;
        if (i > 2 && r() < d.thorns) { const top = r() < .4; th.push(top ? { x: mid, y: 11.6 + r() * .6, r: .85 } : { x: mid, y: 1.5 + r() * 1.1, r: .8 + r() * .25 }); }
        else if (i > 1 && r() < d.shrooms) mu.push({ x: mid + (r() - .5), y: 1.2, r: 1.15 });
        if (d.endless) dew.push({ x: mid, y: 4.5 + r() * 2.4 }); x += g; y = y2; L.push({ x, y, m: i > 3 && r() < d.move ? .7 + r() * .5 : 0, p: r() * 6 });
      }
      if (d.dew) for (let i = 0; i < d.dew.length; i += 2) dew.push({ x: d.dew[i], y: d.dew[i + 1] });
      return { L, th, mu, dew, end: x + 6.5, d };
    }
    const create = W => ({ W, t: 0, x: -1.2, y: 6.6, vx: 0, vy: 0, rope: null, state: 0, hold: 0, dew: W.dew.map(() => 0), got: 0, max: 0, last: -1, chain: 0, best: 0, ev: [], dead: 0, done: 0 });
    const lamp = (S, i) => { const l = S.W.L[i]; return l.m ? { x: l.x, y: l.y + Math.sin(S.t * 1.5 + l.p) * l.m } : l; };
    function target(S) {                                               // the lantern the thread would catch now
      let best = -1, bs = 1e9; const L = S.W.L; for (let i = 0; i < L.length; i++) { if (L[i].x < S.x - 3 || L[i].x > S.x + REACH) continue; const p = lamp(S, i), dx = p.x - S.x, dy = p.y - S.y, d = Math.hypot(dx, dy); if (d > REACH || dy < .6) continue; const s = Math.abs(dx - 2.8) + (dx < 0 ? 3 - dx : 0) + (i === S.last ? 1.2 : 0); if (s < bs) { bs = s; best = i; } } return best;
    }
    function step(S, hold) {
      S.t += H; if (S.dead || S.done) { if (S.dead) { S.vy += G * H; S.x += S.vx * H; S.y += S.vy * H; } return; }
      if (S.state === 0) { if (!hold) return; S.state = 1; S.vx = 4.5; S.vy = 2.5; S.ev.push({ t: 'go' }); }
      if (hold && !S.hold) { const i = target(S); if (i >= 0) { const p = lamp(S, i); S.rope = { i, l: Math.max(1.8, Math.hypot(p.x - S.x, p.y - S.y)) }; if (i !== S.last) { S.chain++; S.best = Math.max(S.best, S.chain); } S.last = i; S.ev.push({ t: 'grab', i }); } else S.ev.push({ t: 'miss' }); S.hold = 1; }
      if (!hold && S.hold) { S.hold = 0; if (S.rope) { S.rope = null; const v = Math.hypot(S.vx, S.vy), k = S.vx > 0 ? 1.07 : 1; if (v < 9.5) { S.vx *= k; S.vy = S.vy * k + (S.vy > 0 ? .7 : 0); } S.ev.push({ t: 'free' }); } }
      S.vy += G * H; S.x += S.vx * H; S.y += S.vy * H;
      if (S.rope) {
        const R = S.rope, p = lamp(S, R.i); R.l = Math.max(2.1, R.l - 1.5 * H); const dx = S.x - p.x, dy = S.y - p.y, d = Math.hypot(dx, dy) || 1e-6;
        if (d > R.l) { const nx = dx / d, ny = dy / d, vr = S.vx * nx + S.vy * ny; S.x = p.x + nx * R.l; S.y = p.y + ny * R.l; if (vr > 0) { S.vx -= vr * nx; S.vy -= vr * ny; } let tx = -ny, ty = nx; if (tx < 0) { tx = -tx; ty = -ty; } const vt = S.vx * tx + S.vy * ty; if (vt > 0 && vt < 8.6) { S.vx += tx * 2.6 * H; S.vy += ty * 2.6 * H; } }
      }
      const v = Math.hypot(S.vx, S.vy); if (v > VMAX) { S.vx *= VMAX / v; S.vy *= VMAX / v; } S.max = Math.max(S.max, S.x);
      if (S.x < -3) { S.x = -3; S.vx = Math.abs(S.vx) * .4; } if (S.y > 14.5) { S.y = 14.5; S.vy = Math.min(0, S.vy); }
      const W = S.W; for (let i = 0; i < W.dew.length; i++) { const q = W.dew[i]; if (!S.dew[i] && Math.abs(q.x - S.x) < .95 && Math.abs(q.y - S.y) < .95) { S.dew[i] = 1; S.got++; S.ev.push({ t: 'dew', x: q.x, y: q.y }); } }
      for (const m of W.mu) if (S.vy < 0 && Math.abs(S.x - m.x) < m.r && S.y < m.y + SR && S.y > m.y - .7) { S.y = m.y + SR; S.vy = Math.max(9.6, -S.vy * .9); S.vx = Math.max(5, S.vx); S.ev.push({ t: 'boing', x: m.x, y: m.y, m }); }
      for (const q of W.th) if (Math.hypot(S.x - q.x, S.y - q.y) < q.r + SR * .7) { S.dead = 1; S.rope = null; S.vx *= -.35; S.vy = 5; S.ev.push({ t: 'thorn', x: S.x, y: S.y }); return; }
      if (S.y < .15) { S.dead = 2; S.rope = null; S.vx *= .2; S.vy = -1; S.ev.push({ t: 'splash', x: S.x, y: 0 }); return; }
      if (!W.d.endless && S.x > W.end) { S.done = 1; S.rope = null; S.ev.push({ t: 'win' }); }
    }
    const clone = S => Object.assign({}, S, { rope: S.rope && Object.assign({}, S.rope), dew: S.dew.slice(), ev: [] });
    // Looks ahead over press / let go moments. Returns the moves as [hold, steps] pairs, or null when no way through was found.
    function solve(W, S0, width = 60, limit = 1400, D = 13) {
      let beam = [{ S: clone(S0 || create(W)), h: 1, p: null, sw: 0 }]; let far = null;
      for (let k = 0; k < limit; k++) {
        const nx = []; for (const n of beam) for (const h of n.sw < 2 && k ? [n.h] : [0, 1]) { const S = clone(n.S); for (let i = 0; i < D; i++) step(S, h); if (S.dead) continue; const m = { S, h, p: n, sw: h === n.h ? n.sw + 1 : 0 }; if (S.done) return path(m); nx.push(m); }
        if (!nx.length) return null; const val = n => n.S.x + Math.min(3, n.S.y * .35) + n.S.vx * .28 + n.S.got * .55; nx.sort((a, b) => val(b) - val(a)); const seen = new Set(); beam = []; for (const n of nx) { const key = [Math.round(n.S.x * 2.5), Math.round(n.S.y * 2.5), n.h, Math.round(n.S.vy / 3)].join(); if (seen.has(key)) continue; seen.add(key); beam.push(n); if (beam.length >= width) break; } far = beam[0];
        if (S0 && k > 34) return path(far);
      }
      return null; function path(n) { const got = n.S.got, t = n.S.t, a = []; for (; n.p; n = n.p) a.push(n.h); a.reverse(); a.got = got; a.t = t; a.D = D; return a; }
    }
    return { H, REACH, SR, build, create, lamp, target, step, solve, clone };
  })();
