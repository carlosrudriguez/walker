/**
 * Assembles the Berlin skyline behind the far pavement and animates it: the
 * club's equaliser, the beacon of the Fernsehturm and the Reichstag's flags.
 * The numbers here are the composition; the models live beside this file in
 * reichstag, gate, tower, victory, wall, club, houses and dusk. Called through `build`
 * in ../berlin.js.
 */
import { THREE, Bake, PROPS, flag, mulberry } from '../../kit.js';
import { PAVE_H } from '../../ground.js';
import { box, lantern } from '../shared/streets.js';
import { person } from '../shared/people.js';
import { SHORE_Z, grade, hideBacks } from '../shared/front.js';
import { peel } from '../shared/skins.js';
import { roundTree } from '../shared/trees.js';
import { reichstag, POLES, DEDICATION } from './reichstag.js';
import { gate } from './gate.js';
import { fernsehturm, beacon, TIP } from './tower.js';
import { victoryColumn, CROWN } from './victory.js';
import { wall, prints, WALL } from './wall.js';
import { club, equaliser } from './club.js';
import { block, terrace } from './houses.js';
import { plaza, lamplight, farCity } from './dusk.js';

const GATE = [6.5, 0, -2.75],
  TOWER = [13.4, 0, -8],
  MURAL = [13.55, 0, -2.25],
  CLUB = [17.85, 0, -2.75];

// On an upright screen the Reichstag stands behind the gate, so that its dome
// still shows; the houses and trees in its place are left out.
const WIDE = { reichstag: [-3.1, 0, -3.2], column: [1.63, 0, -8.5], house: () => true, tree: () => true };
const UPRIGHT = {
  reichstag: [1.0, 0, -6.4],
  column: [3.6, 0, -9.5],
  house: ({ x, z }) => x > 4 || z < -11,
  tree: ([x, z]) => x <= -4 || x >= 2.9 || z >= -1.9,
};

const SCALE = 0.94; // of the Reichstag and the gate

const HOUSES = [
  // left of the Reichstag
  { x: -10.0, z: -6.2, w: 2.7, h: 2.0, bays: 7, floors: 4, haze: 'mid', attic: 0.45 },
  { x: -7.9, z: -7.4, w: 1.7, h: 2.1, bays: 4, floors: 4, haze: 'mid' },
  { x: -9.2, z: -10.5, w: 2.4, h: 2.7, bays: 6, floors: 5, haze: 'far', rise: 0 },
  { x: -6.0, z: -11.5, w: 2.6, h: 2.3, bays: 6, floors: 5, haze: 'far', rise: 0 },
  { x: 0.2, z: -11.5, w: 2.4, h: 2.3, bays: 6, floors: 5, haze: 'far', rise: 0 },
  // between the Reichstag and the gate
  { x: 0.3, z: -7.8, w: 1.5, h: 2.05, bays: 4, floors: 4, haze: 'mid' },
  { x: 3.2, z: -8.4, w: 1.7, h: 2.05, bays: 4, floors: 4, haze: 'mid' },
  { x: 2.3, z: -11.6, w: 1.9, h: 2.1, bays: 5, floors: 4, haze: 'far', rise: 0 },
  // between the gate and the television tower
  { x: 11.0, z: -8.0, w: 2.5, h: 1.95, bays: 6, floors: 4, haze: 'mid', attic: 0.45, lit: 0.75 },
  { x: 12.7, z: -11.2, w: 1.8, h: 2.5, bays: 4, floors: 5, haze: 'far' },
  { x: 14.6, z: -11, w: 1.9, h: 2.6, bays: 5, floors: 5, haze: 'far' },
  // the pale house beside the tower, and the streets behind the club
  { x: 15.35, z: -5.9, w: 2.6, h: 2.0, bays: 6, floors: 4, haze: 'near', rise: 0.62, lit: 0.72, d: 1.9 },
  { x: 16.1, z: -9.2, w: 1.9, h: 3.05, bays: 5, floors: 5, haze: 'mid', rise: 0 },
  { x: 18.2, z: -9.0, w: 2.0, h: 2.7, bays: 5, floors: 5, haze: 'mid' },
  { x: 20.8, z: -11, w: 2.4, h: 3.2, bays: 5, floors: 5, haze: 'far', rise: 0 },
  { x: 23.6, z: -6.4, w: 2.4, h: 2.35, bays: 6, floors: 4, haze: 'mid' },
  { x: 25.2, z: -9.5, w: 2.6, h: 2.8, bays: 6, floors: 5, haze: 'far', rise: 0 },
];

// Crown colours from the lamplit street to the dark park.
const LIT = [['#4f9f2c', '#b2e452'], ['#5aac30', '#bdea5e'], ['#439428', '#9fd94c']],
  DIM = [['#35803a', '#84c452'], ['#3c8a3c', '#90cc58'], ['#2e7638', '#76b850']],
  PARK = [['#25685a', '#55a476'], ['#29705c', '#5fae7a'], ['#205e56', '#4b966f']];
// [x, z, height, crown colours]
const TREES = [
  [-7.95, -1.0, 1.25, LIT], [-6.35, -1.7, 1.3, LIT], [-4.95, -2.0, 1.22, LIT], [-3.15, -1.95, 1.12, LIT], [-0.95, -1.75, 1.12, LIT], [0.72, -2.0, 1.32, LIT],
  [-7.1, -3.1, 1.4, LIT], [-8.35, -3.4, 1.35, LIT], [-9.6, -2.6, 1.4, LIT], [-7.0, -5.0, 1.4, PARK], [-10.6, -4.6, 1.5, PARK],
  // around the gate
  [2.75, -5.4, 1.5, DIM], [2.2, -4.6, 0.98, LIT], [2.2, -3.4, 1.0, LIT], [0.95, -6.6, 1.25, PARK], [2.5, -7.0, 1.3, PARK],
  [10.6, -5.2, 1.75, DIM], [11.75, -4.2, 1.55, LIT], [13.25, -4.2, 1.6, LIT], [12.0, -6.6, 1.6, DIM], [12.95, -6.8, 1.7, DIM], [11.2, -6.4, 1.2, PARK], [10.35, -4.5, 1.0, DIM], [14.55, -7.0, 1.5, PARK],
  // behind the Wall
  [14.35, -4.4, 1.12, LIT], [15.4, -4.2, 1.25, LIT], [16.05, -5.2, 1.6, DIM], [16.45, -4.2, 1.25, LIT],
  // on the street by the club
  [20.55, -1.25, 1.3, LIT], [22.3, -1.65, 1.35, LIT], [24.0, -1.4, 1.35, LIT], [23.3, -4.2, 1.3, LIT],
  // the park beyond the gate
  ...[-3.1, -2.1, -1.25, 1.25, 2.1, 3.1].flatMap((x) => [[6.5 + x * 1.02, -8.2, 1.5, PARK], [6.5 + x * 1.16, -10.6, 1.75, PARK], [6.5 + x * 1.25, -13.2, 1.9, PARK]]),
];
const LAMPS = [-5.95, 1.85, 10.5, 16.2, 20.25, 24.4, -10.4];
const BENCHES = [-3.95, 3.35, 9.05, 18.55, -8.6];
// The queue at the club and strollers on the plaza: [x, z].
const PEOPLE = [
  [-7.75, -0.72], [-7.25, -2.2], [-5.4, -0.95], [-2.35, -1.95], [-1.55, -1.7], [-0.05, -1.45], [2.3, -1.0], [4.65, -1.05], [5.45, -1.05], [7.55, -1.05], [8.05, -1.05], [10.05, -1.05], [15.75, -2.6], [12.9, -0.9],
  [16.75, -1.95], [17.0, -1.8], [17.2, -2.05], [18.55, -1.95], [18.72, -2.15], [18.95, -2.0], [19.2, -2.1], [19.55, -2.0], [18.25, -1.55], [21.45, -1.0], [21.95, -2.0], [23.1, -0.8], [-9.2, -0.9], [-10.0, -1.5],
];
const EVENING = ['#2f5aa8', '#b52b30', '#5a3a94', '#d88a3a', '#2c7a5c', '#d9a0a0', '#4c5a86'];

// Berliners are a little taller here than in the other cities, as in the picture.
const TALL = 1.42;
const berliner = (b, x, y, z, rand, coats) => b.sub({ at: [x, y, z], scale: TALL }, (p) => person(p, 0, 0, 0, rand, coats));

function planter(b, x, z, s) {
  box(b, '#efe4ea', x, 0.012, z, 0.34 * s, 0.024, 0.34 * s);
  box(b, '#4a3a3c', x, 0.02, z, 0.26 * s, 0.02, 0.26 * s);
}

function plazaLife(b, rand, trees) {
  for (const [x, z, s, crown] of trees) {
    if (z > -3.5) planter(b, x, z, s);
    roundTree(b, x, 0, z, s, rand, { crown, bed: false, leafy: true });
  }
  for (const x of LAMPS) lantern(b, x, -0.34);
  for (const x of BENCHES) PROPS.bench(b, x, -0.62, { color: '#2c8a5c' });
  for (const [x, z] of PEOPLE) berliner(b, x, 0, z, rand, EVENING);
  // bouncers and guests under the neon
  for (const x of [-0.32, 0, 0.32]) berliner(b, CLUB[0] + x, 0.066, CLUB[2] + 0.2, rand, ['#7a55c0', '#5a4ab0']);
  // two people on the way to the park
  for (const x of [6.4, 6.56]) berliner(b, x, 0, -7.6, rand, ['#2f2b52']);
}

const EVENING_AIR = [1.01, 1.045, 1.185];

function lights({ reichstag: REICHSTAG, column: COLUMN }) {
  const list = [];
  const warm = '#ffb052',
    pool = (x, z, w, d, c) => list.push([x, 0.02, z, w, d, c, true]),
    halo = (x, y, z, s, c) => list.push([x, y, z, s, s, c, false]);
  for (const x of LAMPS) {
    pool(x, -0.4, 1.9, 1.1, warm);
    halo(x, 0.87, -0.26, 0.62, warm);
  }
  for (const x of [-2.8, -1.8, -0.79, 0.79, 1.8, 2.8]) pool(GATE[0] + x * SCALE, GATE[2] + 0.35, 1.0, 1.1, '#ffb347');
  for (const x of [-1.3, 1.3]) for (const z of [-5.2, -7.2]) halo(6.5 + x * (z < -6 ? 1.1 : 1), 0.62, z + 0.06, 0.6, warm);
  pool(REICHSTAG[0], REICHSTAG[2] + 1.0, 3.6, 1.0, '#ffa04a');
  for (const s of [-1, 1]) pool(REICHSTAG[0] + s * 3.7, REICHSTAG[2] + 0.55, 2.2, 0.8, '#d9803a');
  pool(CLUB[0], CLUB[2] + 0.75, 3.0, 1.7, '#ff2fd0');
  halo(CLUB[0], 0.62, CLUB[2] + 0.16, 2.0, '#c41fb8');
  halo(CLUB[0], 1.45, CLUB[2] + 0.07, 1.2, '#a018a8');
  pool(CLUB[0] + 2.9, CLUB[2] + 0.3, 2.4, 0.7, '#8a5a2a');
  halo(TOWER[0], 2.95, TOWER[2] + 0.4, 0.9, '#ffb052');
  halo(COLUMN[0], 0.75, COLUMN[2] + 0.6, 1.3, '#b06a2c');
  halo(COLUMN[0], CROWN + 0.2, COLUMN[2] - 0.3, 1.5, '#7a4a26');
  return lamplight(list);
}

// Black, red and gold.
function tricolour(c, w, h) {
  ['#1d1a20', '#dd1f26', '#ffc91a'].forEach((tone, i) => {
    c.fillStyle = tone;
    c.fillRect(0, (i * h) / 3, w, h / 3 + 1);
  });
}

export function buildSkyline({ upright }) {
  const places = upright ? UPRIGHT : WIDE,
    { reichstag: REICHSTAG, column: COLUMN } = places;
  const object = new THREE.Group();
  object.position.y = PAVE_H;
  const b = new Bake(),
    rand = mulberry(454);
  plaza(b);
  for (const { x, z, ...o } of HOUSES.filter(places.house)) b.sub({ at: [x, 0, z] }, (p) => block(p, o, rand));
  terrace(b, { from: -11.4, dir: -1, n: 6, z: -4.6, haze: 'mid', seed: 3 });
  terrace(b, { from: 23.4, dir: 1, n: 6, z: -3.9, haze: 'near', seed: 5 });
  b.sub({ at: REICHSTAG, scale: SCALE }, reichstag);
  b.sub({ at: GATE, scale: SCALE }, gate);
  b.sub({ at: TOWER }, fernsehturm);
  b.sub({ at: COLUMN }, victoryColumn);
  b.sub({ at: MURAL }, wall);
  b.sub({ at: CLUB }, club);
  plazaLife(b, rand, TREES.filter(places.tree));
  // lamps on the way through the gate
  for (const x of [-1.3, 1.3]) for (const z of [-5.2, -7.2]) b.sub({ at: [6.5 + x * (z < -6 ? 1.1 : 1), 0, z], scale: 0.72 }, (p) => lantern(p, 0, 0));

  const offset = ([x, y, z], [u, v, k], s = 1) => [x + s * u, y + s * v, z + s * k];
  const flags = POLES.map((pole) => {
    const f = flag(tricolour, { h: 1.05, w: 0.68, fh: 0.45 });
    f.position.set(...offset(REICHSTAG, pole, SCALE));
    f.traverse((part) => (part.castShadow = false));
    return f;
  });
  const pictures = prints([MURAL[0], WALL.h / 2 + 0.05, MURAL[2] + 0.004, WALL.w - 0.06, WALL.h - 0.02], [...offset(REICHSTAG, DEDICATION, SCALE), ...DEDICATION.slice(3).map((v) => v * SCALE)]);
  const bars = equaliser();
  bars.position.set(...CLUB);
  const light = beacon();
  light.position.set(...offset(TOWER, [0, TIP, 0]));
  // Painted surfaces are deepened for sunlit cities; EVENING_AIR brings their
  // blue back in line with grade() below.
  const painted = peel(b);
  for (const { material } of painted) EVENING_AIR.forEach((k, i) => (material.color['rgb'[i]] *= k));
  const models = [...painted, ...b.build().children];
  models.forEach(hideBacks);
  object.add(...farCity(SHORE_Z + 0.3), ...models, ...flags, pictures, bars, light, lights(places));
  grade(object, [0.98, 0.93, 0.96]);
  return {
    object,
    update(t) {
      for (const f of flags) f.userData.update(t);
      bars.userData.update(t);
      light.visible = t % 2 < 0.25;
    },
  };
}
