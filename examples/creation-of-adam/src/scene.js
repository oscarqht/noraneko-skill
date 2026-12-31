const eyeHeight = 6;
const reference = {
  n: '原畫構圖', p: [0, eyeHeight, 35], t: [0, eyeHeight, 0],
  f: 16, a: 1920 / 872, fitWidth: true, orbit: true, move: [5, 1.4, -.6],
};

function location(u, v, z) {
  const height = 2 * (reference.p[2] - z) * Math.tan(reference.f * Math.PI / 360);
  return [(u - .5) * height * reference.a, eyeHeight + (.5 - v) * height, height];
}

export default {
  title: '創造亞當｜水彩繪本',
  lang: 'yue-Hant',
  ui: {
    play: '播放', stop: '停止', pout: '一齊嘟嘴',
    tip: '左右拖動繞住場景睇，WASD 行路，滾輪放大縮細，撳人物睇佢反應。按 H 收起掣。',
    load: '打開畫冊中……', fail: '呢個瀏覽器開唔到立體繪本：',
    dream: ['原畫範圍', '全頁上色'], reach: '上色範圍', walkLabel: '行路',
    walk: [['KeyW', '↑', '向前'], ['KeyA', '←', '向左'], ['KeyS', '↓', '向後'], ['KeyD', '→', '向右']],
  },
  looks: { day: '柔光', evening: '暖光' },
  lookOverrides: {
    day: { sky: ['#f9f6ef', '#f8f5ef', '#eff2f1', '#e6edef'], disc: null },
    evening: { sky: ['#fbf2e6', '#faf0e5', '#f5e8e6', '#ecdee9'], disc: null },
  },
  height: () => 0,
  reference,
  bounds: [-38, 38, -12, 61],
  dream: { from: [0] },
  shots: [
    reference,
    { n: '斜望山坡', p: [-13, 9.4, 27], t: [0, 5.3, -2], f: 24, a: 1.9, fitWidth: true, orbit: true, move: [6, -1, 1.8] },
    { n: '指尖之間', p: [-2.55, 6.5, 18], t: [-2.55, 6.5, 0], f: 20, a: 1.6, fitWidth: true, orbit: true, move: [1.4, .15, -.5] },
    { n: '紙頁邊緣', p: [1.2, 9, 46], t: [0, 6, 0], f: 21.5, a: 1.85, fitWidth: true, orbit: true, move: [-4, 1, -.2] },
  ],
  build(kit) {
    const { cards, person } = kit;
    const cutout = (art, u, v, z, across, high, options = {}) => {
      const [x, y, frame] = location(u, v, z);
      const [width, height] = cards.size(art);
      return cards.add({
        art, x, y, z, mid: 1, mode: 0, h: high * frame,
        sx: across * reference.a * (height - 24) / (high * (width - 24)), ...options,
      });
    };
    const [washX, washY, washFrame] = location(.5, .5, -17);
    kit.flat('wash', washX, -17, washFrame * 1.25, {
      y: washY, w: washFrame * reference.a * 1.25, mid: 1,
    });
    // Anchor the painted landscape and cloth in several world-space planes.
    // Screen coordinates are only used to lay out the front view.
    cutout('ridge', .184, .680, -8.5, .51, .69, { mode: 3, tint: [.88, .95, 1] });
    cutout('slope', .218, .722, -3.7, .59, .77, { mode: 3 });
    cutout('shelf', .169, .952, 2.9, .50, .23, { mode: 3 });
    cutout('mantle', .733, .405, -8.0, .56, .76, { mode: 3, tint: [.94, .87, .91] });
    cutout('hem', .811, .685, -3.1, .38, .17, { roll: -.14 });
    cutout('sash', .792, .782, -1.7, .32, .27, { roll: -.22 });

    const put = (art, u, v, z, high, options = {}) => {
      const [x, y, frame] = location(u, v, z);
      return person({ art, x, y, z, h: high * frame, noFoot: true, ...options });
    };
    put('curl', .490, .415, -6.8, .19);
    put('bronze', .657, .286, -7.0, .245);
    put('topknot', .711, .272, -6.2, .23);
    put('lady', .779, .469, -3.4, .35);
    put('gold', .867, .272, -2.1, .24);
    put('chestnut', .9, .430, -5.4, .26);
    put('child', .920, .620, -1.5, .33);
    put('tousled', .535, .782, -4.9, .26);
    put('walnut', .613, .867, -1.5, .29);
    put('back', .735, .880, -.7, .30);

    // Keep the wide painted reference poses for head-on views and switch to
    // separate foreshortened drawings as the reader goes around each figure.
    const adam = put('adam', .207, .960, 2.1, .575, { yaw: .18, still: true, chew: .22 });
    adam.V = [
      [0, 'adam', 0], [62, 'adam-feet', 0], [-65, 'adam-side', 0],
      [180, 'adam-back', 0], [-123, 'adam-head', 0],
    ];
    const creator = put('creator', .718, .639, .5, .437, { yaw: -.14, still: true, chew: .22, bias: 1.6 });
    creator.V = [
      [0, 'creator', 0], [45, 'creator-quarter', 0], [90, 'creator-side', 0],
      [135, 'creator-rear', 0], [180, 'creator-back', 0],
      [-45, 'creator-quarter', 0], [-90, 'creator-side', 0], [-135, 'creator-rear', 0],
    ];
  },
};
