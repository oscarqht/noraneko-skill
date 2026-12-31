// Paper, noise and brush marks are generated here. The drawings themselves come from the hand-painted atlas (art/sheets, packed by tools/pack.mjs).
import * as T from 'three';

let sd = 7;
export const seed = s => { sd = (s * 7919) % 2147483646 + 1; };
export const rnd = (a = 1, b) => { sd = (sd * 16807) % 2147483647; const r = sd / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
const cnv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;

// ---- tileable value noise
function layer(S, n, s, out, amp) {
  seed(s); const g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) g[i] = rnd();
  const ia = new Int32Array(S), ib = new Int32Array(S), f = new Float32Array(S);
  for (let x = 0; x < S; x++) { const u = x / S * n, i = Math.floor(u), t = u - i; ia[x] = i % n; ib[x] = (i + 1) % n; f[x] = t * t * (3 - 2 * t); }
  for (let y = 0; y < S; y++) { const a = ia[y] * n, b = ib[y] * n, v = f[y]; for (let x = 0; x < S; x++) { const p = g[a + ia[x]], q = g[a + ib[x]], r = g[b + ia[x]], w = g[b + ib[x]], u = f[x]; out[y * S + x] += amp * (p + (q - p) * u + (r - p + (p - q - r + w) * u) * v); } }
}
function fbm(S, n, oct, s, gain = .5) { const o = new Float32Array(S * S); let a = 1; for (let k = 0; k < oct; k++) { layer(S, n << k, s + k * 31, o, a); a *= gain; } return o; }
// mean 0.5, chosen contrast
function level(a, dev = .17) { let m = 0, v = 0; for (const x of a) m += x; m /= a.length; for (const x of a) v += (x - m) ** 2; v = Math.sqrt(v / a.length) || 1; for (let i = 0; i < a.length; i++) a[i] = clamp(.5 + (a[i] - m) / v * dev); return a; }
function rgba(S, [r, g, b, a], aniso = 4) {
  const d = new Uint8Array(S * S * 4); for (let i = 0; i < S * S; i++) { d[i * 4] = r[i] * 255; d[i * 4 + 1] = g[i] * 255; d[i * 4 + 2] = b[i] * 255; d[i * 4 + 3] = a[i] * 255; }
  return done(new T.DataTexture(d, S, S), aniso, true);
}
function done(t, aniso, wrap) { t.wrapS = t.wrapT = wrap ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t; }

// R broad wash, G wash with folds, B watercolour blooms (cells with pooled rims), A fine mottling
export function noiseTexture() {
  const S = 512, a = level(fbm(S, 4, 6, 11)), w = level(fbm(S, 5, 4, 57), .2), g0 = fbm(S, 8, 5, 91), g = new Float32Array(S * S), b = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, dx = (w[i] - .5) * 90 | 0, dy = (a[i] - .5) * 90 | 0; g[i] = g0[((y + dy + S) % S) * S + (x + dx + S) % S]; }
  // blooms: distance to the second nearest minus the nearest of jittered points, warped
  const n = 9; seed(5); const px = [], py = [], pv = []; for (let i = 0; i < n * n; i++) { px.push(rnd()); py.push(rnd()); pv.push(rnd()); }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, u = (x + (a[i] - .5) * 60) / S * n, v = (y + (w[i] - .5) * 60) / S * n, cu = Math.floor(u), cv = Math.floor(v); let d1 = 9, d2 = 9, id = 0;
    for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const q = ((cv + j + n) % n) * n + (cu + k + n) % n, ex = cu + k + px[q] - u, ey = cv + j + py[q] - v, d = ex * ex + ey * ey; if (d < d1) { d2 = d1; d1 = d; id = q; } else if (d < d2) d2 = d; }
    const e = Math.sqrt(d2) - Math.sqrt(d1); b[i] = pv[id] * .75 + .35 * Math.exp(-e * 9); }
  return rgba(S, [a, level(g), level(b, .2), level(fbm(S, 40, 4, 23, .7), .19)]);
}

// R paper relief (cold press), G crayon tooth, B pigment specks, A soft unevenness of the sheet
export function paperTexture() {
  const S = 512, r = fbm(S, 84, 3, 301, .62), t = fbm(S, 150, 2, 411, .8), s = fbm(S, 118, 2, 521, .9), m = fbm(S, 6, 4, 611), g = new Float32Array(S * S), b = new Float32Array(S * S);
  level(r, .2); level(t, .22); level(s, .2);
  for (let i = 0; i < S * S; i++) { g[i] = r[i] * .55 + t[i] * .45; b[i] = Math.max(0, s[i] - .5) * 1.7 + .25 * r[i]; }
  return rgba(S, [r, level(g, .24), level(b, .2), level(m, .2)], 1);
}

// ---- brush marks, tileable. R short level dashes (water), G slanting dabs (grass), B pencil hatching, A round dabs (leaves, stone)
export function strokeTexture() {
  const S = 1024, seedAll = [71, 137, 211, 307], out = [];
  const wrapDraw = (g, x, y, r, f) => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { if (x + ox < -r || x + ox > S + r || y + oy < -r || y + oy > S + r) continue; g.save(); g.translate(x + ox, y + oy); f(); g.restore(); } };
  const make = (k, f) => { seed(seedAll[k]); const c = cnv(S), g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = 'rgb(128,128,128)'; g.fillRect(0, 0, S, S); f(g); const d = g.getImageData(0, 0, S, S).data, o = new Float32Array(S * S); for (let i = 0; i < S * S; i++) o[i] = d[i * 4] / 255; out.push(o); };
  const lens = (g, l, w) => { g.beginPath(); g.moveTo(-l / 2, 0); g.quadraticCurveTo(-l * .1, -w, l / 2, -w * .1); g.quadraticCurveTo(l * .1, w * .9, -l / 2, 0); g.fill(); };
  make(0, g => { for (let i = 0; i < 2300; i++) { const l = rnd(34, 120), w = rnd(3.5, 9), v = rnd() < .5 ? rnd(0, 90) : rnd(170, 255), a = rnd(.35, .85), t = rnd(-.05, .05); wrapDraw(g, rnd(S), rnd(S), l, () => { g.rotate(t); g.fillStyle = `rgba(${v},${v},${v},${a})`; lens(g, l, w); }); } });
  make(1, g => { for (let i = 0; i < 5200; i++) { const l = rnd(20, 58), w = rnd(3, 8.5), v = rnd() < .5 ? rnd(0, 95) : rnd(165, 255), a = rnd(.25, .7), t = -1.05 + rnd(-.3, .3); wrapDraw(g, rnd(S), rnd(S), l, () => { g.rotate(t); g.fillStyle = `rgba(${v},${v},${v},${a})`; lens(g, l, w); }); } });
  make(2, g => { g.lineCap = 'round'; for (let i = 0; i < 2600; i++) { const l = rnd(90, 260), v = rnd() < .6 ? rnd(0, 80) : rnd(180, 255), a = rnd(.1, .36), t = rnd(-.09, .09), b = rnd(-7, 7), w = rnd(1.1, 3); wrapDraw(g, rnd(S), rnd(S), l, () => { g.rotate(t); g.strokeStyle = `rgba(${v},${v},${v},${a})`; g.lineWidth = w; g.beginPath(); g.moveTo(-l / 2, 0); g.quadraticCurveTo(0, b, l / 2, 0); g.stroke(); }); } });
  make(3, g => { for (let i = 0; i < 4200; i++) { const r = rnd(9, 26), v = rnd(0, 255), a = rnd(.2, .55), t = rnd(6.28), k = rnd(.55, .9); wrapDraw(g, rnd(S), rnd(S), r * 2, () => { g.rotate(t); g.fillStyle = `rgba(${v},${v},${v},${a})`; g.beginPath(); g.ellipse(0, 0, r, r * k, 0, 0, 6.3); g.fill(); g.strokeStyle = `rgba(0,0,0,${a * .35})`; g.lineWidth = 1.6; g.stroke(); }); } });
  return rgba(S, out, 8);
}

// ---- the hand-painted atlas. Pictures arrive inside the bundle; nothing is fetched
export async function paintedTexture(bytes, { wrap = false, premultiply = false, red = false, aniso = 8 } = {}) {
  const u = URL.createObjectURL(new Blob([bytes], { type: 'image/webp' })), i = new Image(); i.src = u; await i.decode(); URL.revokeObjectURL(u);
  const t = new T.Texture(i); t.format = red ? T.RedFormat : T.RGBAFormat; t.flipY = false; t.premultiplyAlpha = premultiply; t.colorSpace = T.NoColorSpace; t.unpackAlignment = 1; return done(t, aniso, wrap);
}
