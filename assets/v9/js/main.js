// Home page behaviour: scroll-driven hero and theorem stage, HUD thermometer, reveals, cursor, card tilt, letter springs.
// Progressive enhancement: content is complete without this file. The 3D scenes load lazily after first paint.
window.__home = true;
const root = document.documentElement;
// Without WebGL there is nothing to scrub, so the page takes the same static layout as reduced motion.
const hasGL = () => {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return false;
    const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext();
    return true;
  } catch (e) { return false; }
};
const noGL = !hasGL();
if (noGL) root.classList.add('no-webgl');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || noGL;
const finePtr = matchMedia('(pointer: fine)').matches;
if (!reduce) root.classList.add('motion');
const motion = !reduce;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

const hero = $('#hero'), pin = $('#hero-pin'), latticeCanvas = $('#lattice');
const stage = $('#stage'), landCanvas = $('#landscape');
const slider = $('#temp'), tempOut = $('#temp-out');
const steps = $$('#steps .step');
const hudV = $('#hud-v'), hudS = $('#hud-s');
const cta = $('.hero-cta');
const cursor = $('#cursor');

let lattice = null, land = null;
let heroVis = true, stageVis = false, contactVis = false;
let heroRect = null;
let mouse = { x: -999, y: -999, in: false };

/* ---------- reveals and count-up ---------- */
const countUp = (el) => {
  const end = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0);
  if (!motion || isNaN(end)) return;
  const t0 = performance.now(), dur = 1500;
  const run = (t) => {
    const k = clamp((t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    el.textContent = (end * e).toFixed(dec);
    if (k < 1) requestAnimationFrame(run); else el.textContent = end.toFixed(dec);
  };
  requestAnimationFrame(run);
};
const io = new IntersectionObserver((entries) => {
  for (const en of entries) {
    if (!en.isIntersecting) continue;
    en.target.classList.add('is-in');
    $$('.num[data-count]', en.target).forEach(countUp);
    if (en.target.matches('.num[data-count]')) countUp(en.target);
    io.unobserve(en.target);
  }
}, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
$$('[data-reveal]').forEach((el) => { if (!hero.contains(el)) io.observe(el); });
const startHero = () => { hero.classList.add('is-in'); $$('[data-reveal]', hero).forEach((el) => el.classList.add('is-in')); };
if (document.fonts && document.fonts.ready) Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 900))]).then(() => setTimeout(startHero, 60));
else setTimeout(startHero, 200);

/* ---------- HUD thermometer ---------- */
const STAGES = [[300, 'room temperature'], [50, '50 K plate'], [4, '4 K plate'], [0.8, 'still (800 mK)'], [0.1, '100 mK cold plate'], [0.01, '10 mK mixing chamber']];
const fmtT = (T) => {
  if (T >= 100) return Math.round(T) + ' K';
  if (T >= 10) return T.toFixed(0) + ' K';
  if (T >= 1) return T.toFixed(1) + ' K';
  const mk = T * 1000;
  if (mk >= 100) return Math.round(mk) + ' mK';
  if (mk >= 10.05) return mk.toFixed(0) + ' mK';
  return '10 mK';
};
const navEl = $('.nav'), hudEl = $('.hud'), claimsEl = $('.claims'), contactEl = $('#contact');
let lastY = 0;
// The nav tucks away while reading down; the thermometer shows during the cooling story and again at the end.
const chrome = () => {
  const y = scrollY, vh = innerHeight, dy = y - lastY;
  if (Math.abs(dy) > 4) { navEl.classList.toggle('hide', dy > 0 && y > vh * 0.9); lastY = y; }
  hudEl.classList.toggle('off', claimsEl.getBoundingClientRect().top < vh * 0.9 && contactEl.getBoundingClientRect().top > vh * 0.5);
};
let hudLast = '';
const hud = () => {
  chrome();
  const y = scrollY, maxY = Math.max(1, root.scrollHeight - innerHeight);
  const endY = Math.max(1, hero.offsetHeight - (motion ? innerHeight : 0));
  const f = y <= endY ? 0.35 * clamp(y / endY) : 0.35 + 0.65 * clamp((y - endY) / Math.max(1, maxY - endY));
  const T = Math.pow(10, mix(Math.log10(300), -2, f));
  const txt = fmtT(T);
  if (txt === hudLast) return;
  hudLast = txt; hudV.textContent = txt;
  let best = 0, bd = 9;
  STAGES.forEach(([t], i) => { const d = Math.abs(Math.log10(T / t)); if (d < bd) { bd = d; best = i; } });
  hudS.textContent = STAGES[best][1];
};

/* ---------- hero pin ---------- */
let cool = 0, coolTarget = 0;
const heroProgress = () => {
  const r = hero.getBoundingClientRect();
  return clamp(-r.top / Math.max(1, r.height - innerHeight));
};
const heroFrame = (dt) => {
  const p = heroProgress();
  coolTarget = smooth(0.34, 0.66, p);
  cool += (coolTarget - cool) * (1 - Math.exp(-dt * 6));
  if (Math.abs(cool - coolTarget) < 0.0005) cool = coolTarget;
  const s = pin.style;
  s.setProperty('--cool', smooth(0.35, 0.65, cool).toFixed(4)); // steeper than the lattice so the paper-to-night switch is brief
  s.setProperty('--p-copy', (1 - smooth(0.04, 0.22, p)).toFixed(3));
  s.setProperty('--p-hot', (smooth(0.14, 0.26, p) * (1 - smooth(0.34, 0.42, p))).toFixed(3));
  s.setProperty('--p-cold', smooth(0.7, 0.8, p).toFixed(3));
  const c = smooth(0.86, 0.96, p);
  s.setProperty('--p-cta', c.toFixed(3));
  cta.classList.toggle('live', c > 0.5);
  if (lattice) lattice.setCool(cool);
};

/* ---------- theorem stage ---------- */
let manualY = null;
const setStage = (ratio) => { // ratio = T / Tc
  const r = clamp(ratio, 0.3, 1.7);
  slider.value = r.toFixed(2);
  tempOut.textContent = 'T/Tc = ' + r.toFixed(2);
  const key = r > 1.12 ? 'hot' : (Math.abs(r - 1) <= 0.12 ? 'tc' : 'cold');
  steps.forEach((li) => li.classList.toggle('on', li.dataset.step === key));
  slider.style.setProperty('--r', ((r - 0.3) / 1.4).toFixed(3));
  if (land) land.setS(r - 1);
};
const stageProgress = () => {
  const r = stage.getBoundingClientRect();
  return clamp(-r.top / Math.max(1, r.height - innerHeight));
};
slider.addEventListener('input', () => {
  manualY = scrollY;
  setStage(parseFloat(slider.value));
  if (!motion && land) land.renderOnce();
});
const stageFrame = () => {
  if (manualY !== null) { if (Math.abs(scrollY - manualY) > 4) manualY = null; else return; }
  setStage(mix(1.6, 0.35, stageProgress()));
};

/* ---------- pointer ---------- */
const heroPointer = (e, inside) => {
  if (!lattice || !heroRect) return;
  const x = ((e.clientX - heroRect.left) / heroRect.width) * 2 - 1;
  const y = -(((e.clientY - heroRect.top) / heroRect.height) * 2 - 1);
  lattice.pointer(x, y, inside);
};
addEventListener('pointermove', (e) => {
  mouse.x = e.clientX; mouse.y = e.clientY; mouse.in = true;
  if (motion && lattice && heroVis) {
    const r = heroRect || pin.getBoundingClientRect();
    heroRect = r;
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    heroPointer(e, inside);
  }
  if (land && stageVis && motion) {
    const r = landCanvas.getBoundingClientRect();
    land.pointer(clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1), clamp(-(((e.clientY - r.top) / r.height) * 2 - 1), -1, 1));
  }
}, { passive: true });
document.addEventListener('pointerleave', () => { mouse.in = false; if (lattice) lattice.pointer(0, 0, false); });
pin.addEventListener('pointerdown', (e) => { if (motion && lattice && !e.target.closest('a')) lattice.burst(); });

/* ---------- cursor follower ---------- */
if (finePtr && motion) {
  let cx = -100, cy = -100;
  addEventListener('pointermove', (e) => {
    cursor.classList.add('on');
    cursor.classList.toggle('big', !!e.target.closest('a, button, .card, input'));
    cx = e.clientX; cy = e.clientY;
  }, { passive: true });
  document.addEventListener('pointerleave', () => cursor.classList.remove('on'));
  let px = -100, py = -100;
  const follow = () => {
    px += (cx - px) * 0.2; py += (cy - py) * 0.2;
    cursor.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0)`;
    requestAnimationFrame(follow);
  };
  follow();
}

/* ---------- card tilt and spotlight ---------- */
if (finePtr && motion) {
  $$('[data-tilt]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      card.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      card.style.setProperty('--ry', ((x - 0.5) * 7).toFixed(2) + 'deg');
      card.style.setProperty('--rx', ((0.5 - y) * 7).toFixed(2) + 'deg');
      card.classList.add('tilting');
    });
    card.addEventListener('pointerleave', () => {
      card.classList.remove('tilting');
      card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg');
    });
  });
}

/* ---------- contact letters ---------- */
const letters = [];
const title = $('[data-letters]');
if (title && motion) {
  const text = title.textContent;
  title.textContent = '';
  for (const ch of text) {
    const sp = document.createElement('span');
    sp.className = 'ch'; sp.setAttribute('aria-hidden', 'true');
    sp.textContent = ch === ' ' ? '\u00a0' : ch;
    title.appendChild(sp);
    letters.push({ el: sp, x: 0, y: 0, vx: 0, vy: 0, cx: 0, cy: 0 });
  }
}
const letterFrame = (dt) => {
  if (!letters.length) return;
  const h = Math.min(dt, 0.033);
  for (const l of letters) { const r = l.el.getBoundingClientRect(); l.cx = r.left + r.width / 2 - l.x; l.cy = r.top + r.height / 2 - l.y; }
  for (const l of letters) {
    if (mouse.in) {
      const dx = l.cx - mouse.x, dy = l.cy - mouse.y, d = Math.hypot(dx, dy), R = 170;
      if (d < R && d > 1) { const k = (1 - d / R) * 2600 * h; l.vx += dx / d * k; l.vy += dy / d * k; }
    }
    l.vx += (-l.x * 90 - l.vx * 9) * h; l.vy += (-l.y * 90 - l.vy * 9) * h;
    l.x += l.vx * h; l.y += l.vy * h;
    l.el.style.transform = (Math.abs(l.x) + Math.abs(l.y) < 0.05 && Math.abs(l.vx) + Math.abs(l.vy) < 0.5) ? '' : `translate(${l.x.toFixed(1)}px,${l.y.toFixed(1)}px) rotate(${(l.x * 0.08).toFixed(2)}deg)`;
  }
};

/* ---------- 3D scenes ---------- */
const fail = () => root.classList.add('no-webgl');
const compactHero = () => innerWidth < 820 || innerHeight > innerWidth;
const sizeHero = () => { if (lattice) lattice.resize(pin.clientWidth, pin.clientHeight, devicePixelRatio || 1); heroRect = pin.getBoundingClientRect(); };
const sizeLand = () => { if (land && landCanvas.clientWidth) land.resize(landCanvas.clientWidth, landCanvas.clientHeight, devicePixelRatio || 1); };

async function bootHero() {
  try {
    const { createLattice } = await import('./lattice.js');
    lattice = createLattice(latticeCanvas, { compact: compactHero(), still: !motion });
    sizeHero();
    if (!motion) lattice.renderOnce();
    else { heroFrame(1); lattice.update(0.016); }
    root.classList.add('gl');
    latticeCanvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); root.classList.remove('gl'); fail(); lattice = null; });
  } catch (err) { fail(); }
}
async function bootLand() {
  try {
    const { createLandscape } = await import('./landscape.js');
    land = createLandscape(landCanvas, { mobile: innerWidth < 820 });
    sizeLand();
    setStage(parseFloat(slider.value));
    land.renderOnce();
  } catch (err) { root.classList.add('no-webgl'); }
}
// The poster stands in for the crystal until the first scroll, pointer, touch or key press, or a quiet 6 s. Only
// then does the 540 KB three.js bundle load. The energy landscape waits until its section is about a screen away.
const whenLoaded = (fn) => { if (document.readyState === 'complete') fn(); else addEventListener('load', fn, { once: true }); };
const WAKE = ['scroll', 'wheel', 'pointerdown', 'pointermove', 'touchstart', 'keydown'];
let woke = false;
const wakeHero = () => {
  if (woke) return;
  woke = true;
  WAKE.forEach((t) => removeEventListener(t, wakeHero));
  whenLoaded(() => setTimeout(bootHero, 0));
};
if (!noGL) {
  WAKE.forEach((t) => addEventListener(t, wakeHero, { passive: true }));
  whenLoaded(() => setTimeout(wakeHero, 6000));
  new IntersectionObserver((en, ob) => {
    if (!en.some((x) => x.isIntersecting)) return;
    ob.disconnect();
    whenLoaded(() => setTimeout(bootLand, 0));
  }, { rootMargin: '600px 0px' }).observe(stage);
}

new IntersectionObserver((en) => { heroVis = en[0].isIntersecting; }, { threshold: 0 }).observe(pin);
new IntersectionObserver((en) => { stageVis = en[0].isIntersecting; }, { threshold: 0 }).observe($('.stage-pin'));
new IntersectionObserver((en) => { contactVis = en[0].isIntersecting; }, { threshold: 0 }).observe($('#contact'));

let rz = 0;
addEventListener('resize', () => {
  clearTimeout(rz);
  rz = setTimeout(() => { sizeHero(); sizeLand(); if (!motion) { if (lattice) lattice.renderOnce(); if (land) land.renderOnce(); } }, 120);
});

/* ---------- loop ---------- */
let last = performance.now();
const tick = (now) => {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (!document.hidden) {
    hud();
    if (heroVis) { heroRect = pin.getBoundingClientRect(); heroFrame(dt); if (lattice) lattice.update(dt); }
    if (stageVis) { stageFrame(); if (land) land.update(dt); }
    if (contactVis) letterFrame(dt);
  }
  requestAnimationFrame(tick);
};
if (motion) {
  setStage(parseFloat(slider.value));
  requestAnimationFrame(tick);
} else {
  // reduced motion: no continuous loop. Update the thermometer on scroll and redraw the stage on the dial.
  setStage(parseFloat(slider.value));
  hud();
  let queued = false;
  addEventListener('scroll', () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; hud(); }); }, { passive: true });
}
