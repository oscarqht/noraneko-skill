// art/sheets/* + art/sheets.json -> src/art/{fill,line}.webp + atlas.json, and the washes lawn, water, floor and floor2.
// Every drawing is split in two: flat paint (fill) and crayon (line). The page draws the crayon itself, over its own paper tooth, so it stays crisp at any size.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { load, cut, holes, dist, areas, grow, findFace, lipShare } from './cut.mjs';

const PAD = 12, WIDE = 4096, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const WASH = { lawn: { ov: 220, q: 88 }, water: { ov: 200, q: 84 }, floor: { pattern: true, q: 86 }, floor2: { pattern: true, q: 86 } };

// ---- sheets.json. rows: "lady*5" stands for lady.0 to lady.4, names are separated by spaces
export function readSheets(file = 'art/sheets.json') {
  const J = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const o of Object.values(J)) if (o.rows) o.rows = o.rows.map(r => (Array.isArray(r) ? r : r.trim().split(/[\s,]+/)).flatMap(n => { const m = /^(.+)\*(\d+)$/.exec(n); return m ? Array.from({ length: +m[2] }, (_, i) => `${m[1]}.${i}`) : [n]; }));
  return J;
}
export function sheetFile(name, dir = 'art/sheets') { for (const e of ['png', 'webp', 'jpg', 'jpeg']) { const f = path.join(dir, `${name}.${e}`); if (fs.existsSync(f)) return f; } throw Error(`no picture ${name}.png or ${name}.webp in ${dir}`); }
// somebody seen from behind has no face: the fifth drawing of a set, and names listed under "behind"
export const facing = (o, name) => o.kind === 'folk' && !/\.4$/.test(name) && !(o.behind || []).includes(name);

// The face of one drawing: what the finder sees, corrected by hand where sheets.json says so (lips [x, y], lipBox [x, y, half width, half height], eyes [x, y, ...])
export function faceOf(img, f, o, name) {
  if (!facing(o, name)) return null; const view = /\.([0-3])$/.exec(name)?.[1], q = findFace(img, f, { profile: view === undefined ? undefined : view > 1 }), hand = o.lipBox?.[name], at = o.lips?.[name], eyes = o.eyes?.[name]; if (!q && !hand && !at) return null;
  const box = hand ? [hand[0] - hand[2], hand[1] - hand[3], hand[0] + hand[2], hand[1] + hand[3]] : q && (!at || Math.hypot(q.lips[0] - at[0], q.lips[1] - at[1]) < 14) ? [q.box[0] - 3, q.box[1] - 3, q.box[2] + 3, q.box[3] + 3] : [at[0] - 33, at[1] - 25, at[0] + 33, at[1] + 25];
  return { box, eyes: eyes || q?.eyes || [], score: q?.score ?? 0, found: q };
}

// Local maximum or minimum, separable, one channel.
function rank(a, w, h, r, hi) { for (const across of [1, 0]) { const n = new Uint8Array(w * h), L = across ? w : h, M = across ? h : w; for (let q = 0; q < M; q++) for (let i = 0; i < L; i++) { let v = hi ? 0 : 255; for (let k = Math.max(0, i - r); k <= Math.min(L - 1, i + r); k++) { const t = a[across ? q * w + k : k * w + q]; if (hi ? t > v : t < v) v = t; } n[across ? q * w + i : i * w + q] = v; } a = n; } return a; }

function drawing(img, S, f, o, file, name, T) {
  const { w, b, d, solid, out } = S, paper = o.paper || [254, 254, 254], sky = o.kind === 'sky', faint = (sky ? img.faint : T) + 1, open = o.kind === 'leaf' || (o.open || []).includes(name), gone = new Uint8Array(w * S.h), gap = o.gap?.[name] ?? 85, wide = name === 'bamboo' ? 5 : o.kind === 'plant' ? 4 : 4.3;
  if (!open && !(o.whole || []).includes(name)) for (const q of holes(S, f)) if (q.area > gap && q.wide >= wide) for (const p of q.px) gone[p] = 1;
  const x0 = f.x0 - PAD, y0 = f.y0 - PAD, cw = f.x1 - f.x0 + 1 + PAD * 2, ch = f.y1 - f.y0 + 1 + PAD * 2, n = cw * ch, ow = new Uint8Array(n), P = [new Uint8Array(n), new Uint8Array(n), new Uint8Array(n)], I = new Uint8Array(n);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const X = x + x0, Y = y + y0, i = y * cw + x, p = Y * w + X, ok = X >= 0 && Y >= 0 && X < w && Y < S.h, mine = ok && (f.own[p] || !solid[p]); for (let k = 0; k < 3; k++) P[k][i] = mine ? b[p * 3 + k] : paper[k]; I[i] = mine ? d[p] : 0; ow[i] = !mine || !ok || out[p] || gone[p] ? 1 : 0; }
  const D = dist(ow, cw, ch, 40), A = new Float32Array(n);
  for (let i = 0; i < n; i++) A[i] = ow[i] && I[i] < faint ? 0 : o.kind === 'leaf' ? clamp(I[i] / 34) : open ? clamp(I[i] / 58) : D[i] <= 2.3 ? clamp(I[i] / (sky ? 84 : 120)) : 1;
  // paint without the white (or blue) of the sheet
  const C = P.map((c, k) => { const q = new Uint8Array(n); for (let i = 0; i < n; i++) q[i] = A[i] > .02 ? clamp((c[i] - (1 - A[i]) * paper[k]) / A[i], 0, 255) : c[i]; return q; });
  // closing removes thin dark marks: what it adds back is the paint under the crayon
  const folk = o.kind === 'folk' || o.kind === 'prop' || sky, r = folk ? 4 : 3, base = P.map(c => rank(rank(c, cw, ch, r, true), cw, ch, r, false)), lum = (q, i) => .3 * q[0][i] + .59 * q[1][i] + .11 * q[2][i], L = new Float32Array(n), F = C.map(c => c.slice());
  for (let i = 0; i < n; i++) { if (A[i] <= .02) continue; const lo = lum(P, i), lf = lum(base, i), mx = Math.max(P[0][i], P[1][i], P[2][i]), mn = Math.min(P[0][i], P[1][i], P[2][i]); let s = clamp((lf - lo) / Math.max(lf - 78, 46)); if (!folk) s *= (1 - sm(46, 92, mx - mn)) * (1 - sm(168, 205, lo)) * (P[1][i] > P[0][i] + 26 ? 0 : 1); s = folk ? sm(.10, .80, s) : sm(.16, .72, s); L[i] = s; const t = folk ? 1 : sm(.05, .5, s); for (let k = 0; k < 3; k++) F[k][i] = C[k][i] + (Math.max(base[k][i], C[k][i]) - C[k][i]) * t; }
  const e = { name, kind: o.kind, w: cw, h: ch, F, A, L, sheet: file, open }; if (o.kind === 'folk' || o.kind === 'prop') e.lifted = soften(F, A);
  // the face: two fat lips, one or two dots
  const face = faceOf(img, f, o, name);
  if (face) {
    const [a, c, q, g] = face.box; e.lips = [(a + q) / 2 - x0, (c + g) / 2 - y0, (q - a) / 2, (g - c) / 2].map(v => +v.toFixed(1)); const dk = new Uint8Array(n); for (let i = 0; i < n; i++) if (A[i] > .5 && lum(P, i) < 118) dk[i] = 1;
    const E = [], loose = areas(dk, cw, ch, 9), pt = face.eyes; for (let k = 0; k < pt.length; k += 2) { const ex = pt[k] - x0, ey = pt[k + 1] - y0, c = loose.filter(a => a.area < 190 && Math.hypot((a.x0 + a.x1) / 2 - ex, (a.y0 + a.y1) / 2 - ey) < 7).sort((a, b) => b.area - a.area)[0]; if (c) E.push(c); else { // an eye that touches the lips: take the dark pixels of a small disc
      const px = []; for (let y = Math.max(0, Math.round(ey) - 6); y <= Math.min(ch - 1, Math.round(ey) + 6); y++) for (let x = Math.max(0, Math.round(ex) - 6); x <= Math.min(cw - 1, Math.round(ex) + 6); x++) if (dk[y * cw + x] && Math.hypot(x - ex, y - ey) < 5.6) px.push(y * cw + x); if (px.length > 24) E.push({ x0: Math.round(ex) - 4, y0: Math.round(ey) - 4, x1: Math.round(ex) + 4, y1: Math.round(ey) + 4, px }); } }
    // dots drawn smaller than in the approved cast would vanish as soon as somebody stands further away
    if (E.some(a => a.px.length < 31)) for (const a of E) { const x = (a.x0 + a.x1) / 2, y = (a.y0 + a.y1) / 2; a.px = []; for (let v = Math.floor(y - 4); v <= y + 4; v++) for (let u = Math.floor(x - 4); u <= x + 4; u++) if (Math.hypot(u - x, v - y) < 3.75 && u >= 0 && v >= 0 && u < cw && v < ch) a.px.push(v * cw + u); a.big = true; a.x0 = Math.floor(x - 3.5); a.x1 = Math.ceil(x + 3.5); a.y0 = Math.floor(y - 3.5); a.y1 = Math.ceil(y + 3.5); }
    if (E.length) { const q = [Math.min(...E.map(a => a.x0)), Math.min(...E.map(a => a.y0)), Math.max(...E.map(a => a.x1)), Math.max(...E.map(a => a.y1))]; e.eyes = [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2, (q[2] - q[0]) / 2 + 4, (q[3] - q[1]) / 2 + 4].map(v => +v.toFixed(1)); const z = new Uint8Array(n); for (const a of E) for (const p of a.px) z[p] = 1; const solid = z.slice(), big = E[0].big, keep = grow(z, cw, ch, 1); for (let i = 0; i < n; i++) if (keep[i]) { L[i] = 0; const dark = big && solid[i] ? 1 : sm(150, 60, lum(P, i)); for (let k = 0; k < 3; k++) F[k][i] = base[k][i] + ([38, 33, 30][k] - base[k][i]) * dark; } }
  }
  // where it stands: middle of the lower half
  let sx = 0, sw = 0, foot = 0; for (let y = ch >> 1; y < ch; y++) for (let x = 0; x < cw; x++) if (A[y * cw + x] > .5) { sx += x; sw++; foot = y; } e.px = +(sx / (sw || 1)).toFixed(1); e.foot = ch - 1 - foot; return e;
}

// Black is never black in this style: the darkest cloth of the approved cast is a washed ink blue (#525b68). A drawing with harder blacks is brought up to that.
function soften(F, A) {
  const n = A.length, lum = i => .3 * F[0][i] + .59 * F[1][i] + .11 * F[2][i], h = new Uint32Array(256); let all = 0; for (let i = 0; i < n; i++) if (A[i] > .9) { h[lum(i) | 0]++; all++; }
  let p = 0, c = 0; while (p < 255 && c < all * .05) c += h[p++]; if (p >= 88) return false; const k = (132 - 92) / (132 - p);
  for (let i = 0; i < n; i++) { const l = lum(i); if (l >= 132) continue; const to = 132 - (132 - l) * k, r = F[0][i], g = F[1][i], b = F[2][i], grey = 1 - sm(14, 46, Math.max(r, g, b) - Math.min(r, g, b)), t = grey * sm(128, 84, l), m = to / Math.max(l, 1); F[0][i] = clamp(r * m * (1 - .085 * t), 0, 255); F[1][i] = clamp(g * m * (1 + .005 * t), 0, 255); F[2][i] = clamp(b * m * (1 + .165 * t), 0, 255); }
  return true;
}

function webp(raw, fmt, w, h, file, args) { const t = path.join(os.tmpdir(), `noraneko-${process.pid}.png`); execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', fmt, '-s', `${w}x${h}`, '-i', '-', t], { input: raw, maxBuffer: 1e9, stdio: ['pipe', 'pipe', 'ignore'] }); execFileSync('cwebp', ['-quiet', '-mt', '-m', '6', ...args, t, '-o', file]); fs.unlinkSync(t); return Math.ceil(fs.statSync(file).size / 1024) + ' KB'; }

// A patterned floor (cobbles, slabs, boards) must not blur where it repeats: try every width, keep the one whose edges agree best, and cut along the line where they agree.
function quilt(img) {
  const flip = q => { const o = Buffer.alloc(q.w * q.h * 3); for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) for (let k = 0; k < 3; k++) o[(x * q.h + y) * 3 + k] = q.b[(y * q.w + x) * 3 + k]; return { w: q.h, h: q.w, b: o }; };
  const across = q => {
    const { w, h, b } = q, S = 4, W = w / S | 0, H = h / S | 0, g = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const o = ((y * S + j) * w + x * S + i) * 3; v += b[o] + b[o + 1] * 1.6 + b[o + 2] * .4; } g[y * W + x] = v / S / S / 3; }
    const seam = (off, band, at, rows) => { const c = new Float32Array(band * rows), from = new Int16Array(band * rows); for (let y = 0; y < rows; y++) for (let x = 0; x < band; x++) { let m = 0, f = 0; if (y) { m = 1e9; for (const d of [-1, 0, 1]) { const u = x + d; if (u >= 0 && u < band && c[(y - 1) * band + u] < m) { m = c[(y - 1) * band + u]; f = u; } } } c[y * band + x] = m + at(x, y, off); from[y * band + x] = f; } let e = 1; for (let x = 2; x < band - 1; x++) if (c[(rows - 1) * band + x] < c[(rows - 1) * band + e]) e = x; const path = new Int16Array(rows), cost = c[(rows - 1) * band + e] / rows; for (let y = rows - 1; y >= 0; y--) { path[y] = e; e = from[y * band + e]; } return { cost, path }; };
    let best = null; for (let off = Math.round(W * .66); off <= W - 12; off++) { const band = Math.min(60, W - off), r = seam(off, band, (x, y, o) => (g[y * W + x] - g[y * W + x + o]) ** 2, H); if (!best || r.cost < best.cost) best = { ...r, off, band }; }
    const nw = best.off * S, band = best.band * S, r = seam(nw, band, (x, y) => { const o = (y * w + x) * 3, e = (y * w + x + nw) * 3; return (b[o] - b[e]) ** 2 + (b[o + 1] - b[e + 1]) ** 2 + (b[o + 2] - b[e + 2]) ** 2; }, h), o = Buffer.alloc(nw * h * 3);
    for (let y = 0; y < h; y++) for (let x = 0; x < nw; x++) { const t = x < band ? sm(-3, 3, x - r.path[y]) : 1; for (let k = 0; k < 3; k++) o[(y * nw + x) * 3 + k] = t < 1 ? b[(y * w + x) * 3 + k] * t + b[(y * w + x + nw) * 3 + k] * (1 - t) : b[(y * w + x) * 3 + k]; } return { w: nw, h, b: o };
  };
  return flip(across(flip(across(img))));
}

// A wash repeats: its edges are folded into each other.
function wash(src, out, { ov, q, pattern }, light = 214) {
  if (pattern) { const t = quilt(load(src)); let m = 0; for (let i = 0; i < t.b.length; i += 3) m += .3 * t.b[i] + .59 * t.b[i + 1] + .11 * t.b[i + 2]; m /= t.b.length / 3; if (m < light) { const k = (255 - light) / (255 - m); for (let i = 0; i < t.b.length; i++) t.b[i] = 255 - (255 - t.b[i]) * k; } // floors stay as light as the approved lawn
    return `${t.w}x${t.h} ` + webp(t.b, 'rgb24', t.w, t.h, out, ['-q', String(q), '-sharp_yuv']); }
  const { w, h, b } = load(src), nw = w - ov, nh = h - (ov * .7 | 0), vy = h - nh, o = Buffer.alloc(nw * nh * 3), px = (x, y, k) => b[(y * w + x) * 3 + k];
  for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) for (let k = 0; k < 3; k++) { const wob = Math.sin(y * .05) * 9 + Math.sin(y * .013) * 14, tx = x < ov ? sm(.15, .85, (x + wob) / ov) : 1, H = Y => tx < 1 ? px(x, Y, k) * tx + px(x + nw, Y, k) * (1 - tx) : px(x, Y, k), wy = Math.sin(x * .04) * 7, ty = y < vy ? sm(.15, .85, (y + wy) / vy) : 1; o[(y * nw + x) * 3 + k] = clamp(ty < 1 ? H(y) * ty + H(y + nh) * (1 - ty) : H(y), 0, 255); }
  return `${nw}x${nh} ` + webp(o, 'rgb24', nw, nh, out, ['-q', String(q), '-sharp_yuv']);
}

export function pack({ sheets = 'art/sheets.json', dir = 'art/sheets', out = 'src/art', log = console.log } = {}) {
  const SH = readSheets(sheets), all = [], washes = {}, light = {}; fs.mkdirSync(out, { recursive: true });
  for (const [file, o] of Object.entries(SH)) {
    if (o.skip) continue; const src = sheetFile(file, dir); if (o.kind === 'wash') { washes[o.as || file] = src; light[o.as || file] = o.light; continue; }
    const img = load(src, o.paper); let c; try { c = cut(img, o); } catch (e) { throw Error(`${file}: ${e.message}`); }
    o.rows.forEach((names, r) => names.forEach((name, k) => { if (all.some(e => e.name === name)) throw Error(`two drawings are called ${name} (second one in ${file})`); all.push(drawing(img, c.S, c.R[r][k], o, file, name, c.T)); }));
  }
  if (!all.length) throw Error('no drawings in ' + sheets);
  // shelves, tallest first
  const L = [...all].sort((a, b) => b.h - a.h); let x = 0, y = 0, row = 0; for (const e of L) { if (x + e.w > WIDE) { x = 0; y += row; row = 0; } e.x = x; e.y = y; x += e.w; row = Math.max(row, e.h); }
  const H = Math.ceil((y + row) / 4) * 4, fill = Buffer.alloc(WIDE * H * 4), line = Buffer.alloc(WIDE * H); if (H > 8192) throw Error(`the atlas would be ${H} pixels high, most phones stop at 8192. Mark sheets this scene does not need with "skip": true`);
  for (const e of all) { // carry the paint a little past its edge so that nothing pale creeps in when it is scaled
    const n = e.w * e.h; let a = new Float32Array(n); const C = e.F.map(c => Float32Array.from(c)); for (let i = 0; i < n; i++) a[i] = e.A[i] > .25 ? 1 : 0;
    for (let pass = 0; pass < 5; pass++) { const na = a.slice(); for (let j = 1; j < e.h - 1; j++) for (let k = 1; k < e.w - 1; k++) { const i = j * e.w + k; if (a[i]) continue; let s = 0, r = 0, g = 0, q = 0; for (const o of [-1, 1, -e.w, e.w]) if (a[i + o]) { s++; r += C[0][i + o]; g += C[1][i + o]; q += C[2][i + o]; } if (s) { C[0][i] = r / s; C[1][i] = g / s; C[2][i] = q / s; na[i] = 1; } } a = na; }
    for (let j = 0; j < e.h; j++) for (let k = 0; k < e.w; k++) { const i = j * e.w + k, o = (e.y + j) * WIDE + e.x + k; for (let c = 0; c < 3; c++) fill[o * 4 + c] = clamp(C[c][i], 0, 255); fill[o * 4 + 3] = Math.round(e.A[i] * 255); line[o] = Math.round(clamp(e.L[i] * e.A[i]) * 255); }
  }
  log(`atlas ${WIDE}x${H}, ${all.length} drawings, paint ${webp(fill, 'rgba', WIDE, H, `${out}/fill.webp`, ['-q', '84', '-alpha_q', '92', '-sharp_yuv', '-exact'])}, crayon ${webp(line, 'gray', WIDE, H, `${out}/line.webp`, ['-q', '80'])}`);
  fs.writeFileSync(`${out}/atlas.json`, JSON.stringify({ w: WIDE, h: H, s: Object.fromEntries(all.map(e => [e.name, { k: e.kind, r: [e.x, e.y, e.w, e.h], p: e.px, f: e.foot, ...(e.lips ? { m: e.lips } : {}), ...(e.eyes ? { e: e.eyes } : {}) }])) }));
  for (const [name, o] of Object.entries(WASH)) { const f = `${out}/${name}.webp`; if (washes[name]) log(`${name} ${wash(washes[name], f, o, light[name])}`); else { webp(Buffer.alloc(16 * 16 * 3, 244), 'rgb24', 16, 16, f, ['-q', '50']); log(`${name}: none, blank paper instead`); } }
  const dark = all.filter(e => e.lifted).map(e => e.name); if (dark.length) log('blacks softened to ink blue on ' + dark.join(', '));
  const lost = all.filter(e => facing(SH[e.sheet], e.name) && !e.lips).map(e => e.name); if (lost.length) log('NO FACE FOUND on ' + lost.join(', ') + '. Redraw them, or give "lips" by hand, or list them under "behind".');
  return { all, H, lost };
}

// ---- a report on one sheet, before it goes into the world
export function inspect(file, o) {
  const img = load(file, o.paper), c = cut(img, o), out = []; o.rows.forEach((names, r) => names.forEach((name, k) => {
    const f = c.R[r][k], q = { name, box: [f.x0, f.y0, f.x1, f.y1], size: `${f.x1 - f.x0 + 1}x${f.y1 - f.y0 + 1}`, notes: [] }, edge = f.x0 < 3 || f.y0 < 3 || f.x1 > img.w - 4 || f.y1 > img.h - 4; if (edge) q.notes.push('touches the edge of the sheet, so part of it may be cut off');
    if (facing(o, name)) { const face = faceOf(img, f, o, name); if (!face) q.notes.push('NO LIPS FOUND: redraw it, or give "lips" by hand'); else { const [a, b, e, g] = face.box, m = lipShare({ S: c.S, w: img.w }, f, { box: [a + 3, b + 3, e - 3, g - 3], eyes: face.eyes }); Object.assign(q, { lips: [Math.round((a + e) / 2), Math.round((b + g) / 2)], wide: m.wide, tall: m.tall, side: m.side, eyes: face.eyes }); if (!m.side && m.wide * m.tall < .056 && (g - b - 6) / (f.y1 - f.y0 + 1) < .108) q.notes.push('LIPS TOO THIN: ask for two much fatter sausages and a smaller nose'); if (!m.dots) q.notes.push('eye not found, so it will not blink' + (m.side ? '' : '. Check that the eyes are two loose black dots')); } }
    out.push(q); }));
  return { list: out, join: c.join, T: c.T, w: img.w, h: img.h };
}
