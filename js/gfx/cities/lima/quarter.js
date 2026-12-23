/**
 * Where the houses of Barranco stand: the front row on the terrace either side of
 * the Bajada and beyond the park, the rows that climb behind it, the mural house,
 * and the streets of the old city in the haze with their pink church tower.
 * The houses themselves are built in ./casona.js.
 */
import { G } from '../../kit.js';
import { farTree, FRESH, MID } from '../shared/plants.js';
import { CREAM, archPts, halo, lerp, plaster } from './forms.js';
import { house } from './casona.js';
import { print } from './prints.js';
import { TOP, ground } from './land.js';

const OCHRE = '#f0a42c',
  RED = '#d8483a',
  BLUE = '#3f8cd0',
  GREEN = '#6cae4c',
  PINK = '#f088a4',
  TEAL = '#38b0a4',
  STRAW = '#f8d054',
  VIOLET = '#a070cc',
  SAND = '#f6dcac',
  TILE = '#e47848',
  SKY = '#7cc4e4',
  WHITE = '#fbf2e2';
const Z = -1.98; // the front row

const FRONT_ROW = [
  // left of the Bajada
  { x: 3.36, w: 1.62, h: 1.34, wall: OCHRE, kind: 'colonial', crown: 'balusters', shutters: '#2f7a70', wood: '#7a3f22' },
  // right of it
  { x: 6.72, w: 1.42, h: 1.36, wall: BLUE, kind: 'casona', crown: 'balusters', head: 'pediment', shutters: '#fbf2e2' },
  { x: 7.98, w: 1.06, h: 0.98, wall: PINK, kind: 'rancho', crown: 'gable', shutters: '#3c8a94', wood: '#fbf2e2' },
  // beyond the park; the mural house comes first
  { x: 13.35, w: 1.5, h: 1.16, wall: WHITE, kind: 'blank', crown: 'merlons' },
  { x: 14.98, w: 1.66, h: 1.36, wall: RED, kind: 'casona', crown: 'balusters', head: 'arch', bays: 4, door: 1, shutters: '#fbf2e2' },
  { x: 16.38, w: 1.06, h: 1.02, wall: TEAL, kind: 'rancho', crown: 'gable', shutters: '#fbf2e2' },
  { x: 17.72, w: 1.54, h: 1.44, wall: STRAW, kind: 'colonial', crown: 'parapet', shutters: '#3c7a4c', wood: '#5c3a24', tower: 0.24 },
  { x: 19.18, w: 1.3, h: 1.2, wall: VIOLET, kind: 'casona', crown: 'merlons', head: 'pediment', shutters: '#fbf2e2' },
  { x: 20.62, w: 1.5, h: 1.34, wall: GREEN, kind: 'casona', crown: 'balusters', head: 'arch', shutters: '#fbf2e2' },
  { x: 21.98, w: 1.14, h: 1.0, wall: TILE, kind: 'rancho', crown: 'gable', shutters: '#2f7a70' },
  { x: 23.4, w: 1.6, h: 1.4, wall: SKY, kind: 'colonial', crown: 'balusters', shutters: '#fbf2e2', wood: '#8a4a28' },
];
const MORE = [
  { w: 1.5, h: 1.32, wall: PINK, kind: 'casona', crown: 'balusters', head: 'arch', shutters: '#3c8a94' },
  { w: 1.1, h: 1.0, wall: STRAW, kind: 'rancho', crown: 'gable', shutters: '#2f7a70' },
  { w: 1.6, h: 1.42, wall: TEAL, kind: 'colonial', crown: 'parapet', wood: '#6c3a22' },
  { w: 1.3, h: 1.2, wall: OCHRE, kind: 'casona', crown: 'merlons', head: 'pediment', shutters: '#2f7a70' },
  { w: 1.5, h: 1.36, wall: BLUE, kind: 'colonial', crown: 'balusters', wood: '#8a4a28' },
];
// Rows behind: [x, z, options].
const BEHIND = [
  [3.3, -3.4, { w: 1.5, h: 1.72, wall: GREEN, kind: 'casona', crown: 'parapet', head: 'arch', shutters: '#fbf2e2' }],
  [3.25, -4.9, { w: 1.4, h: 1.9, wall: RED, kind: 'casona', crown: 'gable', shutters: '#fbf2e2' }],
  [6.75, -3.5, { w: 1.2, h: 1.62, wall: SAND, kind: 'colonial', crown: 'parapet', tower: -0.1, wood: '#8a4a28' }],
  [8.0, -3.4, { w: 1.1, h: 1.46, wall: TEAL, kind: 'casona', crown: 'balusters', head: 'pediment', shutters: '#fbf2e2' }],
  [8.35, -5.0, { w: 1.1, h: 1.42, wall: STRAW, kind: 'casona', crown: 'merlons', shutters: '#3c7a4c' }],
  [12.9, -3.7, { w: 1.4, h: 1.66, wall: SKY, kind: 'casona', crown: 'gable', shutters: '#fbf2e2' }],
  [14.4, -3.6, { w: 1.3, h: 1.6, wall: STRAW, kind: 'colonial', crown: 'balusters' }],
  [16.2, -3.6, { w: 1.6, h: 1.72, wall: PINK, kind: 'casona', crown: 'balusters', head: 'arch', shutters: '#3c8a94' }],
  [19.3, -3.6, { w: 1.5, h: 1.74, wall: OCHRE, kind: 'casona', crown: 'gable', shutters: '#2f7a70' }],
  [21.9, -3.6, { w: 1.6, h: 1.66, wall: VIOLET, kind: 'colonial', crown: 'parapet', wood: '#6c3a22' }],
  [24.6, -3.6, { w: 1.6, h: 1.7, wall: RED, kind: 'casona', crown: 'balusters', shutters: '#fbf2e2' }],
];

/** The houses near enough to cast shadows. */
export function quarter(b, rand) {
  for (const o of FRONT_ROW) house(b, { y: TOP, z: Z, d: 1.1, pots: o.kind !== 'blank', ...o }, rand);
  for (let x = 24.35, i = 0; x < 42; i++) {
    const o = MORE[i % MORE.length];
    house(b, { y: TOP, z: Z, d: 1.1, far: x > 26, ...o, x: x + o.w / 2 }, rand);
    x += o.w + 0.06;
  }
  for (const [x, z, o] of BEHIND) house(b, { x, y: ground(z), z, d: 1, hidden: true, ...o }, rand);
  // the mural house: a painted front with a gallery door beside it
  print(b, 'woman', 13.35, TOP + 0.24, Z + 0.012, 1.42, 0.78);
  for (const v of [0.225, 1.03]) b.add(G.box(1.48, 0.025, 0.03), CREAM, { at: [13.35, TOP + v, Z + 0.01] });
  for (const s of [-0.5, 0, 0.5]) {
    b.add(G.box(0.02, 0.02, 0.12), '#2c2a30', { at: [13.35 + s, TOP + 1.1, Z + 0.06] });
    b.add(G.cone(0.035, 0.05, 7), '#2c2a30', { at: [13.35 + s, TOP + 1.09, Z + 0.12] });
    halo(b, 13.35 + s, TOP + 0.95, Z + 0.08, 0.42, '#ffd08a', 0.34);
  }
  for (const [x, z, s] of [[4.28, -4.15, 0.74], [5.98, -4.2, 0.72], [4.2, -5.7, 0.8], [7.4, -4.4, 0.7], [15.4, -4.8, 0.9], [17.6, -3.2, 0.85], [18.2, -4.9, 0.95], [20.6, -3.3, 0.85], [23.2, -3.4, 0.9], [26.2, -3.4, 0.95], [13.6, -5.4, 0.9]]) farTree(b, x, ground(z), z, s, rand, x % 0.4 < 0.2 ? MID : FRESH);
}

// A pink tower with an octagonal belfry and a slate dome.
function churchTower(b, x, y, z, s) {
  const wall = '#e08478',
    high = '#f8b4a0',
    trim = '#fff0d8';
  b.sub({ at: [x, y, z], scale: s }, (p) => {
    plaster(p, G.box(0.78, 1.5, 0.78, { base: true }), wall, { to: high });
    for (const a of [-1, 1]) for (const c of [-1, 1]) p.add(G.box(0.12, 1.5, 0.12, { base: true }), trim, { at: [a * 0.36, 0, c * 0.36] });
    for (const v of [0.8, 1.5]) p.add(G.box(0.94, 0.06, 0.94), trim, { at: [0, v, 0] });
    p.add(G.extrude(archPts(0, 0, 0.24, 0.26, 7), 0.02), trim, { at: [0, 0.95, 0.395] });
    p.add(G.extrude(archPts(0, 0, 0.16, 0.25, 7), 0.02), '#ffb04c', { at: [0, 0.98, 0.402], to: '#ffdf9c', mat: 'glow' });
    plaster(p, G.cyl(0.34, 0.37, 0.62, 8, { base: true }), wall, { at: [0, 1.53, 0], rot: [0, Math.PI / 8, 0], to: high, facets: true });
    for (let k = -1; k <= 1; k++) {
      const a = (k * Math.PI) / 4;
      p.add(G.extrude(archPts(0, 0, 0.13, 0.26, 6), 0.02), '#ffb04c', { at: [0.335 * Math.sin(a), 1.65, 0.335 * Math.cos(a)], rot: [0, a, 0], to: '#ffdf9c', mat: 'glow' });
      p.add(G.cone(0.03, 0.06, 6), '#6a4c30', { at: [0.35 * Math.sin(a), 1.86, 0.35 * Math.cos(a)] });
    }
    p.add(G.cyl(0.43, 0.43, 0.05, 8), trim, { at: [0, 2.17, 0], rot: [0, Math.PI / 8, 0] });
    p.add(G.cyl(0.26, 0.29, 0.14, 8, { base: true }), wall, { at: [0, 2.19, 0], to: high, mat: 'flat' });
    p.add(G.lathe([[0.3, 0], [0.29, 0.1], [0.22, 0.22], [0.1, 0.31], [0.05, 0.34], [0.05, 0.42], [0, 0.46]], 10), '#5c6c84', { at: [0, 2.33, 0], to: '#a4b8cc' });
    p.add(G.box(0.025, 0.24, 0.025, { base: true }), trim, { at: [0, 2.78, 0] });
    p.add(G.box(0.13, 0.025, 0.025), trim, { at: [0, 2.93, 0] });
    halo(p, 0, 1.8, 0.45, 0.8, '#ffb85a', 0.32);
  });
}

/** Streets of the old city, small in the mist. */
export function oldStreets(b, rand) {
  churchTower(b, 3.3, ground(-9), -9, 0.95);
  const walls = [OCHRE, PINK, SAND, TILE, SKY, STRAW, WHITE, TEAL],
    kinds = ['casona', 'colonial', 'casona'],
    crowns = ['parapet', 'balusters', 'merlons', 'parapet'];
  let n = 0;
  const row = (x0, x1, z, h) => {
    for (let x = x0; x < x1; n++) {
      const w = [1.5, 1.1, 1.7, 1.3][n % 4];
      house(b, { x: x + w / 2, y: ground(z), z: z - (n % 2) * 0.2, w, h: h + 0.12 * (n % 3), d: 0.8, wall: walls[(n * 3) % 8], kind: kinds[n % 3], crown: crowns[n % 4], iron: false, hidden: true, far: true, bays: w > 1.4 ? 4 : 3 }, rand);
      x += w + 0.05;
    }
  };
  row(2.7, 5.4, -7.8, 1.1);
  row(12.6, 24, -6.6, 1.15);
  row(27, 42, -5.4, 1.2);
  for (let x = 2.8, i = 0; x < 42; i++) {
    const z = lerp(-7, -7.5, rand());
    if (x < 5.6 || x > 11.8) farTree(b, x, ground(z), z, 0.75 + rand() * 0.3, rand, MID);
    x += 0.9 + rand() * 0.8;
  }
}
