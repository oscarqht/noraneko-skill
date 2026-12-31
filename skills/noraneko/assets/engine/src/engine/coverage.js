// What the reference really shows. Everything a reference camera can see is marked, then every point of the world
// learns how far it is from the nearest seen surface: exactly in a grid around the cameras, by direction beyond it.
// paint.js turns that distance into paint (near), a pencil sketch (further away) and bare paper (far).
import * as T from 'three';
import { U } from './paint.js';

const NEAR = 64, PAD = 8, W = 900, AZ = 720, EL = 360, TAU = Math.PI * 2;

// Squared distance along one line of cells (Felzenszwalb and Huttenlocher).
const v = new Int32Array(4096), z = new Float64Array(4097);
function line(f, n, out) {
  let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
  for (let q = 1; q < n; q++) {
    let s;
    do { const p = v[k]; s = (f[q] + q * q - f[p] - p * p) / (2 * (q - p)); } while (s <= z[k] && --k >= 0);
    v[++k] = q; z[k] = s; z[k + 1] = 1e20;
  }
  for (let q = 0, j = 0; q < n; q++) { while (z[j + 1] < q) j++; out[q] = (q - v[j]) ** 2 + f[v[j]]; }
}
function alongAxes(grid, N, fn) {
  const step = [1, N[0], N[0] * N[1]], m = Math.max(...N), f = new Float32Array(m), out = new Float32Array(m);
  for (let a = 0; a < 3; a++) {
    const [b, c] = [0, 1, 2].filter(k => k !== a);
    for (let j = 0; j < N[c]; j++) for (let i = 0; i < N[b]; i++) {
      const o = i * step[b] + j * step[c];
      for (let k = 0; k < N[a]; k++) f[k] = grid[o + k * step[a]];
      fn(f, N[a], out);
      for (let k = 0; k < N[a]; k++) grid[o + k * step[a]] = out[k];
    }
  }
}
// The same distance in degrees of direction. The azimuth wraps around, so each row is measured on two turns.
function directions(map) {
  const f = new Float32Array(AZ * 2), out = new Float32Array(AZ * 2);
  for (let y = 0; y < EL; y++) { for (let x = 0; x < AZ * 2; x++) f[x] = map[y * AZ + (x + AZ / 2) % AZ]; line(f, AZ * 2, out); for (let x = 0; x < AZ; x++) map[y * AZ + x] = out[x + AZ / 2]; }
  for (let x = 0; x < AZ; x++) { for (let y = 0; y < EL; y++) f[y] = map[y * AZ + x]; line(f, EL, out); for (let y = 0; y < EL; y++) map[y * AZ + x] = out[y]; }
  for (let i = 0; i < map.length; i++) map[i] = Math.min(1.6, Math.sqrt(map[i]) * TAU / AZ);
}
function texture(t, format, wrap) {
  t.format = format; t.type = T.HalfFloatType; t.minFilter = t.magFilter = T.LinearFilter; if (wrap) t.wrapS = T.RepeatWrapping;
  t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

function cameraOf(shot) {
  const cam = new T.PerspectiveCamera(shot.f, shot.a || 16 / 9, .15, 4200);
  cam.rotation.order = 'YXZ'; cam.position.set(...shot.p);
  const d = new T.Vector3(...shot.t).sub(cam.position).normalize();
  cam.rotation.set(Math.asin(d.y), Math.atan2(-d.x, -d.z), shot.roll || 0);
  cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  return cam;
}

// World position of every pixel of one reference camera, NaN where it sees the sky.
function visiblePoints(renderer, page, scene, pack, cam) {
  const h = Math.round(W / cam.aspect), px = new Uint8Array(W * h * 4), at = new Float32Array(W * h * 3).fill(NaN), p = new T.Vector3();
  const rt = new T.WebGLRenderTarget(W, h, { count: 3, depthTexture: new T.DepthTexture(W, h) });
  const flat = new T.WebGLRenderTarget(W, h, { depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
  page.layers(scene, cam, rt);
  pack.uniforms.d.value = rt.depthTexture; page.pass(pack, flat);
  renderer.readRenderTargetPixels(flat, 0, 0, W, h, px);
  for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4; if (px[i + 3] < 128) continue;
    const d = px[i] / 255 + px[i + 1] / 65025 + px[i + 2] / 16581375;
    p.set((x + .5) / W * 2 - 1, (y + .5) / h * 2 - 1, d * 2 - 1).unproject(cam).toArray(at, (y * W + x) * 3);
  }
  renderer.setRenderTarget(null); rt.depthTexture.dispose(); rt.dispose(); flat.dispose();
  return { at, h, eye: cam.position };
}

export function measureCoverage(renderer, page, scene, shots, maxCells = 1.5e6) {
  const on = U.uDream.value.x; U.uDream.value.x = 0;
  page.shadows(scene); // the materials cannot draw without their shadow map
  const pack = new T.ShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, uniforms: { d: { value: null } },
    vertexShader: 'out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: 'in vec2 v;out vec4 o;uniform highp sampler2D d;void main(){float z=texture(d,v).r;vec3 e=fract(z*vec3(1.,255.,65025.));e.xy-=e.yz/255.;o=vec4(e,z<.9999999?1.:0.);}' });
  const views = shots.map(s => visiblePoints(renderer, page, scene, pack, cameraOf(s)));
  pack.dispose(); U.uDream.value.x = on;

  // The grid covers what the cameras see within NEAR metres.
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], grow = q => { for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], q[k]); hi[k] = Math.max(hi[k], q[k]); } };
  for (const { at, eye } of views) { const e = eye.toArray(), q = [0, 0, 0]; grow(e); for (let i = 0; i < at.length; i += 3) { q[0] = at[i]; q[1] = at[i + 1]; q[2] = at[i + 2]; if (Math.hypot(q[0] - e[0], q[1] - e[1], q[2] - e[2]) < NEAR) grow(q); } }
  const size = lo.map((a, k) => hi[k] - a + PAD * 2), cell = Math.max(.5, Math.cbrt(size[0] * size[1] * size[2] / maxCells)), N = size.map(s => Math.ceil(s / cell)), min = lo.map(a => a - PAD);
  const seen = new Float32Array(N[0] * N[1] * N[2]).fill(1e12), far = new Float32Array(AZ * EL).fill(1e12);
  const centre = views.reduce((c, q) => c.addScaledVector(q.eye, 1 / views.length), new T.Vector3()); let points = 0, beyond = 0;
  const mark = (x, y, w) => {
    const a = Math.floor((x - min[0]) / cell), b = Math.floor((y - min[1]) / cell), c = Math.floor((w - min[2]) / cell);
    if (a >= 0 && b >= 0 && c >= 0 && a < N[0] && b < N[1] && c < N[2]) { seen[a + N[0] * (b + N[1] * c)] = 0; points++; return; }
    x -= centre.x; y -= centre.y; w -= centre.z; const i = Math.floor((Math.atan2(x, -w) / TAU + .5) * AZ) % AZ, j = Math.min(EL - 1, Math.floor((Math.asin(y / Math.hypot(x, y, w)) / Math.PI + .5) * EL));
    far[j * AZ + i] = 0; beyond++;
  };
  for (const { at, h, eye } of views) for (let i = 0; i < W * h; i++) {
    const a = i * 3, x = at[a], y = at[a + 1], w = at[a + 2]; if (x !== x) continue; mark(x, y, w);
    const b = a + W * 3; if (!(b < at.length) || at[b] !== at[b]) continue; // flat ground far away: fill the gap to the next pixel row
    const gap = Math.hypot(at[b] - x, at[b + 1] - y, at[b + 2] - w), n = Math.ceil(gap / cell);
    if (n > 1 && gap < .12 * Math.hypot(x - eye.x, y - eye.y, w - eye.z)) for (let k = 1; k < n; k++) mark(x + (at[b] - x) * k / n, y + (at[b + 1] - y) * k / n, w + (at[b + 2] - w) * k / n);
  }

  const share = seen.reduce((s, d) => s + (d === 0), 0) / seen.length;
  alongAxes(seen, N, line);
  for (let i = 0; i < seen.length; i++) seen[i] = Math.min(60, Math.sqrt(seen[i]) * cell);
  for (let k = 0; k < 2; k++) alongAxes(seen, N, (f, n, out) => { for (let i = 0; i < n; i++) out[i] = (f[Math.max(0, i - 1)] + 2 * f[i] + f[Math.min(n - 1, i + 1)]) / 4; });
  if (beyond) directions(far); else far.fill(1.6);

  const half = a => Uint16Array.from(a, T.DataUtils.toHalfFloat);
  U.uCovT.value = texture(new T.Data3DTexture(half(seen), ...N), T.RedFormat); U.uCovO.value.set(...min); U.uCovS.value.set(...N).multiplyScalar(cell);
  U.uFarT.value = texture(new T.DataTexture(half(far), AZ, EL), T.RedFormat, true); U.uFarC.value.set(centre.x, centre.y, centre.z, beyond ? 1 : 0);
  U.uEyeN.value = Math.min(12, shots.length); for (let i = 0; i < U.uEyeN.value; i++) { U.uEye.value[i].set(...shots[i].p); const k = cameraOf(shots[i]); U.uRefM.value[i].multiplyMatrices(k.projectionMatrix, new T.Matrix4().extractRotation(k.matrixWorldInverse)); }
  return { points, beyond, cell: +cell.toFixed(2), grid: N, share: +share.toFixed(4) };
}
