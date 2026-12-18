import { skyline } from './skyline.js';
import { Bake, G, PROPS, mulberry } from '../kit.js';
import { box, drum, house, stone, ink, horizon, promenade, crossing, boats } from './streets.js';

function canalHouse(b, x, z, h, c, style) {
  house(b, x, z, 1.32, h, c);
  const y = h + 0.16;
  b.add(G.prism(1.33, 0.85, 1.25), '#934636', { at: [x, y, z - 0.58] });
  const left = [
    [
      [-0.67, 0],
      [-0.67, 0.19],
      [-0.46, 0.19],
      [-0.46, 0.44],
      [-0.28, 0.44],
      [-0.28, 0.7],
      [-0.14, 0.7],
      [-0.14, 0.9],
    ],
    [
      [-0.67, 0],
      [-0.65, 0.2],
      [-0.43, 0.28],
      [-0.29, 0.48],
      [-0.29, 0.77],
      [-0.21, 0.88],
    ],
    [
      [-0.67, 0],
      [-0.67, 0.14],
      [-0.24, 0.64],
      [-0.24, 0.84],
    ],
  ][style];
  const shape = left.concat(
    left
      .slice()
      .reverse()
      .map(([u, v]) => [-u, v])
  );
  b.add(G.extrude(shape, 0.13), stone, { at: [x, y, z + 0.05] });
  b.add(G.extrude(shape, 0.06), c, { at: [x, y, z + 0.1], scale: [0.91, 0.91, 1] });
  box(b, stone, x, y + 0.28, z + 0.145, 0.27, 0.33, 0.04);
  box(b, ink, x, y + 0.28, z + 0.17, 0.19, 0.25, 0.02);
  box(b, ink, x, y + 0.63, z + 0.21, 0.055, 0.055, 0.44);
  box(b, ink, x, y + 0.55, z + 0.41, 0.027, 0.15, 0.027);
}
export default {
  skyline: await skyline('amsterdam', '#4396dc', 1.85),
  env: { skyTop: '#6cb1eb', skyBottom: '#ffedd1', water: '#287c88', ground: '#c7b5a5' },
  backdrop: horizon(),
  feature: crossing,
  field: boats,
  build() {
    const b = new Bake(),
      rand = mulberry(94);
    const palette = ['#70382b', '#3a4146', '#ac5638', '#934334', '#bd793c', '#454357'];
    for (let i = -14; i <= 14; i++) {
      const x = 6.5 + i * 1.38;
      house(b, x, -4.7, 1.34, 1.55 + rand() * 1.1, palette[(i + 15) % 6], '#ac5943');
      if (i !== 0)
        canalHouse(b, x, -1.58 - rand() * 0.29, 1.66 + rand() * 0.94, palette[Math.abs(i + 18) % 6], Math.abs(i) % 3);
      if (i % 3 === 1 || i % 3 === -2) PROPS.tree(b, x + 0.61, -1.28, { scale: 1.42, y: 0.12 });
      box(b, '#406238', x, 0.2, -0.74, 0.73, 0.16, 0.26);
      for (let j = 0; j < 8; j++) {
        const u = x - 0.31 + j * 0.088;
        drum(b, '#568f3e', u, 0.26, -0.74, 0.015, 0.13);
        drum(b, ['#e23948', '#ffbd31', '#ec719b'][Math.abs(i) % 3], u, 0.38 + rand() * 0.04, -0.74, 0.038, 0.085, 0.052, 6);
      }
    }
    // Westerkerk's narrowing belfry, gilded clock and imperial blue crown.
    for (const [y, w, h] of [
      [0.12, 1.18, 2.25],
      [2.37, 0.89, 0.82],
      [3.19, 0.65, 0.66],
      [3.85, 0.44, 0.46],
    ]) {
      box(b, '#865742', 6.5, y + h / 2, -2.24, w, h, w, stone);
      for (const side of [-1, 1]) {
        box(b, stone, 6.5 + side * w * 0.43, y + h / 2, -2.24 + w / 2, 0.068, h, 0.09);
        box(b, ink, 6.5 + side * w * 0.17, y + h / 2, -2.22 + w / 2, w * 0.18, h * 0.54, 0.055);
      }
      box(b, stone, 6.5, y + h, -2.24, w + 0.13, 0.1, w + 0.13);
    }
    for (const [r, c, z] of [
      [0.28, '#efbb4b', -1.72],
      [0.24, ink, -1.69],
    ])
      b.add(G.cyl(r, r, 0.055, 20), c, { at: [6.5, 2.78, z], rot: [Math.PI / 2, 0, 0] });
    box(b, stone, 6.5, 2.87, -1.65, 0.026, 0.19, 0.02);
    box(b, stone, 6.57, 2.78, -1.65, 0.15, 0.028, 0.02);
    b.add(G.sphere(0.268, 10, 7), '#347abd', { at: [6.5, 4.49, -2.24] });
    drum(b, '#e3ad39', 6.5, 4.69, -2.24, 0.11, 0.28, 0.015);
    promenade(b);
    return { object: b.build() };
  },
};
