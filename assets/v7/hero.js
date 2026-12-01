const facts = [
  'Physicist and AI/ML engineer',
  'Co-founded and exited SuperMatics',
  'Cryogenics down to 10 mK at Rigetti',
  'Berkeley chemistry and physics in three years',
  'Two sole-author arXiv papers',
  '65 merged open-source pull requests',
];
const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/';
const cyan = Array.from({ length: 16 }, (_, step) => `rgba(108, 207, 246, ${.25 + step / 15 * .65})`);
const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));

function mount(hero) {
  const stage = hero.querySelector('.v7-stage');
  const layout = hero.querySelector('.v7-layout');
  const name = hero.querySelector('.v7-name');
  const top = hero.querySelector('.v7-top');
  const details = hero.querySelector('.v7-details');
  const spotEl = hero.querySelector('.v7-spot');
  const words = Array.from(name.querySelectorAll('.v7-word'));
  const fact = hero.querySelector('[data-v7-fact]');
  const canvas = hero.querySelector('.v7-field');
  const ctx = canvas.getContext('2d');
  const header = document.querySelector('.career-head');
  const motion = matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)');

  const type = document.createElement('span');
  type.className = 'v7-type';
  name.append(type);
  const chars = [];
  let n = 0;
  for (const word of words) {
    type.append(word);
    const text = word.textContent;
    word.textContent = '';
    for (const letter of text) {
      const span = document.createElement('span');
      span.className = 'v7-ch';
      span.textContent = letter;
      span.style.setProperty('--n', n++);
      word.append(span);
      chars.push({ span, x: 0, y: 0, f: 0 });
    }
  }
  const target = chars.find(({ span }) => span.textContent === 'I').span;
  const targetWord = target.parentElement;
  const baseline = document.createElement('span');
  baseline.className = 'v7-baseline';
  targetWord.append(baseline);

  const spot = { x: 0, y: 0, tx: 0, ty: 0, r: 120 };
  let width = 0, height = 0, dpr = 1, spacing = 34, cols = 0, rows = 0;
  let spotMinY = 0, spotMaxY = 0;
  let scrollStart = 0, scrollRange = 0, lastProgress = -1;
  let zoomEnd = 45, moveX = 0, moveY = 0;
  let lastPointer = -1e9, frame = 0, start = 0, live = false, onscreen = true;
  let factIndex = 0, factStart = 0, factFrom = facts[0];
  let ratios;
  const factSizer = document.createElement('span');
  factSizer.className = 'v7-fact-sizer';
  factSizer.setAttribute('aria-hidden', 'true');
  factSizer.textContent = facts.reduce((longest, value) => value.length > longest.length ? value : longest, '');

  function fit() {
    const head = header?.getBoundingClientRect().height ?? 0;
    hero.style.setProperty('--v7-head', `${head}px`);
    if (!ratios) {
      for (const word of words) word.style.fontSize = '100px';
      // Account for the negative tracking after the last glyph, which is not part of its ink.
      ratios = words.map(word => (word.getBoundingClientRect().width + 4.5) / 100);
    }

    const style = getComputedStyle(layout);
    const available = Math.max(1, layout.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - 4);
    const stageHeight = parseFloat(style.minHeight);
    const chrome = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) + 2 * parseFloat(style.rowGap);
    const room = stageHeight - chrome - top.offsetHeight - details.offsetHeight;
    // Keep the name legible at extreme text zoom; if it can't fit, let the stage scroll normally.
    const budget = Math.max(96, room * .93);
    const nominal = ratios.reduce((sum, ratio) => sum + .8 * available / ratio, 0);
    const aspect = clamp(budget / nominal, 1 / 1.8, 1.6);
    const measure = available * Math.min(1, budget / (nominal * aspect));
    const sx = 1 / Math.min(1, aspect);
    const sy = Math.max(1, aspect);
    name.style.setProperty('--v7-measure', `${measure}px`);
    words.forEach((word, index) => {
      const size = measure / (ratios[index] * sx);
      word.style.fontSize = `${size}px`;
      word.style.transform = `scale(${sx}, ${sy})`;
      word.style.marginBottom = `${size * .8 * (sy - 1)}px`;
    });

    // Untransformed offsets keep the intro and spotlight from biasing the fit.
    const nameX = name.offsetLeft;
    const nameY = name.offsetTop;
    const firstWord = words[0];
    const liftMargin = .18 * parseFloat(firstWord.style.fontSize);
    firstWord.style.setProperty('--v7-drop-top', `${-Math.max(0, nameY / sy - liftMargin)}px`);
    for (const ch of chars) {
      const span = ch.span;
      ch.x = nameX + (span.offsetLeft + span.offsetWidth / 2) * sx;
      ch.y = nameY + span.parentElement.offsetTop + (span.offsetTop + span.offsetHeight / 2) * sy;
    }
    const font = getComputedStyle(target);
    if (ctx) ctx.font = `${font.fontWeight} ${font.fontSize} ${font.fontFamily}`;
    const ink = ctx?.measureText(target.textContent);
    const inkWidth = ink ? ink.actualBoundingBoxLeft + ink.actualBoundingBoxRight : target.offsetWidth;
    const inkHeight = ink ? ink.actualBoundingBoxAscent + ink.actualBoundingBoxDescent : target.offsetHeight;
    const centerX = ink ? inkWidth / 2 - ink.actualBoundingBoxLeft : target.offsetWidth / 2;
    const centerY = ink ? inkHeight / 2 - ink.actualBoundingBoxDescent : target.offsetHeight / 2;
    const targetX = (target.offsetLeft + centerX) * sx;
    const targetY = targetWord.offsetTop + (baseline.offsetTop - centerY) * sy;
    type.style.setProperty('--v7-ox', `${targetX}px`);
    type.style.setProperty('--v7-oy', `${targetY}px`);

    width = stage.clientWidth;
    height = stage.clientHeight;
    moveX = width / 2 - nameX - targetX;
    moveY = height / 2 - nameY - targetY;
    zoomEnd = Math.max(45, 1.1 * Math.max(width / Math.max(1, inkWidth * sx), height / Math.max(1, inkHeight * sy)));
    hero.classList.toggle('v7-scrolly', live && height <= stageHeight + 1);
    scrollStart = hero.getBoundingClientRect().top + scrollY - head;
    scrollRange = Math.max(0, hero.offsetHeight - height);
    lastProgress = -1;

    dpr = Math.min(2, devicePixelRatio || 1);
    const pixelWidth = Math.round(width * dpr);
    const pixelHeight = Math.round(height * dpr);
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    spacing = width < 600 ? 26 : 34;
    cols = Math.ceil(width / spacing) + 1;
    rows = Math.ceil(height / spacing) + 1;
    const topEdge = top.offsetTop + top.offsetHeight;
    const bottomEdge = details.offsetTop;
    spot.r = Math.min(Math.max(60, width * .09), 150, (bottomEdge - topEdge) / 3);
    spotMinY = topEdge + spot.r;
    spotMaxY = bottomEdge - spot.r;
    spot.y = clamp(spot.y, spotMinY, spotMaxY);
    spot.ty = clamp(spot.ty, spotMinY, spotMaxY);
    spotEl.style.setProperty('--v7-spot-size', `${spot.r * 2}px`);
    if (!live) draw(0, false);
    sync();
  }

  function progress() {
    return scrollRange && !details.contains(document.activeElement) ? clamp((scrollY - scrollStart) / scrollRange) : 0;
  }

  function scrambleFact(now) {
    const t = (now - factStart) / 1000;
    if (t > 3.6) {
      factFrom = facts[factIndex];
      factIndex = (factIndex + 1) % facts.length;
      factStart = now;
      return;
    }
    const next = facts[factIndex];
    if (t > .7 || factFrom === next) {
      if (fact.textContent !== next) fact.textContent = next;
      return;
    }
    const k = t / .7;
    let text = '';
    for (let i = 0; i < next.length; i++) {
      if (next[i] === ' ' || i / next.length < k) text += next[i];
      else text += glyphs[(Math.random() * glyphs.length) | 0];
    }
    fact.textContent = text;
  }

  function draw(now, swirl) {
    if (!ctx || !width) return;
    ctx.clearRect(0, 0, width, height);
    const s2 = (spot.r * 2.1) ** 2;
    const cutoff = swirl ? 4.6 * s2 : 0;
    const offset = Math.sin(now / 5400) * spacing * .18;
    ctx.beginPath();
    for (let row = 0; row < rows; row++) {
      const by = row * spacing;
      const dy = by - spot.y;
      const dy2 = dy * dy;
      const shift = (row % 2) * spacing / 2 - offset;
      for (let col = -1; col < cols; col++) {
        const bx = col * spacing + shift;
        const dx = bx - spot.x;
        const d2 = dx * dx + dy2;
        if (d2 >= cutoff) {
          ctx.rect(bx - .65, by - .65, 1.3, 1.3);
          continue;
        }
        const g = Math.exp(-d2 / s2);
        const angle = g * 1.15;
        const push = 1 + g * .35;
        const c = Math.cos(angle), s = Math.sin(angle);
        const size = 1.3 + g * 1.6;
        const x = spot.x + (dx * c - dy * s) * push - size / 2;
        const y = spot.y + (dx * s + dy * c) * push - size / 2;
        if (g > .12) {
          ctx.fillStyle = cyan[Math.round(g * 15)];
          ctx.fillRect(x, y, size, size);
        } else {
          ctx.rect(x, y, size, size);
        }
      }
    }
    ctx.fillStyle = 'rgba(255, 255, 255, .17)';
    ctx.fill();
  }

  function tick(now) {
    frame = 0;
    const p = progress();
    if (p !== lastProgress) {
      const scale = 1 + (zoomEnd - 1) * p ** 3;
      const t = clamp((p - .15) / .67);
      const travel = t * t * (3 - 2 * t);
      type.style.transform = p ? `translate(${moveX * travel}px, ${moveY * travel}px) scale(${scale})` : '';
      top.style.opacity = details.style.opacity = clamp(1 - p * 5);
      canvas.style.opacity = clamp(1 - p * 3);
      spotEl.style.opacity = clamp(1 - p * 8);
      if (p >= .125 && lastProgress < .125) clearLift();
      if (p > .8 || lastProgress > .8) stage.style.setProperty('--v7-wash', `${clamp((p - .8) * 5) * 100}%`);
      lastProgress = p;
    }

    if (p >= 1 / 3) return; // Only scroll events can change the frame beyond the field fade.
    if (now - lastPointer > 2600) {
      const t = (now - start) / 1000;
      spot.tx = width * (.5 + .36 * Math.sin(t * .42));
      spot.ty = clamp(height * (.48 + .2 * Math.sin(t * .77 + 1.2)), spotMinY, spotMaxY);
    }
    spot.x += (spot.tx - spot.x) * .14;
    spot.y += (spot.ty - spot.y) * .14;
    if (p < .125) {
      spotEl.style.transform = `translate(${spot.x.toFixed(1)}px, ${spot.y.toFixed(1)}px)`;
      const reach2 = (spot.r * 1.5) ** 2;
      for (const ch of chars) {
        const dx = ch.x - spot.x, dy = ch.y - spot.y;
        const f = Math.exp(-(dx * dx + dy * dy) / reach2);
        if (Math.abs(f - ch.f) > .004) {
          ch.f = f;
          ch.span.style.setProperty('--f', f.toFixed(3));
        }
      }
    }
    draw(now, true);
    if (p < .2) scrambleFact(now);
    sync();
  }

  function clearLift() {
    for (const ch of chars) {
      if (!ch.f) continue;
      ch.f = 0;
      ch.span.style.removeProperty('--f');
    }
  }
  function sync() {
    if (live && onscreen && !document.hidden) {
      if (!frame) frame = requestAnimationFrame(tick);
    } else if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  function onPointer(event) {
    if (!live || lastProgress >= 1 / 3) return;
    const rect = stage.getBoundingClientRect();
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;
    spot.tx = x;
    spot.ty = clamp(y, spotMinY, spotMaxY);
    lastPointer = performance.now();
  }

  function enable() {
    live = true;
    fact.parentElement.append(factSizer);
    hero.classList.add('v7-live');
    fit();
    start = factStart = performance.now();
    spot.x = spot.tx = width * .5;
    spot.y = spot.ty = clamp(height * .5, spotMinY, spotMaxY);
    if (!scrollRange || scrollY <= scrollStart) {
      hero.classList.add('v7-intro');
      setTimeout(() => hero.classList.remove('v7-intro'), 2400);
    }
  }
  function disable() {
    live = false;
    sync();
    hero.classList.remove('v7-live', 'v7-scrolly', 'v7-intro');
    type.style.transform = '';
    stage.style.removeProperty('--v7-wash');
    for (const el of [top, details, spotEl, canvas]) el.style.removeProperty('opacity');
    clearLift();
    factSizer.remove();
    factIndex = 0;
    factFrom = fact.textContent = facts[0];
    fit();
  }

  hero.addEventListener('pointermove', onPointer, { passive: true });
  hero.addEventListener('pointerdown', onPointer, { passive: true });
  window.addEventListener('scroll', sync, { passive: true });
  details.addEventListener('focusin', sync);
  details.addEventListener('focusout', sync);
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', () => (motion.matches ? enable() : disable()));
  let resizeFrame = 0;
  let readyToFit = false;
  function onResize() {
    if (!readyToFit || resizeFrame) return;
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0;
      fit();
    });
  }
  const resize = new ResizeObserver(onResize);
  resize.observe(stage);
  resize.observe(details);
  if (header) resize.observe(header);
  window.addEventListener('resize', onResize, { passive: true });
  new IntersectionObserver(([entry]) => {
    onscreen = entry.isIntersecting;
    sync();
  }).observe(hero);

  const ready = document.fonts?.ready ?? Promise.resolve();
  ready.then(() => {
    readyToFit = true;
    if (motion.matches) enable();
    else fit();
  });
}

for (const hero of document.querySelectorAll('[data-v7="hero"]')) mount(hero);
