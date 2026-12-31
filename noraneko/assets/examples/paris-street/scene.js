// "Paris Street; Rainy Day" (Gustave Caillebotte, 1877, public domain) as a picture book world: a city, so floors and standing house fronts instead of a lawn.
// at: [share from the left, share from the top] is a place in the painting, tall: share of the picture height, hat and umbrella included.
import { ruler } from './engine/ruler.js';
import { mix, sm } from './engine/kit.js';

const REF = { n: '原畫構圖', p: [0, 1.62, 8], t: [0, 1.345, -2], f: 38, a: 1.32, move: [.25, .03, -.5] };
const height = () => 0, R = ruler(REF);
// the kerb, read off the painting: road on the left, pavement on the right
const KERB = [[-.04, 1.25], [.42, 1.0], [.505, .73], [.53, .60], [.545, .52]].map(([u, v]) => { const p = R.at(u, v, 0); return [p[2], p[0]]; }); KERB.push([-140, 4]); KERB.sort((a, b) => a[0] - b[0]);
const kerbX = z => { let i = 1; while (i < KERB.length - 1 && KERB[i][0] < z) i++; const [z0, x0] = KERB[i - 1], [z1, x1] = KERB[i]; return mix(x0, x1, Math.max(0, Math.min(1, (z - z0) / (z1 - z0)))); };
const WALL = 4.3, LEFT = -19; // where the house fronts stand

export default {
  title: '巴黎落雨日・香腸嘴繪本版', lang: 'zh-HK',
  ui: { play: '播放', stop: '停止', pout: '齊齊嘟嘴', tip: '拖曳睇四周，WASD 行，滾輪縮放，撳角色佢會嘟嘴，H 收起按鈕', load: '開緊顏料……', fail: '呢個瀏覽器開唔到 3D 畫面：', dream: ['只畫原圖', '畫滿成張紙'], reach: '上色範圍', walkLabel: '行路', walk: [['KeyW', '↑', '向前行'], ['KeyA', '←', '向左行'], ['KeyS', '↓', '向後行'], ['KeyD', '→', '向右行']] },
  looks: { rain: '落雨', evening: '黃昏', night: '夜晚' }, lookOverrides: { evening: { wet: .6, soft: .6, az: 300, el: 24 }, night: { wet: .8, fall: 'rain', az: 300 } },
  height, reference: REF, focus: { at: [-4, -10], size: 34 }, bounds: [-16, 3.6, -60, 18],
  floors: { floor: { size: [4.6, 3.1], mixed: 1 }, floor2: { size: [4.2, 2.9], mixed: 0 } },
  kit: { area: [-90, 80, -150, 40], near: [0, 0] },
  dream: { from: [0] },
  shots: [REF,
    { n: '遮下兩公婆', p: [-1.35, 1.5, 5.75], t: [.52, 1.24, 3.2], f: 38 },
    { n: '過馬路', p: [-.6, 1.5, 2.4], t: [-1.55, 1.05, -1.9], f: 34 },
    { n: '麵包舖', p: [-1.4, 1.7, 1.2], t: [4.2, 2.2, -2.6], f: 48 },
    { n: '退後一步', p: [-.6, 5.2, 19], t: [-.6, 3.4, -4], f: 40 },
    { n: '高空俯瞰', p: [-7, 13, 13], t: [-1.6, 0, -4], f: 42 }],
  build(kit) {
    const { at, tall, person, thing, flat, rnd } = kit, HP = Math.PI / 2;
    kit.land((x, z) => { const s = sm(-.12, .12, x - kerbX(z)); return { floor: 1 - s, floor2: s, tint: s > .5 ? '#ffe9b8' : '#e0d8ff' }; });
    { const L = []; for (let z = 9; z > -90; z -= z > -10 ? 1 : 5) L.push([kerbX(z), z]); kit.line(L, '#77706a', .035, .02); kit.line(L.map(([x, z]) => [x + .24, z]), '#a49b92', .02, .02); }

    // ---- the couple under one umbrella, and the man who walks out of the picture
    person({ art: 'monsieur', at: [.625, .975], tall: .745, yaw: -.42 }); person({ art: 'madame', at: [.765, .968], tall: .60, yaw: -.48 });
    person({ art: 'backman', turned: 180, at: [.955, 1.075], tall: .96 });
    // ---- on the crossing and further down the street
    person({ art: 'walker', turned: 90, at: [.372, .705], tall: .345, yaw: -1.5 }); person({ art: 'maid', turned: 45, x: 2.7, z: -1.1, h: 1.72, yaw: -1.5 }); person({ art: 'painter', turned: 90, at: [.436, .552], tall: .130, yaw: 1.5 });
    person({ art: 'plum', turned: 45, at: [.292, .562], tall: .165, yaw: -.6 }); person({ art: 'oldman', at: [.208, .605], tall: .175 }); person({ art: 'pigeon', at: [.415, .845], tall: .110, chew: 1 }); person({ art: 'baker', x: 3.45, z: -3.6, h: 1.75, yaw: -1.2 });
    thing('cab', at(.030, .625)[0], at(.030, .625)[2], tall(at(.030, .625), .215), { flip: 1, foot: 1.9, footDepth: .3 });
    { const p = at(.499, .735); thing('lamppost', p[0], p[2], tall(p, .775), { mode: 1, foot: .3 }); kit.lamp(p[0], tall(p, .70), p[2] + .1, 7.5, 1.5); }

    // ---- house fronts. Right hand side: from the bakery to the vanishing point. Left: the far side of the square
    const row = (x, z, dir, yaw, L) => { for (const [art, w, h] of L) { flat(art, x, z + dir * w / 2, h, { w, yaw }); z += dir * w; } return z; };
    row(WALL, 3.4, -1, -HP, [['bakery', 9.4, 15.6], ['house-b', 8.8, 16.6], ['house-a', 8.8, 17], ['house-c', 6.6, 16], ['house-b', 8.8, 16.8], ['house-a', 8.8, 17], ['bakery', 9.4, 16], ['house-a', 8.8, 17], ['house-b', 8.8, 17]]);
    row(LEFT, 2, -1, HP, [['house-c', 7, 16.5], ['house-a', 9.4, 18], ['house-b', 9.4, 17.6], ['bakery', 10, 16.8], ['house-a', 9.4, 18]]);
    { const p = at(.285, .4915); thing('corner', p[0], p[2], tall(p, .445), { sx: 1.28, mode: 0 }); }
    for (const [x, z, art, w, h, yaw] of [[-52, -84, 'house-a', 13, 21, .35], [-40, -88, 'house-b', 13, 20, .2], [2, -96, 'house-a', 12, 21, -.1], [-9, -99, 'house-c', 9, 20, 0], [12, -94, 'house-b', 12, 20, -.15], [-64, -78, 'house-b', 13, 20, .5]]) flat(art, x, z, h, { w, yaw, mode: 3 });
    // behind the reader, only for the whole page
    let x = -18; for (const [art, w] of [['house-a', 9], ['bakery', 10], ['house-b', 9], ['house-c', 7]]) { flat(art, x + w / 2, 24, 16.5, { w, yaw: Math.PI }); x += w; }

    for (const [z, h] of [[-20, 4.4], [-42, 4.4]]) { thing('lamppost', kerbX(z) + .4, z, h, { mode: 1, foot: .3 }); kit.lamp(kerbX(z) + .4, h * .9, z, 7, 1.4); }
    kit.lamp(3.9, 1.7, -1.4, 5.5, 1.5); for (const [a, b, c] of [[4.1, 6.2, -9.6], [4.1, 9.0, -12.4], [4.1, 6.4, -20.6], [-18.8, 6.4, -14], [-18.8, 9.4, -23], [-18.8, 3.4, -6]]) kit.lamp(a, b, c, .1, .75);

    // ---- a low grey sky
    for (const [a, e, w, n] of [[-34, 21, 15, 0], [-8, 17, 12, 2], [-20, 27, 17, 1], [8, 25, 15, 3], [-50, 15, 14, 2], [30, 24, 16, 0], [90, 16, 18, 1], [150, 18, 18, 0], [-110, 17, 18, 2]]) kit.cloud(a, e, w, { n });
    return {};
  },
};
