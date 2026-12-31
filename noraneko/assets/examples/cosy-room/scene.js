// A room as a picture book world: painted walls stand up like the pages of a pop-up book, and paper takes the place of the sky.
// Not taken from a reference. The first shot is treated as the picture, everything outside it fades.
const REF = { n: 'The room', p: [0, 1.55, 5.4], t: [0, 1.12, -2], f: 38, a: 1.5, move: [.18, .03, -.4] };
const W = 2.95, BACK = -2, FRONT = 1.7, WALL = 2.8, HP = Math.PI / 2, inside = (x, z) => Math.abs(x) < W && z > BACK && z < FRONT;

export default {
  title: 'Tea time', lang: 'en',
  ui: { play: 'Play', stop: 'Stop', pout: 'Everybody pouts', tip: 'Drag to look, WASD to walk, scroll to zoom, click somebody, H hides the buttons', load: 'Opening the paint box…', fail: 'This browser cannot show the 3D page: ', dream: ['Only the picture', 'Whole page'], reach: 'Painted area', walkLabel: 'Walk', walk: [['KeyW', '↑', 'Forward'], ['KeyA', '←', 'Left'], ['KeyS', '↓', 'Back'], ['KeyD', '→', 'Right']] },
  looks: { day: 'Day', evening: 'Evening', night: 'Night' },
  height: () => 0, reference: REF, focus: { at: [0, 0], size: 8 }, bounds: [-7, 7, -1.5, 9], indoor: true,
  floors: { floor: { size: [3.4, 2.3], mixed: 0 } }, kit: { area: [-14, 14, -10, 14], near: [0, 0] },
  dream: { from: [0] },
  shots: [REF, { n: 'At the table', p: [-.7, 1.35, 2.9], t: [.55, .85, -.2], f: 36 }, { n: 'One step back', p: [2.6, 3.4, 8.6], t: [0, .9, -.4], f: 36 }],
  build(kit) {
    const { person, thing, flat } = kit;
    kit.land((x, z) => ({ floor: inside(x, z) ? 1 : 0, paper: !inside(x, z), shade: z < BACK + .5 ? .35 : 0 }));
    kit.line([[-W, BACK], [-W, FRONT], [W, FRONT], [W, BACK]], '#8a6a4c', .02);
    flat('wall-window', 0, BACK, WALL, { w: W * 2 }); flat('wall-door', -W, (BACK + FRONT - .9) / 2, WALL, { w: FRONT - .9 - BACK, yaw: HP }); flat('wall-door', W, (BACK + FRONT - .9) / 2, WALL, { w: FRONT - .9 - BACK, yaw: -HP });
    kit.lay('rug', .35, .25, 2.5); thing('bookshelf', 1.75, BACK + .25, 1.12, { foot: .6, footDepth: .25 }); thing('bed', -1.95, -1.0, 1.35, { foot: .75, footDepth: .5 }); thing('tea-table', .55, -.1, .98, { foot: .5, footDepth: .4 }); thing('armchair', 2.0, -.35, 1.25, { foot: .55, footDepth: .4 }); thing('floor-lamp', 2.6, -1.35, 1.85, { mode: 0, foot: .22 });
    person({ art: 'mother', x: -.42, z: -.55, h: 1.75, yaw: .5 }); person({ art: 'girl', x: 1.42, z: .45, h: 1.12, yaw: -.9, chew: 1 }); person({ art: 'granny', x: -1.15, z: .55, h: 1.42, yaw: .6 }); person({ art: 'cat', x: .45, z: 1.05, h: .72, yaw: -.3 });
    kit.lamp(2.55, 1.45, -1.3, 3.2, .8);
    return {};
  },
};
