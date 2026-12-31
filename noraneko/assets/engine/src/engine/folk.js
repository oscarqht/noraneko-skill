// Everybody in a picture world is a hand-painted figure that turns with the reader: up to five drawings, front, three-quarter, side, back three-quarter, back.
// The face never changes, whatever the reference shows: two fat white sausage lips and two tiny black dots. The atlas knows where they are, so the lips can chew and pout.
import { N } from './cards.js';
const S = Math.sin, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, wrap = a => Math.atan2(S(a), Math.cos(a));
// views: [direction the drawing is seen from in degrees, 0 = its front, + = its left hand side is nearer to us, drawing, mirrored]. The sheets show everybody turned to the left edge of the page.
const FULL = n => [[0, n + '.0', 0], [45, n + '.1', 0], [90, n + '.2', 0], [135, n + '.3', 0], [180, n + '.4', 0], [-45, n + '.1', 1], [-90, n + '.2', 1], [-135, n + '.3', 1]];
// somebody drawn only once: turned (degrees) says which side the drawing shows, and it simply mirrors
const ONCE = (n, turned) => turned ? [[Math.abs(turned), n, turned > 0 ? 0 : 1], [-Math.abs(turned), n, turned > 0 ? 1 : 0]] : [[0, n, 0]];
// somebody lying down: from the front, from the feet, from behind, from behind the head
const LIE = n => [[0, n + '.0', 0], [62, n + '.1', 0], [180, n + '.2', 0], [-112, n + '.3', 0]];

export class Folk {
  list = [];
  constructor(cards) { this.cards = cards; }
  add(o) {
    const c = this.cards, set = o.art, V = c.has(set + '.4') ? FULL(set) : c.has(set + '.0') ? LIE(set) : ONCE(set, o.turned || 0), first = V[0][1], ref = c.atlas.s[first], h = o.h || 1.6, i = this.list.length;
    // every view keeps the scale of the first one, so nobody grows while turning
    const C = { o, h, x: o.x, y: o.y || 0, z: o.z, yaw: o.yaw || 0, V, k: h / (ref.r[3] - 24), view: -1, phase: (i * 2.399) % 6.283, react: 0, walk: o.walk, chew: o.chew ?? .6, sit: !!o.sit, lie: !c.has(set + '.4') && c.has(set + '.0') }; C.row = c.add({ art: first, x: C.x, y: C.y, z: C.z, h, mode: 0, phase: C.phase }); if (o.bias) c.bias.set(C.row, o.bias); this.list.push(C); return C;
  }
  poke(C) { if (C.react <= 0) C.react = 1; }
  // called twelve times a second. eye = camera position, all = everybody pouts
  step(t, dt, eye, all = 0) {
    const c = this.cards, d = c.src, A = c.atlas.s; c.dirty = true;
    for (const C of this.list) {
      const p = C.phase, o = C.o, R = C.react, k = Math.max(R > 0 ? S(Math.min(1, (1 - R) * 3) * 1.5708) * sm(0, .25, R) : 0, all), hop = R > 0 ? Math.abs(S((1 - R) * 9.4)) * R : 0; if (R > 0) C.react = Math.max(0, R - dt / 1.7);
      let x = C.x, y = C.y, z = C.z, yaw = C.yaw, go = 0; if (C.walk) { const w = C.walk(t); if (w) { [x, y, z, yaw] = w; go = 1; C.nx = x; C.ny = y; C.nz = z; c.dirty = true; } }
      // which drawing: the one closest to where the reader stands, with a little reluctance to change
      const a = wrap(Math.atan2(eye.x - x, eye.z - z) - yaw) * 57.2958; let best = -1, bd = 1e9; C.V.forEach((v, i) => { const q = Math.abs(wrap((a - v[0]) / 57.2958)) * 57.2958 - (i === C.view ? 7 : 0); if (q < bd) { bd = q; best = i; } });
      const v = C.V[best], e = A[v[1]], r = C.row * N; if (best !== C.view) { C.view = best; C.art = v[1]; d.set(e.r, r + 4); d.set(e.m || [0, 0, 0, 0], r + 16); d.set(e.e || [0, 0, 1, 1], r + 20); c.dirty = true; }
      const st = t * 6.2 + p, br = (o.still ? 0 : S(t * 1.7 + p) * .009) + hop * .07 - (hop > 0 ? .03 * S((1 - R) * 18.8) * R : 0), munch = Math.max(0, S(t * .45 + p * 5)) * C.chew * (.5 + .5 * S(t * 7.5 + p)), pk = k * (.80 + .20 * S(t * 11));
      d[r] = x; d[r + 1] = y + hop * .16 * C.h + go * Math.abs(S(st)) * .035 * C.h; d[r + 2] = z; d[r + 3] = C.k; d[r + 8] = e.p; d[r + 9] = e.f; d[r + 10] = (o.still ? 0 : S(t * .6 + p) * .010) + go * S(st) * .055 + k * .030 * S(t * 9); d[r + 11] = v[2] ? -1 : 1; d[r + 12] = 1 - br * .7; d[r + 13] = 1 + br;
      d[r + 24] = -.05 * munch - .13 * pk; d[r + 25] = .13 * munch + .38 * pk; d[r + 26] = this.still ? 0 : (t * .27 + p * .7) % 1 < .04 ? 1 : 0; 
    }
  }
}
