/**
 * Assembles Rome behind the rooftops of the playing field. The city stands on a
 * raised belvedere: old houses and a church, Trajan's Column, the Colosseum, the
 * Forum below the Vittoriano, Saint Peter's and its square, Castel Sant'Angelo,
 * and more houses, with streets climbing the hills behind. The numbers here are
 * the composition; the models live beside this file. Two flags ripple and the
 * starlings circle. Called through `build` in ../rome.js.
 */
import { THREE, Bake, G, flag, mulberry } from '../../kit.js';
import { PAVE_H } from '../../ground.js';
import { SHORE_Z, grade, hideBacks } from '../shared/front.js';
import { cypress, meadow, shrub } from '../shared/plants.js';
import { clad, peel } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { castle, passage } from './castle.js';
import { campanile, church, farDome } from './churches.js';
import { square } from './colonnade.js';
import { colosseum } from './colosseum.js';
import { forum, tabularium } from './forum.js';
import { farCity } from './horizon.js';
import { APRICOT, BRICK_RED, CREAM, OCHRE, ROSE, SIENA, STRAW, TERRACOTTA, palazzo, rearHouse } from './palazzi.js';
import { saintPeters } from './peters.js';
import { pine } from './pines.js';
import { LIFT, belvedere, bench, cat, folk, lamp, nasone, orange, pigeons, scooter, table } from './street.js';
import { basilica, trajan } from './trajan.js';
import { vittoriano } from './vittoriano.js';

const ARENA = [-0.75, -3.3],
  CAPITOL = [4.5, 1.1, -7.7],
  VATICAN = [9.75, -4.3],
  PETER = 1.2,
  CASTLE = [15.05, -3.1];

// The front row, [x, z, house]; z is the street front.
const HOUSES = [
  [-9.35, -1.75, { w: 1.9, floors: 3, wall: OCHRE, shops: [0, 1, 6], hood: 4, madonna: true, green: 0 }],
  [-11.25, -1.7, { w: 1.8, floors: 2, wall: ROSE, shops: [2, 3], cover: 'terrace', hood: 3, vine: -1, green: 1 }],
  [-13.1, -1.8, { w: 1.8, floors: 3, wall: TERRACOTTA, shops: [4, 5], hood: 1, green: 2 }],
  [-15.15, -1.75, { w: 2.2, floors: 3, wall: CREAM, shops: [7, 0], hood: 4, loggia: true, green: 4 }],
  [-17.2, -1.8, { w: 1.8, floors: 2, wall: SIENA, shops: [1, 6], hood: 2, vine: 1, green: 3 }],
  [-19.2, -1.75, { w: 2.1, floors: 3, wall: APRICOT, shops: [3, 2], hood: 3, green: 0 }],
  [20.95, -1.8, { w: 1.9, floors: 3, wall: APRICOT, shops: [3, 1], hood: 4, vine: 1, green: 2 }],
  [22.85, -1.75, { w: 1.8, floors: 2, wall: BRICK_RED, shops: [2, 5], cover: 'terrace', hood: 3, green: 1 }],
  [24.85, -1.8, { w: 2.1, floors: 3, wall: STRAW, shops: [6, 0, 4], hood: 4, madonna: true, green: 0 }],
  [26.9, -1.75, { w: 1.9, floors: 3, wall: TERRACOTTA, shops: [7, 1], hood: 1, loggia: true, green: 4 }],
  [28.9, -1.8, { w: 2.0, floors: 2, wall: CREAM, shops: [2, 4], hood: 2, vine: -1, green: 3 }],
  [31.0, -1.75, { w: 2.1, floors: 3, wall: ROSE, shops: [0, 5], hood: 3, green: 2 }],
];

// Streets behind: [x, y, z, width, height, wall, roof room]
const STREETS = [
  // over the left row
  [-20.3, 0.5, -4.6, 2.2, 2.3, STRAW], [-18.0, 0.5, -4.8, 2.1, 2.7, BRICK_RED, true], [-15.9, 0.5, -4.6, 2.0, 2.4, OCHRE], [-13.8, 0.5, -4.8, 2.0, 2.75, ROSE], [-11.7, 0.5, -4.6, 2.1, 2.5, CREAM, true], [-9.6, 0.5, -4.9, 2.0, 2.7, TERRACOTTA],
  [-4.75, 0.4, -5.0, 1.7, 2.4, APRICOT], [-3.0, 0.4, -5.6, 1.6, 2.5, OCHRE],
  // over the right row
  [18.9, 0.5, -5.0, 1.8, 2.3, OCHRE], [20.8, 0.5, -4.7, 1.9, 2.7, ROSE, true], [22.8, 0.5, -4.8, 2.0, 2.5, STRAW], [24.9, 0.5, -4.6, 2.1, 2.7, TERRACOTTA], [27.0, 0.5, -4.8, 2.0, 2.4, CREAM, true], [29.0, 0.5, -4.6, 1.9, 2.7, OCHRE], [31.0, 0.5, -4.8, 2.0, 2.5, BRICK_RED], [33.0, 0.5, -4.6, 1.9, 2.3, APRICOT],
];
// low roofs and gardens between the monuments, under the great dome
const BETWEEN = [[1.9, 1.0, -10.6, 2.0, 1.9, STRAW], [6.6, 0.4, -10.4, 2.0, 2.0, ROSE], [8.7, 0.3, -11, 2.1, 1.9, OCHRE], [11.0, 0.3, -11, 2.1, 1.9, APRICOT], [13.1, 0.6, -10.2, 2.0, 2.1, SIENA], [15.3, 0.7, -9.8, 2.1, 2.2, CREAM], [11.9, 0, -8.9, 1.8, 1.7, TERRACOTTA], [14.2, 0.2, -7.6, 1.9, 1.7, STRAW], [16.3, 0.3, -7.2, 1.8, 1.8, ROSE]];
// farther up the hills
const HILL = [
  ...[-21.5, -19.2, -16.8, -14.6, -12.3, -10.0, -7.8, -5.6, -3.4, -1.2, 0.9].map((x, i) => [x, 1.35, -8.2 - (i % 3) * 0.4, 2.2, 2.0 + (i % 4) * 0.15]),
  ...[17.6, 19.8, 22.0, 24.3, 26.6, 28.9, 31.2, 33.5].map((x, i) => [x, 1.35, -8.2 - (i % 3) * 0.4, 2.2, 2.0 + ((i + 2) % 4) * 0.15]),
];
const WALLS = [CREAM, SIENA, ROSE, STRAW, TERRACOTTA, APRICOT, OCHRE];

// [x, y, z, height to the crown, spread, near]
const PINES = [
  [-4.5, 0, -2.5, 2.35, 0.8, true], [-3.95, 0, -3.5, 2.75, 0.85, true], [-2.95, 0.4, -5.2, 3.0, 0.8, true],
  [1.75, 0, -5.4, 2.85, 0.75, true], [12.95, 0, -4.2, 2.5, 0.75, true], [17.15, 0, -4.1, 2.75, 0.8, true], [16.5, 0, -5.8, 3.0, 0.8, true],
  [13.6, 0, -6.4, 3.1, 0.75], [6.9, 0.6, -8.8, 3.0, 0.75], [12.2, 0.6, -8.6, 3.0, 0.8], [14.7, 0.8, -8.4, 3.0, 0.8], [2.0, 1.0, -9.4, 2.6, 0.7], [-6.9, 0.5, -6.6, 3.2, 0.8], [25.8, 0.9, -6.9, 3.2, 0.85], [-13.0, 0.9, -6.9, 3.1, 0.85],
];
const CYPRESSES = [[-4.95, -1.75, 1.15], [-2.75, -2.7, 1.3], [-4.9, -3.5, 1.7], [2.05, -4.3, 1.5], [12.7, -3.0, 1.35], [13.05, -2.55, 1.1], [17.1, -2.4, 1.35], [17.45, -3.1, 1.6], [16.9, -4.9, 1.9], [13.7, -5.4, 1.9], [14.3, -5.7, 2.1], [15.8, -5.6, 1.9], [7.1, -6.6, 1.9], [7.45, -7.2, 2.2], [12.4, -6.9, 2.2], [11.9, -7.4, 2.0]];
const LAMPS = [-18.2, -16.2, -12.2, -10.3, -8.3, -6.35, -4.2, -2.45, 1.75, 6.75, 12.75, 16.95, 18.0, 20.0, 21.9, 23.9, 26.3, 30, 32];
const TABLES = [[-9.95, 0], [-9.45, 1], [-8.95, 0], [-11.7, 1], [-15.5, 0], [-15.0, 1], [-19.4, 1], [20.5, 0], [21.0, 1], [22.6, 1], [28.5, 0], [29.0, 1]];
const RANKS = [[-5.75, 2], [-2.35, 2], [2.4, 2], [12.75, 1], [17.7, 1], [25.3, 2], [-13.5, 2]];
const PAINTS = ['#8cc8b4', '#c83428', '#f0e4c8', '#84b0d4', '#e4b030'];
const COATS = ['#c2483e', '#2f4f7a', '#e8c057', '#f1ece0', '#3f7d5c', '#8a5fb0', '#d98a4a', '#40464f', '#e27a9a', '#5fa3bd'];

function crowd(b, rand) {
  const walk = (n, x0, x1, z0, z1, y = 0) => {
    for (let i = 0; i < n; i++) folk(b, x0 + rand() * (x1 - x0), y, z0 + rand() * (z1 - z0), rand, COATS);
  };
  walk(7, -19, -6, -1.35, -0.7);
  walk(8, -3.0, 1.7, -0.98, -0.7);
  walk(4, 2.4, 6.4, -1.2, -0.7);
  walk(4, 3.2, 6.2, -2.9, -1.4, 0.03);
  walk(8, 7.6, 11.9, -2.0, -0.6, 0.02);
  walk(4, 14.9, 15.2, -1.6, -0.75, 0.04);
  walk(8, 17.6, 32, -1.35, -0.7);
}

function town(b, rand) {
  for (const [x, z, o] of HOUSES) b.sub({ at: [x, 0, z] }, (p) => palazzo(p, o, rand));
  for (const [x, y, z, w, h, wall, room] of STREETS) b.sub({ at: [x, y, z] }, (p) => rearHouse(p, { w, h, wall, room, haze: 0.06, rows: x > -5 && x < 20 ? 5 : 3 }, rand));
  for (const [x, y, z, w, h, wall] of BETWEEN) b.sub({ at: [x, y, z] }, (p) => rearHouse(p, { w, h, wall, haze: 0.14 }, rand));
  HILL.forEach(([x, y, z, w, h], i) => b.sub({ at: [x, y, z] }, (p) => rearHouse(p, { w, h, wall: WALLS[i % 7], haze: 0.2, rows: 2 }, rand)));
  b.sub({ at: [-7.3, 0, -1.9] }, (p) => church(p, { w: 1.95, wall: ROSE, dome: {} }));
  b.sub({ at: [-5.75, 0, -2.75] }, (p) => campanile(p));
  b.sub({ at: [18.85, 0, -1.9] }, (p) => church(p, { w: 1.85, wall: STRAW, dome: { skin: 'coppi', low: '#a84e2c', high: '#e89c6c', rib: '#f4c8a0' } }));
  // domes and a tower over the roofs behind
  b.sub({ at: [-14.8, 3.2, -7.0] }, (p) => farDome(p, 0.55));
  b.sub({ at: [-1.6, 2.6, -7.2] }, (p) => farDome(p, 0.45));
  b.sub({ at: [23.8, 3.1, -7.0] }, (p) => farDome(p, 0.6));
  b.sub({ at: [29.9, 3.0, -7.2] }, (p) => farDome(p, 0.45, 'coppi'));
  b.sub({ at: [26.2, 0.6, -6.6] }, (p) => campanile(p, { w: 0.5, foot: 2.6, tiers: 3 }));
}

function monuments(b, rand) {
  b.sub({ at: [ARENA[0], 0, ARENA[1]] }, colosseum);
  b.sub({ at: [-3.4, 0, -1.25] }, trajan);
  b.sub({ at: [-3.75, 0, -2.2] }, (p) => basilica(p, rand));
  b.sub({ at: [4.3, 0, 0] }, (p) => forum(p, rand));
  b.sub({ at: [CAPITOL[0], 0, -6.55] }, (p) => tabularium(p, 5.0, 1.12));
  b.sub({ at: CAPITOL, scale: 1.3 }, vittoriano);
  b.sub({ at: [VATICAN[0], 0, VATICAN[1]], scale: PETER }, (p) => {
    saintPeters(p);
    square(p);
  });
  b.sub({ at: [CASTLE[0], 0, CASTLE[1]], scale: 1.06 }, (p) => castle(p, rand));
  b.sub({ at: [12.75, 0, -5.2] }, (p) => passage(p, 1.9));
}

function gardens(b, rand) {
  for (const [x, z, w, d] of [[-4.3, -2.7, 1.5, 2.3], [12.95, -3.4, 0.85, 2.6], [17.3, -3.4, 0.7, 3], [15.0, -5.9, 5.0, 2.2], [1.75, -5.0, 0.8, 2.2], [7.1, -7.2, 1.2, 2]]) {
    clad(b, 'plaster', G.box(w, 0.03, d, { base: true }), '#7c9a4c', { at: [x, 0, z], to: '#a4b45c' });
    meadow(b, [x - w / 2, x + w / 2], [z - d / 2, z + d / 2], 46, () => 0.03, rand);
    box(b, '#c9b496', x, 0.02, z + d / 2 + 0.02, w + 0.06, 0.05, 0.05, '#f2e4cc');
  }
  for (const [x, y, z, h, r, full] of PINES) pine(b, x, y, z, h, r, rand, !!full);
  for (const [x, z, s] of CYPRESSES) cypress(b, x, 0, z, s);
  for (const [x, z, s] of [[-3.9, -1.75, 0.14], [-4.75, -2.2, 0.16], [12.7, -2.4, 0.13], [13.2, -3.6, 0.2], [17.2, -2.0, 0.14], [-2.6, -4.3, 0.24], [1.6, -4.7, 0.24]]) shrub(b, x, 0, z, s, rand);
}

function promenade(b, rand) {
  clad(b, 'setts', G.box(62, 0.02, 20), '#b09c8a', { at: [6.5, -0.01, -10.1] });
  box(b, '#9c8876', 6.5, 0.004, -0.32, 62, 0.012, 0.09, '#d8c4aa');
  for (const x of LAMPS) lamp(b, x, -0.34);
  for (const [x, i] of TABLES) table(b, x, -1.06 - i * 0.14, ['#b8382c', '#d8a040'][i], rand, COATS);
  for (const [x, n] of RANKS) for (let i = 0; i < n; i++) scooter(b, x + i * 0.4, -0.95 - (i % 2) * 0.06, PAINTS[Math.floor(rand() * 5)], (x < 7 ? 0.5 : 2.6) + (rand() - 0.5) * 0.16);
  for (const x of [-4.75, 0.7, 5.7, 14.0, 19.3, 30.9, -16.9]) bench(b, x, -0.8);
  for (const [x, s] of [[-8.42, 0.9], [-6.2, 0.9], [-12.2, 0.9], [17.35, 0.9], [19.95, 0.85], [21.9, 0.8], [23.85, 0.9]]) orange(b, x, -1.25, rand, s);
  for (const x of [-6.6, 2.1, 16.65, 27.2]) nasone(b, x, -0.95);
  crowd(b, rand);
  for (const [x, y, z, tone, turn] of [[3.95, 0.15, -1.7, '#d8803c', 0.4], [2.75, 0.12, -1.62, '#3a3436', -0.5], [6.1, 0.02, -1.5, '#e8dccc', -0.8], [-4.15, 0.03, -1.62, '#a89484', 0.6]]) cat(b, x, y, z, tone, turn);
  pigeons(b, 9.1, 0.02, -0.85, 9, rand);
  pigeons(b, -7.6, 0.01, -1.05, 6, rand);
}

function tricolour(c, w, h) {
  ['#0f9150', '#f7f5ee', '#d2313c'].forEach((tone, i) => {
    c.fillStyle = tone;
    c.fillRect((i * w) / 3, 0, w / 3 + 1, h);
  });
}

// Starlings turning together, two triangles each.
function starlings() {
  const rand = mulberry(55),
    pos = [];
  for (let i = 0; i < 46; i++) {
    const a = rand() * 6.283,
      r = 1.1 + rand() * 1.3,
      y = rand() * 0.9,
      s = 0.05 + rand() * 0.03,
      lift = 0.5 * s * (rand() - 0.2),
      [u, v] = [Math.cos(a), Math.sin(a)],
      [x, z] = [u * r, v * r],
      [bx, bz] = [x + v * s * 0.5, z - u * s * 0.5];
    for (const e of [-1, 1]) pos.push(x, y, z, x + v * s + e * u * s * 1.6, y + lift, z - u * s + e * v * s * 1.6, bx, y, bz);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const birds = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#4a3a40', side: THREE.DoubleSide }));
  birds.position.set(12.9, 4.35, -8.5);
  return birds;
}

export function buildSkyline() {
  const object = new THREE.Group();
  object.position.y = PAVE_H;
  const b = new Bake(),
    rand = mulberry(753); // the year Romulus drew his furrow
  belvedere(b, -22, 35, rand);
  b.sub({ at: [0, LIFT, 0] }, (p) => {
    promenade(p, rand);
    town(p, rand);
    monuments(p, rand);
    gardens(p, rand);
  });
  const flags = [-1, 1].map((s) => {
    const f = flag(tricolour, { h: 1.75, w: 0.62 });
    f.position.set(CAPITOL[0] + s * 1.85, LIFT + CAPITOL[1] + 0.66, CAPITOL[2] - 0.35);
    f.traverse((part) => (part.castShadow = false));
    return f;
  });
  const birds = starlings();
  const models = [...peel(b), ...b.build().children];
  models.forEach(hideBacks);
  object.add(...models, ...farCity(SHORE_Z + 0.02), ...flags, birds);
  grade(object, [0.97, 0.92, 0.86]);
  return {
    object,
    update(t) {
      flags.forEach((f, i) => f.userData.update(t + i * 0.7));
      birds.rotation.y = -t * 0.22;
      birds.position.y = 4.35 + Math.sin(t * 0.7) * 0.08;
    },
  };
}
