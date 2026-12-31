// "A Sunday on La Grande Jatte" (Georges Seurat, 1884, public domain) as a picture book world.
// People and things are placed by where they stand in the painting: at: [share from the left, share from the top], tall: share of the picture height, hat and parasol included.
// Everybody is a hand-painted figure from the atlas (art/sheets.json lists the names); yaw 0 faces the reader, -1.57 looks to the left.
import { ruler } from './engine/ruler.js';
import { mix, sm } from './engine/kit.js';

const REF = { n: '原畫構圖', p: [0, 3.1, 9], t: [0, 1.12, -1], f: 36, a: 1.502, move: [.25, .05, -.5] };
const R = ruler(REF), WATER = -.55;
// the river bank, read off the picture, then carried on past both ends
const BANK = [[-.05, .80], [0, .69], [.05, .625], [.13, .55], [.2, .475], [.26, .40], [.315, .335], [.355, .29], [.395, .252]].map(([u, v]) => { const p = R.at(u, v, WATER); return [p[2], p[0]]; }); BANK.unshift([40, BANK[0][1] - 7]); BANK.push([-140, -15], [-260, -30]); BANK.sort((a, b) => a[0] - b[0]);
const bankX = z => { let i = 1; while (i < BANK.length - 1 && BANK[i][0] < z) i++; const [z0, x0] = BANK[i - 1], [z1, x1] = BANK[i], t = Math.max(0, Math.min(1, (z - z0) / (z1 - z0))); return mix(x0, x1, t); };
const inland = (x, z) => (x - (bankX(z - 1.2) + bankX(z) + bankX(z + 1.2)) / 3) * .88;
const lawn = (x, z) => 2.35 * sm(0, 1, (-z - 1) / 47) + .35 * sm(4, 22, x) * sm(8, -8, z) + .05 * Math.sin(x * .7 + z * .3) + .04 * Math.sin(z * .9 - x * .4);
const height = (x, z) => { const d = inland(x, z), g = lawn(x, z), w = 2.4 + Math.max(0, -z) * .035, h = d > 0 ? WATER + (g - WATER) * Math.sqrt(sm(-.02, w, d)) : WATER + Math.max(-1.6, d * .55), e = -(z + 118 + .16 * (x + 60)); return e > -4 ? Math.max(h, WATER + 1.7 * sm(0, 9, e) - .6 * sm(0, -4, e)) : h; };

export default {
  title: '星期日下午・香腸嘴繪本版', lang: 'zh-HK',
  ui: { play: '播放', stop: '停止', pout: '齊齊嘟嘴', tip: '拖曳睇四周，WASD 行，滾輪縮放，撳角色佢會嘟嘴，H 收起按鈕', load: '開緊顏料……', fail: '呢個瀏覽器開唔到 3D 畫面：', dream: ['只畫原圖', '畫滿成張紙'], reach: '上色範圍', walkLabel: '行路', walk: [['KeyW', '↑', '向前行'], ['KeyA', '←', '向左行'], ['KeyS', '↓', '向後行'], ['KeyD', '→', '向右行']] },
  looks: { day: '日頭', evening: '黃昏', night: '夜晚' }, lookOverrides: { day: { az: 246, el: 52 } },
  height, floor: WATER + .5, reference: REF, focus: { at: [2, -15], size: 42 }, bounds: [-40, 45, -60, 36],
  kit: { area: [-150, 120, -190, 44], level: WATER, near: [0, -6] },
  dream: { from: [0] },
  shots: [REF,
    { n: '貴婦同馬騮', p: [-.75, 1.6, 6.9], t: [1.62, 1.02, 1.6], f: 34 },
    { n: '野餐三人組', p: [-1.15, 1.7, 7.0], t: [-1.72, .68, 1.4], f: 33 },
    { n: '珊瑚裙媽咪', p: [-.05, 1.72, .3], t: [-.10, 1.30, -2.5], f: 60, move: [.12, .04, -.3] },
    { n: '河邊划艇', p: [-5.0, 1.5, -10.6], t: [-9.7, .22, -17], f: 33 },
    { n: '退後一步', p: [.6, 7, 24], t: [-.2, 3.7, -4], f: 38 },
    { n: '高空俯瞰', p: [-1, 15, 15], t: [.2, -.5, -5], f: 40 },
    { n: '角色試鏡', p: [0, 2.9, 19.6], t: [0, .46, 26.6], f: 32 }],
  build(kit) {
    const { at, tall, person, plant, thing, rnd } = kit, HP = Math.PI / 2;
    kit.land((x, z) => ({ shade: .08 + .22 * sm(6, 9, z) * sm(-3, 6, x) + .20 * sm(-20, -44, z), path: inland(x, z) < 6 ? .95 * (1 - sm(.05, .55, inland(x, z))) * sm(-.6, -.1, inland(x, z)) : 0, paper: z > 17 }));
    kit.water(WATER, [-230, 60, -260, 44]);

    // ---- the front row
    const lady = person({ art: 'lady', at: [.852, .884], tall: .600, yaw: -1.80 }); person({ art: 'gent', at: [.708, .750], tall: .455, yaw: -1.02 });
    const monkey = person({ art: 'monkey', at: [.604, .896], tall: .215, yaw: -.92, chew: 1 }); person({ art: 'dog', at: [.500, .900], tall: .160, yaw: -1.60, chew: 1 });
    kit.wire([lady.x - .20 * lady.h, lady.y + .285 * lady.h, lady.z + .12], [monkey.x + .13 * monkey.h, monkey.y + .44 * monkey.h, monkey.z + .06], .10, '#e0768f', .012);
    // ---- the picnic
    person({ art: 'lounger', at: [.168, .908], tall: .318, yaw: .32 }); person({ art: 'blue', at: [.226, .800], tall: .335, yaw: 1.06, sit: true }); person({ art: 'seated', at: [.398, .775], tall: .325, yaw: .92, sit: true });
    { const p = at(.412, .880), [x, , z] = p, T = v => tall(p, v); kit.blanket(x, z, 1.52, .86, .05, '#86a9ea'); thing('basket', x - .44, z - .12, T(.128), { mode: 0, foot: .30, footDepth: .4 }); thing('cup', x + .10, z - .16, T(.056), { mode: 0 }); thing('bread', x + .46, z - .06, T(.066), { mode: 0 }); thing('tomatoes', x + .06, z + .22, T(.052), { mode: 0 }); }
    // ---- mother and daughter, the only two who look at us
    person({ art: 'mother', at: [.438, .614], tall: .385, yaw: .10 }); person({ art: 'girl', at: [.548, .610], tall: .222, yaw: -.12, chew: 1 });
    // ---- along the bank
    person({ art: 'backboy', turned: 180, at: [.060, .652], tall: .165, sit: true }); person({ art: 'lilac', turned: 45, at: [.204, .520], tall: .190, yaw: -.8, sit: true }); person({ art: 'brown', turned: 90, at: [.262, .472], tall: .160, yaw: -1.4, sit: true });
    person({ art: 'sailor', at: [.306, .428], tall: .142, yaw: -1.28 }); person({ art: 'peach', turned: 90, at: [.346, .377], tall: .172, yaw: -1.4 }); person({ art: 'backboy', turned: 180, at: [.411, .274], tall: .062, sit: true });
    // ---- the river
    { const p = at(.107, .413, WATER); thing('rowboat', p[0], p[2], 0, { w: tall(p, .250), y: WATER - .02, sink: .05, mode: 0, foot: tall(p, .13), footDepth: .16, footOn: 2, footA: .55 }); }
    for (const [u, v, h, art, flip] of [[.116, .272, .175, 'yacht', 0], [.200, .240, .085, 'dinghy', 1], [.300, .2175, .052, 'yacht', 1]]) { const p = at(u, v, WATER), t = tall(p, h); thing(art, p[0], p[2], t, { flip, y: WATER - .02, sink: .05, mode: 0, foot: t * .5, footDepth: .14, footOn: 2, footA: .5 }); }
    thing('dinghy', -30, -8, 5.2, { y: WATER, sink: .05, mode: 0, foot: 2.2, footDepth: .16, footOn: 2, footA: .5 }); thing('yacht', -25, 12, 5.6, { y: WATER, sink: .05, flip: 1, mode: 0, foot: 2.4, footDepth: .16, footOn: 2, footA: .5 });

    // ---- further up the lawn
    person({ art: 'blue', at: [.592, .380], tall: .165, yaw: -.87, sit: true }); person({ art: 'brown', turned: 90, at: [.545, .320], tall: .112, yaw: 1.5, sit: true }); person({ art: 'seated', at: [.660, .332], tall: .142, yaw: .85, sit: true }); person({ art: 'lilac', turned: 45, at: [.730, .390], tall: .205, yaw: -.8, sit: true });
    person({ art: 'rose', turned: -45, at: [.518, .286], tall: .138, yaw: .8 }); person({ art: 'peach', turned: 90, at: [.622, .249], tall: .104, yaw: -1.5 }); person({ art: 'capboy', turned: 45, at: [.586, .252], tall: .074, yaw: -.8 }); person({ art: 'bowler', at: [.690, .225], tall: .080 }); person({ art: 'capboy', turned: 45, at: [.776, .230], tall: .076, yaw: .9 });
    person({ art: 'lemon', at: [.806, .215], tall: .074, sit: true }); person({ art: 'reader', turned: 45, at: [.822, .293], tall: .152, yaw: -.8, sit: true }); person({ art: 'lemon', at: [.903, .296], tall: .158, sit: true });
    // two who never stop strolling
    const stroll = (x0, x1, z, sp, off) => t => { const L = Math.abs(x1 - x0), d = ((t * sp + off) % (2 * L) + 2 * L) % (2 * L), b = d > L, x = Math.min(x0, x1) + (b ? 2 * L - d : d); return [x, height(x, z), z, b ? -1.57 : 1.57]; };
    person({ art: 'gent', x: 4, z: -19, h: 1.95, walk: stroll(-4, 14, -19, .55, 0) }); person({ art: 'pigtails', turned: 90, x: 6, z: -18.4, h: 1.30, walk: stroll(-4, 14, -18.4, .55, 1.7) });

    // ---- trees where the painting has them, then a few more for the rest of the page
    kit.seed(3); const tree = (u, v, o) => { const p = at(u, v); kit.tree(p[0], p[2], o); return p; };
    tree(.372, .398, { h: 5.0, crown: [3.5, 1.30, 2.2], n: 30, size: 1.75, trunk: 5, flip: true, open: .8 }); tree(.446, .262, { h: 5.4, crown: [3.8, 1.6, 2.4], n: 24, size: 2.3, trunk: 1 }); tree(.553, .236, { h: 5.6, crown: [3.8, 1.7, 2.4], n: 22, size: 2.5, trunk: 4, set: 'aqua' }); tree(.60, .225, { h: 5.8, crown: [3.8, 1.8, 2.4], n: 20, size: 2.6, trunk: 1 });
    tree(.742, .236, { h: 5.4, crown: [4.2, 1.7, 2.6], n: 24, size: 2.4, trunk: 3, set: 'aqua' }); tree(.835, .222, { h: 5.8, crown: [4.4, 1.8, 2.6], n: 22, size: 2.6, trunk: 2 }); tree(.93, .235, { h: 5.6, crown: [4, 1.7, 2.6], n: 20, size: 2.4, trunk: 4, set: 'aqua' });
    const big = tree(.972, .575, { h: 5.5, crown: [4.4, 1.40, 3.0], n: 42, size: 1.9, trunk: 2, flip: false, open: .8 });
    for (const [x, z, h] of [[13, -9, 5.4], [18, -20, 6], [22, -6, 6], [11, 9, 5.2], [19, 8, 5.8], [27, -15, 6.4], [30, 2, 6], [25, 14, 5.6], [15, -34, 6.4], [28, -32, 6.6], [6, -40, 6.4], [-2, -44, 6.4], [36, -24, 6.8], [40, -8, 6.4], [-3.5, 13.5, 5.0]]) kit.tree(x, z, { h, crown: [3.8, 1.7, 2.8], n: 20, size: 2.3, set: (x * 7 + z) % 2 ? 'fresh' : 'aqua' });
    for (let i = 0; i < 24; i++) kit.grove([[mix(-8, 46, i / 23) + rnd(-1, 1), -50 - rnd(9), 2.3]], { n: 4 });
    // the far bank
    const bank = x => -139 - .16 * (x + 60); for (let i = 0; i < 9; i++) { const x = mix(-134, -6, i / 8) + rnd(-2, 2); thing('treeline', x, bank(x) + 4, 0, { w: rnd(27, 34), flip: i % 2, mode: 0 }); }
    for (const [u, art, h, flip] of [[.112, 'church', 15.5, 0], [.245, 'houses', 11, 0], [.385, 'houses', 10, 1]]) { const x = (u - .5) * 2 * .488 * 148; thing(art, x, bank(x) - 1, h, { flip, mode: 0 }); }

    // ---- flowers and grass at the feet of the picture
    kit.seed(11); const fl = (art, u, v, s, o) => { const p = at(u, v); plant(art, p[0], p[2], tall(p, s), o); };
    fl('hydrangea', .968, .988, .205); fl('hydrangea', .868, .998, .135, { flip: true }); fl('hosta', .772, .998, .080); fl('dahlia', .700, .998, .125); fl('lupin', .034, .996, .165); fl('lupin', .108, .999, .125, { flip: true }); fl('daisy', .330, .996, .120); fl('daisy', .432, .999, .135, { flip: true }); fl('buttercup', .240, .998, .105); fl('clover', .560, .994, .075);
    for (const [u, v, k] of [[.128, .585, 'daisy'], [.152, .560, 'dahlia'], [.182, .528, 'buttercup'], [.112, .606, 'lupin'], [.318, .428, 'daisy'], [.356, .400, 'buttercup'], [.300, .408, 'lupin'], [.022, .690, 'daisy']]) fl(k, u, v, .068);
    for (let i = 0; i < 26; i++) fl(rnd() < .6 ? 'tuft' : 'strokes', rnd(0, 1), rnd(.955, 1), rnd(.040, .066));
    for (let i = 0; i < 120; i++) { const z = 6 - 60 * rnd() ** 1.6, x = bankX(z) + rnd(.35, 1.2) / .88, q = rnd(); plant(q < .62 ? 'tuft' : q < .82 ? 'blades' : q < .92 ? 'bamboo' : 'hosta', x, z, q < .62 ? rnd(.20, .34) : rnd(.34, .56)); }
    // room for people: nothing grows right in front of anybody
    const free = (x, z) => kit.folk.list.every(c => Math.abs(x - c.x) > c.h * .42 || z < c.z - .3 || z > c.z + 1.7);
    for (let i = 0; i < 330; i++) { const a = rnd(6.283), q = 3 + 35 * Math.sqrt(rnd()), x = 3 + Math.cos(a) * q, z = -9 + Math.sin(a) * q * .9, k = rnd(); if (inland(x, z) < 1.4 || z > 16 || !free(x, z)) continue; k < .50 ? plant('strokes', x, z, rnd(.16, .30)) : k < .78 ? plant('tuft', x, z, rnd(.15, .28)) : plant(k < .86 ? 'daisy' : k < .93 ? 'buttercup' : 'clover', x, z, rnd(.24, .36)); }
    for (const [x, z, s] of [[9.5, -2, 1.1], [12, 3, 1.2], [8.8, 6.4, .9], [16, -14, 1.5], [21, 0, 1.4], [10, -26, 1.5], [-1.5, 12, 1], [5, 12.5, 1.1]]) plant('shrub', x, z, s); for (const [x, z, s] of [[10.6, -1.4, .8], [13.2, 3.8, .8], [6.2, 12.9, .8], [-2.6, 12.4, .7]]) plant('hydrangea', x, z, s);

    // ---- sky
    kit.cloud(-20.6, 4.5, 9.2, { n: 1, flip: 0 }); kit.cloud(-11.6, 3.5, 5.0, { n: 3 }); kit.cloud(-28.2, 3.6, 4.6, { n: 4 }); for (const [a, e, w] of [[-46, 9, 15], [-64, 15, 11], [-88, 7, 14], [-120, 12, 17], [28, 14, 16], [62, 9, 15], [98, 13, 17], [150, 10, 18], [-165, 15, 15], [6, 25, 14], [-30, 21, 13]]) kit.cloud(a, e, w);

    // ---- paper lanterns, only at night
    const up = (u, v, y) => { const p = at(u, v); return [p[0], p[1] + y, p[2]]; }; kit.lanterns(up(.372, .398, 3.95), [big[0] - .7, big[1] + 3.55, big[2] - .2], 8, .55); kit.lanterns(up(.742, .236, 4.0), up(.446, .262, 4.0), 7, .7, .75); { const p = at(.107, .413, WATER); kit.lamp(p[0] + 1.2, WATER + 1.0, p[2], 3.4, .55); }

    // ---- the casting call: whoever comes in, the face stays the same. Stands on bare paper behind the reader
    const cast = (art, turned, x, z, h) => person({ art, turned, x, y: 0, z, h, yaw: Math.PI - turned * Math.PI / 180, stage: true, chew: .8 });
    cast('granny', 0, 3.1, 28.6, 1.44); cast('schoolboy', 45, 1.55, 28.6, 1.34); cast('robot', 0, 0, 28.6, 1.52); cast('astronaut', 0, -1.55, 28.6, 1.36); cast('pirate', 45, -3.1, 28.6, 1.48);
    cast('cat', 0, 1.92, 24.7, .90); cast('pig', 45, .96, 24.7, .90); cast('penguin', 90, 0, 24.7, .90); cast('dino', 45, -.96, 24.7, .94); cast('rabbit', 0, -1.92, 24.7, 1.02);
    return {};
  },
};
