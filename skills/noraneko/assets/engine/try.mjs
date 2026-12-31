// Builds the scene without a browser, so that wrong names and typing errors show up at once. Prints what it found as JSON.
import fs from 'node:fs'; import * as T from 'three'; import W from './src/scene.js'; import { createKit } from './src/engine/kit.js'; import { ruler } from './src/engine/ruler.js';
for (const k of ['height', 'shots', 'build']) if (!W[k]) throw Error(`src/scene.js has no ${k}`);
const shot = W.reference || W.shots[0], atlas = JSON.parse(fs.readFileSync('src/art/atlas.json')), kit = createKit(new T.Scene(), { atlas, height: W.height, shot, ...W.kit }); W.build(kit); kit.finish();
// where everybody stands in the reference: share from the left, share from the top, share of the picture height
const cam = new T.PerspectiveCamera(shot.f, shot.a || 1.5, .1, 2000); cam.position.set(...shot.p); cam.lookAt(...shot.t); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); const R = ruler(shot);
const folk = kit.folk.list.map(c => { const v = new T.Vector3(c.x, c.y, c.z), one = R.tall([c.x, c.y, c.z], 1); v.project(cam); return { art: c.o.art, views: [...new Set(c.V.map(q => q[1]))], u: +((v.x + 1) / 2).toFixed(3), v: +((1 - v.y) / 2).toFixed(3), tall: +(c.h / one).toFixed(3), seen: one > 0 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1, h: +c.h.toFixed(2) }; });
console.log(JSON.stringify({ shots: W.shots.length, cards: kit.stats.cards, folk }));
