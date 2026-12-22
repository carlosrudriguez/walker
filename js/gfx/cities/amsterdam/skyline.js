/**
 * Assembles the Amsterdam skyline behind the far pavement: two rows of canal
 * houses with the Westerkerk on its square between them, the streets behind,
 * and the quay with its elms, tulips, bicycles, benches and lanterns. The
 * numbers here are the composition; the models live beside this file. Two flags
 * ripple. Called through `build` in ../amsterdam.js.
 */
import { THREE, Bake, G, flag, mulberry } from '../../kit.js';
import { PAVE_H } from '../../ground.js';
import { hideBacks } from '../belgrade/seen.js';
import { clad, peel } from '../belgrade/skins.js';
import { SHORE_Z } from '../rio/bay.js';
import { grade } from '../rio/shapes.js';
import { box } from '../streets.js';
import './skins.js';
import { farCity } from './horizon.js';
import { canalHouse, rearHouse } from './houses.js';
import { nave } from './nave.js';
import { SPRING, SUMMER, bench, bicycle, bollard, citizen, elm, lamp, tulips } from './street.js';
import { tower } from './westerkerk.js';

const ROW = -2.35, // the house fronts
  CHURCH = [7.75, 0, -3.75],
  TURN = 0.5;

const BROWN = '#6a3a28',
  RUST = '#86472a',
  BLACK = '#1c222c',
  CHARCOAL = '#5a5c62', // the sunlit upper end of a black wall
  OCHRE = '#d08c22';
// Both rows are listed outwards from the church, as the picture shows them.
const LEFT = [
  { w: 1.53, h: 3.15, rise: 1.72, gable: 'renaissance', wall: BLACK, bays: 2, front: 'brick', at: 5, floors: 2, boxes: true, cover: 'tile', open: [1] },
  { w: 1.67, h: 2.72, rise: 1.2, gable: 'bell', wall: OCHRE, high: '#eeb040', at: 2, stone: 0 },
  { w: 1.49, h: 2.76, rise: 1.3, gable: 'curved', wall: BLACK, crest: '#8c2822', front: 'brick', boxes: true, cover: 'tile' },
  { w: 1.12, h: 2.98, rise: 0.95, gable: 'spout', wall: RUST, bays: 2, front: 'brick', at: 1, cover: 'tile' },
  { w: 1.77, h: 3.28, rise: 1.3, gable: 'neck', wall: BLACK, front: 'brick', at: 5, stone: 1 },
  { w: 1.26, h: 2.66, rise: 1.25, gable: 'cornice', kind: 'front', wall: RUST, bays: 2, cover: 'tile', at: 0 },
  { w: 1.47, h: 2.76, rise: 1.12, gable: 'bell', wall: RUST, at: 2 },
  { w: 1.09, h: 2.62, rise: 0.95, gable: 'cornice', kind: 'cross', wall: BLACK, bays: 2, at: 1 },
  { w: 1.3, h: 3.12, rise: 0.98, gable: 'bell', wall: RUST, floors: 3, front: 'brick', at: 1, base: 0.86 },
  { w: 1.47, h: 2.98, rise: 1.06, gable: 'bell', wall: BROWN, at: 1, stone: 2 },
  { gap: 0.55 },
  { w: 1.7, h: 2.55, rise: 1.0, gable: 'cornice', kind: 'cross', wall: BROWN, cover: 'tile', dormers: 2, steep: true, at: 2, open: [1] },
  { w: 1.4, h: 3.0, rise: 1.2, gable: 'step', wall: BLACK, front: 'brick', at: 0 },
  { w: 1.5, h: 2.8, rise: 1.2, gable: 'neck', wall: RUST, cover: 'tile', at: 2, stone: 3 },
  { w: 1.2, h: 2.7, rise: 1.1, gable: 'cornice', kind: 'front', wall: BROWN, bays: 2, at: 1 },
  { w: 1.6, h: 3.1, rise: 1.15, gable: 'bell', wall: OCHRE, high: '#eeb040', at: 1 },
  { w: 1.5, h: 2.9, rise: 1.3, gable: 'curved', wall: BROWN, crest: '#8c2822', front: 'brick', at: 0 },
  { w: 1.5, h: 2.9, rise: 1.2, gable: 'neck', wall: BLACK, at: 2 },
];
const RIGHT = [
  { w: 2.09, h: 3.1, rise: 1.25, gable: 'step', wall: BLACK, front: 'brick', at: 5, open: [-1], stone: 0, chimneys: 2 },
  { w: 1.3, h: 2.74, rise: 1.15, gable: 'cornice', kind: 'front', wall: RUST, bays: 2, at: 1, front: 'brick' },
  { w: 1.98, h: 2.95, rise: 1.1, gable: 'curved', wall: RUST, at: 2, cover: 'tile' },
  { w: 2.0, h: 3.05, rise: 1.5, gable: 'neck', wall: BLACK, at: 0, stone: 1 },
  { w: 1.6, h: 3.1, rise: 1.42, gable: 'neck', wall: RUST, at: 2, cover: 'brown' },
  { w: 2.09, h: 2.55, rise: 1.15, gable: 'cornice', kind: 'cross', wall: BROWN, bays: 4, cover: 'tile', dormers: 2, steep: true, front: 'brick', at: 1 },
  { w: 1.5, h: 2.78, rise: 1.2, gable: 'cornice', kind: 'front', wall: BROWN, cover: 'tile', front: 'brick', at: 5 },
  { w: 1.4, h: 3.1, rise: 1.05, gable: 'bell', wall: BLACK, at: 0 },
  { w: 1.6, h: 2.8, rise: 1.2, gable: 'step', wall: RUST, front: 'brick', at: 1, cover: 'tile', stone: 2 },
  { w: 1.3, h: 2.7, rise: 1.0, gable: 'cornice', kind: 'cross', wall: BLACK, bays: 2, at: 1 },
  { w: 1.7, h: 3.0, rise: 1.3, gable: 'neck', wall: BROWN, at: 0 },
  { w: 1.5, h: 2.9, rise: 1.1, gable: 'bell', wall: OCHRE, high: '#eeb040', at: 2 },
  { w: 1.5, h: 3.1, rise: 1.6, gable: 'renaissance', wall: BLACK, bays: 2, front: 'brick', at: 5, cover: 'tile' },
];
const EDGES = [4.15, 10.95]; // where the two rows begin

// Streets behind: [x, z, width, eaves, rise, roof, cover, wall, haze]
const REAR = [
  // over the left row
  [-20.4, -6.2, 2.0, 2.3, 0.81, 'cross', 'tile'], [-17.8, -6.6, 1.8, 2.5, 0.9, 'deep', 'slate'], [-15.2, -6.2, 2.1, 2.4, 0.81, 'cross', 'slate'], [-12.4, -6.8, 1.8, 2.4, 0.9, 'deep', 'tile'],
  [-9.6, -6.0, 2.0, 2.6, 0.99, 'cross', 'slate'], [-7.2, -6.6, 1.8, 2.6, 0.9, 'deep', 'slate'], [-4.4, -6.2, 2.1, 2.45, 0.81, 'cross', 'tile'], [-1.7, -6.0, 1.9, 2.65, 0.85, 'cross', 'tile'], [0.9, -6.5, 1.8, 2.5, 0.81, 'cross', 'slate'], [3.1, -6.0, 1.4, 2.4, 0.81, 'deep', 'tile'],
  // over the right row
  [12.4, -6.2, 1.9, 2.5, 0.9, 'cross', 'slate'], [14.8, -6.0, 1.9, 2.45, 0.9, 'cross', 'tile'], [17.3, -6.4, 1.8, 2.5, 0.9, 'deep', 'slate'], [19.8, -6.1, 1.9, 2.5, 0.81, 'cross', 'tile'], [22.2, -6.4, 2.0, 2.6, 0.99, 'cross', 'slate'], [25.0, -6.2, 1.9, 2.4, 0.81, 'deep', 'tile'], [27.6, -6.6, 2.0, 2.5, 0.81, 'cross', 'slate'], [30.4, -6.2, 2.0, 2.5, 0.9, 'cross', 'tile'], [33.2, -6.4, 2.0, 2.5, 0.9, 'deep', 'slate'],
  // pale houses across the next canal
  ...[-24, -20.5, -17.4, -14, -10.8, -7.4, -4, -0.8, 2.2, 5.0, 7.9, 10.6, 13.6, 16.6, 19.8, 23, 26.2, 29.4, 32.8, 36.2].map((x, i) => [x, -11.6 - (i % 3) * 0.4, 2.7, 2.2 + (i % 4) * 0.16, 0.85, i % 4 === 2 ? 'deep' : 'cross', i % 5 === 3 ? 'slate' : 'tile', ['#d8c8b4', '#a8705a', '#e6dccb', '#b88468'][i % 4], 0.34]),
];

// [x, z, height, crown]
const ELMS = [
  [5.15, -1.75, 3.1, SPRING], [6.45, -1.6, 1.75, SPRING], [9.95, -1.75, 2.75, SPRING], [9.75, -4.9, 3.9, SUMMER], [8.95, -6.6, 3.3, SUMMER], [4.9, -4.7, 2.7, SUMMER],
  [-10.75, -1.7, 2.15, SPRING], [-7.55, -1.55, 1.75, SPRING], [-4.05, -1.6, 2.1, SPRING], [21.6, -1.6, 2.0, SPRING], [24.4, -1.55, 2.25, SPRING],
  [-14.4, -1.6, 2.0, SPRING], [-18.2, -1.6, 2.2, SPRING], [28.4, -1.6, 2.0, SPRING], [32, -1.6, 2.2, SPRING],
];
// crowns that rise behind the roofs
const PARK = [[-11.6, -4.9, 3.35], [-10.7, -5.6, 3.01], [-8.4, -8.8, 3.7], [-6.4, -8.9, 3.44], [-5.6, -9.4, 3.61], [1.9, -8.8, 3.53], [16.2, -8.8, 3.78], [17.2, -9.2, 3.44], [21.0, -8.8, 3.53], [24.0, -8.9, 3.61], [26.2, -8.8, 3.44], [-15.0, -8.8, 3.53], [-19.0, -8.8, 3.61], [30.0, -8.8, 3.53], [34.6, -8.8, 3.61]];
const BEDS = [[-8.9, 2.95, [0, 1, 2, 4]], [-5.0, 1.6, [0, 1, 0, 4]], [2.6, 1.6, [3, 1, 4, 0]], [7.95, 1.75, [0, 0, 1]], [13.7, 1.45, [2, 0, 1, 4]], [18.45, 2.0, [3, 1, 0, 0]], [22.6, 2.2, [4, 0, 1, 2]], [-13.6, 2.0, [3, 5, 1]], [-17.4, 1.8, [0, 4, 5]], [26.8, 2.0, [0, 1, 3]], [31, 2.0, [4, 2, 5]]];
const LAMPS = [[-6.3, -0.42], [-2.05, -0.85], [0.78, -0.42], [5.97, -0.72], [9.43, -0.42], [10.7, -0.95], [20.75, -0.42], [-11.9, -0.6], [-15.8, -0.5], [24.9, -0.7], [29, -0.5]];
const BENCHES = [-2.75, 11.95, -10.9, 29.8];
const BIKES = [[-0.35, -0.55, 1], [3.95, -0.55, 1], [16.15, -0.55, 1], [-15.0, -0.6, -1], [25.75, -0.5, -1]];
// Bicycles leaning against the house fronts.
const PARKED = [[-9.15, 1], [-3.05, -1], [1.95, 1], [12.2, 1], [15.35, -1], [19.6, 1], [23.35, 1], [-12.6, 1], [27.3, -1]];
const COATS = ['#c8452e', '#2f5a94', '#e0a83c', '#3c4a5c', '#5c8a5c', '#a8506c', '#e8dcc8', '#e07a30'];
const PEOPLE = [[-9.9, -1.2], [-9.7, -1.25], [-6.95, -1.15], [-5.85, -1.7], [-3.3, -1.1], [-1.35, -1.5], [-1.15, -1.55], [1.35, -1.1], [2.35, -1.75], [4.4, -1.2], [5.85, -2.3], [6.75, -2.6], [7.0, -2.65], [8.55, -1.35], [8.8, -1.4], [8.85, -2.9], [9.35, -3.2], [7.35, -1.25], [10.35, -2.75], [11.3, -1.45], [13.2, -1.3], [14.75, -1.6], [15.0, -1.55], [17.2, -1.2], [19.4, -1.45], [20.3, -1.2], [22.9, -1.35], [-13.1, -1.3], [-16.8, -1.2], [26, -1.3], [30.6, -1.2]];

// A black house keeps a neutral grey in the light, where others warm up.
const front = (b, o, rand) => canalHouse(b, o.wall === BLACK ? { high: CHARCOAL, ...o } : o, rand);

function rows(b, rand) {
  let x = EDGES[0];
  for (const o of LEFT) {
    if (o.w) b.sub({ at: [x - o.w / 2, 0, ROW - rand() * 0.05] }, (p) => front(p, o, rand));
    x -= (o.w || o.gap) + 0.015;
  }
  x = EDGES[1];
  for (const o of RIGHT) {
    b.sub({ at: [x + o.w / 2, 0, ROW - rand() * 0.05] }, (p) => front(p, o, rand));
    x += o.w + 0.015;
  }
}

function quay(b, rand) {
  clad(b, 'setts', G.box(62, 0.02, 20), '#b5a89e', { at: [6.5, -0.005, -10] });
  // a gutter of darker stone before the houses and round the square
  for (const [u, w] of [[-8.4, 25.2], [22.8, 23.8]]) box(b, '#8f867f', u, 0.009, ROW + 0.32, w, 0.012, 0.07, '#b4aaa2');
  for (const [x, z, s, crown] of ELMS) {
    if (z > -3) {
      b.add(G.cyl(0.24, 0.24, 0.014, 16), '#6a5444', { at: [x, 0.012, z] });
      b.add(G.torus(0.245, 0.016, 4, 20), '#8c8480', { at: [x, 0.014, z], rot: [Math.PI / 2, 0, 0] });
    }
    elm(b, x, z, s, rand, { crown });
  }
  for (const [x, z, s] of PARK) elm(b, x, z, s, rand, { crown: SUMMER, full: false });
  for (const [x, w, tones] of BEDS) tulips(b, x, -0.36, w, rand, tones);
  for (const [x, z] of LAMPS) lamp(b, x, z);
  for (const x of BENCHES) bench(b, x, -0.5);
  for (const [x, z, dir] of BIKES) bicycle(b, x, z, { dir });
  PARKED.forEach(([x, dir], i) => bicycle(b, x, ROW + 0.3, { dir, tone: ['#20302e', '#7a2a28', '#2c4a72', '#3c3c40'][i % 4], basket: i % 2 ? '#c89048' : '#8c5a34' }));
  for (let x = -20; x < 34; x += 1.3) if (x < 3.6 || x > 11) bollard(b, x, -1.02);
  for (const [x, z] of PEOPLE) citizen(b, x, z, rand, COATS, (rand() - 0.5) * 2.6);
}

// Red, white and blue.
function tricolour(c, w, h) {
  ['#c0202c', '#ffffff', '#23468c'].forEach((tone, i) => {
    c.fillStyle = tone;
    c.fillRect(0, (i * h) / 3, w, h / 3 + 1);
  });
}

export function buildSkyline() {
  const object = new THREE.Group();
  object.position.y = PAVE_H;
  const b = new Bake(),
    rand = mulberry(1275);
  rows(b, rand);
  b.sub({ at: CHURCH, rot: [0, TURN, 0] }, (p) => {
    // low enough for its weathercock to clear the HUD
    p.sub({ scale: [0.96, 0.925, 0.96] }, tower);
    nave(p);
  });
  REAR.forEach(([x, z, w, h, rise, kind, cover, wall, haze], i) => b.sub({ at: [x, 0, z] }, (p) => rearHouse(p, { w, h, rise, kind, cover, haze, wall: wall || [BROWN, RUST, BLACK][i % 3] }, rand)));
  quay(b, rand);
  // flags on slanting staffs above two doors
  const flags = [[-7.1, 1.75], [14.0, 1.75]].map(([x, y]) => {
    const f = flag(tricolour, { h: 0.95, w: 0.58, fh: 0.38 });
    f.position.set(x, y, ROW + 0.04);
    f.rotation.x = 0.7;
    f.traverse((part) => (part.castShadow = false));
    return f;
  });
  const models = [...peel(b), ...b.build().children];
  models.forEach(hideBacks);
  object.add(...models, ...farCity(SHORE_Z + 0.02), ...flags);
  grade(object, [0.98, 0.95, 0.9]);
  return {
    object,
    update(t) {
      for (const f of flags) f.userData.update(t);
    },
  };
}
