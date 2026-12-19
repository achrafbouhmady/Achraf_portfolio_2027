const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// split letters (for the rise-in titles and the rolling links)
function split(el, cls) {
  let i = 0;
  const walk = node => [...node.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const frag = document.createDocumentFragment();
      for (const ch of n.textContent) {
        if (ch === ' ') { frag.append(' '); continue; }
        const s = document.createElement('span');
        s.className = 'c'; s.textContent = ch; s.dataset.c = ch; s.style.setProperty('--i', i++);
        frag.append(s);
      }
      n.replaceWith(frag);
    } else if (n.nodeType === 1) walk(n);
  });
  el.setAttribute('aria-label', el.textContent.trim()); walk(el);
}
$$('[data-split]').forEach(el => split(el));
$$('.roll').forEach(el => split(el));

// intro: handwritten name, then it flies into the header logo
(async () => {
  const intro = $('#intro'), showName = () => { $('.name').classList.add('in'); setTimeout(() => $('.me').classList.add('signed'), 500); };
  if (!intro || document.documentElement.classList.contains('no-intro')) { intro && intro.remove(); showName(); return; }
  document.documentElement.style.overflow = 'hidden';
  try { await Promise.race([document.fonts.load('600 150px Caveat'), new Promise(r => setTimeout(r, 600))]); } catch (e) {}
  intro.classList.add('go');
  const wait = ms => new Promise(r => setTimeout(r, ms));
  await wait(820);
  const svg = intro.querySelector('svg'), a = svg.getBoundingClientRect(), b = $('.mark').getBoundingClientRect();
  svg.style.setProperty('--dx', (b.left + b.width / 2 - (a.left + a.width / 2)) + 'px');
  svg.style.setProperty('--dy', (b.top + b.height / 2 - (a.top + a.height / 2)) + 'px');
  svg.style.setProperty('--s', Math.min(.35, (b.width * 1.15) / a.width));
  intro.classList.add('up');
  document.documentElement.style.overflow = '';
  showName();
  await wait(380); intro.classList.add('out');
  await wait(320); intro.remove();
})();

// reveal on scroll
$$('.block .head ~ *, .papers li, .work li, .tl li, .contact p, .contact .mail').forEach(e => e.classList.add('rv'));
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15 });
$$('.rv, .split:not(.name)').forEach(e => io.observe(e));

// active menu link
const links = $$('#menu a');
const io2 = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
}), { rootMargin: '-45% 0px -50% 0px' });
$$('main section[id]').forEach(s => io2.observe(s));

// mobile menu + theme
const bar = $('#top-bar');
$('#burger').onclick = () => { bar.classList.toggle('open'); $('#burger').textContent = bar.classList.contains('open') ? 'close' : 'menu'; };
links.forEach(a => a.addEventListener('click', () => { bar.classList.remove('open'); $('#burger').textContent = 'menu'; }));
$('#theme').onclick = () => {
  const d = document.documentElement.classList.toggle('dark');
  try { localStorage.theme = d ? 'dark' : 'light'; } catch (e) {}
};

// hero background: a few trajectories of a controlled system that stay inside a (wobbly) viability set.
// Drawn like pencil lines, slowly, so it reads as a sketch and not as a screensaver.
(() => {
  const c = $('#field'), ctx = c.getContext('2d');
  let W, H, cx, cy, R, P = [];
  const N = innerWidth < 700 ? 26 : 48;
  const col = () => getComputedStyle(document.documentElement).getPropertyValue('--navy').trim();
  function size() {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = c.clientWidth; H = c.clientHeight; c.width = W * d; c.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    cx = W > 900 ? W * .78 : W * .7; cy = H * .55; R = Math.min(W, H) * .36;
    P = Array.from({ length: N }, (_, k) => seed({}, k));
  }
  const kernel = a => R * (1 + .14 * Math.sin(3 * a + .6) + .07 * Math.cos(5 * a));
  function seed(p, k) {
    const a = Math.random() * 6.283, r = R * (.25 + Math.random() * 1.1);
    p.x = cx + r * Math.cos(a); p.y = cy + r * Math.sin(a); p.t = 0; p.max = 500 + Math.random() * 500; p.k = k; return p;
  }
  function drawKernel() {
    ctx.save(); ctx.setLineDash([3, 6]); ctx.strokeStyle = '#29a587'; ctx.globalAlpha = .05; ctx.lineWidth = 1.2; ctx.beginPath();
    for (let i = 0; i <= 160; i++) { const a = i / 160 * 6.283, r = kernel(a); ctx[i ? 'lineTo' : 'moveTo'](cx + r * Math.cos(a), cy + r * Math.sin(a)); }
    ctx.stroke(); ctx.restore();
  }
  function step() {
    ctx.strokeStyle = col(); ctx.lineWidth = .7;
    for (const p of P) {
      const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy) + 1e-6, a = Math.atan2(dy, dx), b = kernel(a);
      // spiral dynamics + feedback that pushes back inside when near the boundary
      const u = d > .82 * b ? -1.1 * (d - .82 * b) / (.18 * b) : .12;
      const vx = (-dy / d) * .9 + u * dx / d * .5, vy = (dx / d) * .9 + u * dy / d * .5;
      ctx.globalAlpha = .3 * Math.sin(Math.PI * p.t / p.max);
      ctx.beginPath(); ctx.moveTo(p.x, p.y); p.x += vx; p.y += vy; ctx.lineTo(p.x, p.y); ctx.stroke();
      if (++p.t > p.max) seed(p, p.k);
    }
  }
  let run = true, n = 0;
  function fade() { ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = 'rgba(0,0,0,.012)'; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  function frame() { if (run) { if (++n % 2 === 0) fade(); step(); drawKernel(); } requestAnimationFrame(frame); }
  size(); for (let i = 0; i < 30; i++) drawKernel(); addEventListener('resize', () => { size(); drawKernel(); });
  $('#theme').addEventListener('click', () => { ctx.clearRect(0, 0, W, H); drawKernel(); });
  new IntersectionObserver(e => run = e[0].isIntersecting).observe(c);
  if (reduce) { for (let i = 0; i < 600; i++) step(); } else frame();
})();

// About background: Monte Carlo price paths (geometric Brownian motion) steered by a
// simple feedback control so they stay inside a viability tube [lower(t), upper(t)].
// Paths that would leave the tube without control are drawn faint teal; controlled
// paths in green. A dashed line shows the "optimal" mean path, like a HJB value curve.
(() => {
  const c = $('#market'); if (!c) return;
  const ctx = c.getContext('2d');
  let W, H, B, O, paths = [], t = 0, run = false;
  const N = innerWidth < 700 ? 8 : 13, STEPS = 320;
  const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283 * v); };
  const mid = x => O + B * (.62 - .22 * x + .05 * Math.sin(5 * x));   // target path (y grows upward)
  const half = x => B * (.09 + .07 * x);                          // tube half-width widens with time
  function size() {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = c.clientWidth; H = c.clientHeight; c.width = W * d; c.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    B = Math.min(H, Math.max(W * .75, 520)); O = (H - B) * .55;
  }
  function reset() {
    t = 0; ctx.clearRect(0, 0, W, H);
    paths = Array.from({ length: N }, (_, i) => ({ y: mid(0) + (Math.random() - .5) * half(0), free: i % 3 === 0, alive: true }));
    // tube boundaries and the mean path, drawn once per cycle
    ctx.save(); ctx.lineWidth = 1; ctx.strokeStyle = css('--green'); ctx.globalAlpha = .22; ctx.setLineDash([2, 6]);
    for (const s of [-1, 1]) { ctx.beginPath(); for (let k = 0; k <= 120; k++) { const x = k / 120; ctx[k ? 'lineTo' : 'moveTo'](x * W, mid(x) + s * half(x)); } ctx.stroke(); }
    ctx.setLineDash([8, 6]); ctx.globalAlpha = .3; ctx.strokeStyle = css('--navy'); ctx.beginPath();
    for (let k = 0; k <= 120; k++) { const x = k / 120; ctx[k ? 'lineTo' : 'moveTo'](x * W, mid(x)); } ctx.stroke(); ctx.restore();
  }
  function step() {
    const x0 = t / STEPS, x1 = (t + 1) / STEPS, sig = B * .0065;
    for (const p of paths) {
      if (!p.alive) continue;
      const m = mid(x1), h = half(x1);
      // drift towards the target + noise; controlled paths add a feedback u = -k (y - m) near the boundary
      let dy = (mid(x1) - mid(x0)) + sig * gauss();
      if (!p.free) { const e = (p.y - m) / h; dy += -0.12 * (p.y - m) * Math.max(0, Math.abs(e) - .35) / .65; }
      const y1 = p.y + dy;
      ctx.beginPath(); ctx.moveTo(x0 * W, p.y); ctx.lineTo(x1 * W, y1);
      ctx.strokeStyle = p.free ? '#5fb3b3' : css('--green'); ctx.globalAlpha = p.free ? .28 : .42; ctx.lineWidth = p.free ? .8 : 1.2; ctx.stroke();
      p.y = y1;
      if (p.free && Math.abs(p.y - m) > h * 1.05) { p.alive = false; ctx.globalAlpha = .5; ctx.beginPath(); ctx.arc(x1 * W, p.y, 2.2, 0, 6.283); ctx.fillStyle = '#5fb3b3'; ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    if (++t >= STEPS) { setTimeout(() => { if (run) fadeOut(); }, 2200); return false; }
    return true;
  }
  let fading = 0;
  function fadeOut() { fading = 40; }
  function frame() {
    if (run) {
      if (fading > 0) { ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.fillRect(0, 0, W, H); ctx.restore(); if (--fading === 0) reset(); }
      else { if (t < STEPS) step(); if (t < STEPS) step(); }
    }
    requestAnimationFrame(frame);
  }
  const redo = () => { reset(); if (reduce) while (t < STEPS) step(); };
  size(); reset();
  let lastW = innerWidth;
  addEventListener('resize', () => { if (innerWidth === lastW) return; lastW = innerWidth; size(); redo(); });
  $('#theme').addEventListener('click', redo);
  new IntersectionObserver(e => run = e[0].isIntersecting).observe(c);
  if (reduce) { while (t < STEPS) step(); } else requestAnimationFrame(frame);
})();

// ---- Section backgrounds: one small sketch per section, each tied to a research theme ----
(() => {
  const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const TEAL = '#5fb3b3';
  const scenes = {

    // Resume: level sets of a time-dependent value function V(t,x,y), like slices of an HJB solution
    levels(ctx, W, H) {
      const G = W < 700 ? 34 : 60, rows = Math.ceil(G * H / W), cw = W / G, ch = H / rows;
      const V = (x, y, t) => {
        const a = x / W * 6, b = y / H * 6 * H / W;
        return Math.sin(a + .35 * t) * Math.cos(b - .25 * t) + .6 * Math.sin(.7 * a - .9 * b + .2 * t) + .25 * Math.cos(1.8 * b + .15 * t);
      };
      const levels = [-1.2, -.7, -.2, .3, .8, 1.3];
      return t => {
        ctx.clearRect(0, 0, W, H);
        const f = [];
        for (let j = 0; j <= rows; j++) { f[j] = []; for (let i = 0; i <= G; i++) f[j][i] = V(i * cw, j * ch, t); }
        levels.forEach((L, k) => {
          ctx.beginPath();
          for (let j = 0; j < rows; j++) for (let i = 0; i < G; i++) {
            const v = [f[j][i], f[j][i + 1], f[j + 1][i + 1], f[j + 1][i]], x = i * cw, y = j * ch;
            const pts = [], E = [[0, 1, x, y, x + cw, y], [1, 2, x + cw, y, x + cw, y + ch], [2, 3, x + cw, y + ch, x, y + ch], [3, 0, x, y + ch, x, y]];
            for (const [a, b, x1, y1, x2, y2] of E) if ((v[a] - L) * (v[b] - L) < 0) { const r = (L - v[a]) / (v[b] - v[a]); pts.push([x1 + r * (x2 - x1), y1 + r * (y2 - y1)]); }
            if (pts.length >= 2) { ctx.moveTo(pts[0][0], pts[0][1]); ctx.lineTo(pts[1][0], pts[1][1]); }
            if (pts.length === 4) { ctx.moveTo(pts[2][0], pts[2][1]); ctx.lineTo(pts[3][0], pts[3][1]); }
          }
          ctx.strokeStyle = k === 3 ? css('--green') : css('--navy'); ctx.globalAlpha = k === 3 ? .35 : .09; ctx.lineWidth = k === 3 ? 1.4 : 1; ctx.stroke();
        });
        ctx.globalAlpha = 1;
      };
    },

    // Publications: controlled SIR epidemic. S, I, R drawn over time; a vaccination control u(t) switches on when I is high.
    sir(ctx, W, H) {
      const mob = W < 700, h = mob ? 90 : 130, top = H - h - (mob ? 50 : 55), left = W * (mob ? .14 : .52), w = W * (mob ? .78 : .36);
      let S, I, R, k, hist, u;
      const reset = () => { S = .99; I = .01; R = 0; k = 0; hist = []; ctx.clearRect(0, 0, W, H); };
      reset();
      const beta = .3, gamma = .08, N = 520, dt = .22;
      const X = i => left + i / N * w, Y = v => top + (1 - v) * h;
      return () => {
        if (k >= N) { if (k++ > N + 160) reset(); return; }
        u = I > .06 ? .05 : 0;                     // bang-bang style control, as in budget-constrained epidemic control
        const dS = -beta * S * I - u * S, dI = beta * S * I - gamma * I, dR = gamma * I + u * S;
        const p = [S, I, R]; S += dt * dS; I += dt * dI; R += dt * dR; const q = [S, I, R];
        const cols = [css('--navy'), css('--green'), TEAL];
        q.forEach((v, n) => { ctx.beginPath(); ctx.moveTo(X(k), Y(p[n])); ctx.lineTo(X(k + 1), Y(v)); ctx.strokeStyle = cols[n]; ctx.globalAlpha = n === 1 ? .55 : .3; ctx.lineWidth = n === 1 ? 1.8 : 1.2; ctx.stroke(); });
        if (u) { ctx.globalAlpha = .12; ctx.fillStyle = css('--green'); ctx.fillRect(X(k), top + h + 10, w / N + .5, 6); }
        if (k === 0) { ctx.globalAlpha = .25; ctx.strokeStyle = css('--navy'); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(left, top - 6); ctx.lineTo(left, top + h); ctx.lineTo(left + w, top + h); ctx.stroke();
          ctx.globalAlpha = .45; ctx.font = '600 18px Caveat, cursive'; ctx.fillStyle = css('--navy'); ctx.fillText('S', left + 8, top + 14); ctx.fillStyle = css('--green'); ctx.fillText('I', left + 28, top + 14); ctx.fillStyle = TEAL; ctx.fillText('R', left + 44, top + 14);
          ctx.fillStyle = css('--green'); ctx.fillText('u(t)', left - 30, top + h + 17); }
        ctx.globalAlpha = 1; k++;
      };
    },

    // Work: a mean field game, many small agents chase a moving target while avoiding crowds
    mfg(ctx, W, H) {
      const n = W < 700 ? 60 : 130, A = Array.from({ length: n }, (_, i) => ({ x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0, g: i % 2 }));
      const cell = 60, grid = new Map();
      return t => {
        ctx.clearRect(0, 0, W, H);
        const T = [[W * (.5 + .4 * Math.cos(t * .35)), H * (.5 + .35 * Math.sin(t * .47))], [W * (.5 + .4 * Math.cos(t * .29 + 2.4)), H * (.5 + .35 * Math.sin(t * .41 + 1.3))]];
        grid.clear();
        for (const a of A) { const key = (a.x / cell | 0) + ',' + (a.y / cell | 0); (grid.get(key) || grid.set(key, []).get(key)).push(a); }
        for (const a of A) {
          const [tx, ty] = T[a.g], dd = Math.hypot(tx - a.x, ty - a.y) + 1;
          let fx = (tx - a.x) / dd * .09 + (Math.random() - .5) * .06, fy = (ty - a.y) / dd * .09 + (Math.random() - .5) * .06;
          const gx = a.x / cell | 0, gy = a.y / cell | 0;
          for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of grid.get((gx + i) + ',' + (gy + j)) || []) {
            if (b === a) continue; const dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy + 1;
            if (d2 < 1600) { fx += dx / d2 * .9; fy += dy / d2 * .9; }
          }
          a.vx = (a.vx + fx) * .9; a.vy = (a.vy + fy) * .9; a.x += a.vx; a.y += a.vy;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(a.x - a.vx * 4, a.y - a.vy * 4);
          ctx.strokeStyle = css('--navy'); ctx.globalAlpha = .2; ctx.lineWidth = 1.1; ctx.stroke();
          ctx.beginPath(); ctx.arc(a.x, a.y, 1.8, 0, 6.283); ctx.fillStyle = a.g ? TEAL : css('--green'); ctx.globalAlpha = .45; ctx.fill();
        }
        T.forEach(([tx, ty], k) => { ctx.globalAlpha = .4; ctx.strokeStyle = k ? TEAL : css('--green'); ctx.lineWidth = 1.2; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.arc(tx, ty, 16, 0, 6.283); ctx.stroke(); });
        ctx.setLineDash([]); ctx.globalAlpha = 1;
      };
    },

    // Quant finance: a price path drawn live, its background shaded by the hidden regime driving it (calm / turbulent / crisis)
    regimes(ctx, W, H) {
      const P = [[.985, .012, .003], [.03, .955, .015], [.03, .06, .91]], MU = [-.25, .05, .9], SD = [1.1, 2.6, 5.2];
      const COL = ['#29a587', '#f3c969', '#d9624b'], dx = W < 700 ? 2.2 : 1.6;
      let x, y, z, fade;
      const reset = () => { x = 0; y = H * (.45 + Math.random() * .2); z = 0; fade = 0; ctx.clearRect(0, 0, W, H); };
      reset();
      return () => {
        if (fade > 50) { fade = reduce ? fade : fade - 1; return; }
        if (fade) { ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.fillRect(0, 0, W, H); ctx.restore(); if (--fade === 0) reset(); return; }
        for (let k = 0; k < 2 && x < W; k++) {
          let r = Math.random(), j = 0; while (j < 2 && (r -= P[z][j]) > 0) j++; z = j;
          let g = 0; for (let i = 0; i < 6; i++) g += Math.random(); g -= 3;
          let y1 = y + MU[z] + SD[z] * g * .8; if (y1 < H * .12 || y1 > H * .9) y1 = y - (y1 - y);
          ctx.globalAlpha = z ? .055 : .025; ctx.fillStyle = COL[z]; ctx.fillRect(x, 0, dx + .5, H);
          ctx.globalAlpha = .45; ctx.strokeStyle = css('--navy'); ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y1); ctx.stroke();
          x += dx; y = y1;
        }
        ctx.globalAlpha = 1;
        if (x >= W && !fade) fade = 230;
      };
    },

    // Contact: phase portrait of a stable focus, trajectories spiral into the equilibrium (the email)
    focus(ctx, W, H) {
      const cx = W / 2, cy = H * .52, n = W < 700 ? 40 : 80, P = [];
      const seed = p => { const a = Math.random() * 6.283, r = Math.max(W, H) * (.35 + Math.random() * .4); p.x = cx + r * Math.cos(a); p.y = cy + r * Math.sin(a); p.life = 0; return p; };
      for (let i = 0; i < n; i++) { const p = seed({}); p.life = Math.random() * 400; P.push(p); }
      return () => {
        ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = 'rgba(0,0,0,.03)'; ctx.fillRect(0, 0, W, H); ctx.restore();
        for (const p of P) {
          const dx = p.x - cx, dy = (p.y - cy) * 1.6;
          const vx = -.012 * dx - .03 * dy, vy = (.03 * dx - .012 * dy) / 1.6;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); p.x += vx; p.y += vy; ctx.lineTo(p.x, p.y);
          ctx.strokeStyle = '#29a587'; ctx.globalAlpha = .35; ctx.lineWidth = 1; ctx.stroke();
          if (++p.life > 420 || Math.hypot(dx, dy) < 4) seed(p);
        }
        ctx.globalAlpha = 1;
      };
    },
  };

  $$('canvas.bg').forEach(c => {
    const ctx = c.getContext('2d'); let draw, W = 0, run = false, t = 0;
    const setup = () => {
      const d = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight;
      c.width = w * d; c.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0); W = w;
      draw = scenes[c.dataset.bg](ctx, w, h);
      if (reduce) for (let i = 0; i < 600; i++) { t += .016; draw(t); }
    };
    setup();
    addEventListener('resize', () => { if (Math.abs(c.clientWidth - W) > 1) setup(); });
    $('#theme').addEventListener('click', setup);
    new IntersectionObserver(e => run = e[0].isIntersecting).observe(c);
    if (!reduce) (function loop() { if (run) { t += .016; draw(t); } requestAnimationFrame(loop); })();
  });
})();
