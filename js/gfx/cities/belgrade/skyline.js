/**
 * Assembles the Belgrade skyline behind the far pavement: Kalemegdan with
 * Pobednik, the Temple of Saint Sava on its square, the old town with its
 * cafes, the Genex Tower, and the Sava and Danube beyond. The numbers here are
 * the composition; the models live beside this file. Boats drift on the river
 * and flags ripple. Called through `build` in ../belgrade.js.
 */
import { THREE, Bake, G, PROPS, flag, mulberry } from '../../kit.js';
import { PAVE_H } from '../../ground.js';
import { lantern } from '../shared/streets.js';
import { person } from '../shared/people.js';
import { SHORE_Z, grade, hideBacks } from '../shared/front.js';
import { DEEP, FRESH, MID, cypress, farTree, flowers, poplar, shrub, tree } from '../shared/plants.js';
import { fortress, ground, MONUMENT } from './fortress.js';
import { temple } from './temple.js';
import { townhouse, hipHouse, slab, cafe } from './town.js';
import { genex, kiosk } from './genex.js';
import { danube, nearBank } from './river.js';
import { COAST, farBank } from './shore.js';
import { peel } from '../shared/skins.js';

const TEMPLE = [6.5, 0, -2.95],
  GENEX = [18.75, 0, -3.7],
  GENEX_UPRIGHT = [11.3, 0, -6.6]; // behind the old town, where an upright screen still shows it

// x is the middle of each front; turn swings a wing back from the street.
const FRONTS = [
  { x: 12.42, z: -2.2, w: 1.95, h: 1.66, bays: 5, floors: 2, wall: '#d9ad62', light: '#fbe0a0', rise: 0.62, dormers: 3, balcony: true, hood: 2, signs: [0, 2], stripe: '#b8584a' },
  { x: 14.18, z: -2.2, w: 1.5, h: 1.86, bays: 4, floors: 3, wall: '#5f86b8', light: '#9cc0e4', rise: 0.56, dormers: 2, tint: 2, hood: 1, shutter: '#f0e6d4', signs: [2, 3], stripe: '#3f6890' },
  { x: 16.26, z: -2.2, w: 2.55, h: 1.62, bays: 8, floors: 2, wall: '#c9685c', light: '#eca594', rise: 0.66, dormers: 3, door: 3, balcony: true, tint: 1, hood: 3, signs: [1, 3], stripe: '#3f6c54' },
  // the side street up from the square
  { x: 11.05, z: -3.05, turn: -1.24, w: 1.45, h: 1.62, d: 1.3, bays: 5, floors: 2, wall: '#cfbca8', light: '#f4e6d2', rise: 0.46, tint: 1, sides: false, hood: 1, plain: true },
  { x: 10.52, z: -4.55, turn: -1.24, w: 1.6, h: 1.55, d: 1.3, bays: 5, floors: 2, wall: '#c9b3a4', light: '#efdcc8', rise: 0.44, sides: false, plain: true, shutter: '#8a9c90' },
  // right of the towers
  { x: 23.6, z: -2.9, w: 2.2, h: 1.7, bays: 6, floors: 2, wall: '#cdb796', light: '#f6e6c8', rise: 0.6, dormers: 2, hood: 2, signs: [3, 0] },
  { x: 26.0, z: -2.6, w: 2.3, h: 1.85, bays: 6, floors: 3, wall: '#d9a06a', light: '#fbd09c', rise: 0.56, dormers: 3, tint: 1, shutter: '#f4e8d0' },
  { x: 28.4, z: -2.6, w: 2.2, h: 1.65, bays: 6, floors: 2, wall: '#8fa58a', light: '#c6d8b4', rise: 0.6, dormers: 2, hood: 2, signs: [3, 0] },
  { x: 30.8, z: -2.6, w: 2.4, h: 1.8, bays: 7, floors: 3, wall: '#cdb796', light: '#f6e6c8', rise: 0.56, dormers: 3, tint: 2, hood: 3 },
  { x: 33.2, z: -2.6, w: 2.2, h: 1.7, bays: 6, floors: 2, wall: '#cf6f55', light: '#f5a88c', rise: 0.6, dormers: 2, hood: 2, signs: [3, 0] },
];
// Roofs behind: [x, z, width, eaves, bays, floors, turn]
const BACK = [
  // between the fortress and the temple
  [3.1, -6.4, 1.5, 1.0, 4, 3, 0.25], [4.4, -8.6, 2.0, 1.1, 5, 3], [2.6, -9.6, 1.9, 1.15, 5, 3], [4.9, -10.6, 1.9, 1.0, 5, 3, 0.2], [1.2, -10.4, 1.9, 1.0, 5, 3, -0.15],
  // behind the temple, on the right
  [10.2, -7.8, 1.5, 1.2, 4, 3, -0.3], [9.4, -10.4, 2.2, 1.15, 6, 3], [11.6, -10.0, 1.8, 1.1, 5, 3, 0.15], [13.6, -10.4, 1.9, 1.25, 5, 3], [15.6, -10.2, 1.7, 1.2, 5, 3, -0.2],
  // above the street fronts
  [12.7, -5.4, 2.2, 1.65, 6, 4], [14.6, -6.8, 1.7, 1.9, 4, 4, 0.3], [16.4, -5.6, 2.1, 1.75, 6, 4], [15.0, -8.6, 1.6, 1.7, 4, 4, -0.35], [17.6, -7.6, 1.7, 1.6, 4, 4, 0.2],
  // around the towers
  [20.0, -6.8, 1.6, 1.2, 5, 3], [22.6, -6.0, 1.7, 1.45, 5, 3, 0.15], [24.4, -7.4, 2.0, 1.6, 5, 3], [22.4, -9.2, 1.9, 1.2, 5, 3], [26.8, -6.6, 2.2, 1.7, 6, 3], [29.6, -7.0, 2.2, 1.7, 6, 3], [32.6, -6.8, 2.2, 1.6, 6, 3], [27.8, -9.6, 2.2, 1.4, 6, 3], [31.4, -9.8, 2.2, 1.4, 6, 3],
];
const SLABS = [
  [11.3, -8.6, { w: 1.3, h: 1.65, bays: 5, floors: 4 }], [15.9, -11.2, { w: 1.0, h: 1.7, bays: 4, floors: 5, wall: '#a99a98', light: '#d9cbc4' }], [16.6, -11.5, { w: 0.55, h: 2.1, bays: 2, floors: 6, wall: '#a99a98', light: '#d9cbc4' }],
  [17.7, -9.6, { w: 1.9, h: 1.5, bays: 7, floors: 3, wall: '#c9ae78', light: '#f2dca4' }], [19.6, -8.9, { w: 1.4, h: 1.7, bays: 4, floors: 3, wall: '#b8aeb0', light: '#e6dcd8' }], [25.4, -10.6, { w: 1.4, h: 1.9, bays: 5, floors: 4 }],
];

// [x, z, height, crown colours]; those on the hill stand on the lawn.
const HILL_TREES = [
  // front lawn
  [-8.9, -1.35, 0.95, MID], [-9.75, -1.6, 0.9, FRESH], [-10.2, -2.6, 1.15, MID], [-6.8, -1.3, 1.05, FRESH], [-5.55, -1.7, 0.95, MID], [-5.1, -1.3, 1.0, FRESH], [-3.72, -1.55, 1.1, FRESH], [-2.0, -1.35, 0.9, FRESH], [-1.62, -1.5, 0.95, MID], [-0.65, -1.35, 0.8, FRESH], [-11.2, -1.4, 1.0, FRESH], [-12.4, -1.7, 1.1, MID],
  [-9.2, -2.9, 1.2, FRESH], [-9.9, -3.6, 1.35, MID], [-8.6, -4.05, 1.15, FRESH], [-9.0, -2.5, 0.75, MID],
  // between the walls
  [-7.35, -5.0, 1.35, MID], [-6.7, -5.3, 1.15, MID], [-6.35, -4.9, 0.8, FRESH], [-7.0, -4.7, 0.95, DEEP], [-7.9, -4.7, 1.0, DEEP], [-3.35, -3.8, 0.8, DEEP], [-2.95, -3.5, 1.05, MID], [-2.45, -3.2, 0.9, FRESH], [-2.1, -3.45, 0.85, DEEP], [-3.9, -4.3, 0.8, MID], [-0.35, -3.35, 0.55, MID], [0.65, -3.1, 1.15, MID], [1.45, -3.5, 1.05, MID], [-4.4, -4.6, 0.7, MID],
  // the high ward and behind the walls
  [-8.4, -6.0, 1.15, FRESH], [-7.7, -6.4, 1.2, FRESH], [-9.0, -6.2, 1.0, MID], [-6.9, -7.1, 1.35, MID], [-6.1, -7.6, 1.0, DEEP], [-5.6, -8.3, 1.2, DEEP], [-5.2, -6.3, 1.0, MID], [-4.7, -5.8, 1.15, FRESH], [-3.95, -5.7, 1.2, MID], [-4.3, -5.4, 0.6, FRESH], [-3.3, -5.4, 0.95, MID], [-2.95, -5.6, 1.15, FRESH], [-2.35, -5.3, 1.0, MID], [-1.8, -5.6, 1.05, FRESH], [-3.3, -8.7, 1.2, DEEP], [-3.2, -7.0, 1.05, MID],
  [-1.2, -5.2, 0.85, MID], [-0.85, -4.9, 0.85, MID], [0.05, -4.7, 0.65, DEEP], [0.55, -6.7, 1.25, MID], [0.95, -7.2, 1.35, FRESH], [1.15, -5.6, 1.35, DEEP], [1.55, -5.0, 1.0, DEEP], [0.75, -5.2, 0.9, DEEP], [-0.9, -8.2, 1.3, DEEP], [-0.2, -8.4, 1.4, DEEP], [0.5, -8.6, 1.3, MID],
  [-11.4, -5.8, 1.3, MID], [-12.6, -6.3, 1.3, DEEP], [-13.0, -4.2, 1.2, MID], [-11.6, -3.6, 1.2, FRESH], [-15.0, -3.0, 1.3, MID], [-16.0, -4.6, 1.4, DEEP],
];
const TREES = [
  // the square in front of the temple
  [2.45, -1.6, 0.95, FRESH], [3.35, -1.45, 1.0, FRESH], [3.6, -3.05, 1.45, FRESH], [4.68, -2.2, 1.3, FRESH], [5.55, -2.15, 0.85, FRESH], [7.62, -2.15, 0.8, FRESH], [8.42, -2.2, 1.3, FRESH], [9.72, -3.15, 1.45, FRESH], [9.92, -1.5, 1.05, FRESH],
  [3.15, -5.0, 0.95, MID], [3.6, -5.6, 1.1, MID], [3.35, -7.1, 1.25, DEEP], [3.75, -7.4, 1.3, MID], [9.7, -5.4, 1.2, MID], [10.0, -6.0, 1.3, DEEP], [9.55, -6.8, 1.35, MID], [11.0, -7.0, 1.3, DEEP], [11.6, -7.3, 1.35, MID], [12.3, -7.6, 1.2, DEEP], [13.0, -7.8, 1.25, MID],
  // cafes and towers
  [13.95, -1.2, 0.85, MID], [15.85, -1.0, 0.95, MID], [17.35, -1.1, 1.05, FRESH], [18.0, -1.35, 1.2, FRESH], [19.4, -1.35, 1.15, FRESH], [20.05, -1.8, 1.15, FRESH], [20.45, -1.2, 1.15, FRESH], [22.05, -1.3, 1.3, FRESH], [22.75, -1.2, 1.0, FRESH], [20.2, -4.6, 1.0, DEEP], [22.4, -3.2, 1.2, MID], [17.5, -4.3, 1.4, DEEP], [24.3, -1.2, 1.1, FRESH], [27.2, -1.2, 1.1, FRESH], [30, -1.2, 1.1, FRESH],
];
const POPLARS = [[-2.75, -8.6, 1.15], [17.5, -11.6, 0.95], [18.2, -11.9, 0.8], [19.4, -11.9, 0.9], [20.8, -11.8, 0.85], [22.0, -11.9, 0.95], [25.2, -11.9, 0.9], [12.9, -11.9, 0.8]];
const CYPRESSES = [[-8.15, -5.1, 0.95], [-1.05, -5.6, 1.05], [-0.1, -7.3, 1.1], [-5.9, -5.9, 0.9], [1.7, -8.2, 1.2], [-10.6, -5.4, 1.1]];
const SHRUBS = [[-8.0, -1.45, 0.16], [-7.7, -1.5, 0.12], [-4.6, -2.0, 0.15], [-2.6, -2.1, 0.13], [-1.0, -2.1, 0.16], [-0.75, -2.0, 0.12], [-2.75, -3.1, 0.15], [-0.2, -3.1, 0.14], [0.25, -3.35, 0.17], [1.75, -3.2, 0.14], [-3.0, -3.3, 0.12], [-6.2, -4.75, 0.2], [-5.2, -4.8, 0.17], [-4.7, -4.85, 0.2], [-3.6, -5.25, 0.16], [-2.6, -4.75, 0.14], [-10.4, -3.1, 0.2], [-11.0, -2.2, 0.18], [3.2, -4.2, 0.16], [3.35, -4.5, 0.2], [9.75, -4.3, 0.2], [9.9, -4.8, 0.16]];
const BEDS = [[4.75, -1.62, 0.6, 0.16], [8.35, -1.62, 0.6, 0.16], [18.75, -1.35, 0.5, 0.2, ['#f6c14a', '#e2574c']], [21.3, -1.2, 0.6, 0.2, ['#fff4e4', '#d8709a', '#fff4e4']]];
const LAWNS = [[3.55, -1.7, 0.95, 0.75, -0.2], [4.75, -1.62, 1.1, 0.55, 0], [8.35, -1.62, 1.1, 0.55, 0], [9.7, -2.6, 0.7, 1.7, 0.28], [3.55, -2.7, 0.7, 1.1, -0.28]];
const COATS = ['#3d5f94', '#b8524a', '#d8b468', '#ece4d8', '#5c7f62', '#6d6080', '#33405a'];
const LAMPS = [-7.9, 2.35, 4.72, 8.5, 11.1, 15.2, 18.45, 21.3, 25.2, 29];

function planting(b, rand) {
  const plant = (x, y, z, s, crown, i, bed) => (z < -4.5 ? farTree(b, x, y, z, s, rand, crown) : tree(b, x, y, z, s, rand, { crown, bed, kind: i % 4 === 1 ? 'chestnut' : 'lime' }));
  HILL_TREES.forEach(([x, z, s, crown], i) => plant(x, ground(x, z), z, s * 0.95, crown, i, false));
  TREES.forEach(([x, z, s, crown], i) => plant(x, 0, z, s, crown, i, z > -3.4));
  for (const [x, z, s] of POPLARS) poplar(b, x, x < 2 ? ground(x, z) : 0, z, s, rand);
  for (const [x, z, s] of CYPRESSES) cypress(b, x, ground(x, z), z, s);
  for (const [x, z, s] of SHRUBS) shrub(b, x, x < 2 ? ground(x, z) : 0, z, s, rand, rand() < 0.5 ? MID : FRESH);
  for (const [x, z, w, d, tones] of BEDS) flowers(b, x, 0.03, z, w, d, rand, tones);
  // a wooded rim where the hill meets the river
  for (let i = 0; i < 78; i++) {
    const x = -26.5 + i * 0.35 + rand() * 0.25,
      z = -9.9 - rand() * 0.35;
    if (i % 7 === 1) farTree(b, x, ground(x, z), z, 0.7 + rand() * 0.35, rand, i % 2 ? MID : DEEP);
    else shrub(b, x, ground(x, z), z, 0.24 + rand() * 0.2, rand, [MID, DEEP, FRESH][i % 3]);
  }
  // the wooded bank between the town and the river
  for (let i = 0; i < 44; i++) shrub(b, 2 + i * 0.74 + rand() * 0.5, 0, -12.1 - rand() * 0.4, 0.2 + rand() * 0.15, rand, i % 3 ? MID : FRESH);
}

function streets(b, rand) {
  // paving, warm by the kerb and dusty between the houses
  b.add(G.box(34, 0.01, 11.2), '#d6cdc4', { at: [19, 0, -6.6] });
  for (let i = 2; i < 36; i++) b.add(G.box(0.012, 0.006, 1.9), '#c4b8ac', { at: [i, 0.008, -1.0] });
  for (const z of [-0.35, -0.95, -1.55, -2.15]) b.add(G.box(34, 0.006, 0.012), '#c4b8ac', { at: [19, 0.008, z] });
  for (const [x, z, w, d, turn] of LAWNS) {
    b.add(G.box(w + 0.07, 0.03, d + 0.07), '#efe2cf', { at: [x, 0.012, z], rot: [0, turn, 0] });
    b.add(G.box(w, 0.045, d), '#5f9a34', { at: [x, 0.016, z], rot: [0, turn, 0], to: '#8cbf44' });
  }
  for (const x of LAMPS) lantern(b, x, -0.3);
  PROPS.bench(b, -6.1, -0.66, { color: '#8a5a3c' });
  for (const [x, n] of [[12.55, 2], [14.35, 2], [16.55, 2], [21.3, 1], [25.6, 3], [28.6, 2]]) b.sub({ at: [x, 0, -1.55] }, (p) => cafe(p, n, rand));
}

function people(b, rand) {
  const [cx, cy, cz] = MONUMENT;
  for (let i = 0; i < 15; i++) {
    const a = -2 + (i / 14) * 4;
    person(b, cx + (0.9 + rand() * 0.6) * Math.sin(a), cy + 0.03, cz + (0.75 + rand() * 0.18) * Math.cos(a), rand, COATS);
  }
  for (const [x, z] of [[-8.3, -1.0], [-7.6, -0.8], [-4.4, -0.85], [-3.0, -0.75], [-0.4, -0.7], [1.25, -1.25], [1.45, -0.9], [1.9, -1.35]]) person(b, x, 0.01, z, rand, COATS);
  for (let i = 0; i < 30; i++) person(b, 2.4 + rand() * 8.4, 0, -0.7 - rand() * 1.7, rand, COATS); // the square
  for (let i = 0; i < 14; i++) person(b, 2.55 + rand() * 0.5 + i * 0.03, 0, -2.4 - i * 0.32, rand, COATS); // the street beside the walls
  for (let i = 0; i < 8; i++) person(b, 10.6 - i * 0.12 + rand() * 0.2, 0, -1.5 - i * 0.4, rand, COATS);
  for (let i = 0; i < 21; i++) person(b, 11.4 + i * 0.64 + rand() * 0.3, 0, -0.62 - rand() * 0.35, rand, COATS);
}

// Red, blue and white.
function tricolour(c, w, h) {
  ['#c6263c', '#1f3f86', '#ffffff'].forEach((tone, i) => {
    c.fillStyle = tone;
    c.fillRect(0, (i * h) / 3, w, h / 3 + 1);
  });
}

export function buildSkyline({ upright }) {
  const object = new THREE.Group();
  object.position.y = PAVE_H;
  const b = new Bake(),
    rand = mulberry(656);
  streets(b, rand);
  fortress(b);
  b.sub({ at: TEMPLE }, temple);
  for (const { x, z, turn = 0, ...o } of FRONTS) b.sub({ at: [x, 0, z], rot: [0, turn, 0] }, (p) => townhouse(p, o, rand));
  BACK.forEach(([x, z, w, h, bays, floors, turn = 0], i) => b.sub({ at: [x, 0, z], rot: [0, turn, 0] }, (p) => hipHouse(p, { w, h, bays, floors, tint: i, wall: ['#f3e0c6', '#ead2b8', '#f6ead6', '#e6cbb0'][i % 4] }, rand)));
  for (const [x, z, o] of SLABS) b.sub({ at: [x, 0, z] }, (p) => slab(p, o));
  b.sub({ at: upright ? GENEX_UPRIGHT : GENEX, scale: 0.95 }, genex);
  b.sub({ at: [19.0, 0, -2.0] }, kiosk);
  planting(b, rand);
  people(b, rand);

  const flags = [[-4.45, 3.5, -7.5, 0.55], [16.26, 2.2, -3.0, 0.75]].map(([x, y, z, h]) => {
    const f = flag(tricolour, { h, w: 0.42, fh: 0.27 });
    f.position.set(x, y, z);
    f.traverse((part) => (part.castShadow = false));
    return f;
  });
  const river = danube();
  nearBank(b);
  const models = [...peel(b), ...b.build().children];
  models.forEach(hideBacks);
  object.add(...models, river.object, ...farBank(COAST - PAVE_H, SHORE_Z + 0.02), ...flags);
  grade(object);
  return {
    object,
    update(t) {
      for (const f of flags) f.userData.update(t);
      river.update(t);
    },
  };
}
