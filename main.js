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

// preloader
addEventListener('load', () => {
  const p = $('#preloader');
  setTimeout(() => { p.classList.add('done'); setTimeout(() => p.remove(), 1100); $('.name').classList.add('in'); }, reduce ? 0 : 450);
});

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
