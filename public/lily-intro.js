/*!
 * Spider Lily intro — red spider lilies grow, bloom, then dissolve into your page.
 *
 * Usage: put this as the FIRST thing inside <body> (not deferred, so the page never flashes):
 *   <script>window.LILY_INTRO = { hold: 1.6, once: false };</script>   (optional)
 *   <script src="lily-intro.js"></script>
 *
 * Hooks for your own CSS/JS:
 *   html.lily-intro-active  while the intro covers the page (scroll is locked until the dissolve starts)
 *   html.lily-reveal        added as the flowers start dissolving: animate your content in on this
 *   html.lily-done          after the intro is removed
 *   document 'lilyintro:done' event at the end
 *   window.LilyIntro.play() replays it, LilyIntro.skip() jumps to the dissolve
 *
 * Click, tap, Esc or the Skip button starts the dissolve early. Respects prefers-reduced-motion.
 */
(function () {
  'use strict';
  const html = document.documentElement;
  const opts = Object.assign({ hold: 1.6, once: false, maxParticles: 45000 }, window.LILY_INTRO || {});
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const mix = (a, b, k) => [0, 1, 2].map(i => Math.round(a[i] + (b[i] - a[i]) * k));
  const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const wrap = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };

  const NIGHT = [12, 7, 14];
  const PETALS = [[214, 20, 47], [228, 30, 56], [196, 14, 40], [238, 42, 64]];
  const OFFS = [-0.95, -0.6, -0.22, 0.22, 0.6, 0.95];

  // ---------- styles ----------
  const css = document.createElement('style');
  css.textContent = `
html.lily-intro-active:not(.lily-unlocked){overflow:hidden}
#lily-intro{position:fixed;inset:0;z-index:2147483000;background:#07060b;cursor:pointer;-webkit-tap-highlight-color:transparent}
#lily-intro.dissolving{background:transparent;pointer-events:none}
#lily-intro canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#lily-intro .lily-skip{position:absolute;right:max(18px,env(safe-area-inset-right));bottom:max(18px,env(safe-area-inset-bottom));
 font:500 11px/1 system-ui,-apple-system,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:rgba(255,232,224,.75);
 background:rgba(0,0,0,.28);border:1px solid rgba(255,232,224,.22);border-radius:999px;padding:10px 16px;cursor:pointer;
 opacity:0;animation:lilySkipIn .8s 1.2s forwards;transition:opacity .4s}
#lily-intro .lily-skip:hover{color:#fff;border-color:rgba(255,232,224,.5)}
#lily-intro.dissolving .lily-skip{opacity:0!important}
@keyframes lilySkipIn{to{opacity:1}}`;
  (document.head || html).appendChild(css);

  let S = null; // running state

  function play() {
    if (S) finish();
    html.classList.remove('lily-reveal', 'lily-done', 'lily-unlocked');
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    let seen = false;
    try { seen = opts.once && sessionStorage.getItem('lily-intro-seen') === '1'; } catch {}
    if (reduce || seen) { html.classList.add('lily-reveal', 'lily-done'); document.dispatchEvent(new Event('lilyintro:done')); return; }
    try { sessionStorage.setItem('lily-intro-seen', '1'); } catch {}

    const root = document.createElement('div');
    root.id = 'lily-intro';
    root.setAttribute('aria-hidden', 'true');
    const cv = document.createElement('canvas');
    const fx = document.createElement('canvas');
    const skip = document.createElement('button');
    skip.className = 'lily-skip'; skip.type = 'button'; skip.textContent = 'Skip intro';
    skip.setAttribute('aria-hidden', 'false');
    root.append(cv, fx, skip);
    (document.body || html).appendChild(root);
    html.classList.add('lily-intro-active');

    S = {
      root, cv, fx, ctx: cv.getContext('2d'), fctx: fx.getContext('2d'),
      off: document.createElement('canvas'),
      t0: performance.now(), last: 0, t: 0, running: true, dissolving: false, revealed: false,
      flowers: [], grass: [], stars: [], pollen: [],
    };
    S.octx = S.off.getContext('2d', { willReadFrequently: true });
    resize(true);
    S.onResize = () => resize(!S.dissolving);
    S.onKey = e => { if (e.key === 'Escape') skipNow(); };
    addEventListener('resize', S.onResize);
    addEventListener('keydown', S.onKey);
    root.addEventListener('click', skipNow);
    requestAnimationFrame(frame);
  }

  function skipNow() { if (S && !S.dissolving) startDissolve(S.t); }

  // ---------- layout ----------
  function resize(rebuild) {
    const s = S;
    s.W = innerWidth; s.H = innerHeight;
    s.DPR = Math.min(window.devicePixelRatio || 1, 2);
    s.U = Math.max(0.62, Math.min(s.W, s.H) / 800); // size unit
    for (const c of [s.cv, s.off]) { c.width = Math.round(s.W * s.DPR); c.height = Math.round(s.H * s.DPR); }
    s.fx.width = Math.round(s.W * s.DPR); s.fx.height = Math.round(s.H * s.DPR);
    if (rebuild) build();
  }

  function build() {
    const { W, H, U } = S;
    const tall = H > W * 1.2; // phones in portrait: more, varied lilies so the sky isn't empty
    const n = Math.max(5, Math.min(13, Math.round(W / (tall ? 58 : 115))));
    const flowers = [];
    for (let i = 0; i < n; i++) {
      const d = rand(0.55, 1), k = (1 - d) * 0.85;
      const base = PETALS[(Math.random() * PETALS.length) | 0];
      const f = {
        d, ph: rand(0, TAU),
        x: W * (i + 0.5) / n + rand(-0.3, 0.3) * W / n,
        gy: H + 6,
        h: H * (tall ? rand(0.36, 0.74) : rand(0.38, 0.6)) * (0.7 + 0.35 * d),
        lean: rand(-1, 1) * 24 * U,
        start: rand(0.25, 1.6), grow: rand(1.4, 1.9), bloom: rand(1.5, 2.0),
        petal: rgb(mix(base, NIGHT, k)),
        hi: rgb(mix([255, 150, 158], NIGHT, k), 0.4),
        stam: rgb(mix([255, 66, 86], NIGHT, k)),
        anth: rgb(mix([246, 196, 110], NIGHT, k)),
        stem: rgb(mix([52, 92, 38], NIGHT, k)),
        stemHi: rgb(mix([110, 160, 72], NIGHT, k), 0.5),
        florets: [],
      };
      const fc = 5 + ((Math.random() * 3) | 0);
      for (let j = 0; j < fc; j++) {
        const fl = { a: -Math.PI / 2 + (-1.95 + 3.9 * (j + 0.5) / fc) + rand(-0.12, 0.12), ph: rand(0, TAU), petals: [], stamens: [] };
        for (let p = 0; p < 6; p++) {
          const off = OFFS[p] + rand(-0.08, 0.08);
          fl.petals.push({ off, curl: rand(1.6, 2.3) * (off >= 0 ? 1 : -1), len: rand(0.85, 1.1), seed: rand(0, TAU) });
        }
        const sc = 6 + ((Math.random() * 2) | 0);
        for (let p = 0; p < sc; p++) fl.stamens.push({ off: rand(-0.3, 0.3), len: rand(0.88, 1.15), bend: rand(0.35, 0.8) });
        f.florets.push(fl);
      }
      flowers.push(f);
    }
    flowers.sort((a, b) => a.d - b.d);
    S.flowers = flowers;
    S.bloomEnd = Math.max(...flowers.map(f => f.start + f.grow * 0.92 + f.bloom));
    S.autoDissolve = S.bloomEnd + opts.hold;

    S.grass = Array.from({ length: Math.round(W / 4) }, () => ({
      x: rand(-10, W + 10), h: rand(8, 42) * U * rand(0.6, 1.2), lean: rand(-1, 1) * 12 * U, w: rand(1.2, 3) * U,
      c: rgb(mix([14, 26, 14], [24, 34, 18], Math.random())), ph: rand(0, TAU),
    }));
    S.stars = Array.from({ length: Math.round(W * H / 9000) }, () => ({ x: rand(0, W), y: rand(0, H * 0.6), r: rand(0.3, 1.2), ph: rand(0, TAU) }));
    S.pollen = Array.from({ length: 46 }, () => newPollen(true));
  }

  function newPollen(anywhere) {
    const { W, H, U } = S;
    return { x: rand(0, W), y: anywhere ? rand(H * 0.3, H) : H + 10, vx: rand(-6, 6) * U, vy: -rand(6, 22) * U, r: rand(0.6, 1.8) * U + 0.4, ph: rand(0, TAU) };
  }

  // ---------- drawing ----------
  function bez(p0, p1, p2, u) {
    const v = 1 - u;
    return { x: v * v * p0.x + 2 * v * u * p1.x + u * u * p2.x, y: v * v * p0.y + 2 * v * u * p1.y + u * u * p2.y };
  }

  function petal(c, x, y, ang, L, w, curl, seed, col, hi) {
    const N = 16, step = L / N;
    let px = x, py = y, th = ang;
    const Lx = [], Ly = [], Rx = [], Ry = [], Cx = [x], Cy = [y];
    for (let i = 0; i <= N; i++) {
      const s = i / N;
      if (i > 0) { th = ang + curl * Math.pow(s, 1.5); px += Math.cos(th) * step; py += Math.sin(th) * step; Cx.push(px); Cy.push(py); }
      const ww = w * Math.pow(Math.sin(Math.PI * Math.min(s * 1.08, 1)), 0.7) * (1 + 0.24 * Math.sin(s * 19 + seed));
      const nx = -Math.sin(th), ny = Math.cos(th);
      Lx.push(px + nx * ww); Ly.push(py + ny * ww); Rx.push(px - nx * ww); Ry.push(py - ny * ww);
    }
    c.beginPath(); c.moveTo(Lx[0], Ly[0]);
    for (let i = 1; i <= N; i++) c.lineTo(Lx[i], Ly[i]);
    for (let i = N; i >= 0; i--) c.lineTo(Rx[i], Ry[i]);
    c.closePath(); c.fillStyle = col; c.fill();
    c.beginPath(); c.moveTo(Cx[0], Cy[0]);
    for (let i = 1; i < Cx.length - 2; i++) c.lineTo(Cx[i], Cy[i]);
    c.strokeStyle = hi; c.lineWidth = w * 0.35; c.stroke();
  }

  function stamen(c, x, y, ang, L, bend, lw, col, anth, aA, r, baseA) {
    const N = 14, step = L / N, diff = wrap(-Math.PI / 2 - ang);
    let px = x, py = y, th = ang;
    c.beginPath(); c.moveTo(x, y);
    for (let i = 1; i <= N; i++) {
      th = ang + diff * bend * Math.pow(i / N, 1.3);
      px += Math.cos(th) * step; py += Math.sin(th) * step; c.lineTo(px, py);
    }
    c.strokeStyle = col; c.lineWidth = lw; c.stroke();
    if (aA > 0) {
      c.globalAlpha = baseA * aA;
      c.beginPath(); c.ellipse(px, py, r * 1.7, r * 0.75, th + Math.PI / 2, 0, TAU); c.fillStyle = anth; c.fill();
      c.globalAlpha = baseA;
    }
  }

  // flowers + grass: this is the layer that later turns into particles
  function drawScene(c, t, forSample) {
    const { U } = S;
    for (const f of S.flowers) {
      const g = clamp((t - f.start) / f.grow);
      if (g <= 0) continue;
      const ge = easeInOut(g);
      const b = clamp((t - f.start - f.grow * 0.92) / f.bloom);
      const be = easeOut(b);
      const sway = Math.sin(t * 0.6 + f.ph) * 6 * U * f.d * ge + Math.sin(t * 1.3 + f.ph * 2) * 1.5 * U * f.d;
      const p0 = { x: f.x, y: f.gy };
      const p2 = { x: f.x + f.lean + sway, y: f.gy - f.h };
      const p1 = { x: f.x + f.lean * 0.2 + sway * 0.35, y: f.gy - f.h * 0.55 };

      // stem
      c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(p0.x, p0.y);
      for (let i = 1; i <= 26; i++) { const q = bez(p0, p1, p2, ge * i / 26); c.lineTo(q.x, q.y); }
      c.strokeStyle = f.stem; c.lineWidth = 2.4 * U * f.d; c.stroke();
      c.beginPath(); c.moveTo(p0.x - 0.6 * U, p0.y);
      for (let i = 1; i <= 26; i++) { const q = bez(p0, p1, p2, ge * i / 26); c.lineTo(q.x - 0.6 * U * f.d, q.y); }
      c.strokeStyle = f.stemHi; c.lineWidth = 0.7 * U * f.d; c.stroke();

      if (g < 0.8) continue;
      const head = bez(p0, p1, p2, ge);
      const A = clamp((g - 0.8) / 0.2);
      c.globalAlpha = A;

      if (!forSample && be > 0) {
        const R = 95 * U * f.d;
        const gl = c.createRadialGradient(head.x, head.y, 0, head.x, head.y, R);
        gl.addColorStop(0, `rgba(255,40,60,${0.16 * be * f.d})`); gl.addColorStop(1, 'rgba(255,40,60,0)');
        c.fillStyle = gl; c.fillRect(head.x - R, head.y - R, R * 2, R * 2);
      }

      const Lp = 42 * U * f.d, Ls = 74 * U * f.d, Wp = 3.4 * U * f.d, ped = 8 * U * f.d;
      const se = easeOut(clamp((b - 0.15) / 0.85));
      const aA = clamp((se - 0.6) / 0.4);
      const bases = [];
      // pedicels + petals
      for (const fl of f.florets) {
        const a = -Math.PI / 2 + (fl.a + Math.PI / 2) * (0.22 + 0.78 * be) + Math.sin(t * 1.1 + fl.ph) * 0.05;
        const pl = ped * (0.35 + 0.65 * be);
        const bx = head.x + Math.cos(a) * pl, by = head.y + Math.sin(a) * pl;
        c.beginPath(); c.moveTo(head.x, head.y); c.lineTo(bx, by);
        c.strokeStyle = f.stem; c.lineWidth = 1.1 * U * f.d; c.stroke();
        bases.push([bx, by, a, fl]);
        for (const p of fl.petals) {
          petal(c, bx, by, a + p.off * (0.15 + 0.85 * be), Lp * p.len * (0.35 + 0.65 * be), Wp * (0.6 + 0.4 * be),
            p.curl * Math.pow(be, 1.2), p.seed + t * 0.3, f.petal, f.hi);
        }
      }
      // stamens on top
      if (se > 0) for (const [bx, by, a, fl] of bases) {
        for (const s of fl.stamens) {
          stamen(c, bx, by, a + s.off * (0.4 + 0.6 * se), Ls * s.len * se, s.bend * se, 0.85 * U * f.d, f.stam, f.anth, aA, 1.2 * U * f.d, A);
        }
      }
      c.globalAlpha = 1;
    }

    // grass in front of the stems
    const gr = easeOut(clamp(t / 1.4));
    for (const b of S.grass) {
      const h = b.h * gr, sw = Math.sin(t * 0.9 + b.ph) * 2 * S.U;
      c.beginPath(); c.moveTo(b.x - b.w, S.H + 2);
      c.quadraticCurveTo(b.x + b.lean * 0.3, S.H - h * 0.6, b.x + b.lean + sw, S.H - h);
      c.quadraticCurveTo(b.x + b.lean * 0.3 + b.w * 0.4, S.H - h * 0.5, b.x + b.w, S.H + 2);
      c.fillStyle = b.c; c.fill();
    }
  }

  function drawBackground(c, t, bgA) {
    const { W, H, U } = S;
    const fade = clamp(t / 1.2);
    c.globalAlpha = bgA;
    const sky = c.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#05040a'); sky.addColorStop(0.55, '#0c0710'); sky.addColorStop(1, '#1b070b');
    c.fillStyle = sky; c.fillRect(0, 0, W, H);

    const mx = W * 0.8, my = H * 0.17, mr = 16 * U + 6;
    const halo = c.createRadialGradient(mx, my, 0, mx, my, H * 0.55);
    halo.addColorStop(0, `rgba(255,226,214,${0.12 * fade})`); halo.addColorStop(1, 'rgba(255,226,214,0)');
    c.fillStyle = halo; c.fillRect(0, 0, W, H);
    c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.fillStyle = `rgba(255,242,234,${0.9 * fade})`; c.fill();

    for (const s of S.stars) {
      c.globalAlpha = bgA * fade * (0.35 + 0.45 * Math.sin(t * 1.7 + s.ph) ** 2);
      c.fillStyle = '#fff'; c.fillRect(s.x, s.y, s.r, s.r);
    }
    c.globalAlpha = bgA;
    const mist = c.createLinearGradient(0, H * 0.55, 0, H);
    mist.addColorStop(0, 'rgba(150,18,34,0)'); mist.addColorStop(1, `rgba(150,18,34,${0.24 * fade})`);
    c.fillStyle = mist; c.fillRect(0, H * 0.55, W, H * 0.45);
    c.globalAlpha = 1;
  }

  function drawPollen(c, t, dt, a) {
    const show = clamp((t - 2.6) / 1.5) * a;
    if (show <= 0) return;
    for (let i = 0; i < S.pollen.length; i++) {
      const p = S.pollen[i];
      p.x += (p.vx + Math.sin(t * 0.8 + p.ph) * 8 * S.U) * dt; p.y += p.vy * dt;
      if (p.y < -10) S.pollen[i] = newPollen(false);
      c.globalAlpha = show * (0.3 + 0.6 * Math.sin(t * 2.2 + p.ph) ** 2);
      c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fillStyle = '#ffd59a'; c.fill();
    }
    c.globalAlpha = 1;
  }

  // ---------- dissolve ----------
  function startDissolve(t) {
    if (S.dissolving) return;
    const s = S;
    s.dissolving = true; s.dT = t;
    s.root.classList.add('dissolving');
    // Bring the scrollbar back now, while the page is still hidden, so nothing shifts when the intro ends.
    // The overlay keeps its full width so the flowers don't squeeze when the scrollbar appears.
    s.root.style.right = 'auto';
    s.root.style.width = s.W + 'px';
    html.classList.add('lily-unlocked');
    const { off, octx, DPR } = s;
    octx.setTransform(1, 0, 0, 1, 0, 0); octx.clearRect(0, 0, off.width, off.height);
    octx.setTransform(DPR, 0, 0, DPR, 0, 0);
    drawScene(octx, t, true);
    const ow = off.width, oh = off.height, d = octx.getImageData(0, 0, ow, oh).data;

    const st0 = Math.max(1, Math.round(DPR));
    let n = 0;
    for (let y = 0; y < oh; y += st0) for (let x = 0; x < ow; x += st0) if (d[(y * ow + x) * 4 + 3] > 60) n++;
    const st = n > opts.maxParticles ? Math.ceil(st0 * Math.sqrt(n / opts.maxParticles)) : st0;

    const X = [], Y = [], R = [], G = [], B = [];
    for (let y = 0; y < oh; y += st) for (let x = 0; x < ow; x += st) {
      const i = (y * ow + x) * 4;
      if (d[i + 3] > 60) { X.push(x / DPR); Y.push(y / DPR); R.push(d[i]); G.push(d[i + 1]); B.push(d[i + 2]); }
    }
    n = X.length;
    const P = s.P = {
      n, size: st,
      x: Float32Array.from(X), y: Float32Array.from(Y),
      vx: new Float32Array(n), vy: new Float32Array(n), delay: new Float32Array(n), life: new Float32Array(n),
      r: Uint8Array.from(R), g: Uint8Array.from(G), b: Uint8Array.from(B), ember: new Uint8Array(n),
    };
    let maxEnd = 0;
    for (let i = 0; i < n; i++) {
      // sweeps left to right and slightly bottom-up, with scatter
      P.delay[i] = (P.x[i] / s.W) * 1.05 + (P.y[i] / s.H) * 0.25 + Math.random() * 0.45;
      P.life[i] = rand(1.1, 2.3);
      P.vx[i] = rand(15, 70) * s.U; P.vy[i] = -rand(10, 60) * s.U;
      P.ember[i] = Math.random() < 0.18 ? 1 : 0;
      maxEnd = Math.max(maxEnd, P.delay[i] + P.life[i]);
    }
    P.end = maxEnd;
    s.img = s.fctx.createImageData(s.fx.width, s.fx.height);
    // crisp copy of the flowers that wipes away along the same front the dust leaves from
    s.mask = document.createElement('canvas'); s.mask.width = ow; s.mask.height = oh;
    s.mctx = s.mask.getContext('2d');
    s.buf = new Uint32Array(s.img.data.buffer);
  }

  function drawParticles(te, dt) {
    const s = S, P = s.P, W = s.fx.width, H = s.fx.height, D = s.DPR, buf = s.buf, sz = P.size, U = s.U;
    buf.fill(0);
    for (let i = 0; i < P.n; i++) {
      const age = te - P.delay[i];
      let a = 1, k = 0;
      if (age <= 0) continue; // still shown by the crisp snapshot
      {
        if (age > P.life[i]) continue;
        const x = P.x[i], y = P.y[i];
        P.vx[i] += (140 * U + Math.sin(y * 0.018 + te * 3 + i) * 90 * U) * dt;
        P.vy[i] += (-50 * U + Math.cos(x * 0.016 + te * 2.3) * 70 * U) * dt;
        P.x[i] += P.vx[i] * dt; P.y[i] += P.vy[i] * dt;
        k = age / P.life[i];
        a = Math.pow(1 - k, 1.4) * Math.min(1, age / 0.25);
      }
      const ix = (P.x[i] * D) | 0, iy = (P.y[i] * D) | 0;
      if (ix < 0 || iy < 0 || ix >= W - sz || iy >= H - sz) continue;
      const m = P.ember[i] ? Math.min(1, k * 2.2) : k * 0.5; // drift toward glowing ember colours
      const r = P.r[i] + (255 - P.r[i]) * m, g = P.g[i] + (176 - P.g[i]) * m, b = P.b[i] + (96 - P.b[i]) * m;
      const px = ((a * 255) << 24) | (b << 16) | (g << 8) | r;
      for (let yy = 0; yy < sz; yy++) { const row = (iy + yy) * W + ix; for (let xx = 0; xx < sz; xx++) buf[row + xx] = px; }
    }
    s.fctx.putImageData(s.img, 0, 0);
  }

  // ---------- loop ----------
  function frame(now) {
    const s = S;
    if (!s || !s.running) return;
    const t = (now - s.t0) / 1000;
    const dt = Math.min(0.05, s.last ? (now - s.last) / 1000 : 0.016);
    s.last = now; s.t = t;
    if (!s.dissolving && t > s.autoDissolve) startDissolve(t);

    const te = s.dissolving ? t - s.dT : 0;
    const bgA = s.dissolving ? 1 - easeInOut(clamp((te - 0.25) / 1.7)) : 1;
    if (s.dissolving && te > 0.35 && !s.revealed) { s.revealed = true; html.classList.add('lily-reveal'); }

    const c = s.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, s.cv.width, s.cv.height);
    c.setTransform(s.DPR, 0, 0, s.DPR, 0, 0);
    if (bgA > 0) drawBackground(c, t, bgA);
    if (!s.dissolving) drawScene(c, t, false);
    drawPollen(c, t, dt, bgA);

    if (s.dissolving) {
      const x1 = te * s.fx.width / 1.05, x0 = (te - 0.45) * s.fx.width / 1.05;
      if (x0 < s.fx.width) {
        const m = s.mctx, w = s.mask.width, h = s.mask.height;
        m.globalCompositeOperation = 'copy'; m.drawImage(s.off, 0, 0);
        m.globalCompositeOperation = 'destination-in';
        const gr = m.createLinearGradient(x0, 0, x1, 0);
        gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, '#000');
        m.fillStyle = gr; m.fillRect(0, 0, w, h);
        c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(s.mask, 0, 0);
      }
      drawParticles(te, dt);
      if (te > s.P.end && bgA <= 0) { finish(); return; }
    }
    requestAnimationFrame(frame);
  }

  function finish() {
    const s = S;
    if (!s) return;
    s.running = false;
    removeEventListener('resize', s.onResize);
    removeEventListener('keydown', s.onKey);
    s.root.remove();
    S = null;
    html.classList.remove('lily-intro-active', 'lily-unlocked');
    html.classList.add('lily-reveal', 'lily-done');
    document.dispatchEvent(new Event('lilyintro:done'));
  }

  window.LilyIntro = { play, skip: skipNow };
  play();
})();
