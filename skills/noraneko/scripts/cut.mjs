// Finds the separate drawings on a painted sheet, and the lips and eyes in every face.
import { execFileSync } from 'node:child_process';

// A picture as plain RGB. See-through backgrounds are laid on the paper colour of the sheet, so they come out perfectly clean.
// Image tools often leave a veil of up to 30 in 255 in the see-through part, which is cleared as well.
// faint: ink below this is background. Compressed pictures need more tolerance, because their white is not quite white.
export const load = (file, paper = [255, 255, 255]) => {
  const [w, h] = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', file]).toString().trim().split(',').map(Number), a = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1e9 }), b = Buffer.alloc(w * h * 3); let clear = 0;
  for (let i = 0; i < w * h; i++) { const t = Math.max(0, Math.min(1, (a[i * 4 + 3] - 44) / 170)); if (!t) clear++; for (let k = 0; k < 3; k++) b[i * 3 + k] = Math.round(a[i * 4 + k] * t + paper[k] * (1 - t)); }
  return { w, h, b, faint: clear > w * h * .05 ? 2 : /\.png$/i.test(file) ? 6 : 9 };
};

// Grow a mask by r pixels (square), one axis at a time.
export function grow(mask, w, h, r) {
  if (!r) return mask.slice();
  let a = mask;
  for (const across of [1, 0]) {
    const n = new Uint8Array(w * h), L = across ? w : h, M = across ? h : w;
    for (let q = 0; q < M; q++) {
      const at = i => across ? q * w + i : i * w + q;
      let last = -1e9; for (let i = 0; i < L; i++) { if (a[at(i)]) last = i; if (i - last <= r) n[at(i)] = 1; }
      last = 1e9; for (let i = L - 1; i >= 0; i--) { if (a[at(i)]) last = i; if (last - i <= r) n[at(i)] = 1; }
    }
    a = n;
  }
  return a;
}

// Connected areas of a mask: [{ area, x0, y0, x1, y1, px }]
export function areas(mask, w, h, min = 1, diagonal = true) {
  const seen = new Uint8Array(w * h), out = [], stack = new Int32Array(w * h), N = diagonal ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let i = 0; i < w * h; i++) {
    if (!mask[i] || seen[i]) continue;
    let n = 0, k = 0, x0 = w, y0 = h, x1 = 0, y1 = 0; stack[n++] = i; seen[i] = 1; const px = [];
    while (k < n) {
      const p = stack[k++], x = p % w, y = (p / w) | 0; px.push(p);
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const [a, b] of N) { const u = x + a, v = y + b; if (u < 0 || v < 0 || u >= w || v >= h) continue; const q = v * w + u; if (mask[q] && !seen[q]) { seen[q] = 1; stack[n++] = q; } }
    }
    if (px.length >= min) out.push({ area: px.length, x0, y0, x1, y1, px });
  }
  return out;
}

// Distance to the nearest set pixel, capped.
export function dist(mask, w, h, cap = 60) {
  const d = new Float32Array(w * h).fill(cap), S = 1.4142; for (let i = 0; i < w * h; i++) if (mask[i]) d[i] = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; let v = d[i]; if (x) v = Math.min(v, d[i - 1] + 1); if (y) { v = Math.min(v, d[i - w] + 1); if (x) v = Math.min(v, d[i - w - 1] + S); if (x < w - 1) v = Math.min(v, d[i - w + 1] + S); } d[i] = v; }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; let v = d[i]; if (x < w - 1) v = Math.min(v, d[i + 1] + 1); if (y < h - 1) { v = Math.min(v, d[i + w] + 1); if (x < w - 1) v = Math.min(v, d[i + w + 1] + S); if (x) v = Math.min(v, d[i + w - 1] + S); } d[i] = v; }
  return d;
}

// Ink: how far a pixel is from the background of the sheet (0 = background).
export function ink({ b, w, h }, paper) {
  const d = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) d[i] = paper ? Math.min(255, Math.max(Math.abs(b[i * 3] - paper[0]), Math.abs(b[i * 3 + 1] - paper[1]), Math.abs(b[i * 3 + 2] - paper[2]))) : 255 - Math.min(b[i * 3], b[i * 3 + 1], b[i * 3 + 2]);
  return d;
}

// The drawings on a sheet. T: ink above this counts as paint. join: strokes closer than this many pixels belong together. adopt: loose strokes this near join the nearest drawing.
export function figures(img, { join = 6, min = 900, T = 6, close = 2, adopt = 26, paper = null } = {}) {
  const { w, h } = img, d = ink(img, paper), solid = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) solid[i] = d[i] > T ? 1 : 0;
  for (const a of areas(solid, w, h, 1)) if (a.area < 14) for (const p of a.px) solid[p] = 0; // specks
  // background = white reached from the border, small gaps in the outline closed first
  const wall = grow(solid, w, h, close), open = new Uint8Array(w * h), out = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) open[i] = wall[i] ? 0 : 1;
  for (const a of areas(open, w, h, 1, false)) if (a.x0 === 0 || a.y0 === 0 || a.x1 === w - 1 || a.y1 === h - 1) for (const p of a.px) out[p] = 1;
  const near = grow(out, w, h, close); for (let i = 0; i < w * h; i++) out[i] = near[i] && !solid[i] ? 1 : 0;
  const figs = areas(grow(solid, w, h, join), w, h, min).map(a => {
    let x0 = w, y0 = h, x1 = 0, y1 = 0; const own = new Uint8Array(w * h);
    for (const p of a.px) { own[p] = 1; if (!solid[p]) continue; const x = p % w, y = (p / w) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return { x0, y0, x1, y1, own, area: a.area };
  }).filter(f => f.x1 > f.x0);
  const taken = new Uint8Array(w * h); for (const f of figs) for (let i = 0; i < w * h; i++) if (f.own[i]) taken[i] = 1;
  for (const a of areas(solid, w, h, 14)) {
    if (taken[a.px[0]]) continue; let best = null, bd = adopt;
    for (const f of figs) { const q = Math.hypot(Math.max(f.x0 - a.x1, a.x0 - f.x1, 0), Math.max(f.y0 - a.y1, a.y0 - f.y1, 0)); if (q < bd) { bd = q; best = f; } }
    if (best) { for (const p of a.px) best.own[p] = 1; best.x0 = Math.min(best.x0, a.x0); best.x1 = Math.max(best.x1, a.x1); best.y0 = Math.min(best.y0, a.y0); best.y1 = Math.max(best.y1, a.y1); }
  }
  return { w, h, b: img.b, d, solid, out, figs };
}

// White areas enclosed by a drawing. wide = largest distance to paint: true gaps are wide, slivers of paper between strokes are not.
export function holes({ w, h, solid, out }, f) {
  const W = f.x1 - f.x0 + 1, H = f.y1 - f.y0 + 1, m = new Uint8Array(W * H), s = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = (y + f.y0) * w + x + f.x0; m[y * W + x] = !solid[p] && !out[p] && f.own[p] ? 1 : 0; s[y * W + x] = solid[p] || out[p] ? 1 : 0; }
  const D = dist(s, W, H, 40);
  return areas(m, W, H, 20, false).map(a => { let wide = 0; for (const p of a.px) wide = Math.max(wide, D[p]); return { area: a.area, wide, px: a.px.map(p => ((p / W | 0) + f.y0) * w + p % W + f.x0) }; });
}

// Drawings in reading order, given how many each row has.
export function rows(figs, counts) {
  const L = [...figs].sort((a, b) => (a.y0 + a.y1) - (b.y0 + b.y1)), out = []; let i = 0;
  for (const n of counts) { out.push(L.slice(i, i + n).sort((a, b) => (a.x0 + a.x1) - (b.x0 + b.x1))); i += n; }
  return out;
}

// Cut a sheet into the named drawings. When the first try finds too many or too few it tries other joining distances, then a background that is not quite white.
export function cut(img, o) {
  const names = o.rows.flat(), first = o.T ?? (o.kind === 'sky' && img.faint > 2 ? 16 : img.faint), seen = [], whole = f => f.x0 > 2 && f.y0 > 2 && f.x1 < img.w - 3 && f.y1 < img.h - 3; let spare = null;
  for (const T of o.T !== undefined ? [first] : [first, first + 4, first + 8, first + 13]) for (const join of o.join !== undefined ? [o.join] : [6, 8, 9, 11, 4, 3, 14, 17, 2, 20]) {
    const S = figures(img, { min: o.min ?? 1500, paper: o.paper, T, join }); seen.push(`${T}/${join}: ${S.figs.length}`);
    if (S.figs.length === names.length) { const q = { S, join, T, R: rows(S.figs, o.rows.map(r => r.length)) }; if (S.figs.every(whole)) return q; spare ??= q; }
  }
  if (spare) return spare; const S = figures(img, { min: o.min ?? 1500, paper: o.paper, T: first, join: o.join ?? 6 }), e = Error(`${names.length} drawings named, but the sheet shows (background tolerance/joining distance: drawings) ${seen.filter((_, k) => k < 10 || k % 10 === 0).join(', ')}`); e.boxes = S.figs.map(f => [f.x0, f.y0, f.x1, f.y1]).sort((a, b) => a[1] - b[1] || a[0] - b[0]); throw e;
}

// ---- faces: two fat white sausage lips, one above the other, and one or two tiny black dots above them.
// In a side view the eye sits a little behind the lips. profile: true or false when it is known whether this is a side view.
// Returns { lips: [x, y], box: [x0, y0, x1, y1], eyes: [x, y, ...], score } in sheet pixels, or null when there is no face.
export function findFace(img, f, { profile } = {}) {
  const { w, b } = img, W = f.x1 - f.x0 + 1, H = f.y1 - f.y0 + 1, low = new Uint8Array(W * H), dark = new Uint8Array(W * H), size = a => [a.x1 - a.x0 + 1, a.y1 - a.y0 + 1];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = (y + f.y0) * w + x + f.x0; if (!f.own[p]) continue; low[y * W + x] = Math.min(b[p * 3], b[p * 3 + 1], b[p * 3 + 2]); dark[y * W + x] = .3 * b[p * 3] + .59 * b[p * 3 + 1] + .11 * b[p * 3 + 2] < 118 ? 1 : 0; }
  const floor = H * .68, dots = areas(dark, W, H, 8).filter(a => { const [q, t] = size(a); return a.area < 190 && q <= 19 && t <= 23 && a.area > q * t * .42 && a.y1 < floor; }).map(a => { const [q, t] = size(a); let m = 255; for (const p of a.px) { const i = (((p / W) | 0) + f.y0) * w + p % W + f.x0; m = Math.min(m, .3 * b[i * 3] + .59 * b[i * 3 + 1] + .11 * b[i * 3 + 2]); } return { x: (a.x0 + a.x1) / 2, y: (a.y0 + a.y1) / 2, a: a.area, q, t, pale: Math.max(0, m - 72) / 40 }; });
  // eyes that touch the lips or the hair: a dot is thicker than any crayon line, so its core survives when the lines are worn away
  const light = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) light[i] = dark[i] ? 0 : 1; const deep = dist(light, W, H, 12), core = new Uint8Array(W * H), stuck = []; for (let i = 0; i < W * H; i++) core[i] = deep[i] > 3.2 ? 1 : 0;
  for (const c of areas(core, W, H, 2)) { const [q, t] = size(c), x = (c.x0 + c.x1) / 2, y = (c.y0 + c.y1) / 2; if (c.area < 60 && q < 9 && t < 9 && c.y1 < floor && !dots.some(e => Math.hypot(e.x - x, e.y - y) < 7)) stuck.push({ x, y, a: 62, q: 9, t: 9, pale: 0 }); }
  const search = dots => { let best = null;
  for (const [level, cost] of [[222, 0], [206, .5], [188, 1]]) {
    const white = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) white[i] = low[i] > level ? 1 : 0;
    const bars = areas(white, W, H, 60, false).filter(a => { const [q, t] = size(a); return a.x0 > 0 && a.y0 > 0 && a.x1 < W - 1 && a.y1 < floor && q >= 9 && q <= 120 && t >= 7 && t <= 84 && a.area > q * t * .38; }), pairs = [];
    for (const u of bars) {
      const [q, t] = size(u); if (t >= 34 && q >= 14 && q / t > .3 && q / t < 2.2) pairs.push([u, u, 1.3]); // both lips run into each other
      for (const l of bars) { if (u === l || l.y0 + l.y1 <= u.y0 + u.y1 || t > 46 || size(l)[1] > 46) continue; const m = Math.min(q, size(l)[0]), over = Math.min(u.x1, l.x1) - Math.max(u.x0, l.x0) + 1, gap = l.y0 - u.y1, leaning = u.area / (q * t) < .62; if (over < m * .55 || gap > 9 || gap < (leaning ? -m * .36 : -9) || (l.y0 + l.y1 - u.y0 - u.y1) / 2 < 10) continue; pairs.push([u, l, 0]); }
    }
    for (const [u, l, extra] of pairs) {
      const x0 = Math.min(u.x0, l.x0), x1 = Math.max(u.x1, l.x1), y0 = Math.min(u.y0, l.y0), y1 = Math.max(u.y1, l.y1), bw = x1 - x0 + 1, bh = y1 - y0 + 1, cx = (x0 + x1) / 2, side = bw < bh * .95; if (profile !== undefined && side !== profile) continue; if (bh < 24 || bh > 90 || bw / bh < .28 || bw / bh > 3) continue;
      const right = side && cx > W * .66, home = side ? cx + bh * (right ? -.28 : .28) : cx, reach = side ? bh * .52 : bw * .62, near = dots.filter(e => e.y < y0 + (extra ? 0 : 4) && e.y > y0 - Math.max(30, bh * 1.2) && Math.abs(e.x - home) < reach); let eye = null;
      for (const e of near) { const s = 1.2 - Math.abs(e.x - home) / reach * .5 - Math.abs(e.q - e.t) * .05 - Math.abs(y0 - e.y - bh * .32) / bh * .5 - e.pale; if (!eye || s > eye.s) eye = { s, L: [e] }; for (const g of near) { const dx = g.x - e.x, dy = Math.abs(g.y - e.y); if (dx < 7 || dx > 60 || dy > Math.min(12, dx * .55) || Math.min(g.a, e.a) / Math.max(g.a, e.a) < .7) continue; const q = 2.3 - Math.abs((g.x + e.x) / 2 - home) / reach * 1.1 - dy * .08 - e.pale - g.pale; if (!eye || q > eye.s) eye = { s: q, L: [e, g] }; } }
      if (!eye && !(side && !extra && (right ? x1 > W * .7 : x0 < W * .3))) continue; // an eye can melt into the hair, but only in profile
      const uw = size(u)[0], lw = size(l)[0], score = (eye ? eye.s : -.6) + Math.min(uw, lw) / Math.max(uw, lw) * 1.2 + Math.min(1, (u === l ? u.area : u.area + l.area) / 900) * 1.4 - (u === l ? 0 : Math.min(6, Math.abs(l.y0 - u.y1 - 2)) * .05) - Math.max(0, (y0 + y1) / 2 / H - .54) * 5 - cost - extra;
      if (!best || score > best.score) best = { score, box: [x0 + f.x0, y0 + f.y0, x1 + f.x0, y1 + f.y0], lips: [Math.round(cx + f.x0), Math.round((y0 + y1) / 2 + f.y0)], eyes: eye ? eye.L.flatMap(e => [Math.round(e.x + f.x0), Math.round(e.y + f.y0)]) : [] };
    }
  }
  return best && best.score > 1.5 ? best : null; };
  const loose = search(dots); if (!stuck.length || loose?.eyes.length > 2 || (profile && loose?.eyes.length)) return loose; const again = search([...dots, ...stuck]); if (!again?.eyes.length) return loose;
  const same = loose && Math.hypot(again.lips[0] - loose.lips[0], again.lips[1] - loose.lips[1]) < 20, high = again.lips[1] - f.y0 < H * .56; return same || (high && again.score > (loose?.score ?? 1.5) + (loose?.eyes.length ? 1 : 0)) ? again : loose;
}

// How big the lips are against the head, measured across the eyes. The approved cast has 0.32 or more from the front.
export function lipShare({ S, w }, f, face) {
  const [x0, y0, x1, y1] = face.box, bh = y1 - y0 + 1, y = face.eyes.length ? face.eyes[1] : y0 - Math.round(bh * .3), cx = Math.round((x0 + x1) / 2), L = [];
  for (let j = -3; j < 4; j++) { const row = (y + j) * w, inside = x => x >= f.x0 && x <= f.x1 && f.own[row + x] && !S.out[row + x]; let a = cx, b = cx; while (inside(a - 1)) a--; while (inside(b + 1)) b++; L.push(b - a + 1); }
  const head = Math.max(1, L.sort((a, b) => a - b)[3]); return { wide: (x1 - x0 + 1) / head, tall: bh / head, side: (x1 - x0 + 1) < bh * .95, dots: face.eyes.length / 2, head };
}
