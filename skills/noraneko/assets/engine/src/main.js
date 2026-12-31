// Viewer: camera, controls, looks, the paper fade, film mode. The world itself lives in scene.js.
import * as T from 'three';
import { U, LOOKS, applyLook } from './engine/paint.js';
import { Page } from './engine/page.js';
import { createKit } from './engine/kit.js';
import { noiseTexture, paperTexture, strokeTexture, paintedTexture } from './engine/textures.js';
import { measureCoverage } from './engine/coverage.js';
import W0 from './scene.js';
import atlas from './art/atlas.json'; import artFill from './art/fill.webp'; import artLine from './art/line.webp'; import artLawn from './art/lawn.webp'; import artWater from './art/water.webp'; import artFloor from './art/floor.webp'; import artFloor2 from './art/floor2.webp';

const Q = new URLSearchParams(location.search), $ = s => document.querySelector(s), SHOTS = W0.shots, H = W0.height, calm = matchMedia('(prefers-reduced-motion: reduce)').matches || Q.has('freeze');
const TX = { play: 'Play', stop: 'Stop', pout: 'Pout', tip: 'Drag to look, WASD to walk, scroll to zoom, click somebody, H hides the buttons', dream: ['Only the picture', 'Whole page'], reach: 'Painted area', walkLabel: 'Walk', walk: [['KeyW', '↑', 'Forward'], ['KeyA', '←', 'Left'], ['KeyS', '↓', 'Back'], ['KeyD', '→', 'Right']], load: '', fail: 'This browser cannot show the 3D page: ', ...W0.ui };
const NAMES = W0.looks || { day: 'Day', evening: 'Evening', night: 'Night' }, ORDER = Object.keys(NAMES); for (const [k, v] of Object.entries(W0.lookOverrides || {})) LOOKS[k] = { ...LOOKS[v.from || k], ...v };
// a room has no sky: above the walls there is only paper
if (W0.indoor) for (const l of ORDER) LOOKS[l] = { ...LOOKS[l], sky: ['#fefdf9', '#fefdf9', '#fefdf9', '#fefdf9'], clouds: 0, disc: null, stars: 0, gap: 1, hatch: .03, fall: undefined };
document.title = W0.title || 'Picture world'; document.documentElement.lang = W0.lang || 'en'; $('#tip').textContent = TX.tip; $('#load').textContent = TX.load;

const r = new T.WebGLRenderer({ canvas: $('#c'), antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: Q.has('bare') }); r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping; r.autoClear = false; r.setClearColor(0x000000, 0);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(36, 1.5, .1, 1600); cam.rotation.order = 'YXZ'; const page = new Page(r); if (W0.focus) Object.assign(page.focus, W0.focus); if (Q.has('border')) page.border = +Q.get('border');
const st = { shot: 0, look: '', film: false, ft: 0, yaw: 0, pitch: 0, fov: 0, keys: {}, touch: new Set(), scale: 1, t: 0, pout: 0, poutTo: 0 };
// k: 0 = the whole page is painted, 1 = only what the reference shows. rev: the picture being drawn when the page opens
const DR = W0.dream, dream = { on: !!DR && Q.get('dream') !== '0', k: 0, reach: 1, info: null }; dream.k = +dream.on; let rev = calm || Q.has('bare') ? 1 : 0, W, HH, kit, ds, frames = 0, last = 0, tick = -1, slow = 0, cnt = 0;

function size() { W = innerWidth; HH = innerHeight; const d = Q.has('dpr') ? +Q.get('dpr') : Math.max(1.35, Math.min(devicePixelRatio, 1.75)) * st.scale; r.setPixelRatio(d); r.setSize(W, HH, false); page.size(Math.round(W * d), Math.round(HH * d), d); fit(); document.documentElement.style.setProperty('--bar', $('#bar').offsetHeight + 'px'); }
// f is the vertical field of view at the shot's own aspect ratio (a). Narrower windows widen it.
function fit() { const s = SHOTS[st.shot], a = W / HH, f = st.fov || s.f, A = s.a || 1.5; cam.aspect = a; cam.fov = a < A * .9 ? 2 * Math.atan(Math.tan(f * Math.PI / 360) * Math.min(1.7, A / a)) * 180 / Math.PI : f; cam.updateProjectionMatrix(); U.uPx.value = 2 * Math.tan(cam.fov * Math.PI / 360) / (HH * r.getPixelRatio()); }
const nextLook = () => ORDER[(ORDER.indexOf(st.look) + 1) % ORDER.length];
function look(l) { const L = LOOKS[l]; if (!L) throw Error('unknown look ' + l); st.look = l; applyLook(L); kit.night(!!L.night); kit.weather(L.fall); lamps(); page.shadows(scene); document.body.dataset.look = l; $('#look').textContent = NAMES[nextLook()] || ''; $('#look').hidden = ORDER.length < 2; }
function lamps() { const n = LOOKS[st.look].night ? kit.lights : []; if (n.length > 12) { const p = cam.position, d = q => (q.p[0] - p.x) ** 2 + (q.p[1] - p.y) ** 2 + (q.p[2] - p.z) ** 2; n.sort((a, b) => d(a) - d(b)); } U.uLN.value = Math.min(12, n.length); for (let i = 0; i < U.uLN.value; i++) U.uLP.value[i].set(...n[i].p, n[i].r); }
function setDream(on) { dream.on = on; if (Q.has('freeze')) dream.k = +on; document.querySelectorAll('#dream button').forEach((b, i) => b.setAttribute('aria-pressed', on === !i)); if ($('#reach')) $('#reach').disabled = !on; }
function stepDream(dt) { if (!DR) return; const go = Math.sign(+dream.on - dream.k); if (go) dream.k = Math.max(0, Math.min(1, dream.k + go * dt / 2.4)); U.uDream.value.set(dream.k > 0 ? 1 : 0, 30 * (1 - dream.k) ** 2.2 + 400 * (1 - dream.k) ** 9, dream.reach, 1.1 * (dream.info?.cell || .5)); }
function pose(p, t) { cam.position.set(...p); const d = new T.Vector3(...t).sub(cam.position).normalize(); st.yaw = Math.atan2(-d.x, -d.z); st.pitch = Math.asin(d.y); }
function go(i) { st.shot = (i + SHOTS.length) % SHOTS.length; st.fov = 0; const s = SHOTS[st.shot]; if (s.look && s.look !== st.look) look(s.look); pose(s.p, s.t); fit(); document.querySelectorAll('#shots button').forEach((b, k) => b.setAttribute('aria-pressed', k === st.shot)); }
function film(on) { st.film = on; st.ft = 0; $('#film').textContent = on ? TX.stop : TX.play; document.body.classList.toggle('film', on); $('#film').setAttribute('aria-pressed', on); if (on) go(0); }
function pout(on) { st.poutTo = +on; $('#pout').setAttribute('aria-pressed', !!on); }

// who is under the pointer: the nearest card whose drawing is there
const v = new T.Vector3();
function who(x, y) { let best = null, bd = 1e9; for (const C of kit.folk.list) { v.set(C.nx ?? C.x, C.ny ?? C.y, C.nz ?? C.z).applyMatrix4(cam.matrixWorldInverse); const z = -v.z; if (z < .3 || z > bd) continue; const k = HH / (2 * Math.tan(cam.fov * Math.PI / 360) * z), sx = W / 2 + v.x * k, sy = HH / 2 - v.y * k, [w, h] = kit.cards.size(C.art || C.V[0][1]), q = C.k * k; if (Math.abs(x - sx) < w * q * .40 && y < sy + 4 && y > sy - h * q * .95) { bd = z; best = C; } } return best; }

function ui() {
  const btn = (box, text, f) => { const b = document.createElement('button'); b.textContent = text; b.onclick = f; box.append(b); return b; };
  SHOTS.forEach((s, i) => btn($('#shots'), s.n, () => { film(false); go(i); })); $('#film').textContent = TX.play; $('#film').onclick = () => film(!st.film); $('#look').onclick = () => look(nextLook()); $('#pout').textContent = TX.pout; $('#pout').onclick = () => pout(!st.poutTo); (ds.actions || []).forEach(a => { const b = document.createElement('button'); b.className = 'act'; b.textContent = a.label; b.onclick = () => a.run(st); $('#look').before(b); });
  if (DR) { const box = $('#dream'); box.hidden = false; TX.dream.forEach((n, i) => btn(box, n, () => setDream(!i))); const l = document.createElement('label'), q = document.createElement('input'); l.append(TX.reach, q); q.type = 'range'; q.id = 'reach'; q.min = .4; q.max = 3; q.step = .05; q.value = 1; q.oninput = () => { dream.reach = +q.value; }; q.onchange = () => q.blur(); box.append(l); setDream(dream.on); }
  const wk = $('#walk'); wk.hidden = false; wk.setAttribute('aria-label', TX.walkLabel); for (const [code, glyph, label] of TX.walk) { const b = btn(wk, glyph, null); b.setAttribute('aria-label', label); b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); st.touch.add(code); }); b.addEventListener('lostpointercapture', () => st.touch.delete(code)); }
  const c = $('#c'), pt = new Map(); let pd = 0, moved = 0; const zoom = k => { st.fov = Math.max(9, Math.min(70, (st.fov || SHOTS[st.shot].f) * k)); fit(); };
  c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; if (st.film) film(false); });
  c.addEventListener('pointerup', e => { pt.delete(e.pointerId); pd = 0; if (moved < 6) { const q = who(e.clientX, e.clientY); if (q) { kit.folk.poke(q); kit.love(q); } } }); c.addEventListener('pointercancel', e => pt.delete(e.pointerId));
  c.addEventListener('pointermove', e => { const o = pt.get(e.pointerId); if (!o) { if (e.pointerType === 'mouse') c.classList.toggle('on', !!who(e.clientX, e.clientY)); return; } moved += Math.abs(e.clientX - o[0]) + Math.abs(e.clientY - o[1]); if (pt.size === 1) { const k = cam.fov / HH * Math.PI / 180 * 1.1; st.yaw += (e.clientX - o[0]) * k; st.pitch = Math.max(-1.3, Math.min(1.2, st.pitch + (e.clientY - o[1]) * k)); } pt.set(e.pointerId, [e.clientX, e.clientY]); if (pt.size === 2) { const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) zoom(pd / d); pd = d; } });
  c.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .0012)); }, { passive: false });
  addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey) return; st.keys[e.code] = 1; if (/^Digit[1-9]$/.test(e.code) && +e.code[5] <= SHOTS.length) { film(false); go(+e.code[5] - 1); } if (e.code === 'KeyH') document.body.classList.toggle('bare'); if (e.code === 'KeyL') look(nextLook()); if (e.code === 'KeyK') pout(!st.poutTo); if (e.code === 'KeyF' && DR) setDream(!dream.on); }); addEventListener('keyup', e => { st.keys[e.code] = 0; }); addEventListener('blur', () => { st.keys = {}; st.touch.clear(); });
}

const LEN = W0.shotSeconds || 5.2, BD = W0.bounds || [-60, 60, -90, 40];
function frame(now) { if (Q.has('manual') && frames > 3) return; requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; step(dt); if (!Q.has('dpr') && document.visibilityState === 'visible' && frames > 90) { slow += dt; if (++cnt === 90) { const f = 90 / slow; if (f < 42 && st.scale > .6) { st.scale *= .85; size(); } cnt = 0; slow = 0; } } }
function step(dt) {
  if (!Q.has('freeze')) st.t += dt; if (rev < 1) rev = Math.min(1, rev + dt / 3.6); stepDream(dt); st.pout += (st.poutTo - st.pout) * Math.min(1, dt * 7);
  if (st.film) { st.ft += dt; const i = Math.floor(st.ft / LEN); if (i >= SHOTS.length) film(false); else { if (i !== st.shot) go(i); const s = SHOTS[i], m = s.move || [.3, .08, -.5], k = (st.ft % LEN) / LEN - .5; pose(s.p.map((v, j) => v + k * m[j]), s.t); } }
  const k = st.keys, on = (a, b) => +!!(k[a] || k[b] || st.touch.has(a)), f = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'), s = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), u = (k.KeyE ? 1 : 0) - (k.KeyQ ? 1 : 0), sp = (k.ShiftLeft ? 8 : 3) * dt, c = cam.position;
  if (f || s || u) { if (st.film) film(false); c.x += (-Math.sin(st.yaw) * f + Math.cos(st.yaw) * s) * sp; c.z += (-Math.cos(st.yaw) * f - Math.sin(st.yaw) * s) * sp; c.y += u * sp; c.x = Math.max(BD[0], Math.min(BD[1], c.x)); c.z = Math.max(BD[2], Math.min(BD[3], c.z)); }
  const g = Math.max(H(c.x, c.z), W0.floor ?? -1e3); if (c.y < g + .45) c.y += (g + .45 - c.y) * .35; if ((f || s) && !u) { const y = g + 1.7; if (Math.abs(c.y - y) < 2.6) c.y += (y - c.y) * Math.min(1, dt * 3); }
  const sw = calm ? 0 : 1; cam.rotation.set(st.pitch + Math.sin(st.t * .5) * .0012 * sw, st.yaw + Math.sin(st.t * .37) * .0016 * sw, 0); cam.updateMatrixWorld();
  // drawn things move twelve times a second, the reader's eye moves smoothly
  const n = Math.floor(st.t * 12); if (n !== tick) { tick = n; U.uT.value = n / 12 + 20; ds.step?.(st, 1 / 12); kit.folk.step(n / 12 + 20, 1 / 12, c, st.pout); kit.feet(c); kit.tick(st.yaw); } if (kit.lights.length > 12 && U.uNight.value) lamps();
  kit.cards.sort(c); page.render(scene, cam, LOOKS[st.look], st.t, rev); frames++;
}
// share of the picture that is painted, the rest is sketch or bare paper
function detail() { const t = page.rt, b = new Uint8Array(t.width * t.height * 4); r.readRenderTargetPixels(t, 0, 0, t.width, t.height, b, undefined, 2); let s = 0; for (let i = 1; i < b.length; i += 4) s += b[i] > 128; return s / (b.length / 4); }

async function init() {
  const t0 = performance.now(), P = paintedTexture; [U.uFill.value, U.uLine.value, U.uLawn.value, U.uRiver.value, U.uFloor.value, U.uFloor2.value] = await Promise.all([P(artFill, { premultiply: true }), P(artLine, { red: true }), P(artLawn, { wrap: true }), P(artWater, { wrap: true }), P(artFloor, { wrap: true }), P(artFloor2, { wrap: true })]); { const F = W0.floors || {}, a = F.floor || {}, b = F.floor2 || {}; U.uFloorS.value.set(...(a.size || [6, 4]), ...(b.size || [6, 4])); U.uFloorM.value.set(a.mixed ?? 1, b.mixed ?? 1); } U.uNoise.value = noiseTexture(); U.uPaper.value = paperTexture(); U.uStroke.value = strokeTexture(); const t1 = performance.now(); U.uSway.value = calm ? 0 : 1;
  const first = Q.get('look') || W0.start || ORDER[0]; applyLook(LOOKS[first]); kit = createKit(scene, { atlas, height: H, shot: W0.reference || SHOTS[0], ...W0.kit }); ds = W0.build(kit) || {}; kit.finish(); kit.folk.still = calm; size(); cam.position.set(...SHOTS[0].p); kit.folk.step(20, 0, cam.position, 0); kit.cards.sort(cam.position, true); const t2 = performance.now(); look(first); ui(); size();
  if (DR) { kit.night(false); kit.hideFolk(true); dream.info = measureCoverage(r, page, scene, DR.from.map(s => typeof s === 'number' ? SHOTS[s] : s), innerWidth < 700 ? 6e5 : 1.5e6); kit.hideFolk(false); look(first); } if (Q.has('bare')) document.body.classList.add('bare'); go((+Q.get('shot') || 1) - 1); if (Q.has('pout')) { st.pout = st.poutTo = 1; } addEventListener('resize', size);
  window.world = { LEN, st, dream, setDream, detail, U, cam, pose, fit, go, film, look, pout, who, LOOKS, looks: ORDER, scene, page, step, ds, kit, r, SHOTS, H, set rev(x) { rev = x; }, get rev() { return rev; }, get frames() { return frames; }, ms: { textures: Math.round(t1 - t0), build: Math.round(t2 - t1), total: Math.round(performance.now() - t0) } };
  requestAnimationFrame(t => { last = t; frame(t); }); setTimeout(() => document.body.classList.add('ready'), 60);
}
init().catch(e => { console.error(e); $('#load').textContent = TX.fail + e.message; document.body.dataset.failed = 1; });
