  /* ================= core.js: the van, its springs, the loose parcels and the hills (no DOM, also runs in Node) =================
     Small-step position based dynamics: every body moves, overlaps and joints are corrected, speeds follow from the positions. y points up. */
  const Core = (() => {
    const DX = .5, H = 1 / 480, SUB = 4, G = -13, WR = .42, AX = [-1.12, 1.18], AY = -.42, REST = .5, PS = .27;
    const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    // van outline (local): the frame, the tail board, the cab
    const PARTS = [[-.12, -.1, 1.72, .16], [-1.76, .3, .08, .36], [.98, .5, .74, .56]], CORN = [[-1.84, -.26], [1.72, -.26], [1.72, .45], [1.35, 1.06], [.35, 1.06], [-1.84, .66]];
    function terrain(d) {                                              // d: { seed, len, amp, rough, gaps, steps, world }
      const r = rng(d.seed), n = Math.ceil((d.len + 60) / DX), h = new Float64Array(n), gap = [], jump = [], coins = [], ph = [r() * 6, r() * 6, r() * 6, r() * 6];
      for (let i = 0; i < n; i++) { const x = i * DX, f = Math.min(1, Math.max(0, (x - 14) / 26)) * Math.min(1, Math.max(0, (d.len - x + 2) / 14)), g = d.grow ? Math.min(2.1, 1 + x / d.grow) : 1; h[i] = f * g * (Math.sin(x * .085 + ph[0]) * d.amp + Math.sin(x * .19 + ph[1]) * d.amp * .42 + Math.sin(x * .46 + ph[2]) * d.rough + Math.sin(x * .93 + ph[3]) * d.rough * .3); }
      const at = x => { const q = Math.max(0, Math.min(n - 1.001, x / DX)), i = Math.floor(q); return h[i] + (h[i + 1] - h[i]) * (q - i); };
      const every = d.gaps ? (d.len - 60) / d.gaps : 0;
      for (let k = 0; k < (d.gaps || 0); k++) {                         // a bridge over water, or an open gap with a ramp in front of it
        const x0 = 42 + every * (k + .25 + r() * .3), open = r() < (d.open || 0), w = open ? 1.7 + r() * .9 : 7 + r() * 4, a = Math.round(x0 / DX), b = Math.round((x0 + w) / DX), y = (h[a] + h[b]) / 2 + (open ? .3 : 0);
        for (let i = 1; i <= 16; i++) { const f = (1 - i / 17) ** 2 * (3 - 2 * (1 - i / 17)); h[a - i] += (y + (open ? .16 * Math.max(0, 1 - i / 9) : 0) - h[a - i]) * f; h[b + i] += (y - (open ? .16 : 0) - h[b + i]) * f; }
        for (let i = a; i <= b; i++) h[i] = y; if (open) { h[a] = y + .16; h[b] = y - .16; } gap.push({ a: a * DX, b: b * DX, y, open });
      }
      for (let x = 26; x < d.len - 8; x += 13 + r() * 9) if (!gap.some(g => x > g.a - 3 && x < g.b + 5)) { const m = 3 + Math.floor(r() * 3), hi = r() < .35 ? 1.9 : 1; for (let k = 0; k < m; k++) coins.push({ x: x + k * 1.05, y: at(x + k * 1.05) + hi + Math.sin((k + .5) / m * Math.PI) * .5 }); }
      return { h, n, at, gap, coins, len: d.len, d };
    }
    const body = (x, y, im, ii) => ({ x, y, a: 0, vx: 0, vy: 0, w: 0, im, ii, px: x, py: y, pa: 0 });
    function create(T, parcels) {
      const x = 7, y = T.at(x) + WR + .55 + REST; const S = { T, t: 0, van: body(x, y, 1 / 14, 1 / 15), wh: AX.map(ax => ({ x: x + ax, y: T.at(x + ax) + WR, vx: 0, vy: 0, px: 0, py: 0, sp: 0, rot: 0, on: 0, len: REST })), P: [], N: parcels, gas: 0, sag: T.gap.map(() => 0), air: 0, spin: 0, flips: 0, up: 0, got: 0, max: x, done: 0, dead: 0, ev: [], coin: T.coins.map(() => 0) };
      for (let i = 0; i < parcels; i++) { const p = body(x - 1.32 + (i % 3) * .64, y + .07 + PS + Math.floor(i / 3) * .56, 1 / .45, 1 / .022); p.s = PS * (i % 2 ? 1 : .94); p.in = 1; p.k = i % 5; S.P.push(p); } return S;
    }
    const rot = (a, x, y) => { const c = Math.cos(a), s = Math.sin(a); return [c * x - s * y, s * x + c * y]; };
    function ground(S, x) { const T = S.T; for (let i = 0; i < T.gap.length; i++) { const g = T.gap[i]; if (x > g.a && x < g.b) { if (g.open) return g.y - 6; const f = (x - g.a) / (g.b - g.a); return g.y - S.sag[i] * Math.sin(f * Math.PI); } } return T.at(x); }
    function normal(S, x) { const g = ground(S, x); let a = ground(S, x - .12), b = ground(S, x + .12); if (Math.abs(a - g) > 2) a = g; if (Math.abs(b - g) > 2) b = g; const d = Math.max(-1.2, Math.min(1.2, (b - a) / .24)), l = Math.hypot(1, d); return [-d / l, 1 / l]; }
    // push body A out along (nx, ny) at the world point (x, y); B (optional) takes the reaction. mu: friction on the movement of this step
    function push(A, B, x, y, nx, ny, dep, mu) {
      const rx = x - A.x, ry = y - A.y, ca = rx * ny - ry * nx, wa = A.im + ca * ca * A.ii; let wb = 0, sx = 0, sy = 0, cb = 0; if (B) { sx = x - B.x; sy = y - B.y; cb = sx * ny - sy * nx; wb = B.im + cb * cb * B.ii; }
      const l = dep / (wa + wb); A.x += nx * l * A.im; A.y += ny * l * A.im; A.a += ca * l * A.ii; if (B) { B.x -= nx * l * B.im; B.y -= ny * l * B.im; B.a -= cb * l * B.ii; }
      const da = A.a - A.pa; let mx = A.x - A.px - ry * da, my = A.y - A.py + rx * da; if (B) { const db = B.a - B.pa; mx -= B.x - B.px - sy * db; my -= B.y - B.py + sx * db; }
      const tx = -ny, ty = nx, m = mx * tx + my * ty, ct = rx * ty - ry * tx, wt = A.im + ct * ct * A.ii, cu = B ? sx * ty - sy * tx : 0, wu = B ? B.im + cu * cu * B.ii : 0; let f = -m / (wt + wu); const lim = mu * l; f = Math.max(-lim, Math.min(lim, f));
      A.x += tx * f * A.im; A.y += ty * f * A.im; A.a += ct * f * A.ii; if (B) { B.x -= tx * f * B.im; B.y -= ty * f * B.im; B.a -= cu * f * B.ii; }
    }
    function corner(A, wx, wy, B, bx, by, hw, hh, mu) {              // corner (wx, wy) of A inside the box of B?
      const dx = wx - B.x, dy = wy - B.y, c = Math.cos(B.a), s = Math.sin(B.a), lx = c * dx + s * dy - bx, ly = -s * dx + c * dy - by, ox = hw - Math.abs(lx), oy = hh - Math.abs(ly); if (ox <= 0 || oy <= 0) return;
      let nx = 0, ny = 0, d; if (ox < oy) { nx = Math.sign(lx) || 1; d = ox; } else { ny = Math.sign(ly) || 1; d = oy; } push(A, B, wx, wy, c * nx - s * ny, s * nx + c * ny, Math.min(d, .05), mu);
    }
    const SQ = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    function sub(S) {
      const V = S.van, h = H, all = [V, ...S.P.filter(p => !p.out)];
      for (const b of all) { b.px = b.x; b.py = b.y; b.pa = b.a; b.vy += G * h; b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h; }
      const [ux, uy] = rot(V.a, 0, 1), fx = uy, fy = -ux;                                 // van up and forward
      S.wh.forEach((w, i) => {
        w.px = w.x; w.py = w.y; w.vy += G * h; w.x += w.vx * h; w.y += w.vy * h;
        const [ox, oy] = rot(V.a, AX[i], AY), ax = V.x + ox, ay = V.y + oy, wm = 1 / 1.1;
        let dx = w.x - ax, dy = w.y - ay; const lat = dx * fx + dy * fy, cl = ox * fy - oy * fx, wl = wm + V.im + cl * cl * V.ii, ll = -lat / wl;     // stay on the leg
        w.x += fx * ll * wm; w.y += fy * ll * wm; V.x -= fx * ll * V.im; V.y -= fy * ll * V.im; V.a -= cl * ll * V.ii;
        dx = w.x - ax; dy = w.y - ay; const len = -(dx * ux + dy * uy), rel = -(w.vx - V.vx + oy * V.w) * ux - (w.vy - V.vy - ox * V.w) * uy, cu = ox * uy - oy * ux; w.len = len;
        let F = 760 * (REST + .14 - len) - 52 * rel; if (len > REST + .16) F = -(len - REST - .16) * 9000; if (len < .16) F += (.16 - len) * 9000;                // spring, damper, end stops
        const J = Math.max(-900, Math.min(2600, F)) * h * h; w.x -= ux * J * wm; w.y -= uy * J * wm; V.x += ux * J * V.im; V.y += uy * J * V.im; V.a += cu * J * V.ii;
        // the edges of an open gap: roll around the corner, or bump into the far wall
        for (const e of S.T.gap) if (e.open && w.x > e.a && w.x < e.b) for (const [ex, side] of [[e.a, 1], [e.b, -1]]) { const ey = S.T.at(ex), qx = w.x - ex, qy = Math.max(0, w.y - ey), d = Math.hypot(qx, qy); if (d < WR && d > 1e-6) { const m = Math.min(.02, WR - d); w.x += qx / d * m; w.y += qy / d * m; if (side > 0 && qy > .2) w.on = 1; } }
        // wheel on the road
        w.on = Math.max(0, w.on - h * 12); const [nx, ny] = normal(S, w.x), gy = ground(S, w.x), dep = WR - (w.y - gy) * ny;
        const target = S.gas > 0 ? 34 : S.gas < 0 ? (V.vx > .6 ? 0 : -14) : null; if (target !== null) w.sp += Math.max(-1, Math.min(1, (target - w.sp) * .2)) * (S.gas < 0 && V.vx > .6 ? 130 : 78) * h; else w.sp *= 1 - .35 * h;
        if (dep > 0 && dep < 1.2) {
          w.x += nx * dep; w.y += ny * dep; if (!w.on && S.air > .5) S.ev.push({ t: 'land', x: w.x, y: gy, v: -w.vy }); w.on = 1;
          const tx = ny, ty = -nx, slip = (w.x - w.px) * tx + (w.y - w.py) * ty - w.sp * WR * h, f = Math.max(-1, Math.min(1, slip / (.0012 + dep * 1.1))), k = Math.max(-.00036, Math.min(.00036, slip * .3)) * Math.abs(f); w.x -= tx * k; w.y -= ty * k; w.sp += k / h / WR * .55; w.slip = slip / h;
        } w.rot -= w.sp * h;
      });
      for (const [cx, cy] of CORN) { const [ox, oy] = rot(V.a, cx, cy), x = V.x + ox, y = V.y + oy, g = ground(S, x); if (y < g && y > g - 1.5) { const [nx, ny] = normal(S, x); push(V, null, x, y, nx, ny, Math.min(.04, (g - y) * ny), .45); S.scrape = 1; } }
      const L = S.P; for (let i = 0; i < L.length; i++) {
        const A = L[i]; if (A.out) continue; const near = Math.hypot(A.x - V.x, A.y - V.y) < 3.2;
        for (const [qx, qy] of SQ) { const [ox, oy] = rot(A.a, qx * A.s, qy * A.s), x = A.x + ox, y = A.y + oy, g = ground(S, x); if (y < g && y > g - 1.5) { const [nx, ny] = normal(S, x); push(A, null, x, y, nx, ny, Math.min(.05, (g - y) * ny), .7); if (A.in) { A.in = 0; S.ev.push({ t: 'lose', x: A.x, y: A.y }); } } if (near) for (const [bx, by, hw, hh] of PARTS) corner(A, x, y, V, bx, by, hw, hh, .75); }
        if (near) for (const [bx, by, hw, hh] of PARTS) for (const [qx, qy] of SQ) { const [ox, oy] = rot(V.a, bx + qx * hw, by + qy * hh); corner(V, V.x + ox, V.y + oy, A, 0, 0, A.s, A.s, .5); }
        for (let j = 0; j < L.length; j++) { const B = L[j]; if (i === j || B.out || Math.abs(A.x - B.x) > .85 || Math.abs(A.y - B.y) > .85) continue; for (const [qx, qy] of SQ) { const [ox, oy] = rot(A.a, qx * A.s, qy * A.s); corner(A, A.x + ox, A.y + oy, B, 0, 0, B.s, B.s, .6); } }
      }
      for (const b of all) { b.vx = (b.x - b.px) / h; b.vy = (b.y - b.py) / h; b.w = (b.a - b.pa) / h; const v = Math.hypot(b.vx, b.vy); if (v > 26) { b.vx *= 26 / v; b.vy *= 26 / v; } b.w = Math.max(-14, Math.min(14, b.w)) * (1 - .3 * h); }
      for (const w of S.wh) { w.vx = (w.x - w.px) / h; w.vy = (w.y - w.py) / h; }
    }
    function step(S) {                                                  // 1/120 s
      if (S.dead || S.done) S.gas = S.done ? -1 : 0; const V = S.van, dt = H * SUB; S.scrape = 0; for (let i = 0; i < SUB; i++) sub(S); S.t += dt;
      const fly = !S.wh[0].on && !S.wh[1].on && !S.scrape; if (fly) { S.air += dt; V.w += S.gas * 5.2 * dt; S.spin += V.w * dt; } else if (S.air) { const f = Math.floor(Math.abs(S.spin) / 5.2); if (f && Math.cos(V.a) > .3) { S.flips += f; S.ev.push({ t: 'flip', n: f, x: V.x, y: V.y }); } else if (S.air > 1.1) S.ev.push({ t: 'air', s: S.air, x: V.x, y: V.y }); if (S.wh[0].on || S.wh[1].on || S.scrape) { S.air = 0; S.spin = 0; } }
      V.vx *= 1 - .03 * dt; if (V.x < 3) { V.x = 3; V.vx = Math.max(0, V.vx); } S.max = Math.max(S.max, V.x);
      S.T.gap.forEach((g, i) => { if (g.open) return; const on = V.x > g.a - 1 && V.x < g.b + 1, want = on ? .5 : 0; S.sag[i] += (want - S.sag[i]) * Math.min(1, dt * (on ? 3 : 5)); });
      for (const p of S.P) if (!p.out && (p.y < ground(S, p.x) - 1.4 || p.y < -30 || V.x - p.x > 30)) { p.out = 1; if (p.in) { p.in = 0; S.ev.push({ t: 'lose', x: p.x, y: p.y }); } }
      S.T.coins.forEach((c, i) => { if (!S.coin[i] && Math.abs(c.x - V.x) < 2 && Math.hypot(c.x - V.x, c.y - V.y) < 1.55) { S.coin[i] = 1; S.got++; S.ev.push({ t: 'coin', x: c.x, y: c.y }); } });
      if (S.done || S.dead) return; S.up = Math.cos(V.a) < .15 && !fly ? S.up + dt : 0; S.n = S.P.filter(p => p.in).length;
      if (S.T.d.endless && V.x > (S.cp || 0) + 250) { S.cp = Math.floor(V.x / 250) * 250; const p = S.P.find(p => !p.in); if (p) { const [ox, oy] = rot(V.a, -.7, 2.1); Object.assign(p, { x: V.x + ox, y: V.y + oy, a: V.a, vx: V.vx, vy: V.vy, w: 0, in: 1, out: 0 }); } S.ev.push({ t: 'post', x: V.x, y: V.y, p: !!p }); }
      const g = S.T.gap.find(g => g.open && V.x > g.a && V.x < g.b && V.y < g.y - 1.2);
      if (g) { S.dead = 1; S.ev.push({ t: 'splash', x: V.x, y: g.y - 1.3 }); } else if (S.up > 1.3) { S.dead = 2; S.ev.push({ t: 'crash', x: V.x, y: V.y }); } else if (S.n < 1) { S.dead = 3; S.ev.push({ t: 'empty' }); } else if (V.x > S.T.len) { S.done = 1; S.ev.push({ t: 'finish' }); }
    }
    // a careful driver, used to check that every level can be done
    const bot = (S, speed) => { const V = S.van, a = Math.atan2(Math.sin(V.a), Math.cos(V.a)); if (!S.wh[0].on && !S.wh[1].on) { const s = Math.atan2(ground(S, V.x + 3) - ground(S, V.x + 1), 2), e = a + V.w * .25 - s; return e > .12 ? -1 : e < -.12 ? 1 : 0; } const g = S.T.gap.find(g => g.open && g.a - V.x > -1 && g.a - V.x < 18), want = g ? Math.max(speed, 7.4) : speed; return a > .95 && V.vx > 1 ? 0 : V.vx < want ? 1 : V.vx > want + 1.6 ? -1 : 0; };
    return { terrain, create, step, ground, bot, WR, AX, AY, PS, PARTS, DX };
  })();
