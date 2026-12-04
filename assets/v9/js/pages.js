// Work, research and paper pages: nav tucks away while reading down, below-the-fold blocks rise in,
// work cards follow the pointer. Progressive enhancement: content is complete without this file.
window.__pages = true;
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!calm) root.classList.add('motion');

const nav = document.querySelector('.nav');
let lastY = scrollY, tick = false;
addEventListener('scroll', () => {
  if (tick) return;
  tick = true;
  requestAnimationFrame(() => {
    tick = false;
    const dy = scrollY - lastY;
    if (Math.abs(dy) > 4) { nav.classList.toggle('hide', dy > 0 && scrollY > innerHeight * 0.6); lastY = scrollY; }
  });
}, { passive: true });

if (!calm && 'IntersectionObserver' in window) {
  const seen = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      en.target.classList.add('is-in');
      seen.unobserve(en.target);
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  const targets = '.editorial-section, .case-facts, .case-evidence, .case-pager-link, .theme-heading, .index-list > li, .supplementary, .foot-cta';
  let n = 0;
  for (const el of document.querySelectorAll(targets)) {
    if (el.getBoundingClientRect().top < innerHeight) continue;
    el.classList.add('rv');
    el.style.setProperty('--d', `${(n++ % 3) * 0.07}s`);
    seen.observe(el);
  }
}

if (!calm && matchMedia('(pointer: fine)').matches) {
  for (const card of document.querySelectorAll('.work-row')) {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  }
}
