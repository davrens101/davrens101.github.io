// The stage figure: a schematic energy landscape V(r) = 2 s r^2 + r^4 / 4 with s = T/Tc - 1, drawn as ridge lines.
// Above Tc (s > 0) one valley at the centre. Below Tc (s < 0) the valley becomes a ring of equivalent states.
// It is an illustration of the picture the theorem makes rigorous. It is not computed from the papers' functional.

const R = 2.6;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const height = (s, r2) => 1.2 * Math.tanh((2 * s * r2 + 0.25 * r2 * r2) / 4);

const EMBER = [255, 112, 51], BONE = [239, 234, 224], ICE = [143, 232, 255];
const rgb = (c, a) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;
const lerpC = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

export function createLandscape(canvas, { mobile = false } = {}) {
  const ctx = canvas.getContext('2d');
  const NX = mobile ? 64 : 104, NZ = mobile ? 30 : 46;
  let W = 1, H = 1, dpr = 1, s = 0.6, ang = 0.6, cw = 1, ch = 1;
  const trail = [];
  const bg = getComputedStyle(canvas.parentElement).getPropertyValue('--stage-bg').trim() || '#0b0b0b';

  function resize() {
    cw = canvas.clientWidth || 600; ch = canvas.clientHeight || 400;
    dpr = Math.min(2, devicePixelRatio || 1);
    const w = Math.round(cw * dpr), h = Math.round(ch * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    W = w; H = h;
  }

  const persp = (z) => 3.6 / (3.6 - z * 0.5);
  function project(x, z, h) {
    const f = persp(z);
    const kx = Math.min(W / (2 * R * 1.1), H / 2.6);
    return [W * 0.5 + x * f * kx * 0.95, H * 0.53 + (z * 0.55 - h * 0.76 - 0.1) * f * kx];
  }

  function draw() {
    if (!canvas.width) resize();
    ctx.clearRect(0, 0, W, H);
    const col = s > 0 ? lerpC(BONE, EMBER, smooth(0, 0.7, s)) : lerpC(BONE, ICE, smooth(0, 0.35, -s));
    const dx = (2 * R) / (NX - 1);
    // the ball: at the bottom of the bowl above Tc, somewhere on the ring below it (any point is the same state)
    const r0 = s < 0 ? 2 * Math.sqrt(-s) : 0;
    const settle = smooth(0, -0.1, s);
    const bx = Math.cos(ang) * r0, bz = Math.sin(ang) * r0;
    const bh = height(s, r0 * r0);
    trail.unshift([bx, bz, bh]);
    if (trail.length > 22) trail.pop();
    if (s >= 0 || trail.length > 1 && Math.hypot(trail[0][0] - trail[1][0], trail[0][2] - trail[1][2]) < 1e-5) trail.length = Math.min(trail.length, 1);
    const rowOf = (z) => clamp(Math.round(((z + R) / (2 * R)) * (NZ - 1)), 0, NZ - 1);
    const byRow = new Map();
    const put = (j, item) => { (byRow.get(j) || byRow.set(j, []).get(j)).push(item); };
    if (r0 > 0.05) for (let i = trail.length - 1; i >= 1; i--) put(rowOf(trail[i][1]), { p: trail[i], a: (1 - i / trail.length) * 0.5, r: 2.2 });
    put(rowOf(bz), { p: trail[0], a: 1, r: 6.5, ball: true });

    ctx.lineJoin = 'round';
    for (let j = 0; j < NZ; j++) {
      const z = -R + (2 * R * j) / (NZ - 1);
      const xm = Math.sqrt(Math.max(0, R * R - z * z));
      const n = Math.max(2, Math.floor((2 * xm) / dx));
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const x = -xm + (2 * xm * i) / n;
        pts.push(project(x, z, height(s, x * x + z * z)));
      }
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      const lineA = mix(0.22, 0.95, j / (NZ - 1));
      // occlude what lies behind, then draw the ridge
      ctx.lineTo(pts[pts.length - 1][0], H + 4); ctx.lineTo(pts[0][0], H + 4); ctx.closePath();
      ctx.fillStyle = bg; ctx.fill();
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.strokeStyle = rgb(col, lineA); ctx.lineWidth = (1.1 + 0.9 * (j / NZ)) * dpr; ctx.stroke();
      const items = byRow.get(j);
      if (items) for (const it of items) {
        const [x, y] = project(it.p[0], it.p[1], it.p[2]);
        const f = persp(it.p[1]);
        const r = it.r * f * dpr * (it.ball ? 1 : 0.9);
        if (it.ball) {
          const g = ctx.createRadialGradient(x, y - r * 0.2, 0, x, y - r * 0.2, r * 5);
          g.addColorStop(0, rgb(col, 0.5)); g.addColorStop(1, rgb(col, 0));
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - r * 0.2, r * 5, 0, 6.2832); ctx.fill();
          ctx.fillStyle = rgb(lerpC(col, BONE, 0.7), 1);
        } else ctx.fillStyle = rgb(col, it.a);
        ctx.beginPath(); ctx.arc(x, y - r * 0.2, r, 0, 6.2832); ctx.fill();
      }
    }
    // the near half of the rim, so the bowl has a clean edge
    const hr = height(s, R * R);
    ctx.beginPath();
    for (let k = 0; k <= 48; k++) {
      const th = (Math.PI * k) / 48;
      const [x, y] = project(R * Math.cos(th), R * Math.sin(th), hr);
      if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.strokeStyle = rgb(col, 0.95); ctx.lineWidth = 2 * dpr; ctx.stroke();
    return settle;
  }

  return {
    resize,
    setS(v) { s = v; },
    update(dt) { if (s < 0) ang += dt * (0.5 + 0.5 * Math.min(1, -s * 2)); draw(); },
    renderOnce() { trail.length = 0; draw(); },
  };
}
