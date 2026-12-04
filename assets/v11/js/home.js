// Home page enhancements. The page is complete without this file: nothing starts hidden.
// 1. The header thermometer cools from 300 K to 10 mK as you read down (log scale, from each section's data-k).
// 2. The eval grid fills once in view and on "Play again".
// 3. The ceiling calculator: Tc < 0.1827 x Omega x sqrt(lambda), the theorem's bound for one phonon frequency.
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

// ceiling calculator. For a single phonon frequency Omega (in kelvin), lambda<omega^2> = lambda Omega^2,
// so the theorem's ceiling 0.1827 sqrt(lambda<omega^2>) becomes 0.1827 Omega sqrt(lambda).
const calc = document.querySelector('[data-calc]');
if (calc) {
  const l = calc.querySelector('#calc-l'), w = calc.querySelector('#calc-w');
  const lv = calc.querySelector('#calc-lv'), wv = calc.querySelector('#calc-wv'), tc = calc.querySelector('#calc-tc');
  const fill = calc.querySelector('.calc-fill');
  const LOG_TOP = Math.log(500);
  const set = () => {
    const lam = Number(l.value), om = Number(w.value);
    const t = 0.1827 * om * Math.sqrt(lam);
    lv.textContent = lam.toFixed(2);
    wv.textContent = `${om} K`;
    w.setAttribute('aria-valuetext', `${om} K`);
    tc.textContent = `${t.toFixed(1)} K`;
    fill.style.setProperty('--p', Math.min(1, Math.max(0, Math.log(t) / LOG_TOP)).toFixed(3));
  };
  l.addEventListener('input', set);
  w.addEventListener('input', set);
  if (l.value !== l.defaultValue || w.value !== w.defaultValue) set(); // restored form state after back/forward
}
