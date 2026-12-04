// The Cooldown: one scroll, one particle field, six temperatures.
// Scroll sets the camera depth; depth sets temperature, accent colour and formation; the cursor is a heat source.
import { createCool, accHex, kelvinAt, fmtK } from './cool.js';

const root = document.documentElement;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

window.__home = 1;
const reduced = root.classList.contains('rm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduced) root.classList.add('rm');
const motion = !reduced;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
root.classList.add(fine ? 'fine' : 'touch');
try { sessionStorage.cd = '1'; } catch (e) { /* storage blocked: the preloader simply replays */ }

const chaps = $$('.chap');
const stageEl = $('#stage');
const evalsEl = $('#evals');
let tops = [], hs = [], vh = innerHeight, vw = innerWidth, maxY = 1, evTop = 0;

function measure() {
  vh = innerHeight; vw = innerWidth;
  const y = scrollY;
  tops = chaps.map((c) => c.getBoundingClientRect().top + y);
  hs = chaps.map((c) => c.offsetHeight);
  maxY = Math.max(1, root.scrollHeight - vh);
  if (evalsEl) evTop = evalsEl.getBoundingClientRect().top + y;
}

// scroll position -> camera depth (0 = room temperature ... 5 = zero resistance)
function depthAt(y) {
  const c = y + vh * 0.5;
  let k = 0;
  for (let i = chaps.length - 1; i >= 0; i--) if (c >= tops[i]) { k = i; break; }
  if (k >= chaps.length - 1) return chaps.length - 1;
  const u = clamp((c - tops[k]) / hs[k]);
  return k + 0.12 * u + smooth(0.55, 1, u) * 0.88;
}

/* ---------- smooth scroll (desktop, fine pointer) ---------- */
const smoothOn = fine && motion;
let sTarget = scrollY, sCur = scrollY, sLast = scrollY;
if (smoothOn) {
  addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.metaKey || e.defaultPrevented) return;
    e.preventDefault();
    let d = e.deltaY;
    if (e.deltaMode === 1) d *= 32; else if (e.deltaMode === 2) d *= vh;
    sTarget = clamp(sTarget + d, 0, maxY);
  }, { passive: false });
}
function smoothScroll(dt) {
  if (!smoothOn) return;
  if (Math.abs(scrollY - sLast) > 1.5) { sCur = sTarget = sLast = scrollY; return; }
  if (Math.abs(sTarget - sCur) > 0.1) {
    sCur += (sTarget - sCur) * (1 - Math.exp(-dt * 9));
    scrollTo(0, sCur);
    sLast = scrollY;
  }
}
function goTo(y) {
  y = clamp(y, 0, maxY);
  if (smoothOn) { sTarget = y; } else scrollTo({ top: y, behavior: motion ? 'smooth' : 'auto' });
}
$$('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href').slice(1);
    const el = id === 'top' ? document.body : document.getElementById(id);
    if (!el || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    goTo(id === 'top' || id === 'hero' ? 0 : el.getBoundingClientRect().top + scrollY);
    history.replaceState(null, '', '#' + id);
    if (el !== document.body) { if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); }
  });
});

/* ---------- text: split headings, reveal, count ---------- */
function split(el) {
  const label = el.textContent.replace(/\s+/g, ' ').trim();
  let i = 0;
  const walk = (node) => {
    for (const ch of Array.from(node.childNodes)) {
      if (ch.nodeType === 3) {
        const frag = document.createDocumentFragment();
        for (const p of ch.textContent.split(/(\s+)/)) {
          if (!p) continue;
          if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); continue; }
          const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
          const wi = document.createElement('span'); wi.className = 'wi'; wi.style.setProperty('--i', i++); wi.textContent = p;
          w.appendChild(wi); frag.appendChild(w);
        }
        ch.replaceWith(frag);
      } else if (ch.nodeType === 1) { ch.setAttribute('aria-hidden', 'true'); walk(ch); }
    }
  };
  walk(el);
  el.setAttribute('aria-label', label);
}

function countUp(el) {
  if (el.__done) return; el.__done = 1;
  const to = parseFloat(el.dataset.count), dec = +el.dataset.dec || 0;
  const t0 = performance.now();
  const step = (now) => {
    const t = clamp((now - t0) / 1400), e = 1 - Math.pow(1 - t, 3);
    el.textContent = (to * e).toFixed(dec);
    if (t < 1) requestAnimationFrame(step);
  };
  el.textContent = (0).toFixed(dec);
  requestAnimationFrame(step);
}
function coolCount(el) {
  if (el.__done) return; el.__done = 1;
  const t0 = performance.now(), a = Math.log(300), b = Math.log(0.01);
  const step = (now) => {
    const t = clamp((now - t0) / 2200), e = 1 - Math.pow(1 - t, 2.4);
    el.textContent = fmtK(Math.exp(mix(a, b, e)));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

if (motion) {
  $$('[data-split]').forEach(split);
  const io = new IntersectionObserver((es) => {
    for (const en of es) {
      if (!en.isIntersecting) continue;
      const el = en.target;
      el.classList.add('in');
      $$('.num[data-count]:not([data-live])', el).forEach(countUp);
      $$('.num[data-cool]', el).forEach(coolCount);
      if (el.matches('.num[data-count]:not([data-live])')) countUp(el);
      io.unobserve(el);
    }
  }, { rootMargin: '0px 0px -9% 0px', threshold: 0.1 });
  $$('.rv, [data-split]').forEach((el) => io.observe(el));
}

/* ---------- the theorem stage ---------- */
const slider = $('#temp'), tempOut = $('#temp-out'), steps = $$('.step');
let manualY = null, land = null, landLoading = false, stageNear = false;
const litEl = $('.num[data-live="lit"]');
function setStage(ratio) {
  const r = clamp(ratio, 0.3, 1.7);
  slider.value = r;
  tempOut.textContent = 'T/Tc = ' + r.toFixed(2);
  const key = r > 1.12 ? 'hot' : (Math.abs(r - 1) <= 0.12 ? 'tc' : 'cold');
  for (const st of steps) st.classList.toggle('on', st.dataset.step === key);
  slider.style.setProperty('--r', ((r - 0.3) / 1.4).toFixed(3));
  if (land) { land.setS(r - 1); if (!motion || !stageNear) land.renderOnce(); }
}
function stageProgress() {
  const rect = stageEl.getBoundingClientRect();
  return clamp(-rect.top / Math.max(1, rect.height - innerHeight));
}
function loadLand() {
  if (land || landLoading) return;
  landLoading = true;
  import('./landscape.js').then((m) => {
    const c = $('#landscape');
    land = m.createLandscape(c, { mobile: !fine || vw < 800 });
    land.resize();
    root.classList.add('has-land');
    setStage(+slider.value);
  }).catch(() => { landLoading = false; root.classList.remove('has-land'); });
}
if (slider) {
  setStage(motion ? 1.6 : 0.6);
  slider.addEventListener('input', () => { manualY = scrollY; loadLand(); setStage(+slider.value); });
  new IntersectionObserver((es) => {
    stageNear = es[0].isIntersecting;
    if (stageNear) loadLand();
  }, { rootMargin: '60% 0px 60% 0px' }).observe(stageEl);
}

/* ---------- the engine ---------- */
let eng = null, lastAcc = '', lastLabel = '';
let nx = 0, ny = 0, inside = false, mx = -100, my = -100, cx = -100, cy = -100;
const curEl = $('#cursor'), curT = $('#cur-t'), hudV = $('#hud-v'), railA = $$('.rail a'), rail = $('.rail'), nav = $('.nav');
const hudI = $('.hud i');

async function bootEngine() {
  if (eng) return;
  const canvas = $('#cool');
  const lowPower = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  const count = (!fine || vw < 800) ? 14000 : (lowPower ? 24000 : 38000);
  let e = null;
  try { e = await createCool(canvas, { count, maxDpr: fine ? 2 : 1.5, still: reduced }); } catch (err) { e = null; }
  if (!e) { root.classList.add('no-webgl'); return; }
  eng = e;
  canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); root.classList.remove('gl'); root.classList.add('no-webgl'); });
  canvas.addEventListener('webglcontextrestored', () => { root.classList.remove('no-webgl'); root.classList.add('gl'); });
  eng.resize();
  eng.setCam(depth);
  eng.setLit(lit);
  root.classList.add('gl');
  if (motion) { if (!document.hidden) eng.start(); } else eng.renderOnce(7.3);
}

/* ---------- per-frame state ---------- */
let depth = 0, depthT = 0, lit = 0, lastT = 0, lastY = scrollY, navHidden = false, accT = 0;

function ui(y, dt) {
  // temperature and accent
  const k = Math.round(depth);
  const label = fmtK(kelvinAt(depth));
  if (label !== lastLabel) { lastLabel = label; if (hudV) hudV.textContent = label; }
  accT += dt;
  if (accT > 0.09) {
    accT = 0;
    const hx = accHex(depth);
    if (hx !== lastAcc) { lastAcc = hx; root.style.setProperty('--acc', hx); }
  }
  const p = depth / (chaps.length - 1);
  if (rail) {
    rail.style.setProperty('--p', p.toFixed(3));
    for (const a of railA) a.classList.toggle('on', +a.dataset.k === k);
  }
  if (hudI) hudI.style.setProperty('--p', p.toFixed(3));
  // nav hides on scroll down, returns on scroll up
  const dy = y - lastY;
  if (Math.abs(dy) > 6) {
    const hide = dy > 0 && y > vh * 0.6;
    if (hide !== navHidden) { navHidden = hide; nav.classList.toggle('hide', hide); }
    lastY = y;
  }
  // cursor
  if (fine && curEl) {
    cx += (mx - cx) * (1 - Math.exp(-dt * 22)); cy += (my - cy) * (1 - Math.exp(-dt * 22));
    curEl.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0)`;
    const dAt = depth + (2 * my / vh - 1) * 0.575;
    const t = fmtK(kelvinAt(clamp(dAt, 0, 5)));
    if (t !== curT.textContent) curT.textContent = t;
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - lastT) / 1000 || 0.016); lastT = now;
  smoothScroll(dt);
  const y = scrollY;
  depthT = depthAt(y);
  depth += (depthT - depth) * (1 - Math.exp(-dt * 5));
  if (Math.abs(depthT - depth) < 0.0004) depth = depthT;
  lit = 101 * smooth(0, 1, (y + vh * 0.9 - evTop) / (vh * 0.8));
  if (eng) {
    eng.setCam(depth);
    eng.setLit(lit);
    eng.setMouse(nx, ny);
    if (inside) eng.heat(nx, ny, 0.35);
  }
  if (litEl) { const v = String(Math.round(lit)); if (litEl.textContent !== v) litEl.textContent = v; }
  // theorem stage driven by scroll until the dial is touched
  if (stageNear || land) {
    if (manualY !== null && Math.abs(y - manualY) > 4) manualY = null;
    if (manualY === null && stageNear) setStage(mix(1.6, 0.35, stageProgress()));
    if (land && stageNear) land.update(dt);
  }
  ui(y, dt);
}

/* static (reduced motion): one update per scroll, no loops */
let stillQueued = false;
function stillUpdate() {
  stillQueued = false;
  const y = scrollY;
  depth = depthT = depthAt(y);
  lit = 101;
  ui(y, 1);
  if (eng) { eng.setCam(depth); eng.setLit(lit); eng.renderOnce(7.3); }
}

/* ---------- pointer ---------- */
function onMove(e) {
  mx = e.clientX; my = e.clientY;
  nx = (e.clientX / vw) * 2 - 1; ny = 1 - (e.clientY / vh) * 2;
  if (!inside) { inside = true; cx = mx; cy = my; if (curEl) curEl.classList.add('on'); }
  if (eng && motion) eng.heat(nx, ny, 1);
}
addEventListener('pointermove', onMove, { passive: true });
addEventListener('pointerdown', (e) => {
  onMove(e);
  if (eng && motion && !(e.target instanceof HTMLInputElement)) eng.ripple(nx, ny);
}, { passive: true });
document.addEventListener('pointerleave', () => { inside = false; if (curEl) curEl.classList.remove('on'); });
addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') inside = false; }, { passive: true });
addEventListener('pointercancel', () => { inside = false; }, { passive: true });
if (fine) {
  document.addEventListener('pointerover', (e) => {
    const t = e.target instanceof Element ? e.target.closest('a,button,input,label,summary') : null;
    curEl.classList.toggle('link', !!t);
  });
  // magnetic buttons
  $$('.mag').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / r.width, dy = (e.clientY - (r.top + r.height / 2)) / r.height;
      el.style.transform = `translate(${(dx * 14).toFixed(1)}px,${(dy * 10).toFixed(1)}px)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });
}

/* ---------- lifecycle ---------- */
let resizeQ = false, lastW = vw, lastH = vh;
function onResize() {
  if (resizeQ) return; resizeQ = true;
  requestAnimationFrame(() => {
    resizeQ = false;
    measure();
    if (land) land.resize();
    if (eng && (vw !== lastW || Math.abs(vh - lastH) > 150)) eng.resize();
    lastW = vw; lastH = vh;
    if (!motion) stillUpdate();
  });
}
addEventListener('resize', onResize);
new ResizeObserver(onResize).observe($('#main'));

document.addEventListener('visibilitychange', () => {
  if (!eng || !motion) return;
  if (document.hidden) eng.stop(); else eng.start();
});

measure();
depth = depthT = depthAt(scrollY);
if (motion) {
  lastT = performance.now();
  requestAnimationFrame(frame);
} else {
  addEventListener('scroll', () => { if (!stillQueued) { stillQueued = true; requestAnimationFrame(stillUpdate); } }, { passive: true });
  stillUpdate();
}
addEventListener('load', () => { measure(); if (!motion) stillUpdate(); });

// the field starts after first paint, and only once the page has settled (or the reader has moved)
let booted = false;
function go() {
  if (booted) return; booted = true;
  removeEventListener('pointermove', go); removeEventListener('scroll', go); removeEventListener('touchstart', go);
  (window.requestIdleCallback || ((f) => setTimeout(f, 1)))(bootEngine, { timeout: 1500 });
}
addEventListener('pointermove', go, { passive: true, once: true });
addEventListener('scroll', go, { passive: true, once: true });
addEventListener('touchstart', go, { passive: true, once: true });
if (document.readyState === 'complete') setTimeout(go, 500); else addEventListener('load', () => setTimeout(go, 500), { once: true });
