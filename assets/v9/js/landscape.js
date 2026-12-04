// The stage figure: a schematic energy landscape V(r) = 2 s r^2 + r^4 / 4 with s = T/Tc - 1.
// Above Tc (s > 0) one valley at the centre. Below Tc (s < 0) the valley becomes a ring of equivalent states.
// It is an illustration of the picture the theorem makes rigorous. It is not computed from the papers' functional.
import * as T from '../vendor/three.min.js';

const R = 2.6;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const height = (s, r) => { const r2 = r * r, V = 2 * s * r2 + 0.25 * r2 * r2; return 1.2 * Math.tanh(V / 4); };

const SURF_VS = `
uniform float uS; varying vec2 vP; varying vec3 vL;
void main(){
  vec2 p = position.xy; float r2 = dot(p, p);
  float V = 2.0 * uS * r2 + 0.25 * r2 * r2;
  float h = 1.2 * tanh(V / 4.0);
  vP = p; vL = vec3(p, h);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, h, 1.0);
}`;
const SURF_FS = `
uniform float uS, uBelow, uAbove, uR0; uniform float uR;
varying vec2 vP; varying vec3 vL;
float grid(float x){ float w = max(fwidth(x), 1e-4); float d = abs(fract(x - 0.5) - 0.5) / w; return 1.0 - min(d, 1.0); }
void main(){
  float r = length(vP);
  if (r > uR) discard;
  vec3 n = normalize(cross(dFdx(vL), dFdy(vL))); if (n.z < 0.0) n = -n;
  float dif = clamp(dot(n, normalize(vec3(0.35, 0.3, 0.9))), 0.0, 1.0);
  float t = clamp((vL.z + 0.6) / 1.8, 0.0, 1.0);
  vec3 lo = vec3(0.05, 0.09, 0.42), hi = vec3(1.0, 0.42, 0.24);
  vec3 col = mix(lo, hi, smoothstep(0.25, 1.0, t)) * (0.4 + 0.7 * dif);
  float ring = grid(r / 0.26);
  float ang = atan(vP.y, vP.x) * 7.639437; // 48 spokes
  float sp = grid(ang) * smoothstep(0.2, 0.7, r);
  float gl = max(ring * 0.9, sp * 0.55);
  col += gl * vec3(0.45, 0.7, 1.0) * 0.55;
  float w = exp(-pow((r - uR0) / 0.16, 2.0));
  col += uBelow * w * vec3(1.0, 0.85, 0.35) * 0.9;
  col += uAbove * exp(-r * r / 0.22) * vec3(0.38, 0.9, 1.0) * 0.7;
  float a = 1.0 - smoothstep(uR - 0.55, uR, r);
  gl_FragColor = vec4(col, a);
}`;
const GLOW_VS = `
attribute float aSize; attribute float aAlpha; uniform float uPx; varying float vA;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * uPx / -mv.z; vA = aAlpha; gl_Position = projectionMatrix * mv; }`;
const GLOW_FS = `
uniform vec3 uCol; varying float vA;
void main(){ float d = length(gl_PointCoord * 2.0 - 1.0); if (d > 1.0) discard; float g = pow(1.0 - d, 2.0) * vA; gl_FragColor = vec4(uCol, g); }`;
const BALL_VS = `varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const BALL_FS = `varying vec3 vN; void main(){ vec3 n = normalize(vN); float d = max(dot(n, normalize(vec3(0.3, 0.7, 0.7))), 0.0); float f = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.0); gl_FragColor = vec4(vec3(0.92, 0.97, 1.0) * (0.45 + 0.6 * d) + vec3(0.38, 0.9, 1.0) * f * 0.7, 1.0); }`;

export function createLandscape(canvas, { mobile = false } = {}) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  const dprCap = mobile ? 1.5 : 2;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(36, 1, 0.1, 60);

  const seg = mobile ? 130 : 200;
  const sGeo = new T.PlaneGeometry(2 * R, 2 * R, seg, seg);
  const sMat = new T.ShaderMaterial({
    vertexShader: SURF_VS, fragmentShader: SURF_FS, transparent: true, side: T.DoubleSide,
    uniforms: { uS: { value: 0.6 }, uBelow: { value: 0 }, uAbove: { value: 1 }, uR0: { value: 0 }, uR: { value: R } },
  });
  const surface = new T.Mesh(sGeo, sMat);
  surface.rotation.x = -Math.PI / 2;
  scene.add(surface);

  const ball = new T.Mesh(new T.SphereGeometry(0.12, 28, 20), new T.ShaderMaterial({ vertexShader: BALL_VS, fragmentShader: BALL_FS }));
  scene.add(ball);

  // glow: index 0 is the halo around the ball, 1.. are the trail along the ring
  const TRAIL = mobile ? 16 : 26, GN = TRAIL + 1;
  const gPos = new T.BufferAttribute(new Float32Array(GN * 3), 3); gPos.setUsage(T.DynamicDrawUsage);
  const gSize = new T.BufferAttribute(new Float32Array(GN), 1);
  const gAlpha = new T.BufferAttribute(new Float32Array(GN), 1); gAlpha.setUsage(T.DynamicDrawUsage);
  for (let i = 0; i < GN; i++) gSize.array[i] = i === 0 ? 0.9 : 0.34 * (1 - i / (GN * 1.15));
  const gGeo = new T.BufferGeometry();
  gGeo.setAttribute('position', gPos); gGeo.setAttribute('aSize', gSize); gGeo.setAttribute('aAlpha', gAlpha);
  const gMat = new T.ShaderMaterial({ vertexShader: GLOW_VS, fragmentShader: GLOW_FS, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uPx: { value: 800 }, uCol: { value: new T.Vector3(0.7, 0.92, 1.0) } } });
  const glow = new T.Points(gGeo, gMat);
  glow.frustumCulled = false;
  scene.add(glow);

  let s = 0.6, phi = 0.9, time = 0, px = 0, py = 0, tpx = 0, tpy = 0, D = 8;

  function place() {
    const below = smooth(0.02, 0.25, -s), above = smooth(-0.12, 0.1, s);
    const r0 = s < 0 ? 2 * Math.sqrt(-s) : 0;
    sMat.uniforms.uS.value = s; sMat.uniforms.uBelow.value = below; sMat.uniforms.uAbove.value = above; sMat.uniforms.uR0.value = r0;
    const wob = s > 0 ? 0.035 * Math.min(1, s * 2) : 0;
    const bx = r0 * Math.cos(phi) + wob * Math.cos(time * 5.3), bz = -r0 * Math.sin(phi) + wob * Math.sin(time * 4.1);
    const rb = Math.hypot(bx, bz);
    const by = height(s, rb) + 0.13;
    ball.position.set(bx, by, bz);
    const p = gPos.array, a = gAlpha.array;
    p[0] = bx; p[1] = by + 0.02; p[2] = bz; a[0] = 0.55;
    for (let i = 1; i < GN; i++) {
      const ang = phi - i * 0.085;
      const tx = r0 * Math.cos(ang), tz = -r0 * Math.sin(ang);
      p[i * 3] = tx; p[i * 3 + 1] = height(s, r0) + 0.1; p[i * 3 + 2] = tz;
      a[i] = below * 0.75 * (1 - i / GN);
    }
    gPos.needsUpdate = true; gAlpha.needsUpdate = true;
    const az = Math.sin(time * 0.22) * 0.22 + px * 0.28;
    camera.position.set(Math.sin(az) * 0.866 * D, 0.5 * D - py * 0.5, Math.cos(az) * 0.866 * D);
    camera.lookAt(0, -0.1 + 0.6 * smooth(-0.1, 1.1, s), 0);
  }

  function resize(w, h, dpr = 1) {
    const ratio = Math.min(dpr, dprCap);
    renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
    const aspect = w / h;
    camera.aspect = aspect; D = Math.max(6.6, 5.9 / (0.7 * Math.min(1, aspect)));
    camera.updateProjectionMatrix();
    gMat.uniforms.uPx.value = h * ratio / (2 * Math.tan(camera.fov * Math.PI / 360));
  }

  return {
    setS(v) { s = v; },
    pointer(x, y) { tpx = x; tpy = y; },
    resize,
    renderOnce() { place(); renderer.render(scene, camera); },
    update(dt) {
      dt = Math.min(dt, 0.05); time += dt;
      if (s < 0) phi += dt * 0.7;
      px += (tpx - px) * (1 - Math.exp(-dt * 3)); py += (tpy - py) * (1 - Math.exp(-dt * 3));
      place(); renderer.render(scene, camera);
    },
    dispose() { renderer.dispose(); sGeo.dispose(); gGeo.dispose(); },
  };
}
