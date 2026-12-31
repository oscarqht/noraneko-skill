// The shortest complete world: two people under a tree on a lawn. Copy it, then replace everything below.
// at: [share from the left, share from the top] is a place in the reference picture, tall: share of the picture height.
import { sm } from './engine/kit.js';

// the camera of the reference: p where it stands, t what it looks at, f vertical field of view, a width / height of the picture
const REF = { n: 'The picture', p: [0, 1.7, 8], t: [0, 1.1, 0], f: 36, a: 1.5, move: [.2, .04, -.4] };
const height = (x, z) => .05 * Math.sin(x * .6 + z * .3) + 1.2 * sm(-10, -40, z);

export default {
  title: 'Under the tree', lang: 'en',
  ui: { play: 'Play', stop: 'Stop', pout: 'Everybody pouts', tip: 'Drag to look, WASD to walk, scroll to zoom, click somebody, H hides the buttons', load: 'Opening the paint box…', fail: 'This browser cannot show the 3D page: ', dream: ['Only the picture', 'Whole page'], reach: 'Painted area', walkLabel: 'Walk', walk: [['KeyW', '↑', 'Forward'], ['KeyA', '←', 'Left'], ['KeyS', '↓', 'Back'], ['KeyD', '→', 'Right']] },
  looks: { day: 'Day', evening: 'Evening', night: 'Night' },
  height, reference: REF, focus: { at: [0, -6], size: 26 }, bounds: [-18, 18, -26, 16],
  kit: { area: [-90, 90, -120, 40], near: [0, 0] },
  dream: { from: [0] },
  shots: [REF, { n: 'Closer', p: [-1.6, 1.6, 4.2], t: [.4, 1.1, 0], f: 34 }, { n: 'One step back', p: [1, 5, 18], t: [0, 1.4, -3], f: 38 }],
  build(kit) {
    const { at, tall, person, plant, rnd } = kit;
    kit.land((x, z) => ({ path: 1 - sm(.7, 1.3, Math.abs(x + 3.2 + Math.sin(z * .3) * .8)), shade: .3 * sm(-14, -40, z) }));
    person({ art: 'lady', at: [.40, .86], tall: .50, yaw: .5 }); person({ art: 'gent', at: [.60, .84], tall: .47, yaw: -.6 });
    person({ art: 'pigtails', turned: 90, x: -3, z: -6, h: 1.3, walk: kit.stroll([-3.4, -9], [-3, 4], .5) });
    kit.tree(2.9, -1.6, { h: 4.6, crown: [3, 1.4, 2.2], trunk: 0 }); kit.tree(-7, -7, { set: 'aqua' }); kit.tree(8, -9, {}); for (let i = 0; i < 14; i++) kit.grove([[-34 + i * 5, -34 - rnd(6), 2.2]], { n: 4 });
    for (const [art, u, v, s] of [['daisy', .12, .98, .13], ['lupin', .20, .99, .16], ['hydrangea', .92, .99, .2], ['tuft', .50, .99, .07]]) { const p = at(u, v); plant(art, p[0], p[2], tall(p, s)); }
    for (let i = 0; i < 160; i++) { const x = rnd(-16, 16), z = rnd(-24, 7); if (Math.abs(x + 3.2) > 1.6 && (Math.abs(x) > 2.2 || z < -1)) plant(rnd() < .6 ? 'strokes' : 'tuft', x, z, rnd(.16, .3)); }
    kit.cloud(-14, 12, 12); kit.cloud(12, 9, 9); kit.cloud(70, 12, 14); kit.cloud(-90, 12, 14); kit.cloud(170, 12, 15);
    kit.lanterns([1.2, 3.5, -.6], [-2.6, 3.3, -1], 5, .4);
    return {};
  },
};
