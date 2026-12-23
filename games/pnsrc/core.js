  /* ================= core.js: planets that fall to the middle and melt together (no DOM, also runs in Node) ================= */
  const Core = (() => {
    const R = [.42, .56, .74, .95, 1.2, 1.48, 1.8, 2.15, 2.5, 2.9, 3.35], TOP = R.length - 1, RING = 6.2, LAUNCH = 7.3, ROCK = .72, G = 30;
    const PTS = R.map((_, i) => (i + 1) * (i + 2) / 2);
    const rnd = S => { S.seed = (S.seed + 0x6D2B79F5) | 0; let t = Math.imul(S.seed ^ S.seed >>> 15, 1 | S.seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const pick = S => { const v = rnd(S); return v < .3 ? 0 : v < .57 ? 1 : v < .79 ? 2 : v < .93 ? 3 : 4; };
    const rad = b => b.k < 0 ? ROCK : R[b.k];
    const add = (S, k, x, y, o) => { const b = Object.assign({ id: ++S.uid, k, x, y, vx: 0, vy: 0, a: 0, w: 0, age: 0, hp: k < 0 ? 2 : 0, hit: 0 }, o); S.B.push(b); return b; };
    function create(lv, seed) {
      const S = { B: [], uid: 0, seed: (lv ? lv.seed : seed) | 0, score: 0, shots: 0, combo: 0, comboT: 0, best: 0, made: {}, nova: 0, over: 0, lost: false, won: false, wait: 0, hole: 1, wave: 1, ev: [], lv: lv || null };
      if (lv) for (let i = 0; i < lv.rocks; i++) { const a = i / lv.rocks * 6.2832 + lv.seed; add(S, -1, Math.cos(a) * (1.2 + lv.rocks * .28), Math.sin(a) * (1.2 + lv.rocks * .28)); }
      S.cur = pick(S); S.next = pick(S); return S;
    }
    function drop(S, ang) {
      if (S.wait > 0 || S.lost || S.won) return false;
      const x = Math.cos(ang), y = Math.sin(ang); add(S, S.cur, x * LAUNCH, y * LAUNCH, { vx: -x * 9, vy: -y * 9 });
      S.shots++; S.cur = S.next; S.next = pick(S); S.wait = .42; S.ev.push({ t: 'drop', x: x * LAUNCH, y: y * LAUNCH }); return true;
    }
    function hole(S, x, y) {                                          // black hole: swallows the planet you tap
      if (S.hole < 1) return false; let best = null, bd = 1e9; for (const b of S.B) { const d = Math.hypot(b.x - x, b.y - y) - rad(b); if (d < bd) { bd = d; best = b; } }
      if (!best || bd > .5) return false; S.hole--; S.B.splice(S.B.indexOf(best), 1); S.ev.push({ t: 'hole', x: best.x, y: best.y, k: best.k }); return true;
    }
    function wave(S) { if (S.wave < 1 || !S.B.length) return false; S.wave--; for (const b of S.B) { const a = Math.atan2(b.y, b.x) + 1.1, v = 7 + rnd(S) * 5; b.vx += Math.cos(a) * v; b.vy += Math.sin(a) * v; } S.ev.push({ t: 'wave' }); return true; }
    function merge(S, a, b) {
      const ma = R[a.k] ** 2, x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, k = a.k + 1; S.B = S.B.filter(q => q !== a && q !== b);
      S.combo = S.comboT > 0 ? S.combo + 1 : 1; S.comboT = 1.1; S.best = Math.max(S.best, S.combo);
      let p;
      if (k > TOP) { p = 1000; S.nova++; const gone = S.B.filter(q => q.k < 4); S.B = S.B.filter(q => q.k >= 4); S.ev.push({ t: 'nova', x, y, gone: gone.map(q => ({ x: q.x, y: q.y, k: q.k })) }); }
      else { p = PTS[k] * S.combo; add(S, k, x, y, { vx: (a.vx + b.vx) / 2, vy: (a.vy + b.vy) / 2, a: a.a, w: (a.w + b.w) / 2, age: 1, hit: 1 }); S.made[k] = (S.made[k] || 0) + 1; if (k >= 6) { if (S.hole <= S.wave) S.hole = Math.min(3, S.hole + 1); else S.wave = Math.min(3, S.wave + 1); S.ev.push({ t: 'gift' }); } }
      S.score += p; S.ev.push({ t: 'merge', x, y, k, p, combo: S.combo });
      const reach = (R[k] || 6) + 1.6;
      for (const q of S.B) { const dx = q.x - x, dy = q.y - y, d = Math.hypot(dx, dy) || 1, near = d - rad(q); if (near > reach || d < .01) continue; const f = 2.4 + k * .35; q.vx += dx / d * f; q.vy += dy / d * f; if (q.k < 0 && near < (R[k] || 6) + .35 && --q.hp <= 0) { q.dead = 1; S.score += 10; S.ev.push({ t: 'rock', x: q.x, y: q.y }); } }
      S.B = S.B.filter(q => !q.dead);
    }
    function step(S, h) {
      if (S.lost) return; S.wait = Math.max(0, S.wait - h); S.comboT = Math.max(0, S.comboT - h);
      const B = S.B, n = B.length;
      for (const b of B) { const d = Math.hypot(b.x, b.y) || 1e-6, g = G * Math.min(1, d / .9), f = Math.exp(-(b.hit ? 1.5 : .1) * h); b.vx = (b.vx - b.x / d * g * h) * f; b.vy = (b.vy - b.y / d * g * h) * f; b.px = b.x; b.py = b.y; b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h; b.w *= Math.exp(-1.2 * h); b.age += h; }
      let mA = null, mB = null;
      for (let it = 0; it < 5; it++) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const a = B[i], b = B[j], ra = rad(a), rb = rad(b), dx = b.x - a.x, dy = b.y - a.y, rr = ra + rb, d2 = dx * dx + dy * dy; if (d2 >= rr * rr) continue;
        const d = Math.sqrt(d2) || 1e-6, nx = dx / d, ny = dy / d;
        if (it === 0) {
          const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (v > 5 && (!a.hit || !b.hit)) S.ev.push({ t: 'hit', x: a.x + nx * ra, y: a.y + ny * ra, v, a: a.id, b: b.id });
          a.hit = b.hit = 1; if (!mA && a.k === b.k && a.k >= 0) { mA = a; mB = b; }
          const vt = (b.vx - a.vx) * -ny + (b.vy - a.vy) * nx, s = Math.min(1, h * 6); a.w += (vt / ra - a.w) * s * .5; b.w += (vt / rb - b.w) * s * .5;
        }
        const wa = 1 / (ra * ra), wb = 1 / (rb * rb), p = (rr - d) * .8 / (wa + wb); a.x -= nx * p * wa; a.y -= ny * p * wa; b.x += nx * p * wb; b.y += ny * p * wb;
      }
      for (const b of B) { b.vx = (b.x - b.px) / h; b.vy = (b.y - b.py) / h; const v = Math.hypot(b.vx, b.vy); if (v > 24) { b.vx *= 24 / v; b.vy *= 24 / v; } }
      if (mA) merge(S, mA, mB);
      let out = false; for (const b of S.B) if (b.hit && b.age > 1.4 && Math.hypot(b.x, b.y) + rad(b) > RING + .12) out = true;
      S.over = out ? S.over + h : Math.max(0, S.over - h * 2);
      if (S.over > 2.4) { S.lost = true; S.ev.push({ t: 'lost' }); return; }
      if (S.lv && !S.won) { if ((S.made[S.lv.k] || 0) >= S.lv.n) { S.won = true; S.ev.push({ t: 'won' }); } else if (S.shots >= S.lv.shots && S.wait <= 0 && S.comboT <= 0) { S.idle = (S.idle || 0) + h; if (S.idle > 2) { S.lost = true; S.ev.push({ t: 'lost', shots: 1 }); } } }
    }
    const fill = S => { let m = 0; for (const b of S.B) if (b.hit) m = Math.max(m, Math.hypot(b.x, b.y) + rad(b)); return m; };
    const copy = S => { const c = Object.assign({}, S); c.ev = []; c.made = Object.assign({}, S.made); c.B = S.B.map(b => Object.assign({}, b)); return c; };
    // where a shot from this angle first touches something
    function aim(S, ang) { const ux = -Math.cos(ang), uy = -Math.sin(ang), r = R[S.cur]; let best = LAUNCH; for (const b of S.B) { const bx = b.x - Math.cos(ang) * LAUNCH, by = b.y - Math.sin(ang) * LAUNCH, t = bx * ux + by * uy, p = bx * bx + by * by - t * t, q = (rad(b) + r) ** 2; if (t > 0 && p < q) best = Math.min(best, t - Math.sqrt(q - p)); } return Math.max(0, best); }
    return { R, TOP, RING, LAUNCH, ROCK, PTS, rad, create, drop, hole, wave, step, fill, copy, aim };
  })();
