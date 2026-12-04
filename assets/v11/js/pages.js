// Work, research and paper pages: the nav tucks away while reading down and returns on the way up;
// work cards carry a soft pointer light. Content is complete without this file.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const nav = document.querySelector('.nav');
let lastY = scrollY, tick = false;
addEventListener('scroll', () => {
  if (tick) return;
  tick = true;
  requestAnimationFrame(() => {
    tick = false;
    const dy = scrollY - lastY;
    nav.classList.toggle('scrolled', scrollY > 8);
    if (Math.abs(dy) > 4) { nav.classList.toggle('hide', dy > 0 && scrollY > innerHeight * 0.6); lastY = scrollY; }
  });
}, { passive: true });
nav.addEventListener('focusin', () => nav.classList.remove('hide'));

if (!calm && matchMedia('(pointer: fine)').matches) {
  for (const card of document.querySelectorAll('.work-row')) {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  }
}
