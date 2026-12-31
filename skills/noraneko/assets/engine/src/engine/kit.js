// Things to build a picture world from. Units are metres, x right, y up, the reader looks along -z.
// Trees, plants, people, boats and clouds are hand-painted cards (see art/sheets.json for the names); only the ground, the river, blankets and strings are geometry.
import * as T from 'three';
import { U, hex, land, landShadow, water, sky, foot, wire, halo, cloth, plain, plainShadow, falling } from './paint.js';
import { Cards } from './cards.js';
import { Folk } from './folk.js';
import { rnd, seed } from './textures.js';
import { ruler } from './ruler.js';

export const mix = (a, b, t) => a + (b - a) * t;
export const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rgb = c => typeof c === 'string' ? hex(c) : c, pick = L => L[rnd(L.length) | 0], INK = '#6a5f52';

export function createKit(scene, { atlas, height: H, shot, area = [-150, 120, -190, 40], level = -1e3, near = [0, -8] }) {
  const cards = new Cards(atlas), rugs = new Cards(atlas), folk = new Folk(cards), wires = [], lights = [], halos = [], nightOnly = new T.Group(), nightRows = [], extraFeet = [], kit = { cards, folk, H, rnd, seed, mix, sm, lights, nightOnly };
  // ---- the reference as a ruler: see ruler.js
  const R = ruler(shot); kit.at = (u, v, floor = H) => R.at(u, v, floor); kit.tall = R.tall; kit.eye = shot.p;

  // ---- ground and water
  kit.land = paint => { const [x0, x1, z0, z1] = area, n = 230, warp = (a, b, c) => i => { const t = i / n * 2 - 1, k = Math.sign(t) * (Math.abs(t) * .22 + Math.abs(t) ** 3 * .78); return t < 0 ? c + (c - a) * k : c + (b - c) * k; }, X = warp(x0, x1, near[0]), Z = warp(z0, z1, near[1]), p = [], N = [], m = [], tn = [], ix = [], v = new T.Vector3();
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = X(i), z = Z(j), e = .12, y = H(x, z); p.push(x, y, z); v.set(H(x - e, z) - H(x + e, z), 2 * e, H(x, z - e) - H(x, z + e)).normalize(); N.push(v.x, v.y, v.z); const q = paint?.(x, z, y) || {}; m.push(q.shade || 0, q.path || 0, q.paper ? 1 : 0, q.floor || 0); tn.push(...(q.tint ? rgb(q.tint) : [1, 1, 1]), q.floor2 || 0); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; ix.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('aM', new T.BufferAttribute(new Float32Array(m), 4)); g.setAttribute('aT', new T.BufferAttribute(new Float32Array(tn), 4)); g.setIndex(ix); const q = new T.Mesh(g, land()); q.userData.sm = landShadow(); q.frustumCulled = false; scene.add(q); return q; };
  kit.water = (y = level, [x0, x1, z0, z1] = area) => { const g = new T.PlaneGeometry(x1 - x0, z1 - z0, 60, 60).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2); g.setAttribute('aM', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4)); const q = new T.Mesh(g, water()); q.frustumCulled = false; scene.add(q); return q; };

  // ---- painted plants. art: a name from the atlas, h or w: metres
  kit.plant = (art, x, z, h, o = {}) => cards.add({ art, x, y: H(x, z) + (o.y || 0), z, h, flip: rnd() < .5, mode: 0, sink: .012, ...o });
  const puff = (x, y, z, w, sun, o = {}) => { const v = sun + rnd(-.16, .16), set = o.set === 'aqua' ? (v > .30 ? 'cool.' : 'deep.') : v > .56 ? 'sun.' : v > .24 ? 'cool.' : 'deep.', q = 1 + rnd(-.05, .05); return cards.add({ art: set + (rnd(4) | 0), x, y, z, w: w * 1.18, mid: 1, flip: rnd() < .5, roll: rnd(-.20, .20), sy: rnd(.94, 1.14), tint: o.tint || [q, 1 + rnd(-.03, .03), q], mode: 1 }); };
  // h: height of the crown centre, crown: half sizes, n: leaf clumps, trunk: 0 old and stout, 1 tall, 2 leaning left, 3 forked, 4 with a knot, 5 leaning right
  kit.tree = (x, z, o = {}) => { const y = H(x, z), h = o.h || 5, [cx, cy, cz] = o.crown || [2.4, 1.5, 2.1], n = o.n || 26, art = 'trunk.' + (o.trunk ?? (rnd(6) | 0)), flip = o.flip ?? rnd() < .5, lean = { 'trunk.2': -.10, 'trunk.5': .13 }[art] || 0, tall = (h + cy * .35) * 1.02, top = x + lean * tall * (flip ? -1 : 1);
    cards.add({ art, x, y, z, h: tall, flip, sink: .02, mode: 1, phase: 0, sx: o.stout || 1 }); const T0 = cards.rows - 1; cards.src[T0 * 32 + 14] = 2; // a trunk does not sway
    for (let i = 0; i < n; i++) { const a = i * 2.39996 + x, f = 1 - 2 * (i + .5) / n, q = Math.sqrt(1 - f * f), k = rnd(.66, 1), px = Math.cos(a) * q * k, pz = Math.sin(a) * q * k, py = f * k; if (py < -.2 && Math.abs(px) < .42 && rnd() < (o.open ?? .55)) continue; const sun = sm(-.85, .75, py * .85 + (px * U.uSun.value.x + pz * U.uSun.value.z) * .5); puff(top + px * cx, y + h + (o.up || .3) + py * cy, z + pz * cz, (o.size || 1.7) * rnd(.82, 1.25), sun, o); } };
  // loose clumps without trunks: far groves, hedges
  kit.grove = (pts, o = {}) => { for (const [x, z, s = 1] of pts) { const n = o.n || 4, y = H(x, z); for (let i = 0; i < n; i++) puff(x + rnd(-1, 1) * s, y + s * (.55 + i / n * 1.35) + rnd(-.2, .2), z + rnd(-.5, .5) * s, s * rnd(1.9, 2.6), i / n + .1, { set: rnd() < .5 ? 'aqua' : 'fresh', ...o }); } };
  kit.cloud = (az, el, s, o = {}) => { const a = az * Math.PI / 180, e = el * Math.PI / 180, D = 620; cards.add({ art: 'cloud.' + (o.n ?? (rnd(5) | 0)), x: kit.eye[0] + Math.sin(a) * Math.cos(e) * D, y: kit.eye[1] + Math.sin(e) * D, z: kit.eye[2] - Math.cos(a) * Math.cos(e) * D, w: s * D * .0175, mid: 1, mode: 2, flip: rnd() < .5, phase: 0, ...o }); };

  // ---- things: painted once, seen from the side they were painted
  kit.thing = (art, x, z, h, o = {}) => { const y = o.y ?? H(x, z), i = cards.add({ art, x, z, h: o.w ? undefined : h, mode: 1, phase: 0, ...o, y }); if (o.foot) extraFeet.push({ x, y, z, r: o.foot, d: o.footDepth || .5, q: o.footOn ?? 0, a: o.footA ?? .8 }); return i; };
  // ---- streets, walls and rooms: painted flats that stand still, like the pages of a pop-up book
  // x, z: middle of its foot. yaw 0 faces the reader, Math.PI / 2 faces +x. h and w together stretch the drawing, one of them keeps its shape
  kit.flat = (art, x, z, h, o = {}) => cards.add({ art, x, z, h, mode: 3, phase: 0, ...o, y: o.y ?? H(x, z) });
  // a house or box made of flats. x, z: middle of the front wall, w, d, h: metres. front, side, back: drawings, side walls a touch darker, roof: colour of the lid
  kit.block = (x, z, { front, side = front, back = side, w = 6, d = 5, h = 7, yaw = 0, y = H(x, z), roof = '#b9b2ad', shade = [.90, .925, .975], tint } = {}) => { const s = Math.sin(yaw), c = Math.cos(yaw), P = (a, b) => [x + a * c - b * s, z - a * s - b * c], put = (art, a, b, wide, turn, t) => { const [X, Z] = P(a, b); return kit.flat(art, X, Z, h, { w: wide, yaw: yaw + turn, y, tint: t }); }, rows = [put(front, 0, 0, w, 0, tint)]; if (side) rows.push(put(side, w / 2, d / 2, d, Math.PI / 2, shade), put(side, -w / 2, d / 2, d, -Math.PI / 2, shade)); if (back) rows.push(put(back, 0, d, w, Math.PI, shade)); if (roof) { const [X, Z] = P(0, d / 2); kit.slab(X, Z, { w: w * .985, d: d * .985, h: .05, y: y + h * .985, yaw, color: roof }); } return rows; };
  // a plain painted box: a step, a kerb, a counter, a table top. x, z: middle
  kit.slab = (x, z, { w = 1, d = 1, h = .1, y = H(x, z), yaw = 0, color = '#d9d4cc' } = {}) => { const g = new T.BoxGeometry(w, h, d).rotateY(yaw).translate(x, y + h / 2, z), n = g.attributes.position.count, C = new Float32Array(n * 3), k = rgb(color); for (let i = 0; i < n; i++) C.set(k, i * 3); g.setAttribute('aCol', new T.BufferAttribute(C, 3)); const m = new T.Mesh(g, plain()); m.userData.sm = plainShadow(); m.frustumCulled = false; scene.add(m); return m; };
  // a painted thing lying on the ground: a rug, a puddle, a crossing. w: metres across, the top of the drawing points away from the reader at yaw 0
  kit.lay = (art, x, z, w, o = {}) => rugs.add({ art, x, z, w, mode: 4, mid: 1, phase: 0, ...o, y: (o.y ?? H(x, z)) + .012 });
  // a crayon line along the ground: a kerb, a rail, the edge of a floor
  kit.line = (pts, c = INK, w = .02, lift = .03) => { for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], n = Math.max(2, Math.min(40, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.5))), P = Array.from({ length: n + 1 }, (_, k) => { const x = mix(a[0], b[0], k / n), z = mix(a[1], b[1], k / n); return [x, H(x, z) + lift, z]; }); for (let k = 1; k <= n; k++) kit.wire(P[k - 1], P[k], 0, c, w, 1); } };
  // somebody who walks to and fro between two places and back again: person({ ..., walk: kit.stroll([x, z], [x, z], metres a second, head start) })
  kit.stroll = ([x0, z0], [x1, z1], speed = .6, off = 0) => { const L = Math.hypot(x1 - x0, z1 - z0) || 1, yaw = Math.atan2(x1 - x0, z1 - z0); return t => { const d = ((t * speed + off) % (2 * L) + 2 * L) % (2 * L), back = d > L, k = (back ? 2 * L - d : d) / L, x = mix(x0, x1, k), z = mix(z0, z1, k); return [x, H(x, z), z, back ? yaw + Math.PI : yaw]; }; };
  // a cloth laid on the grass, following the ground
  kit.blanket = (x, z, w, d, yaw, c = '#7f9fdc') => { const a = Math.cos(yaw), b = Math.sin(yaw), g = new T.PlaneGeometry(1, 1, 14, 14), P = g.attributes.position, C = new Float32Array(P.count * 3), k = rgb(c); for (let i = 0; i < P.count; i++) { const p = P.getX(i) * w, q = -P.getY(i) * d, X = x + p * a + q * b, Z = z - p * b + q * a; P.setXYZ(i, X, H(X, Z) + .022, Z); C.set(k, i * 3); } const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * d); g.setAttribute('aCol', new T.BufferAttribute(C, 3)); const m = new T.Mesh(g, cloth()); m.frustumCulled = false; scene.add(m); return m; };
  // a crayon line in space: a leash, a rope. sag in metres
  kit.wire = (a, b, sag = 0, c = INK, w = .006, n = 14, group = scene) => wires.push({ a, b, sag, c: rgb(c), w, n, group });
  // paper lanterns that are only hung at night
  kit.lanterns = (a, b, n, sag = .7, size = .58) => { kit.wire(a, b, sag, '#4d4a4a', .008, 24, nightOnly); for (let i = 0; i < n; i++) { const t = (i + .5) / n, p = a.map((v, k) => mix(v, b[k], t)); p[1] -= sag * 4 * t * (1 - t); const y = p[1] - size * .92; nightRows.push(cards.add({ art: 'lantern.' + i % 2, x: p[0], y, z: p[2], h: size, glow: 1, mode: 0, phase: i })); const q = [p[0], y + size * .42, p[2]]; lights.push({ p: q, r: 4.6 }); halos.push([...q, .95]); } };
  kit.lamp = (x, y, z, r = 5, glow = 1) => { lights.push({ p: [x, y, z], r }); if (glow) halos.push([x, y, z, glow]); };

  // ---- people and animals. art: a set of drawings ("lady") or a single one ("reader"), turned: which side a single drawing shows, tall: share of the picture height, hat and all
  kit.person = o => { const p = o.at ? kit.at(...o.at) : [o.x, o.y ?? H(o.x, o.z), o.z], h = o.tall ? kit.tall(p, o.tall) : o.h, C = folk.add({ ...o, x: p[0], y: p[1], z: p[2], h }), wide = (cards.size(C.V[0][1])[0] - 24) * C.k / h; C.foot = o.foot || (C.lie ? [.48 * wide, .34] : [(C.sit ? .47 : .43) * wide, .46]); return C; };

  // a little heart that floats up from somebody who has been clicked
  const hearts = []; kit.love = C => { const h = hearts.reduce((a, b) => (a.t0 < b.t0 ? a : b)); h.t0 = U.uT.value; h.C = C; };
  kit.tick = (yaw = 0) => { for (const h of hearts) { const t = h.C ? (U.uT.value - h.t0) / 1.8 : 1, o = h.row * 32, d = cards.src; if (t >= 1) { if (d[o + 3]) { d[o + 3] = 0; cards.dirty = true; } continue; } const C = h.C, s = C.h * .22 * Math.sin(Math.min(1, t * 4) * 1.5708) * (1 - sm(.72, 1, t)), a = C.h * (.34 + Math.sin(t * 7) * .03); d[o] = (C.nx ?? C.x) + Math.cos(yaw) * a; d[o + 1] = (C.ny ?? C.y) + C.h * (.66 + t * .34); d[o + 2] = (C.nz ?? C.z) - Math.sin(yaw) * a + .3 * C.h * Math.cos(yaw); d[o + 3] = s / 165; cards.dirty = true; } };
  let drops = null; kit.weather = on => { if (on && !drops) { const n = 2600, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1), a = new Float32Array(n * 4); seed(29); for (let i = 0; i < a.length; i++) a[i] = rnd(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('iA', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = n; drops = new T.Mesh(g, falling()); drops.frustumCulled = false; drops.renderOrder = 9; scene.add(drops); } if (drops) drops.visible = !!on; };
  kit.night = on => { nightOnly.visible = on; for (const i of nightRows) cards.src[i * 32 + 31] = on ? 1 : 0; cards.dirty = true; };
  // characters are not part of the place, so they stay out of the measuring of what the reference shows
  kit.hideFolk = on => { for (const C of folk.list) cards.src[C.row * 32 + 31] = on ? 0 : 1; cards.sort(cards.at.clone(), true); };

  kit.finish = () => {
    const add = (g, m, s, o = {}) => { const q = new T.Mesh(g, m); q.frustumCulled = false; if (s) q.userData.sm = s; Object.assign(q, o); (o.parent || scene).add(q); return q; };
    kit.sky = add(new T.SphereGeometry(900, 48, 24), sky(), null, { renderOrder: 1 }); scene.add(nightOnly);
    for (let i = 0; i < 6; i++) hearts.push({ row: cards.add({ art: 'heart', x: 0, y: -50, z: 0, h: .1, mid: 1, glow: 1, mode: 2 }), t0: -9 }); for (const h of hearts) cards.src[h.row * 32 + 3] = 0;
    scene.add(cards.mesh()); cards.sort(new T.Vector3(...shot.p), true);
    if (rugs.rows) { const m = rugs.mesh(2); m.material.depthWrite = false; rugs.buf.array.set(rugs.src); rugs.buf.needsUpdate = true; scene.add(m); } // in the order they were laid, under everybody's shadow
    // blue patches under everybody, soft ones under things
    const quad = new T.PlaneGeometry(1, 1), F = folk.list.filter(c => !c.o.noFoot), M = F.length + extraFeet.length, fg = new T.InstancedBufferGeometry(); fg.index = quad.index; fg.setAttribute('position', quad.attributes.position); const fa = new T.InstancedBufferAttribute(new Float32Array(M * 4), 4), fb = new T.InstancedBufferAttribute(new Float32Array(M * 4), 4), fc = new T.InstancedBufferAttribute(new Float32Array(M * 2), 2); fa.setUsage(T.DynamicDrawUsage); fg.setAttribute('iA', fa); fg.setAttribute('iB', fb); fg.setAttribute('iC', fc); fg.instanceCount = M; add(fg, foot(), null, { renderOrder: 3 });
    const slope = (i, x, z, e, flat) => flat ? fc.setXY(i, 0, 0) : fc.setXY(i, (H(x + e, z) - H(x - e, z)) / (2 * e), (H(x, z + e) - H(x, z - e)) / (2 * e)); extraFeet.forEach((q, k) => { const i = F.length + k; fa.setXYZW(i, q.x + q.r * .12, q.y + .02, q.z + q.r * .04, q.r); fb.setXYZW(i, q.d, 0, q.a, q.q); slope(i, q.x, q.z, q.r * .5, q.q > 1.5); });
    // the drawings always face the reader, so their shadow lies across the line of sight
    kit.feet = (eye = { x: shot.p[0], z: shot.p[2] }) => { F.forEach((c, i) => { const x = c.nx ?? c.x, z = c.nz ?? c.z, y = c.ny ?? c.y; fa.setXYZW(i, x + c.h * .05, y + .022, z + c.h * .015, c.foot[0] * c.h); fb.setXYZW(i, c.foot[1], Math.atan2(eye.x - x, eye.z - z), c.o.stage ? .95 : .80, c.o.stage ? 1 : 0); slope(i, x, z, c.h * .3, c.o.stage); }); fa.needsUpdate = fb.needsUpdate = fc.needsUpdate = true; }; kit.feet();
    if (halos.length) { const g = new T.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('iA', new T.InstancedBufferAttribute(new Float32Array(halos.flat()), 4)); g.instanceCount = halos.length; add(g, halo(), null, { renderOrder: 7, parent: nightOnly }); }
    for (const grp of new Set(wires.map(w => w.group))) { const p = [], d = [], s = [], c = [], ix = []; for (const w of wires.filter(w => w.group === grp)) { const P = Array.from({ length: w.n + 1 }, (_, i) => { const t = i / w.n; return w.a.map((v, k) => mix(v, w.b[k], t) - (k === 1 ? w.sag * 4 * t * (1 - t) : 0)); }), o = p.length / 3; P.forEach((q, i) => { const e = P[Math.min(w.n, i + 1)], f = P[Math.max(0, i - 1)], l = Math.hypot(...e.map((v, k) => v - f[k])) || 1; for (const k of [1, -1]) { p.push(...q); d.push(...e.map((v, j) => (v - f[j]) / l)); s.push(k, w.w); c.push(...w.c); } }); for (let i = 0; i < w.n; i++) { const a = o + i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('aDir', new T.BufferAttribute(new Float32Array(d), 3)); g.setAttribute('aS', new T.BufferAttribute(new Float32Array(s), 2)); g.setAttribute('aCol', new T.BufferAttribute(new Float32Array(c), 3)); g.setIndex(ix); add(g, wire(), null, { parent: grp }); }
    kit.stats = { cards: cards.rows, folk: folk.list.length };
  };
  return kit;
}
