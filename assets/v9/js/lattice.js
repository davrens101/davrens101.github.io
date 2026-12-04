// Hero: a crystal lattice (mass-spring, CPU) with electrons. Hot: electrons scatter off the shaking lattice.
// Cool: lattice calms and electrons form pairs that glide. A schematic illustration, not a simulation of a real material.
import * as T from '../vendor/three.min.js';

// sRGB colours, written to the framebuffer as-is (the shaders skip colour management on purpose).
const PAPER = [239 / 255, 236 / 255, 228 / 255];
const INDIGO = [10 / 255, 15 / 255, 42 / 255];
const INK = [11 / 255, 14 / 255, 23 / 255];
const BLUE = [0.2, 0.34, 1.0];
const CORAL = [1.0, 0.42, 0.24];
const WARM = [1.0, 0.62, 0.18];
const CYAN = [0.38, 0.9, 1.0];
const AMBER = [1.0, 0.76, 0.16];

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const v3 = (a) => new T.Vector3(a[0], a[1], a[2]);
const mixv = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

const ATOM_VS = `
attribute vec3 aOffset; attribute vec2 aData;
uniform vec2 uFog;
varying vec3 vN; varying float vSp; varying float vE; varying float vFog;
void main(){
  float r = mix(0.33, 0.22, aData.x);
  vec4 mv = modelViewMatrix * vec4(position * r + aOffset, 1.0);
  vN = normalize(normalMatrix * position);
  vSp = aData.x; vE = aData.y;
  vFog = smoothstep(uFog.x, uFog.y, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const ATOM_FS = `
uniform vec3 uBg, uCA, uCB, uWarm, uRim; uniform float uCool;
varying vec3 vN; varying float vSp; varying float vE; varying float vFog;
void main(){
  vec3 n = normalize(vN);
  vec3 L = normalize(vec3(0.35, 0.65, 0.7));
  float dif = max(dot(n, L), 0.0);
  float fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.2);
  vec3 base = mix(uCA, uCB, vSp);
  base = mix(base, uWarm, clamp(vE, 0.0, 1.0) * 0.85);
  vec3 c = base * (0.5 + 0.7 * dif) + uRim * fres * uCool;
  c += vec3(1.0, 0.92, 0.8) * pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 22.0) * 0.28;
  c = mix(c, uBg, vFog * 0.82);
  gl_FragColor = vec4(c, 1.0);
}`;
const BOND_VS = `
attribute float aHeat; uniform vec2 uFog; varying float vH; varying float vF;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vH = aHeat; vF = smoothstep(uFog.x, uFog.y, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const BOND_FS = `
uniform vec3 uCol, uWarm; uniform float uA; varying float vH; varying float vF;
void main(){
  vec3 c = mix(uCol, uWarm, clamp(vH, 0.0, 1.0));
  float a = uA * (0.5 + vH * 1.4) * (1.0 - vF * 0.85);
  gl_FragColor = vec4(c, clamp(a, 0.0, 1.0));
}`;
const EL_VS = `
uniform float uPx, uSize; uniform vec2 uFog; varying float vF;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = clamp(uSize * uPx / -mv.z, 2.0, 64.0);
  vF = smoothstep(uFog.x, uFog.y, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const EL_FS = `
uniform float uPn, uCool; uniform vec3 uA, uC, uInk; varying float vF;
void main(){
  vec2 q = gl_PointCoord * 2.0 - 1.0; float d = length(q);
  if (d > 1.0) discard;
  float core = 1.0 - smoothstep(0.5, 0.62, d);
  float ring = smoothstep(0.5, 0.62, d) * (1.0 - smoothstep(0.72, 0.92, d)) * (1.0 - uCool);
  float halo = (1.0 - smoothstep(0.15, 1.0, d)) * uCool * 0.6;
  vec3 col = mix(uA, uC, uPn);
  float a = clamp(core + ring * 0.7 + halo, 0.0, 1.0);
  vec3 rgb = (col * (core + halo) + uInk * ring * 0.7) / max(a, 0.001);
  gl_FragColor = vec4(rgb, a * (1.0 - vF * 0.55));
}`;
const LINK_VS = `uniform vec2 uFog; varying float vF; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vF = smoothstep(uFog.x, uFog.y, -mv.z); gl_Position = projectionMatrix * mv; }`;
const LINK_FS = `uniform vec3 uCol; uniform float uA; varying float vF; void main(){ gl_FragColor = vec4(uCol, uA * (1.0 - vF * 0.6)); }`;

export function createLattice(canvas, { compact = false, still = false } = {}) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: !compact, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  let dprCap = compact ? 1.5 : 1.75;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(32, 1, 1, 120);
  const group = new T.Group();
  scene.add(group);

  // geometry of the crystal: rocksalt-like, two species
  const [NX, NY, NZ] = compact ? [9, 11, 4] : [18, 12, 7];
  const N = NX * NY * NZ;
  const offX = -(NX - 1) / 2, offY = -(NY - 1) / 2, offZ = -(NZ - 1) / 2;
  const sx = new Float32Array(N), sy = new Float32Array(N), sz = new Float32Array(N);
  const species = new Uint8Array(N);
  const nb = new Int32Array(N * 6).fill(-1);
  const idx = (i, j, k) => (i * NY + j) * NZ + k;
  const bondsA = [], bondsB = [];
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) {
    const n = idx(i, j, k);
    sx[n] = i + offX; sy[n] = j + offY; sz[n] = k + offZ;
    species[n] = (i + j + k) & 1;
    let c = 0;
    if (i > 0) nb[n * 6 + c++] = idx(i - 1, j, k);
    if (i < NX - 1) { nb[n * 6 + c++] = idx(i + 1, j, k); bondsA.push(n); bondsB.push(idx(i + 1, j, k)); }
    if (j > 0) nb[n * 6 + c++] = idx(i, j - 1, k);
    if (j < NY - 1) { nb[n * 6 + c++] = idx(i, j + 1, k); bondsA.push(n); bondsB.push(idx(i, j + 1, k)); }
    if (k > 0) nb[n * 6 + c++] = idx(i, j, k - 1);
    if (k < NZ - 1) { nb[n * 6 + c++] = idx(i, j, k + 1); bondsA.push(n); bondsB.push(idx(i, j, k + 1)); }
  }
  const NB = bondsA.length;
  const ux = new Float32Array(N), uy = new Float32Array(N), uz = new Float32Array(N);
  const vx = new Float32Array(N), vy = new Float32Array(N), vz = new Float32Array(N);
  const fx = new Float32Array(N), fy = new Float32Array(N), fz = new Float32Array(N);
  const heat = new Float32Array(N);

  // atoms (instanced icosahedra)
  const base = new T.IcosahedronGeometry(1, compact ? 1 : 2);
  const ageo = new T.InstancedBufferGeometry();
  ageo.setIndex(base.index);
  ageo.setAttribute('position', base.getAttribute('position'));
  const offAttr = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3);
  const dataAttr = new T.InstancedBufferAttribute(new Float32Array(N * 2), 2);
  offAttr.setUsage(T.DynamicDrawUsage); dataAttr.setUsage(T.DynamicDrawUsage);
  ageo.setAttribute('aOffset', offAttr); ageo.setAttribute('aData', dataAttr);
  ageo.instanceCount = N;
  const fog = new T.Vector2(20, 40);
  const bgU = v3(PAPER);
  const atomMat = new T.ShaderMaterial({
    vertexShader: ATOM_VS, fragmentShader: ATOM_FS,
    uniforms: { uBg: { value: bgU }, uCA: { value: v3(BLUE) }, uCB: { value: v3(CORAL) }, uWarm: { value: v3(WARM) }, uRim: { value: v3([0.2, 0.55, 0.95]) }, uCool: { value: 0 }, uFog: { value: fog } },
  });
  const atoms = new T.Mesh(ageo, atomMat);
  atoms.frustumCulled = false;
  group.add(atoms);

  // bonds
  const bpos = new T.BufferAttribute(new Float32Array(NB * 6), 3); bpos.setUsage(T.DynamicDrawUsage);
  const bheat = new T.BufferAttribute(new Float32Array(NB * 2), 1); bheat.setUsage(T.DynamicDrawUsage);
  const bgeo = new T.BufferGeometry();
  bgeo.setAttribute('position', bpos); bgeo.setAttribute('aHeat', bheat);
  const bondMat = new T.ShaderMaterial({
    vertexShader: BOND_VS, fragmentShader: BOND_FS, transparent: true, depthWrite: false,
    uniforms: { uCol: { value: v3(INK) }, uWarm: { value: v3(WARM) }, uA: { value: 0.22 }, uFog: { value: fog } },
  });
  const bonds = new T.LineSegments(bgeo, bondMat);
  bonds.frustumCulled = false;
  group.add(bonds);

  // electrons
  const NP = compact ? 22 : 30, NE = NP * 2;
  const hx = (NX - 1) / 2, hy = (NY - 1) / 2, hz = (NZ - 1) / 2;
  const wp = new Float32Array(NE * 3), wv = new Float32Array(NE * 3);
  const laneY = new Float32Array(NP), laneZ = new Float32Array(NP), cx = new Float32Array(NP), ph = new Float32Array(NP);
  const epos = new T.BufferAttribute(new Float32Array(NE * 3), 3); epos.setUsage(T.DynamicDrawUsage);
  const egeo = new T.BufferGeometry(); egeo.setAttribute('position', epos);
  const elMat = new T.ShaderMaterial({
    vertexShader: EL_VS, fragmentShader: EL_FS, transparent: true, depthTest: false, depthWrite: false,
    uniforms: { uPx: { value: 1000 }, uSize: { value: 0.4 }, uPn: { value: 0 }, uCool: { value: 0 }, uA: { value: v3(AMBER) }, uC: { value: v3(CYAN) }, uInk: { value: v3(INK) }, uFog: { value: fog } },
  });
  const electrons = new T.Points(egeo, elMat);
  electrons.frustumCulled = false; electrons.renderOrder = 3;
  group.add(electrons);
  const lpos = new T.BufferAttribute(new Float32Array(NP * 6), 3); lpos.setUsage(T.DynamicDrawUsage);
  const lgeo = new T.BufferGeometry(); lgeo.setAttribute('position', lpos);
  const linkMat = new T.ShaderMaterial({
    vertexShader: LINK_VS, fragmentShader: LINK_FS, transparent: true, depthTest: false, depthWrite: false,
    uniforms: { uCol: { value: v3(CYAN) }, uA: { value: 0 }, uFog: { value: fog } },
  });
  const links = new T.LineSegments(lgeo, linkMat);
  links.frustumCulled = false; links.renderOrder = 2;
  group.add(links);

  function rndDir(o, speed) {
    let x = Math.random() * 2 - 1, y = Math.random() * 2 - 1, z = Math.random() * 2 - 1;
    const l = Math.hypot(x, y, z) || 1;
    wv[o] = x / l * speed; wv[o + 1] = y / l * speed; wv[o + 2] = z / l * speed;
  }
  for (let e = 0; e < NE; e++) {
    wp[e * 3] = (Math.random() * 2 - 1) * hx; wp[e * 3 + 1] = (Math.random() * 2 - 1) * hy; wp[e * 3 + 2] = (Math.random() * 2 - 1) * hz;
    rndDir(e * 3, 2.6);
  }
  for (let p = 0; p < NP; p++) {
    laneY[p] = offY + 0.5 + Math.floor(Math.random() * (NY - 1));
    laneZ[p] = offZ + 0.5 + Math.floor(Math.random() * (NZ - 1));
    cx[p] = (Math.random() * 2 - 1) * hx; ph[p] = Math.random() * 6.283;
  }

  // state
  let cool = 0, pn = 0, time = 0, acc = 0, burstT = 0;
  let speed = 0, nx = 0, ny = 0, hasPtr = false, lastPtrT = -99, idle = 0, auto = 0, autoPhase = 0;
  let parX = 0, parY = 0, tparX = 0, tparY = 0;
  let aspect = 1, D = 35, steps = 4, posY = 1, lift = 0;
  const H = 1 / 120, K = 70, K0 = 8;
  const inv = new T.Matrix4();
  const ro = new T.Vector3(), rd = new T.Vector3();
  const frameDt = []; let qualityStep = 0;

  function applyCool() {
    const bg = mixv(PAPER, INDIGO, cool);
    bgU.set(bg[0], bg[1], bg[2]);
    atomMat.uniforms.uCool.value = cool;
    const a = mixv(BLUE, [0.42, 0.62, 1.0], cool); atomMat.uniforms.uCA.value.set(a[0], a[1], a[2]);
    const bc = mixv(INK, [0.55, 0.7, 1.0], cool); bondMat.uniforms.uCol.value.set(bc[0], bc[1], bc[2]);
    bondMat.uniforms.uA.value = mix(0.24, 0.3, cool);
    elMat.uniforms.uCool.value = cool;
    pn = smooth(0.45, 0.75, cool);
    elMat.uniforms.uPn.value = pn;
    elMat.uniforms.uSize.value = mix(0.4, 0.6, pn);
    linkMat.uniforms.uA.value = pn * 0.85;
  }
  applyCool();

  function ray() {
    group.updateMatrixWorld(true);
    inv.copy(group.matrixWorld).invert();
    const th = Math.tan(camera.fov * Math.PI / 360);
    ro.set(0, 0, D).applyMatrix4(inv);
    rd.set(nx * th * aspect, ny * th, -1).normalize().transformDirection(inv);
  }

  function step(h, strength, withRay) {
    const damp = mix(1.6, 0.45, cool), amp = mix(1.35, 0.22, cool) * Math.sqrt(h);
    for (let i = 0; i < N; i++) {
      const b = i * 6;
      let ax = -K0 * ux[i], ay = -K0 * uy[i], az = -K0 * uz[i];
      for (let c = 0; c < 6; c++) {
        const j = nb[b + c];
        if (j < 0) break;
        ax += K * (ux[j] - ux[i]); ay += K * (uy[j] - uy[i]); az += K * (uz[j] - uz[i]);
      }
      fx[i] = ax; fy[i] = ay; fz[i] = az;
    }
    if (withRay) {
      const t0 = -(ro.x * rd.x + ro.y * rd.y + ro.z * rd.z);
      const s2 = 2 * 1.5 * 1.5;
      for (let i = 0; i < N; i++) {
        const wx = sx[i] + ux[i] - ro.x, wy = sy[i] + uy[i] - ro.y, wz = sz[i] + uz[i] - ro.z;
        const t = wx * rd.x + wy * rd.y + wz * rd.z;
        const px = wx - t * rd.x, py = wy - t * rd.y, pz = wz - t * rd.z;
        const q = px * px + py * py + pz * pz;
        if (q > 16) continue;
        const dz = (t - t0) / 5;
        const g = strength * Math.exp(-q / s2 - 0.5 * dz * dz);
        fx[i] += g * (rd.x * 0.8 + px * 0.5); fy[i] += g * (rd.y * 0.8 + py * 0.5); fz[i] += g * (rd.z * 0.8 + pz * 0.5);
      }
    }
    for (let i = 0; i < N; i++) {
      const nxn = (Math.random() + Math.random() + Math.random() - 1.5) * 2;
      const nyn = (Math.random() + Math.random() + Math.random() - 1.5) * 2;
      const nzn = (Math.random() + Math.random() + Math.random() - 1.5) * 2;
      vx[i] += (fx[i] - damp * vx[i]) * h + amp * nxn;
      vy[i] += (fy[i] - damp * vy[i]) * h + amp * nyn;
      vz[i] += (fz[i] - damp * vz[i]) * h + amp * nzn;
      ux[i] += vx[i] * h; uy[i] += vy[i] * h; uz[i] += vz[i] * h;
      const m = ux[i] * ux[i] + uy[i] * uy[i] + uz[i] * uz[i];
      if (m > 1.7) { const s = 1.3 / Math.sqrt(m); ux[i] *= s; uy[i] *= s; uz[i] *= s; }
    }
  }

  function electrons_(dt) {
    const scat = mix(2.1, 0, smooth(0.2, 0.7, cool)), spd = mix(2.6, 3.2, cool);
    for (let e = 0; e < NE; e++) {
      const o = e * 3;
      wp[o] += wv[o] * dt; wp[o + 1] += wv[o + 1] * dt; wp[o + 2] += wv[o + 2] * dt;
      if (wp[o] > hx) { wp[o] = hx; wv[o] = -Math.abs(wv[o]); } else if (wp[o] < -hx) { wp[o] = -hx; wv[o] = Math.abs(wv[o]); }
      if (wp[o + 1] > hy) { wp[o + 1] = hy; wv[o + 1] = -Math.abs(wv[o + 1]); } else if (wp[o + 1] < -hy) { wp[o + 1] = -hy; wv[o + 1] = Math.abs(wv[o + 1]); }
      if (wp[o + 2] > hz) { wp[o + 2] = hz; wv[o + 2] = -Math.abs(wv[o + 2]); } else if (wp[o + 2] < -hz) { wp[o + 2] = -hz; wv[o + 2] = Math.abs(wv[o + 2]); }
      if (Math.random() < scat * dt) {
        rndDir(o, spd);
        if (pn < 0.3) { // a scattering event shakes the nearest atom
          const i = Math.max(0, Math.min(NX - 1, Math.round(wp[o] - offX)));
          const j = Math.max(0, Math.min(NY - 1, Math.round(wp[o + 1] - offY)));
          const k = Math.max(0, Math.min(NZ - 1, Math.round(wp[o + 2] - offZ)));
          const n = idx(i, j, k);
          vx[n] += (Math.random() - 0.5) * 2.4; vy[n] += (Math.random() - 0.5) * 2.4; vz[n] += (Math.random() - 0.5) * 2.4;
        }
      }
    }
    for (let p = 0; p < NP; p++) {
      cx[p] += 3 * dt; if (cx[p] > hx) cx[p] -= 2 * hx;
      ph[p] += 5 * dt;
      const a = p * 2 * 3, b = a + 3;
      const r = 0.3, cs = Math.cos(ph[p]) * r, sn = Math.sin(ph[p]) * r;
      const ax = cx[p] + 0.42, ay = laneY[p] + cs, az = laneZ[p] + sn;
      const bx = cx[p] - 0.42, by = laneY[p] - cs, bz = laneZ[p] - sn;
      const pa = epos.array, pl = lpos.array;
      pa[a] = mix(wp[a], ax, pn); pa[a + 1] = mix(wp[a + 1], ay, pn); pa[a + 2] = mix(wp[a + 2], az, pn);
      pa[b] = mix(wp[b], bx, pn); pa[b + 1] = mix(wp[b + 1], by, pn); pa[b + 2] = mix(wp[b + 2], bz, pn);
      if (pn > 0.98) { // locked in pairs: keep walkers on the pair so the transition reverses smoothly
        wp[a] = ax; wp[a + 1] = ay; wp[a + 2] = az; wp[b] = bx; wp[b + 1] = by; wp[b + 2] = bz;
      }
      const l = p * 6;
      const sep = Math.hypot(pa[a] - pa[b], pa[a + 1] - pa[b + 1], pa[a + 2] - pa[b + 2]);
      if (sep < 2 && pn > 0.01) { pl[l] = pa[a]; pl[l + 1] = pa[a + 1]; pl[l + 2] = pa[a + 2]; pl[l + 3] = pa[b]; pl[l + 4] = pa[b + 1]; pl[l + 5] = pa[b + 2]; }
      else { pl[l] = pl[l + 1] = pl[l + 2] = pl[l + 3] = pl[l + 4] = pl[l + 5] = 0; }
    }
    epos.needsUpdate = true; lpos.needsUpdate = true;
  }

  function upload() {
    const oa = offAttr.array, da = dataAttr.array, bp = bpos.array, bh = bheat.array;
    const base = (1 - cool) * 0.1;
    for (let i = 0; i < N; i++) {
      const x = sx[i] + ux[i], y = sy[i] + uy[i], z = sz[i] + uz[i];
      oa[i * 3] = x; oa[i * 3 + 1] = y; oa[i * 3 + 2] = z;
      const e = Math.min(1, Math.sqrt(ux[i] * ux[i] + uy[i] * uy[i] + uz[i] * uz[i]) * 1.7 + Math.sqrt(vx[i] * vx[i] + vy[i] * vy[i] + vz[i] * vz[i]) * 0.05 + base);
      heat[i] += (e - heat[i]) * 0.25;
      da[i * 2] = species[i]; da[i * 2 + 1] = heat[i];
    }
    for (let b = 0; b < NB; b++) {
      const i = bondsA[b], j = bondsB[b], o = b * 6;
      bp[o] = oa[i * 3]; bp[o + 1] = oa[i * 3 + 1]; bp[o + 2] = oa[i * 3 + 2];
      bp[o + 3] = oa[j * 3]; bp[o + 4] = oa[j * 3 + 1]; bp[o + 5] = oa[j * 3 + 2];
      bh[b * 2] = heat[i]; bh[b * 2 + 1] = heat[j];
    }
    offAttr.needsUpdate = true; dataAttr.needsUpdate = true; bpos.needsUpdate = true; bheat.needsUpdate = true;
  }

  function pose() {
    group.rotation.y = -0.55 + Math.sin(time * 0.17) * 0.1 + parX * 0.16;
    group.rotation.x = 0.28 + Math.sin(time * 0.13 + 1) * 0.04 - parY * 0.1;
    group.position.y = posY + lift * (1 - cool); // portrait: lattice rides high while the title sits low, then settles under the cold-state copy
  }

  function resize(w, h, dpr = 1) {
    aspect = w / h;
    const ratio = Math.min(dpr, dprCap);
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = aspect;
    lift = 0;
    if (aspect >= 1.15) { D = 37; posY = 1.0; group.position.set(Math.min(5.6, 3.3 * aspect - 0.5), posY, 0); }
    else if (aspect >= 0.8) { D = 37; posY = 2; group.position.set(1.5, posY, 0); }
    else { D = 58; posY = -1.0; lift = 10.5; group.position.set(0.3, posY + lift, 0); }
    camera.position.set(0, 0, D);
    camera.updateProjectionMatrix();
    fog.set(D - 7, D + 10);
    elMat.uniforms.uPx.value = h * ratio / (2 * Math.tan(camera.fov * Math.PI / 360));
  }

  function render() {
    pose();
    renderer.render(scene, camera);
  }

  function warm(n) {
    cool = 0; applyCool();
    for (let i = 0; i < n; i++) step(H, 0, false);
    for (let e = 0; e < 40; e++) electrons_(0.05);
    upload(); upload(); upload();
  }
  if (still) { warm(220); }

  return {
    get cool() { return cool; },
    setCool(c) { cool = Math.min(1, Math.max(0, c)); applyCool(); },
    pointer(x, y, inside) { // ndc, -1..1
      const now = performance.now() / 1000;
      if (inside) {
        const dx = x - nx, dy = y - ny;
        const dt = Math.max(0.008, now - lastPtrT);
        if (lastPtrT > -50) speed += (Math.min(6, Math.hypot(dx, dy) / dt) - speed) * 0.3;
        lastPtrT = now; nx = x; ny = y; hasPtr = true; idle = 0; auto = 0;
        tparX = x; tparY = y;
      } else hasPtr = false;
    },
    burst() { burstT = 0.22; },
    resize,
    render,
    renderOnce() { pose(); upload(); renderer.render(scene, camera); },
    update(dt) {
      dt = Math.min(dt, 0.05);
      time += dt;
      frameDt.push(dt); if (frameDt.length > 60) {
        const avg = frameDt.reduce((a, b) => a + b, 0) / frameDt.length; frameDt.length = 0;
        if (avg > 0.026 && qualityStep < 2) { qualityStep++; if (qualityStep === 1) { dprCap = 1; resize(canvas.clientWidth, canvas.clientHeight, 1); } else steps = 2; }
      }
      parX += (tparX - parX) * (1 - Math.exp(-dt * 3)); parY += (tparY - parY) * (1 - Math.exp(-dt * 3));
      const sNow = performance.now() / 1000;
      if (!hasPtr || sNow - lastPtrT > 1.2) { speed *= Math.exp(-dt * 4); idle += dt; if (idle > 1.5) { tparX *= Math.exp(-dt); tparY *= Math.exp(-dt); } }
      let live = hasPtr && sNow - lastPtrT < 0.6, strength = 7 + 14 * Math.min(1, speed / 3);
      if (!live && idle > 3.6 && auto <= 0) { auto = 1.7; autoPhase = Math.random() * 6.28; idle = -2; }
      if (auto > 0) {
        auto -= dt; const a = (1.7 - auto) * 2.1 + autoPhase;
        nx = Math.sin(a) * 0.42 + 0.3; ny = Math.cos(a * 0.8) * 0.3; live = true; strength = 9;
      }
      if (burstT > 0) { burstT -= dt; strength *= 5; live = true; }
      if (live) ray();
      acc += dt;
      let n = 0;
      while (acc >= H && n < steps) { step(H, strength, live); acc -= H; n++; }
      if (acc > H * 6) acc = 0;
      electrons_(dt);
      upload();
      render();
    },
    dispose() { renderer.dispose(); ageo.dispose(); bgeo.dispose(); egeo.dispose(); lgeo.dispose(); },
  };
}
