// Hand-painted cards. Every row says which drawing stands where; the shader does the rest. Drawings live in one atlas (src/art, made by tools/pack.mjs).
import * as T from 'three';
import { U, hex, card, cardShadow } from './paint.js';

export const N = 32; // floats per card: iA..iH, see CARD_VS
const KIND = { plant: 0, leaf: 0, folk: 1, prop: 2, sky: 3 };
export class Cards {
  rows = 0; src = new Float32Array(N * 256); at = new T.Vector3(1e9, 0, 0); reach = [];
  constructor(atlas) { this.atlas = atlas; U.uAtlas.value.set(atlas.w, atlas.h); }
  has(name) { return !!this.atlas.s[name]; }
  size(name) { const r = this.atlas.s[name].r; return [r[2], r[3]]; }
  // x, y, z: where the foot stands; h or w: size in metres of the whole drawing (both: stretched to fit). mode 3 and 4 are turned by yaw
  add(o) {
    const a = this.atlas.s[o.art]; if (!a) throw Error('no drawing called ' + o.art); if ((this.rows + 1) * N > this.src.length) { const n = new Float32Array(this.src.length * 2); n.set(this.src); this.src = n; }
    const i = this.rows++; this.set(i, o.art, o); return i;
  }
  set(i, art, o) {
    const a = this.atlas.s[art], d = this.src, k = i * N, [x, y, w, h] = a.r, m = o.w && !(o.h && o.mode > 2.5) ? o.w / (w - 24) : (o.h || 1) / (h - 24), wide = o.w && o.h && o.mode > 2.5 ? o.w / (m * (w - 24)) : 1, c = o.tint ? (typeof o.tint === 'string' ? hex(o.tint) : o.tint) : [1, 1, 1], mid = o.mid;
    d.set([o.x, o.y, o.z, m, x, y, w, h, mid ? w / 2 : a.p, mid ? h / 2 : a.f + (o.sink || 0) * h, o.roll || 0, o.flip ? -1 : 1, (o.sx || 1) * wide, o.sy || 1, o.glow ? 4 : KIND[a.k], o.mode ?? 1, ...(a.m || [0, 0, 0, 0]), ...(a.e || [0, 0, 1, 1]), o.mode > 2.5 ? o.yaw || 0 : 0, 0, 0, o.phase ?? ((o.x * 7.3 + o.z * 3.1) % 6.283), ...c, o.alpha ?? 1], k);
  }
  mesh(order = 5) {
    const n = this.rows, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); this.src = this.src.slice(0, n * N); g.index = q.index; g.setAttribute('position', q.attributes.position); this.buf = new T.InstancedInterleavedBuffer(new Float32Array(n * N), N); this.buf.setUsage(T.DynamicDrawUsage); ['iA', 'iB', 'iC', 'iD', 'iE', 'iF', 'iG', 'iH'].forEach((k, i) => g.setAttribute(k, new T.InterleavedBufferAttribute(this.buf, 4, i * 4))); g.instanceCount = n;
    this.order = Uint32Array.from({ length: n }, (_, i) => i); this.key = new Float32Array(n); const m = new T.Mesh(g, card()); m.userData.sm = cardShadow(); m.frustumCulled = false; m.renderOrder = order; return m;
  }
  // farthest first: painted cards lie over what is behind them. bias: metres a row is pulled towards the reader in this order.
  // Walls that stand still come right after the clouds: they are long, and the depth buffer sorts out who is in front of them
  bias = new Map(); dirty = true;
  sort(p, force) { if (!force && !this.dirty && this.at.distanceToSquared(p) < .0016) return; this.dirty = false; this.at.copy(p); const s = this.src, k = this.key, n = k.length, d = this.buf.array; for (let i = 0; i < n; i++) { const o = i * N, a = s[o] - p.x, b = (s[o + 1] - p.y) * .35, c = s[o + 2] - p.z; k[i] = Math.sqrt(a * a + b * b + c * c) - (this.bias.get(i) || 0); if (s[o + 15] === 3) k[i] = 400 + Math.min(k[i], 200); } this.order.sort((a, b) => k[b] - k[a]); for (let i = 0; i < n; i++) { const o = this.order[i] * N; d.set(s.subarray(o, o + N), i * N); } this.buf.needsUpdate = true; }
}
