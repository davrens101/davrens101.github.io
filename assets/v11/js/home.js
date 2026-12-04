// Home page enhancements. The page is complete without this file: nothing starts hidden.
// 1. The header thermometer cools from 300 K to 10 mK as you read down (log scale, from each section's data-k).
// 2. A thermal-camera lens on the hero photo, for fine pointers.
// 3. The eval grid fills once in view and on "Replay the run".
// 4. The energy-landscape dial in the proofs section, loaded when it comes near.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
const nav = document.querySelector('.nav');
const read = document.querySelector('.therm-read');
const WARM = [217, 84, 43], COLD = [42, 95, 230];
const LOG_HOT = Math.log(300), LOG_COLD = Math.log(0.01);

const stops = [...document.querySelectorAll('[data-k]')].map((el) => ({ el, k: Math.log(Number(el.dataset.k)), y: 0 }));
let measured = false;
function measure() { for (const s of stops) s.y = s.el.getBoundingClientRect().top + scrollY; measured = true; }

function kelvin(logK) {
  const k = Math.exp(logK);
  if (k >= 9.5) return `${Math.round(k)} K`;
  if (k >= 0.995) return `${k.toFixed(1)} K`;
  return `${Math.max(10, Math.round(k * 1000))} mK`;
}

let queued = false;
function update() {
  queued = false;
  if (!measured) measure();
  const probe = scrollY + innerHeight * 0.35;
  const atEnd = scrollY + innerHeight >= root.scrollHeight - 2;
  let logK = stops[0].k;
  if (atEnd) logK = stops[stops.length - 1].k;
  else for (let i = 0; i < stops.length; i++) {
    const a = stops[i], b = stops[i + 1];
    if (!b || probe < b.y) {
      // hold this section's reading, then cool over the last half-viewport before the next section
      const start = Math.max(a.y, b ? b.y - innerHeight * 0.5 : 0);
      const t = b && b.y > start ? Math.min(1, Math.max(0, (probe - start) / (b.y - start))) : 0;
      logK = b ? a.k + (b.k - a.k) * t : a.k;
      break;
    }
  }
  const f = (logK - LOG_COLD) / (LOG_HOT - LOG_COLD);
  const c = WARM.map((w, i) => Math.round(COLD[i] + (w - COLD[i]) * f));
  root.style.setProperty('--f', f.toFixed(4));
  root.style.setProperty('--tc', `rgb(${c})`);
  if (read) read.textContent = kelvin(logK);
  nav.classList.toggle('scrolled', scrollY > 8);
}
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
// The markup already reads 300 K at the top. Reading scrollY forces layout, so nothing reads it until a scroll
// event, which also fires when the browser restores a scroll position or jumps to a #fragment.
addEventListener('scroll', queue, { passive: true });
addEventListener('resize', () => { measured = false; queue(); });
addEventListener('load', () => { measured = false; });

// thermal lens
const frame = document.querySelector('.lens-frame');
if (frame && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  let top = null;
  const make = () => {
    const base = frame.querySelector('img');
    document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><filter id="thermal" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".3 .59 .11 0 0 .3 .59 .11 0 0 .3 .59 .11 0 0 0 0 0 1 0"/><feComponentTransfer><feFuncR type="table" tableValues="0 .32 .82 1 1 1"/><feFuncG type="table" tableValues="0 0 .1 .48 .88 1"/><feFuncB type="table" tableValues=".12 .52 .32 0 .08 .9"/></feComponentTransfer></filter></svg>');
    top = new Image();
    top.className = 'lens-top';
    top.alt = '';
    top.setAttribute('aria-hidden', 'true');
    top.src = base.currentSrc || base.src;
    frame.append(top);
  };
  const move = (e) => {
    const r = frame.getBoundingClientRect();
    frame.style.setProperty('--x', `${e.clientX - r.left}px`);
    frame.style.setProperty('--y', `${e.clientY - r.top}px`);
  };
  frame.addEventListener('pointerenter', (e) => { if (!top) make(); move(e); frame.classList.add('lens-on'); });
  frame.addEventListener('pointermove', move);
  frame.addEventListener('pointerleave', () => frame.classList.remove('lens-on'));
}

// eval grid
const evals = document.querySelector('[data-evals]');
if (evals) {
  const grid = evals.querySelector('.grid127');
  const cells = [...grid.querySelectorAll('i.pass')];
  const count = evals.querySelector('[data-count]');
  const button = evals.querySelector('[data-replay]');
  let raf = 0;
  const finish = () => { cancelAnimationFrame(raf); grid.classList.remove('run'); for (const c of cells) c.classList.remove('on'); count.textContent = cells.length; };
  const run = () => {
    if (calm) { finish(); return; }
    cancelAnimationFrame(raf);
    for (const c of cells) c.classList.remove('on');
    grid.classList.add('run');
    count.textContent = '0';
    const start = performance.now(), span = 1400;
    const step = (now) => {
      const n = Math.min(cells.length, Math.round(cells.length * Math.min(1, (now - start) / span)));
      for (let i = 0; i < n; i++) cells[i].classList.add('on');
      count.textContent = n;
      if (n < cells.length) raf = requestAnimationFrame(step); else finish();
    };
    raf = requestAnimationFrame(step);
  };
  button.addEventListener('click', run);
  if (!calm && 'IntersectionObserver' in window) {
    const once = new IntersectionObserver((entries) => {
      if (entries.some((en) => en.isIntersecting)) { once.disconnect(); run(); }
    }, { threshold: 0.6 });
    once.observe(grid);
  }
}

// energy-landscape dial
const dial = document.querySelector('[data-dial]');
if (dial) {
  const canvas = dial.querySelector('canvas');
  const input = dial.querySelector('input');
  const out = dial.querySelector('output');
  let scene = null, visible = false, raf = 0, last = 0;
  const label = (v) => v >= 1
    ? `${v.toFixed(2)} T<sub>c</sub>: one lowest state, a normal metal`
    : `${v.toFixed(2)} T<sub>c</sub>: a ring of equal lowest states, a superconductor`;
  const frameLoop = (now) => {
    raf = 0;
    if (!scene || !visible) return;
    scene.update(Math.min(0.05, (now - last) / 1000 || 0));
    last = now;
    raf = requestAnimationFrame(frameLoop);
  };
  const set = () => {
    const v = Number(input.value);
    out.innerHTML = label(v);
    if (!scene) return;
    scene.setS(v - 1);
    if (calm) scene.renderOnce();
  };
  input.addEventListener('input', set);
  const start = async () => {
    const { createLandscape } = await import('./landscape.js');
    scene = createLandscape(canvas, { mobile: innerWidth < 700 });
    scene.resize();
    set();
    scene.renderOnce();
    addEventListener('resize', () => { scene.resize(); scene.renderOnce(); });
    if (!calm && visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frameLoop); }
  };
  if ('IntersectionObserver' in window) {
    let loading = false;
    new IntersectionObserver((entries) => {
      for (const en of entries) {
        visible = en.isIntersecting;
        if (visible && !loading) { loading = true; start(); }
        if (visible && scene && !calm && !raf) { last = performance.now(); raf = requestAnimationFrame(frameLoop); }
      }
    }, { rootMargin: '200px 0px' }).observe(dial);
  } else start();
}
