/**
 * The streets of old Tbilisi: which houses stand where on the avenue, on the two
 * terraces of the left bank and on the far side of the river, with the small
 * churches between them, the street lamps, and the people out for the evening.
 * Uses the houses of ./houses.js and the church of ./church.js.
 */
import { G, mulberry } from '../../kit.js';
import { hipped } from '../shared/roofs.js';
import { mix, pane } from '../shared/shapes.js';
import { ROSE, SAND, church } from './church.js';
import { house } from './houses.js';
import { place } from './night.js';
import { ground } from './ridge.js';

const KINDS = ['long', 'glazed', 'arcade', 'iron', 'bay', 'corner', 'long', 'arcade', 'glazed', 'iron'];

// Rows of houses: [from, to, z, storeys, depth, far, base height if not the ground's].
const ROWS = [
  [-20.6, -6.15, -2.35, [2, 3, 3, 2, 3], 1.0, false],
  [22.25, 34.9, -2.35, [3, 2, 3, 3, 2], 1.0, false],
  [-21.6, -9.4, -4.5, [3, 3, 2, 3], 0.8, true],
  [-7.9, 1.35, -4.5, [3, 2, 3, 3], 0.8, true],
  [3.0, 7.0, -4.5, [2, 3, 2], 0.8, false],
  [22.4, 25.4, -4.5, [3, 2, 3], 0.8, true],
  [27.0, 34.6, -4.5, [2, 3, 3], 0.8, true],
  [-22.4, -13.2, -6.05, [2, 3, 2], 0.7, true],
  [-11.6, -3.6, -6.05, [3, 2, 2], 0.7, true],
  [-1.8, 1.75, -6.05, [2, 2, 3], 0.7, true],
  [22.8, 35.4, -6.05, [3, 2, 3], 0.7, true],
];
// Two houses fill the corner between the square and the baths.
const CORNER = [
  { x: 5.32, z: -2.4, w: 0.98, floors: 3, kind: 'long', on: [1, 2], wood: 'blue', tint: '#f4e2be', brick: false, shop: 0 },
  { x: 6.14, z: -2.55, w: 0.56, floors: 2, kind: 'bay', wood: 'teal', tint: '#f0b494', brick: false, bays: 2, roof: 'gable' },
];
// [x, z, size, stone, roof]
const CHURCHES = [
  [-8.6, -4.75, 0.98, SAND, undefined],
  [2.2, -4.85, 0.86, ROSE, undefined],
  [-12.4, -6.2, 0.82, ROSE, ['#6c6c88', '#a8a8c4']],
  [26.2, -4.8, 0.92, SAND, ['#6c6c88', '#a8a8c4']],
];

export function town(b, night) {
  const rand = mulberry(1204);
  let count = 0;
  for (const [from, to, z, storeys, d, far] of ROWS) {
    let x = from;
    while (x < to - 0.7) {
      const w = Math.min(to - x, 0.86 + rand() * 0.66),
        floors = storeys[count % storeys.length],
        kind = KINDS[(count * 7 + (z < -4 ? 3 : 0)) % KINDS.length],
        shop = !far && z > -3 && rand() < 0.55 ? count % 8 : -1,
        on = floors === 3 && rand() < 0.4 ? [1, 2] : undefined,
        mid = x + w / 2;
      place(b, night, { at: [mid, ground(mid, z) - 0.01, z + (rand() - 0.5) * 0.12] }, (p, n) => house(p, n, { w: w - 0.03, d, floors, kind, on, shop, far }, rand));
      x += w + (rand() < 0.16 ? 0.34 : 0.0);
      count++;
    }
  }
  for (const { x, z, ...o } of CORNER) place(b, night, { at: [x, 0, z] }, (p, n) => house(p, n, o, rand));
  for (const [x, z] of COTTAGES) cottage(b, x, ground(x, z), z, z < -8 ? 0.95 : 0.8, rand);
  for (const [x, z, s, stone, roof] of CHURCHES) place(b, night, { at: [x, ground(x, z), z], scale: s }, (p, n) => church(p, n, { stone, roof }));
}

// A small far house: walls, a roof and two or three lit windows.
function cottage(b, x, y, z, s, rand) {
  const w = (0.5 + rand() * 0.34) * s,
    h = (0.34 + rand() * 0.24) * s,
    d = 0.4 * s;
  b.add(G.box(w, h + 0.2, d), ['#94788c', '#a88c84', '#84789c', '#986c80'][Math.floor(rand() * 4)], { at: [x, y + h / 2 - 0.1, z], to: '#c4a8b0' });
  b.add(hipped(w + 0.08, d + 0.08, 0.17 * s, d * 0.5), '#843a3c', { at: [x, y + h, z], to: '#b85c50' });
  const n = 2 + Math.floor(rand() * 2);
  for (let i = 0; i < n; i++) if (rand() < 0.85) b.add(pane(0.075 * s, 0.12 * s), '#ffb04c', { at: [x + ((i + 0.5) / n - 0.5) * w * 0.9, y + h * 0.55, z + d / 2 + 0.004], to: '#ffe09a', mat: 'glow' });
}
// [x, z]: up the hills of the far bank and below the Sololaki ridge.
const COTTAGES = [[15.9, -9.4], [16.7, -10.6], [17.2, -8.9], [15.7, -11.6], [17.6, -12.0], [21.9, -9.0], [22.7, -10.2], [23.5, -8.8], [24.3, -9.8], [24.9, -8.5], [25.9, -9.3], [26.9, -10.1], [27.9, -8.7], [28.9, -9.6], [30.3, -8.8], [31.7, -9.7], [33.4, -8.8], [19.0, -12.6], [21.0, -12.4], [23.0, -12.6], [25.4, -12.2], [28.0, -12.4], [-5.6, -7.3], [-9.2, -7.3], [-12.6, -7.4], [-14.2, -7.2], [-17.6, -7.3], [-20.5, -7.4], [-2.9, -7.35]];

// A cast-iron lamp with a globe; `y` is the ground it stands on.
export function lamp(b, night, x, y, z, h = 0.82) {
  b.add(G.cyl(0.03, 0.042, 0.1, 8, { base: true }), '#22243a', { at: [x, y, z] });
  b.add(G.cyl(0.012, 0.02, h, 6, { base: true }), '#22243a', { at: [x, y, z], to: '#4a4c68' });
  b.add(G.box(0.12, 0.012, 0.012), '#3a3c56', { at: [x, y + h - 0.12, z] });
  b.add(G.sphere(0.052, 9, 7), '#ffe4a8', { at: [x, y + h + 0.045, z], to: '#fff6dc', mat: 'glow' });
  night.halo(x, y + h + 0.045, z + 0.05, 0.85, '#ffb050', 0.55);
  night.pool(x, y + 0.015, z + 0.1, 1.5, 0.85, '#ffa040', 0.45);
  night.lamp(x, y + h + 0.05, z + 0.12, 1.6, 1.5, '#ffb658');
}
const AVENUE = [-19.6, -16.9, -14.2, -11.6, -9.0, -6.35, -1.55, 1.95, 5.0, 6.3, 16.55, 21.7, 23.7, 26.2, 28.8, 31.5];
const LANES = [[-15.6, -4.0], [-10.6, -4.0], [-6.9, -4.0], [-2.7, -4.0], [4.2, -3.95], [6.9, -3.95], [7.35, -5.2], [24.4, -4.0], [29.5, -4.0]];

// Somebody out for a walk, a quarter of a unit tall, in as few faces as will do.
export function stroller(b, x, y, z, rand) {
  const coat = COATS[Math.floor(rand() * COATS.length)],
    s = 0.94 + rand() * 0.14;
  for (const e of [-1, 1]) b.add(G.box(0.022, 0.1, 0.026, { base: true }), '#2c2c44', { at: [x + e * 0.017, y, z + e * 0.012] });
  b.add(G.cyl(0.028, 0.042, 0.115 * s, 6, { base: true, open: true }), coat, { at: [x, y + 0.092, z], to: mix(coat, '#ffffff', 0.2) });
  for (const e of [-1, 1]) b.add(G.box(0.015, 0.088, 0.018), coat, { at: [x + e * 0.044, y + 0.152, z + e * 0.008], rot: [0, 0, e * 0.18] });
  b.add(G.ico(0.03, 0), '#e9b48c', { at: [x, y + 0.232 * s, z] });
  b.add(G.dome(0.032, 6, 2), ['#3a2a20', '#7a4c28', '#1f1d22', '#c89850'][Math.floor(rand() * 4)], { at: [x, y + 0.234 * s, z - 0.005], rot: [-0.3, 0, 0] });
}

const COATS = ['#c83a3c', '#3c68b0', '#e0a040', '#8a4a9c', '#3c9078', '#e8dcc8', '#4c4a68', '#d87090'];
const PEOPLE = [-18.3, -15.2, -12.8, -10.1, -7.6, -5.6, -4.4, -3.5, -2.3, -0.9, 0.4, 1.4, 1.75, 4.85, 5.75, 6.35, 7.05, 7.7, 16.5, 17.95, 17.5, 22.05, 22.3, 24.6, 27.1, 30.2];
export function streetLife(b, night) {
  const rand = mulberry(77);
  for (const x of AVENUE) lamp(b, night, x, 0, -0.62);
  for (const [x, z] of LANES) lamp(b, night, x, ground(x, z - 0.15), z, 0.66);
  // small lamps on the path along the ridge
  for (const x of [-20, -17.2, -14.4, -11.8, -9.4, -7, -4.9, -2.9, -1.5, 0.55]) {
    const y = ground(x, -8.35);
    b.add(G.cyl(0.01, 0.014, 0.3, 4, { base: true }), '#22243a', { at: [x, y, -8.3] });
    b.add(G.ico(0.035, 1), '#ffe8b8', { at: [x, y + 0.33, -8.3], mat: 'glow' });
    night.halo(x, y + 0.33, -8.24, 0.6, '#ffb050', 0.5);
    night.lamp(x, y + 0.45, -8.1, 1.5, 1.5);
  }
  for (const x of PEOPLE) {
    const n = rand() < 0.5 ? 2 : 1,
      z = -0.75 - rand() * 0.75;
    for (let i = 0; i < n; i++) b.sub({ at: [x + i * 0.13, 0, z + i * 0.03], scale: 1.12 }, (p) => stroller(p, 0, 0, 0, rand));
  }
}
