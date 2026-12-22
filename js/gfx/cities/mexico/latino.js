/**
 * The Torre Latinoamericana: a broad dark podium, a slender shaft of blue glass
 * between bands of aluminium, the blue band and open deck of the lookout, two
 * smaller storeys, and the long lattice mast in red and white. Stands on y = 0.
 * latino() returns the top of the mast, where the beacon flashes. Uses kit.js,
 * ./parts.js and the shapes and streets of ../shared/.
 */
import { G, mulberry } from '../../kit.js';
import { pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { railing, slabOn } from './parts.js';

const METAL = ['#a9b2bb', '#eef0ee'],
  PANES = [['#34557c', '#7fa6cc'], ['#3e6690', '#93b8da'], ['#2c4868', '#6a90b8'], ['#4a749c', '#a8c4dc']];

// Floors of glass between metal spandrels on the front and the right flank.
function floors(b, w, d, y0, y1, n, cols, rand) {
  const h = (y1 - y0) / n;
  slabOn(b, '#33465c', 0, y0, 0, w, y1 - y0, d, '#5a7694');
  const face = (p, u, z, k) => {
    for (let i = 0; i < n; i++) {
      const y = y0 + i * h,
        blue = i % 9 === 4;
      p.add(pane(u + 0.012, h * 0.42), blue ? '#2f5c9c' : METAL[0], { at: [0, y + h * 0.21, z + 0.007], to: blue ? '#5a8ccc' : METAL[1] });
      for (let j = 0; j < k; j++) {
        const on = rand() < 0.17,
          [low, high] = on ? ['#ffbe50', '#ffeab0'] : PANES[Math.floor(rand() * 4)];
        p.add(pane((u / k) * 0.86, h * 0.5), low, { at: [((j + 0.5) / k - 0.5) * u, y + h * 0.69, z + 0.004], to: high, mat: on ? 'glow' : 'matte' });
      }
    }
  };
  face(b, w, d / 2, cols);
  for (const s of [-1, 1]) b.sub({ rot: [0, (s * Math.PI) / 2, 0] }, (p) => face(p, d, w / 2, Math.round((cols * d) / w)));
  for (const [sx, sz] of [[-1, 1], [1, 1], [1, -1]]) slabOn(b, METAL[0], (sx * w) / 2, y0, (sz * d) / 2, 0.034, y1 - y0, 0.034, METAL[1]);
}
const ledge = (b, y, w, d, h = 0.045) => box(b, METAL[1], 0, y, 0, w + 0.06, h, d + 0.06);

function mast(b, y0) {
  // four legs draw together, then the lattice climbs in red and white
  for (const [u, v] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) b.add(G.tube([[u * 0.13, y0, v * 0.13], [u * 0.05, y0 + 0.13, v * 0.05], [u * 0.034, y0 + 0.3, v * 0.034]], 0.01, 4, 4), '#d8dce0');
  const n = 9,
    h = 0.108;
  for (let i = 0; i < n; i++) {
    const y = y0 + 0.24 + i * h,
      r = 0.036 * (1 - i / (n + 3)),
      tone = i % 2 ? '#f8f4ec' : '#e8402c';
    for (const [u, v] of [[-1, 1], [1, 1], [1, -1]]) box(b, tone, u * r, y + h / 2, v * r, 0.011, h, 0.011);
    b.add(pane(Math.hypot(2 * r, h), 0.008), tone, { at: [0, y + h / 2, r], rot: [0, 0, (i % 2 ? 1 : -1) * Math.atan2(h, 2 * r)] });
    box(b, tone, 0, y, 0, r * 2.4, 0.01, r * 2.4);
  }
  const top = y0 + 0.24 + n * h;
  for (const v of [0.55, 0.78]) box(b, '#d8dce0', 0, y0 + 0.24 + n * h * v, 0, 0.16, 0.012, 0.012);
  for (const [u, v] of [[-0.075, 0.6], [0.075, 0.6], [0.06, 0.83], [-0.06, 0.83]]) box(b, '#d8dce0', u, y0 + 0.24 + n * h * v, 0, 0.01, 0.11, 0.01);
  b.add(G.cyl(0.005, 0.01, 0.16, 5, { base: true }), '#e8402c', { at: [0, top, 0] });
  return top + 0.18;
}

export function latino(b) {
  const rand = mulberry(44);
  // podium: polished black granite, lit shop windows and a canopy
  slabOn(b, '#2c2f38', 0, 0, 0.05, 1.16, 0.32, 1.06, '#4c5260');
  for (let i = 0; i < 6; i++) b.add(pane(0.155, 0.19), '#ffb84a', { at: [-0.45 + i * 0.18, 0.115, 0.585], to: '#fff0b8', mat: 'glow' });
  box(b, METAL[1], 0, 0.235, 0.65, 1.22, 0.025, 0.2);
  b.add(pane(1.1, 0.045), '#5a8ccc', { at: [0, 0.285, 0.584] });
  b.sub({ at: [0, 0, 0.05] }, (p) => floors(p, 1.08, 1.0, 0.32, 0.92, 5, 9, rand));
  ledge(b, 0.93, 1.1, 1.06);
  floors(b, 0.9, 0.84, 0.95, 1.45, 4, 8, rand);
  ledge(b, 1.46, 0.9, 0.84);
  floors(b, 0.74, 0.7, 1.48, 3.72, 20, 7, rand);
  // the blue band and the lookout deck with its visitors behind glass
  box(b, '#2456a0', 0, 3.79, 0, 0.8, 0.13, 0.76, '#4a86d4');
  for (const v of [3.725, 3.855]) ledge(b, v, 0.76, 0.72, 0.02);
  railing(b, 0, 3.86, 0.4, 0.8, 0.09, '#dfe4e8', 0.05);
  floors(b, 0.58, 0.55, 3.87, 4.1, 2, 6, rand);
  ledge(b, 4.11, 0.58, 0.55, 0.03);
  railing(b, 0, 4.12, 0.29, 0.58, 0.06, '#dfe4e8', 0.05);
  floors(b, 0.4, 0.38, 4.13, 4.29, 1, 4, rand);
  ledge(b, 4.3, 0.4, 0.38, 0.03);
  return mast(b, 4.31);
}
