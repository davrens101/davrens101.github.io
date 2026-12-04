/* Abstract dot field behind the hero of the work, research and paper pages.
   Markup: <div data-field="lattice"></div> (host must be positioned). Dots draw in the
   host's CSS color, swirl around the pointer, turn coral where the pointer is and morph
   between formations: grid, lattice, strata, ceiling, clusters. API: PageField.mount(host, {formation}). */
(() => {
  const FORMATIONS = ['grid', 'lattice', 'strata', 'ceiling', 'clusters'];
  const motion = matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)');
  const hash = (i, k) => {
    const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  // Saturating bound curve, 0 at the left edge, about 1 at the right.
  const bound = (x) => 1 - Math.exp(-3.2 * x) * (1 + .6 * x);

  function targets(name, count, w, h, out) {
    const area = w * h;
    if (name === 'lattice') {
      const a = Math.sqrt(area / count) * 1.05;
      const angle = -.32, c = Math.cos(angle), s = Math.sin(angle);
      const side = Math.ceil(Math.sqrt(count)) + 6;
      let i = 0;
      for (let row = -side; row < side && i < count; row++) {
        for (let col = -side; col < side && i < count; col++) {
          const lx = col * a + (row & 1) * a / 2, ly = row * a * .866;
          const x = w / 2 + lx * c - ly * s, y = h / 2 + lx * s + ly * c;
          if (x < -a || y < -a || x > w + a || y > h + a) continue;
          out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = (row + col) & 1 ? 1.15 : .75; i++;
        }
      }
      for (; i < count; i++) { out[i * 3] = hash(i, 1) * w; out[i * 3 + 1] = hash(i, 2) * h; out[i * 3 + 2] = .6; }
    } else if (name === 'strata') {
      const bands = 6;
      for (let i = 0; i < count; i++) {
        const band = Math.min(bands - 1, Math.floor(Math.pow(hash(i, 3), 1.25) * bands));
        const top = h * (.08 + band * .15);
        const order = band / (bands - 1);
        out[i * 3] = hash(i, 4) * w;
        out[i * 3 + 1] = top + (hash(i, 5) - .5) * h * .1 * (1.1 - order);
        out[i * 3 + 2] = band;
      }
    } else if (name === 'ceiling') {
      const onCurve = Math.floor(count * .22);
      for (let i = 0; i < count; i++) {
        const x = (i < onCurve ? i / onCurve : hash(i, 6)) * w;
        const top = h * (.88 - .66 * bound(x / w));
        const y = i < onCurve ? top : top + Math.pow(hash(i, 7), .7) * (h * .92 - top);
        out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = i < onCurve ? -1 : top;
      }
    } else if (name === 'clusters') {
      const groups = 40;
      for (let i = 0; i < count; i++) {
        const g = i % groups;
        const col = g % 8, row = Math.floor(g / 8);
        const cx = w * (.08 + col * .12 + (hash(g, 8) - .5) * .06);
        const cy = h * (.14 + row * .18 + (hash(g, 9) - .5) * .08);
        const r = Math.min(w, h) * (.012 + .05 * Math.pow(hash(g, 10), 2)) * Math.sqrt(hash(i, 11));
        out[i * 3] = cx; out[i * 3 + 1] = cy; out[i * 3 + 2] = r + 1;
      }
    } else {
      const a = Math.sqrt(area / count);
      const cols = Math.ceil(w / a) + 1;
      for (let i = 0; i < count; i++) {
        const col = i % cols, row = Math.floor(i / cols);
        out[i * 3] = col * a + (row & 1) * a / 2; out[i * 3 + 1] = row * a; out[i * 3 + 2] = 0;
      }
    }
  }

  function parseColor(value) {
    const m = value.match(/\d+(\.\d+)?/g) || ['255', '255', '255'];
    return `${m[0]}, ${m[1]}, ${m[2]}`;
  }

  function mount(host, options = {}) {
    const canvas = document.createElement('canvas');
    canvas.className = 'page-field-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    host.prepend(canvas);
    const ctx = canvas.getContext('2d');
    const fixed = getComputedStyle(host).position === 'fixed';
    const alpha = Number(options.alpha ?? host.dataset.fieldAlpha ?? .3);
    const accent = (options.accent ?? host.dataset.fieldAccent) === 'off' ? '' : '255, 106, 61';
    let formation = FORMATIONS.includes(options.formation) ? options.formation : 'grid';
    let w = 0, h = 0, dpr = 1, count = 0, rgb = '255, 255, 255';
    let pos = new Float32Array(0), goal = new Float32Array(0);
    let frame = 0, running = false, inView = fixed, start = performance.now(), lastPointer = -1e9;
    const spot = { x: -1e4, y: -1e4, tx: -1e4, ty: -1e4, r: 110 };

    function layout() {
      const rect = host.getBoundingClientRect();
      w = Math.max(1, rect.width); h = Math.max(1, rect.height);
      dpr = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      rgb = parseColor(getComputedStyle(host).color);
      const next = Math.round(Math.min(1500, Math.max(160, (w * h) / (w < 700 ? 620 : 900))));
      if (next !== count) {
        const old = pos;
        count = next;
        pos = new Float32Array(count * 2);
        for (let i = 0; i < count; i++) {
          pos[i * 2] = i * 2 < old.length ? old[i * 2] : hash(i, 12) * w;
          pos[i * 2 + 1] = i * 2 < old.length ? old[i * 2 + 1] : hash(i, 13) * h;
        }
        goal = new Float32Array(count * 3);
      }
      targets(formation, count, w, h, goal);
      if (!motion.matches) settle();
    }

    function settle() {
      for (let i = 0; i < count; i++) { pos[i * 2] = goal[i * 3]; pos[i * 2 + 1] = goal[i * 3 + 1]; }
      draw(0);
    }

    function step(t) {
      const ease = .055;
      for (let i = 0; i < count; i++) {
        let gx = goal[i * 3], gy = goal[i * 3 + 1];
        const meta = goal[i * 3 + 2];
        if (formation === 'grid') {
          gx = ((gx - t * 7) % (w + 40) + w + 40) % (w + 40) - 20;
        } else if (formation === 'lattice') {
          gy += Math.sin(gx * .012 - t * 1.6) * 3.2;
          gx += (hash(i, 14) - .5) * 1.4 * Math.sin(t * 9 + i);
        } else if (formation === 'strata') {
          const speed = (5.2 - meta) * (5.2 - meta) * 1.6;
          gx = ((gx + t * speed * (hash(i, 15) + .4)) % (w + 20) + w + 20) % (w + 20) - 10;
          gy += Math.sin(t * 2.4 + i) * (5 - meta) * .9;
        } else if (formation === 'ceiling') {
          if (meta >= 0) {
            const lift = (Math.sin(t * .7 + hash(i, 16) * 6.28) + 1) / 2;
            gy -= (gy - meta) * lift * .55;
          }
        } else if (formation === 'clusters') {
          const a = t * (.25 + hash(i, 17) * .6) + hash(i, 18) * 6.283;
          gx += Math.cos(a) * meta; gy += Math.sin(a) * meta * .8;
        }
        pos[i * 2] += (gx - pos[i * 2]) * ease;
        pos[i * 2 + 1] += (gy - pos[i * 2 + 1]) * ease;
      }
    }

    function draw(t) {
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const s2 = (spot.r * 2) ** 2;
      ctx.fillStyle = `rgba(${rgb}, ${alpha})`;
      const hot = [];
      for (let i = 0; i < count; i++) {
        let x = pos[i * 2], y = pos[i * 2 + 1];
        const dx = x - spot.x, dy = y - spot.y;
        const g = Math.exp(-(dx * dx + dy * dy) / s2);
        if (g > .01) {
          const angle = g * 1.2, push = 1 + g * .3, c = Math.cos(angle), s = Math.sin(angle);
          x = spot.x + (dx * c - dy * s) * push;
          y = spot.y + (dx * s + dy * c) * push;
        }
        const curve = formation === 'ceiling' && goal[i * 3 + 2] < 0;
        const size = (curve ? 2.1 : 1.5) + g * 1.6;
        if (g > .14) hot.push(x, y, size, g);
        else ctx.fillRect(x - size / 2, y - size / 2, size, size);
      }
      for (let k = 0; k < hot.length; k += 4) {
        ctx.fillStyle = `rgba(${accent || rgb}, ${.3 + hot[k + 3] * .65})`;
        ctx.fillRect(hot[k] - hot[k + 2] / 2, hot[k + 1] - hot[k + 2] / 2, hot[k + 2], hot[k + 2]);
      }
    }

    function tick(now) {
      frame = 0;
      if (!running) return;
      const t = (now - start) / 1000;
      if (now - lastPointer > 3000) {
        spot.tx = spot.ty = -1e4;
      }
      spot.x = spot.tx < -1e3 ? spot.tx : spot.x + (spot.tx - spot.x) * .16;
      spot.y = spot.ty < -1e3 ? spot.ty : spot.y + (spot.ty - spot.y) * .16;
      step(t);
      draw(t);
      frame = requestAnimationFrame(tick);
    }

    function sync() {
      const should = inView && motion.matches && !document.hidden;
      if (should && !running) { running = true; frame = requestAnimationFrame(tick); }
      else if (!should && running) { running = false; cancelAnimationFrame(frame); frame = 0; }
    }

    function onPointer(event) {
      if (!running) return;
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left, y = event.clientY - rect.top;
      if (x < -60 || y < -60 || x > rect.width + 60 || y > rect.height + 60) return;
      if (spot.x < -1e3) { spot.x = x; spot.y = y; }
      spot.tx = x; spot.ty = y; lastPointer = performance.now();
    }

    if (!fixed) {
      new IntersectionObserver((entries) => {
        inView = entries[entries.length - 1].isIntersecting;
        sync();
      }, { rootMargin: '80px' }).observe(host);
    }
    let resizeFrame = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(layout);
    }).observe(host);
    addEventListener('pointermove', onPointer, { passive: true });
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', () => { if (!motion.matches) settle(); sync(); });
    layout();
    sync();

    return {
      setFormation(name) {
        if (name === formation || !FORMATIONS.includes(name)) return;
        formation = name;
        targets(formation, count, w, h, goal);
        if (!motion.matches) settle();
      },
      destroy() {
        running = false; cancelAnimationFrame(frame);
        removeEventListener('pointermove', onPointer);
        canvas.remove();
      },
    };
  }

  window.PageField = { mount };
  for (const host of document.querySelectorAll('[data-field]')) {
    if (host.dataset.field !== 'manual') mount(host, { formation: host.dataset.field });
  }
})();
