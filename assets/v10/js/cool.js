// The Cooldown scene. One WebGL canvas, GPU points, no libraries.
// A particle's state is a function of its depth (0 = 300 K, 5 = 0 ohm), not of time, so a single frame shows
// the whole descent: restless gas at the top, clusters, wires, a grid of cells, then a still condensate of pairs.
// The camera moves down with the scroll. It is an illustration of the idea, not a simulation of a real material.

const VIS = 1.15;                 // depth units visible in one screen
const D_TOP = -0.75, D_BOT = 5.75; // depth range the particles fill
const N_BAND = 3.3;               // condensate nodes start here (depth)
const LOG_T = [Math.log(300), Math.log(50), Math.log(4), Math.log(1), Math.log(0.01), Math.log(0.01)];

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

/** Accent colour at a depth: ember at the top, ice at the bottom. Mirrors the shader. */
export function accAt(d) {
  const t = smooth(0.2, 4.2, d);
  return [mix(1.0, 0.56, t), mix(0.44, 0.91, t), mix(0.2, 1.0, t)];
}
export function accHex(d) {
  return '#' + accAt(d).map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
}
/** Ambient temperature in kelvin at a depth (log interpolation between the stage temperatures). */
export function kelvinAt(d) {
  const c = clamp(d, 0, 5), i = Math.min(4, Math.floor(c)), f = c - i;
  return Math.exp(mix(LOG_T[i], LOG_T[i + 1], smooth(0, 1, f)));
}
export function fmtK(T) {
  if (T >= 100) return Math.round(T) + ' K';
  if (T >= 10) return Math.round(T) + ' K';
  if (T >= 1) return T.toFixed(1) + ' K';
  const mk = T * 1000;
  if (mk >= 10.5) return Math.round(mk) + ' mK';
  return '10 mK';
}

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const VS = `
precision highp float;
attribute vec4 aA;   // home xyz in [-1,1], rnd
attribute vec4 aB;   // hex cell centre (xy, lattice units), cell index, rnd2
attribute vec4 aC;   // condensate node xyz in [-1,1], pair sign
uniform float uT, uCam, uAsp, uYs, uPx, uLit, uHexA, uCs, uWs;
uniform vec2 uMouse;
uniform vec3 uTrail[10];
uniform vec4 uRip[3];
varying vec4 vCol;
varying float vB;
varying float vBead;

float h1(float n){ return fract(sin(n) * 43758.5453123); }
float h3(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
vec3 jit(float r, float f){
  float t = uT * f;
  return vec3(sin(t * 7.3 + r * 91.0), sin(t * 6.1 + r * 53.7 + 1.3), sin(t * 8.7 + r * 23.1 + 2.1))
       + 0.5 * vec3(sin(t * 17.0 + r * 7.0), sin(t * 15.3 + r * 31.0), sin(t * 19.1 + r * 11.0));
}

void main(){
  float rn = aA.w;
  float d0 = mix(${D_TOP.toFixed(2)}, ${D_BOT.toFixed(2)}, aA.y * 0.5 + 0.5);
  vec3 base = vec3(aA.x * uAsp * 1.2, -d0 * uYs, aA.z * 1.3);
  float m1 = smoothstep(0.35, 0.8, d0), m2 = smoothstep(1.35, 1.8, d0), m3 = smoothstep(2.35, 2.8, d0), m4 = smoothstep(3.35, 3.8, d0);
  float seed = aB.w;
  float tint0 = step(0.6, seed) * 0.85;

  // 300 K: restless gas
  vec3 p0 = base + jit(rn, 1.0) * 0.042 * (0.6 + 0.8 * seed) + vec3(sin(uT * 0.11 + rn * 40.0), cos(uT * 0.13 + rn * 20.0), 0.0) * 0.07;
  float b0 = 0.58;

  // 50 K: clusters
  vec3 cc = floor(base / uCs);
  vec3 cr = vec3(h3(cc), h3(cc + 7.7), h3(cc + 3.1));
  vec3 ctr = (cc + 0.5 + (cr - 0.5) * 0.5) * uCs;
  vec3 off = (base / uCs - cc - 0.5) * 2.0;
  off /= max(1.0, length(off));
  float rad = uCs * (0.10 + 0.12 * h3(cc + 1.9));
  vec3 p1 = ctr + off * rad * (1.0 + 0.07 * sin(uT * 1.3 + rn * 30.0)) + jit(rn, 0.7) * 0.008;
  float b1 = 0.8;

  // 4 K: wires
  float wid = floor(base.x / uWs);
  float wr = h1(wid * 17.31 + 4.1);
  float fy = fract(rn * 5.0 + uT * (0.05 + 0.07 * wr));
  vec3 p2 = vec3((wid + 0.5 + (wr - 0.5) * 0.6) * uWs + 0.012 * (seed - 0.5) + 0.03 * sin(base.y * 2.5 + uT * 0.35 + wid),
                 base.y + (0.5 - fy) * 1.3,
                 (h1(wid * 9.7 + 1.3) * 1.6 - 1.0) + 0.02 * aA.z);
  float pulse = pow(0.5 + 0.5 * sin(p2.y * 5.0 + uT * (1.6 + wr) + wid * 3.0), 8.0);
  float b2 = 0.5 + 1.1 * pulse;
  float tint2 = 0.25 + 0.75 * pulse;

  // 1 K: 127 cells, the first uLit of them lit
  float ang = fract(rn * 37.1) * 6.2831853;
  float u = fract(rn * 53.9 + 0.31);
  float hr = 1.0 / cos(mod(ang, 1.0471976) - 0.5235988);
  vec2 o = vec2(cos(ang), sin(ang)) * hr * 0.43 * sqrt(u);
  float idx = aB.z;
  float sm = smoothstep(idx - 0.2, idx + 0.8, uLit);
  float fl = sm * exp(-max(uLit - idx, 0.0) * 0.14);
  vec2 hp = (aB.xy + o) * uHexA;
  vec3 p3 = vec3(hp.x, -3.0 * uYs + hp.y, 0.02 * sin(uT * 0.8 + rn * 30.0) + sm * 0.1);
  float b3 = mix(0.16, 0.8, sm) + 1.4 * fl;
  float tint3 = mix(0.05, 0.95, sm);

  // 10 mK: a lattice of pairs moving in lockstep
  float dn = mix(${N_BAND.toFixed(2)}, ${D_BOT.toFixed(2)}, aC.y * 0.5 + 0.5);
  vec3 np = vec3(aC.x * uAsp * 1.2, -dn * uYs, aC.z * 1.3);
  float ph = uT * 0.5 + np.x * 0.9 + np.y * 0.6;
  vec3 wv = vec3(sin(np.x * 2.6 + np.y * 1.7 + uT * 0.9), sin(np.y * 2.2 - np.x * 1.4 + uT * 0.8), sin(np.z * 2.0 + uT * 0.7)) * 0.012;
  vec3 p4 = np + wv + aC.w * 0.024 * vec3(cos(ph), sin(ph), 0.3 * sin(ph * 0.7));
  float b4 = 0.95 + 0.3 * sin(ph * 2.0 + np.z * 2.0);
  float tint4 = aC.w < 0.0 ? 0.95 : 0.0;

  vec3 pos = mix(p0, p1, m1); pos = mix(pos, p2, m2); pos = mix(pos, p3, m3); pos = mix(pos, p4, m4);
  float br = mix(b0, b1, m1); br = mix(br, b2, m2); br = mix(br, b3, m3); br = mix(br, b4, m4);
  float tint = mix(tint0, 0.45, m1); tint = mix(tint, tint2, m2); tint = mix(tint, tint3, m3); tint = mix(tint, tint4, m4);

  float bd = step(0.985, h1(rn * 131.7 + 2.3));
  float zz = pos.z * mix(1.0, 0.25, bd);
  float pf = 3.2 / (3.2 - zz);
  vec2 rel = vec2(pos.x + uMouse.x * zz * 0.07, pos.y + uCam * uYs + uMouse.y * zz * 0.05);
  vec2 q = rel * pf;
  float dp = -pos.y / uYs;
  float cold = smoothstep(3.3, 3.9, dp);

  // the cursor is a heat source: it shakes the gas and flows smoothly through the condensate
  float H = 0.0; vec2 push = vec2(0.0);
  for (int i = 0; i < 10; i++) {
    vec3 tp = uTrail[i]; vec2 dd = q - tp.xy;
    float g = exp(-dot(dd, dd) * 7.0) * tp.z;
    H += g; push += dd * g;
  }
  vec2 dir = push / (H + 1e-3);
  vec2 kick = vec2(sin(uT * 43.0 + rn * 97.0), cos(uT * 37.0 + rn * 71.0)) * 0.05 * H;
  vec2 disp = (dir * 0.55 + kick) * H * (1.0 - cold) + dir * 0.28 * H * cold;
  float rg = 0.0;
  for (int i = 0; i < 3; i++) {
    vec4 rp = uRip[i]; vec2 dd = q - rp.xy;
    float L = length(dd) + 1e-4;
    float bnd = exp(-pow((L - rp.z * 1.15) / 0.09, 2.0)) * rp.w * exp(-rp.z * 1.3);
    disp += dd / L * bnd * 0.12; rg += bnd;
  }
  q += disp;
  float glow = H * mix(1.8, 0.9, cold) + rg * 1.5;

  float b = clamp(abs(zz) * 0.7, 0.0, 1.0);
  float sz = uPx * (1.0 + 2.0 * seed * seed * seed) * pf * (1.0 + 4.5 * b) * (1.0 + bd * 3.2) * (1.0 + 0.5 * glow);
  vec3 bone = vec3(0.93, 0.91, 0.86);
  float ac = smoothstep(0.2, 4.2, dp);
  vec3 acc = mix(vec3(1.0, 0.44, 0.2), vec3(0.56, 0.91, 1.0), ac);
  float tn = clamp(tint + glow * 0.5, 0.0, 1.0);
  vec3 col = mix(bone * 0.8, acc, tn);
  col += glow * 0.35 * mix(vec3(1.0), acc, 0.5);
  float alpha = br * mix(1.0, 0.32, b) * (1.0 + glow * 0.8) * (1.0 + bd * 0.6);
  vCol = vec4(col, alpha * 0.62);
  vB = b; vBead = bd;
  gl_PointSize = clamp(sz, 1.0, uPx * 13.0);
  gl_Position = vec4(q.x / uAsp, q.y, 0.0, 1.0);
}`;

const FS = `
precision mediump float;
varying vec4 vCol;
varying float vB;
varying float vBead;
void main(){
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(c, c);
  if (r2 > 1.0) discard;
  float r = sqrt(r2);
  float sharp = smoothstep(1.0, 0.3, r);
  float bokeh = smoothstep(1.0, 0.86, r) * (0.5 + 0.5 * r2);
  float a = mix(sharp, bokeh * 0.75, vB);
  float zc = sqrt(max(1.0 - r2, 0.0));
  vec3 n = vec3(c.x, -c.y, zc);
  vec3 L = normalize(vec3(-0.4, 0.55, 0.75));
  float dif = max(dot(n, L), 0.0);
  float spec = pow(dif, 28.0);
  float foc = 1.0 - vB;
  vec3 col = vCol.rgb * mix(1.0, 0.35 + 0.95 * dif, 0.55 * foc) + vec3(spec) * 0.55 * foc * (0.35 + vBead);
  gl_FragColor = vec4(col * a * vCol.a, 1.0);
}`;

/** Compile and link without reading status: with parallel shader compile the driver works off the main thread. */
function makeProgram(gl) {
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const p = gl.createProgram();
  const v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS);
  gl.attachShader(p, v); gl.attachShader(p, f);
  gl.bindAttribLocation(p, 0, 'aA'); gl.bindAttribLocation(p, 1, 'aB'); gl.bindAttribLocation(p, 2, 'aC');
  gl.linkProgram(p);
  return { p, v, f };
}

function checkProgram(gl, { p, v, f }) {
  for (const s of [v, f]) if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  return p;
}

const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));

/** 127 = the 7th centred hexagonal number: one cell, then rings of 6, 12, ..., 36. */
function hexCells() {
  const d = (k) => [Math.cos(Math.PI / 6 + (k % 6) * Math.PI / 3), Math.sin(Math.PI / 6 + (k % 6) * Math.PI / 3)];
  const cells = [[0, 0]];
  for (let r = 1; r <= 6; r++) for (let k = 0; k < 6; k++) for (let j = 0; j < r; j++) {
    const a = d(k), b = d(k + 2);
    cells.push([r * a[0] + j * b[0], r * a[1] + j * b[1]]);
  }
  return cells; // 127 entries
}

export async function createCool(canvas, { count = 36000, maxDpr = 2, still = false } = {}) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const par = gl.getExtension('KHR_parallel_shader_compile');
  const made = makeProgram(gl);
  if (par) for (let i = 0; i < 400 && !gl.getProgramParameter(made.p, par.COMPLETION_STATUS_KHR); i++) { if (gl.isContextLost()) return null; await tick(8); }
  const prog = checkProgram(gl, made);
  gl.useProgram(prog);
  const U = {};
  for (const n of ['uT', 'uCam', 'uAsp', 'uYs', 'uPx', 'uLit', 'uHexA', 'uCs', 'uWs', 'uMouse', 'uTrail', 'uRip']) U[n] = gl.getUniformLocation(prog, n);
  gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  gl.clearColor(0.02, 0.02, 0.02, 1);

  const buf = gl.createBuffer();
  let N = 0, drawN = 0, builtAsp = 0;
  const ys = 2 / VIS;

  function* buildSteps(asp) {
    const R = rng(20261204);
    const total = count - (count % 2);
    const homes = new Float32Array(total * 4);
    const d0s = new Float32Array(total);
    for (let i = 0; i < total; i++) {
      const y = R() * 2 - 1;
      homes[i * 4] = R() * 2 - 1; homes[i * 4 + 1] = y; homes[i * 4 + 2] = R() * 2 - 1; homes[i * 4 + 3] = R();
      d0s[i] = mix(D_TOP, D_BOT, y * 0.5 + 0.5);
    }
    yield;
    // condensate: pair the band particles by depth, give each pair one node of a cubic lattice
    const band = [];
    for (let i = 0; i < total; i++) if (d0s[i] >= N_BAND) band.push(i);
    band.sort((a, b) => d0s[a] - d0s[b]);
    const pairs = Math.floor(band.length / 2);
    const width = 2 * asp * 1.2, hgt = (D_BOT - N_BAND) * ys, dep = 2.6;
    const s = Math.cbrt(width * hgt * dep / Math.max(1, pairs));
    const nx = Math.max(2, Math.round(width / s)), ny = Math.max(2, Math.round(hgt / s)), nz = Math.max(2, Math.round(dep / s));
    const rows = [];
    for (let iy = 0; iy < ny; iy++) {
      const row = [];
      for (let ix = 0; ix < nx; ix++) for (let iz = 0; iz < nz; iz++) row.push([ix, iy, iz]);
      for (let k = row.length - 1; k > 0; k--) { const j = Math.floor(R() * (k + 1)); [row[k], row[j]] = [row[j], row[k]]; }
      rows.push(row);
    }
    const nodes = rows.flat();
    const node = new Float32Array(total * 4); // x, y, z, sign
    for (let k = 0; k < pairs; k++) {
      const nd = nodes[Math.min(nodes.length - 1, Math.floor(k * nodes.length / pairs))];
      for (let m = 0; m < 2; m++) {
        const i = band[2 * k + m];
        node[i * 4] = ((nd[0] + 0.5) / nx) * 2 - 1;
        node[i * 4 + 1] = ((nd[1] + 0.5) / ny) * 2 - 1;
        node[i * 4 + 2] = ((nd[2] + 0.5) / nz) * 2 - 1;
        node[i * 4 + 3] = m ? -1 : 1;
      }
    }
    yield;
    // units of two (a pair stays together) in random order, so drawing a prefix is a uniform sample
    const units = [];
    const inBand = new Set(band.slice(0, pairs * 2));
    const rest = [];
    for (let i = 0; i < total; i++) if (!inBand.has(i)) rest.push(i);
    for (let k = 0; k < pairs; k++) units.push([band[2 * k], band[2 * k + 1]]);
    for (let k = 0; k + 1 < rest.length; k += 2) units.push([rest[k], rest[k + 1]]);
    for (let k = units.length - 1; k > 0; k--) { const j = Math.floor(R() * (k + 1)); [units[k], units[j]] = [units[j], units[k]]; }
    yield;
    const cells = hexCells();
    const order = cells.map((_, i) => i);
    for (let k = order.length - 1; k > 0; k--) { const j = Math.floor(R() * (k + 1)); [order[k], order[j]] = [order[j], order[k]]; }
    const data = new Float32Array(units.length * 2 * 12);
    let w = 0;
    for (const u of units) for (const i of u) {
      const c = Math.floor(R() * 127);
      data.set(homes.subarray(i * 4, i * 4 + 4), w); w += 4;
      data[w++] = cells[c][0]; data[w++] = cells[c][1]; data[w++] = order[c]; data[w++] = R();
      data.set(node.subarray(i * 4, i * 4 + 4), w); w += 4;
    }
    N = units.length * 2; drawN = N; builtAsp = asp;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    for (let a = 0; a < 3; a++) { gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 4, gl.FLOAT, false, 48, a * 16); }
  }

  function build(asp) { const g = buildSteps(asp); while (!g.next().done); }

  const trail = new Float32Array(30);       // x, y, weight
  const rip = new Float32Array(12);         // x, y, age, amp
  const ripT0 = [-99, -99, -99];
  let ripI = 0, ringI = 1, last = [0, 0, 0], liveX = 0, liveY = 0, live = 0, mouseX = 0, mouseY = 0;
  let W = 1, H = 1, dpr = 1, asp = 1, cam = 0, lit = 0, time = 0, hotPx = 1;
  let quality = 1, slow = 0, frames = 0, running = false, raf = 0, lastNow = 0;

  function fit() {
    const cw = canvas.clientWidth || innerWidth, ch = canvas.clientHeight || innerHeight;
    dpr = Math.min(maxDpr, devicePixelRatio || 1) * quality;
    W = Math.max(2, Math.round(cw * dpr)); H = Math.max(2, Math.round(ch * dpr));
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    asp = cw / ch;
    gl.viewport(0, 0, W, H);
    hotPx = (H / 900) * 1.45;
  }

  function resize() {
    fit();
    if (!N || Math.abs(asp / builtAsp - 1) > 0.2) build(asp);
  }

  function draw() {
    const hexA = Math.min(0.123, asp * 0.16);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(U.uT, time); gl.uniform1f(U.uCam, cam); gl.uniform1f(U.uAsp, asp); gl.uniform1f(U.uYs, ys);
    gl.uniform1f(U.uPx, hotPx); gl.uniform1f(U.uLit, lit); gl.uniform1f(U.uHexA, hexA);
    gl.uniform1f(U.uCs, Math.min(0.5, 0.2 + asp * 0.2)); gl.uniform1f(U.uWs, Math.min(0.28, 0.1 + asp * 0.12));
    gl.uniform2f(U.uMouse, mouseX, mouseY);
    trail[0] = liveX; trail[1] = liveY; trail[2] = live;
    gl.uniform3fv(U.uTrail, trail);
    gl.uniform4fv(U.uRip, rip);
    gl.drawArrays(gl.POINTS, 0, drawN);
  }

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - lastNow) / 1000 || 0.016); lastNow = now;
    time += dt;
    const k = Math.exp(-dt * 1.7);
    for (let i = 1; i < 10; i++) trail[i * 3 + 2] *= k;
    live *= Math.exp(-dt * 3);
    for (let i = 0; i < 3; i++) { rip[i * 4 + 2] = time - ripT0[i]; rip[i * 4 + 3] = time - ripT0[i] < 2.6 ? 1 : 0; }
    draw();
    // adapt: a slow device draws fewer, then smaller canvases
    if (++frames > 20 && frames < 140) { slow += dt > 0.032 ? 1 : 0; }
    if (frames === 140) {
      if (slow > 50) { drawN = Math.max(8000, (drawN * 0.55) & ~1); quality = Math.max(0.6, quality * 0.8); resize(); }
    }
  }

  fit();
  const steps = buildSteps(asp);
  while (!steps.next().done) await tick();

  return {
    get count() { return N; },
    resize,
    setCam(d) { cam = d; },
    setLit(n) { lit = n; },
    setMouse(x, y) { mouseX = x; mouseY = y; },
    /** x, y in [-1, 1], y up. Leaves a short decaying trail of heat. */
    heat(x, y, strength = 1) {
      const qx = x * asp;
      liveX = qx; liveY = y; live = Math.max(live, 0.55 + 0.25 * strength);
      if (Math.hypot(qx - last[0], y - last[1]) > 0.045) {
        trail[ringI * 3] = qx; trail[ringI * 3 + 1] = y; trail[ringI * 3 + 2] = clamp(0.5 + strength * 0.4, 0.5, 1);
        ringI = ringI % 9 + 1; last = [qx, y, 0];
      }
    },
    ripple(x, y) {
      const i = ripI; ripI = (ripI + 1) % 3; ripT0[i] = time;
      rip[i * 4] = x * asp; rip[i * 4 + 1] = y; rip[i * 4 + 2] = 0; rip[i * 4 + 3] = 1;
    },
    start() { if (running) return; running = true; lastNow = performance.now(); raf = requestAnimationFrame(frame); },
    stop() { running = false; cancelAnimationFrame(raf); },
    renderOnce(t = 7.3) { time = t; draw(); },
    get running() { return running; },
    isLost() { return gl.isContextLost(); },
  };
}
