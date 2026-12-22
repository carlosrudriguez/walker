/**
 * Assembles the Buenos Aires skyline behind the far pavement. From left to
 * right: Belle Époque blocks with the ministry behind them, the Casa Rosada on
 * the Plaza de Mayo below the Biblioteca Nacional, Floralis Genérica, the
 * Obelisco on the avenue, the Palacio de Aguas Corrientes, Caminito, and Puerto
 * Madero with its cranes. The numbers here are the composition; the models live
 * beside this file. Flags ripple, birds circle the Obelisco and a couple dances.
 * Called through `build` in ../buenosaires.js.
 */
import { THREE, Bake, mulberry } from '../../kit.js';
import { PAVE_H } from '../../ground.js';
import { hideBacks, SHORE_Z, grade } from '../shared/front.js';
import { citizen } from '../shared/people.js';
import { peel } from '../shared/skins.js';
import { aguas } from './aguas.js';
import { COPPER, TILE, belle } from './belle.js';
import { biblioteca, terrace } from './biblioteca.js';
import { caminito } from './caminito.js';
import { crane, rails } from './cranes.js';
import { flags, flock } from './flags.js';
import { floralis } from './floralis.js';
import { avenue, groundPanel } from './ground.js';
import { farCity } from './horizon.js';
import { lane, tango } from './lane.js';
import { glassTower, parasol, warehouse } from './madero.js';
import { belgrano, palms, piramide, plaza } from './mayo.js';
import { ministry } from './ministry.js';
import { letters, obelisco } from './obelisco.js';
import { ARCH, rosada } from './rosada.js';
import { bench, car, dogWalker, flowerStall, kiosk, lamp, passer } from './street.js';
import { apartment } from './suburb.js';
import { jacaranda, paloBorracho, tipa } from './trees.js';

// Where the landmarks stand, [x, y, z].
const ROSADA = [0.3, 0, -1.95],
  GRAND = 1.15, // the palace is drawn this much larger
  LIBRARY = [-2.05, 0, -6.6],
  FLOWER = [4.85, 0.12, -4.5],
  OBELISCO = [6.5, 0, -2.95],
  AGUAS = [9.5, 0.06, -4.1],
  BOCA = [11.2, 0, -1.95],
  MINISTRY = [-4.6, -0.06, -5.6],
  GENERAL = [4.25, 0, -1.3],
  ROW = -2.3, // fronts of the blocks
  DOCKS = -2.35, // fronts of the warehouses
  RAILS = -1.2;

// Front row, outwards from the palace; `gap` leaves a side street.
const BLOCKS = [
  { w: 3.2, tint: '#f0dfc0', cupola: -1, pediment: true },
  { w: 2.7, floors: 3, tint: '#e8c8a8', flat: true, awning: '#2c5c84' },
  { gap: 1.1 },
  { w: 3.4, tint: '#ece6da', cupola: 1, kind: 'bell', roof: COPPER, awning: '#2f6a50' },
  { w: 2.6, tint: '#e4cfa8', awning: '#8c3430' },
  { gap: 1.1 },
  { w: 3.0, floors: 3, tint: '#f0d4c0', cupola: 1, roof: TILE },
  { w: 2.0, tint: '#ece0c8', awning: '#2c5c84' },
];
// Second row: [x, z, width, floors, tint, options]
const REAR = [
  [-9.6, -5.6, 3.2, 6, '#e8dcc8', { cupola: 1, kind: 'spire', roof: TILE }], [-13.4, -5.4, 3.4, 6, '#f0dfc0', { flat: true }], [-17.6, -5.6, 3.6, 6, '#e8c8a8', { cupola: -1, roof: COPPER }], [-21.6, -5.6, 3.4, 6, '#ece6da', { flat: true }],
];
// Apartments of the ordinary city: [x, z, width, height]
const CITY = [];
for (let x = -28, i = 0; x < 42; i++) {
  const w = 1.7 + ((i * 7) % 5) * 0.22;
  // the avenue stays open behind the Obelisco
  if (x + w / 2 < 4.9 || x - w / 2 > 8.1) CITY.push([x, -10.4 - (i % 3) * 0.35, w, 1.9 + ((i * 11) % 7) * 0.17]);
  x += w + (i % 4 === 3 ? 0.5 : 0.04);
}
CITY.push([4.6, -14.2, 1.8, 2.5], [6.5, -14.4, 1.8, 2.2], [8.4, -14.2, 1.8, 2.6]);
// Warehouses: [x, width, options]
const SHEDS = [
  [16.0, 3.5, { gable: true, tower: 1 }], [20.3, 3.1, { tower: -1, awning: '#8c3430' }], [24.2, 3.9, { awning: '#1f5478', gable: true }], [28.9, 3.1, { tower: -1 }], [32.8, 2.4, { tower: 0, awning: '#8c3430' }],
];
const CRANES = [[16.55, { turn: 0.32, lift: 0.86 }], [21.2, { turn: 0.5, lift: 0.95, red: true }], [25.6, { turn: 0.45, lift: 0.72 }], [29.9, { turn: 2.75, lift: 0.86 }]];
const TOWERS = [
  [12.6, -7.0, 0.95, 3.3, { kind: 'slant' }], [14.0, -6.8, 1.0, 3.7, { kind: 'round', low: '#286478', high: '#a4dce0' }], [15.4, -7.1, 0.95, 3.2, { kind: 'mast', low: '#547894', high: '#dceaf2' }],
  [17.3, -6.4, 1.1, 3.5, { kind: 'balcony' }], [18.9, -6.0, 1.0, 4.0, { kind: 'round', low: '#3c6c98', high: '#c4e0f4' }], [20.6, -6.6, 1.15, 3.4, { kind: 'mast', low: '#38485c', high: '#a4b8c8' }], [22.3, -6.0, 1.1, 4.1, {}], [24.0, -6.6, 1.0, 3.5, { kind: 'round', low: '#407098', high: '#cce4f6' }], [25.8, -6.1, 1.15, 3.9, { kind: 'slant', low: '#386890' }],
  [28.2, -6.5, 1.1, 3.5, { kind: 'balcony' }], [30.4, -6.1, 1.0, 4.0, { kind: 'mast' }], [32.8, -6.6, 1.1, 3.6, { kind: 'round' }], [35.2, -6.2, 1.1, 3.9, { kind: 'slant' }],
];

// Jacarandas: [x, z, height]; those in front stand in gaps, beside the fronts.
const NEAR = [[-3.95, -1.75, 2.3], [-11.1, -1.85, 2.4], [-17.85, -1.75, 2.4], [19.92, -2.7, 2.5], [28.52, -2.7, 2.4], [32.4, -2.7, 2.4]];
const BEHIND = [[5.35, -5.9, 2.2], [7.62, -6.2, 2.3], [5.35, -7.3, 2.2], [7.62, -7.6, 2.3], [5.4, -8.7, 2.2], [7.6, -9.0, 2.2], [11.75, -6.4, 2.9], [1.75, -6.4, 2.9], [16.3, -5.0, 2.9], [24.05, -4.6, 2.9]];
const TIPAS = [[-10.9, -4.6, 3.1], [3.3, -7.4, 2.9], [11.2, -8.0, 3.1], [19.9, -4.8, 3.0], [28.5, -4.8, 3.1], [-17.8, -4.6, 3.1]];
const LAMPS = [[-6.0, -0.62], [-2.95, -0.62], [3.0, -0.62], [7.62, -1.6], [10.55, -1.6], [18.1, -0.62], [22.4, -0.62], [27.4, -0.62], [-9.3, -0.62], [-13.4, -0.62], [-16.6, -0.62], [31.6, -0.62]];
const SHIRTS = ['#d9433f', '#2e6fb7', '#f2c12e', '#f4f1e8', '#3f8a5a', '#e27a9a', '#e8823a', '#4cb0d0'];
// Walkers near the viewer, then the smaller crowd on the squares.
const PEOPLE = [[-5.0, -1.0], [-9.7, -1.0], [-2.55, -0.85], [-0.2, -0.75], [5.0, -1.0], [8.6, -1.3], [12.35, -0.85], [14.4, -0.9], [19.2, -1.75]];
const CROWD = [[2.15, -0.85], [10.5, -0.95], [17.4, -0.75], [28.4, -0.75], [-6.1, -1.5], [-7.9, -1.6], [-8.2, -1.55], [-11.8, -1.4], [-15.9, -1.5], [-16.1, -1.45], [-18.9, -1.4], [3.35, -1.1], [3.5, -1.15], [5.5, -1.25], [7.7, -1.2], [9.2, -1.9], [9.9, -1.7], [11.6, -1.6], [12.9, -1.45], [15.3, -1.5], [16.0, -1.8], [18.4, -1.85], [20.2, -1.9], [24.4, -1.9], [26.4, -1.9], [30.3, -1.9], [32.0, -1.8]];

function city(b, rand) {
  let x = -4.45;
  for (const o of BLOCKS) {
    x -= o.gap || o.w;
    if (o.w) b.sub({ at: [x, 0, ROW] }, (p) => belle(p, o, rand));
    x -= 0.02;
  }
  for (const [u, z, w, floors, tint, o] of REAR) b.sub({ at: [u - w / 2, 0, z] }, (p) => belle(p, { w, floors, tint, full: false, ...o }, rand));
  b.sub({ at: MINISTRY }, (p) => ministry(p, rand));
  CITY.forEach(([u, z, w, h], i) => b.sub({ at: [u, 0, z] }, (p) => apartment(p, w, h, i, rand, 0.22, Math.abs(u - 5) < 6 ? 9 : 3)));
}

function docks(b, rand) {
  for (const [x, w, o] of SHEDS) b.sub({ at: [x, 0, DOCKS] }, (p) => warehouse(p, w, rand, o));
  for (const [x, z, w, h, o] of TOWERS) b.sub({ at: [x, 0, z] }, (p) => glassTower(p, w, h, rand, o));
  rails(b, 15.85, 38, RAILS);
  for (const [x, o] of CRANES) b.sub({ at: [x, 0, RAILS] }, (p) => crane(p, o));
  for (const [x, c] of [[17.5, '#c8342c'], [18.3, '#fff4e0'], [21.5, '#2f6a50'], [22.4, '#fff4e0'], [24.7, '#1f5478'], [27.2, '#c8342c'], [31, '#2f6a50']]) parasol(b, x, DOCKS + 0.45, c, '#fff8ea');
}

function squares(b, rand) {
  b.sub({ at: ROSADA, scale: GRAND }, (p) => {
    rosada(p, rand);
    plaza(p, -2.95, 2.95, ARCH, rand);
    p.sub({ at: [-1.02, 0, 1.0], scale: 0.86 }, piramide);
  });
  b.sub({ at: LIBRARY }, (p) => {
    terrace(p, 5.2, 1.75, rand);
    p.sub({ at: [0, 1.75, -1.6] }, (q) => biblioteca(q, rand));
    palms(p, [[2.15, 1.75, -1.5, 0.62, 0.05]], rand);
  });
  b.sub({ at: FLOWER }, (p) => floralis(p, rand));
  b.sub({ at: OBELISCO }, (p) => obelisco(p, rand));
  b.sub({ at: [OBELISCO[0], 0, -0.95] }, (p) => letters(p, rand));
  avenue(b, OBELISCO[0], 0.86, -4.3, -14);
  [[-0.62, -5.1, 1], [-0.22, -5.9, 0], [0.24, -5.3, 0], [0.64, -6.3, 1], [-0.6, -7.3, 0], [0.22, -7.6, 1], [0.64, -8.8, 0], [-0.24, -8.9, 1]].forEach(([u, z, taxi], i) => car(b, OBELISCO[0] + u, z, ['#c2483e', '#f1ece0', '#2f3f55', '#9aa5b0'][i % 4], { taxi, turn: u < 0 ? -Math.PI / 2 : Math.PI / 2 }));
}

function street(b, rand) {
  for (const [x, z, s] of NEAR) jacaranda(b, x, 0, z, s, rand);
  for (const [x, z, s] of BEHIND) jacaranda(b, x, 0, z, s, rand, { full: false });
  for (const [x, z, s] of TIPAS) tipa(b, x, 0, z, s, rand, { full: false });
  paloBorracho(b, -10.2, 0, -1.55, 1.7, rand);
  for (const [x, z] of LAMPS) lamp(b, x, z);
  for (const x of [-7.6, -12.6, -15.2, 23.6, 30.6]) bench(b, x, -0.95);
  bench(b, 8.9, -1.7, 0.1);
  bench(b, 10.1, -1.75, -0.1);
  flowerStall(b, -5.6, -1.5, rand);
  kiosk(b, -8.9, -1.6);
  kiosk(b, 27.75, -1.75);
  const walker = (x, z) => citizen(b, x, z, rand, SHIRTS, 0.5);
  dogWalker(b, 8.05, -1.0, walker);
  for (const [x, z] of PEOPLE) citizen(b, x, z, rand, SHIRTS, (rand() - 0.5) * 2.4);
  for (const [x, z] of CROWD) passer(b, x, 0, z, rand, SHIRTS);
  for (let i = 0; i < 6; i++) {
    const a = 0.2 + (i / 6) * 3.2;
    passer(b, OBELISCO[0] + 0.95 * Math.cos(a), 0.12, OBELISCO[2] + 0.76 * Math.sin(a), rand, SHIRTS, 0.9);
  }
}

export function buildSkyline() {
  const object = new THREE.Group();
  object.position.y = PAVE_H;
  const b = new Bake(),
    rand = mulberry(505);
  city(b, rand);
  squares(b, rand);
  docks(b, rand);
  b.sub({ at: AGUAS }, (p) => aguas(p, rand));
  b.sub({ at: BOCA, scale: 0.95 }, (p) => lane(p, caminito(p, rand), rand));
  const staff = [];
  b.sub({ at: GENERAL }, (p) => staff.push(belgrano(p)));
  street(b, rand);
  const cloth = flags(b, [
    { at: [ROSADA[0] + ARCH * GRAND, 2.3 * GRAND, ROSADA[2] - 0.55], h: 1.15, w: 0.62 },
    { at: [GENERAL[0] + staff[0][0], staff[0][1], GENERAL[2] + staff[0][2]], h: 0.74, w: 0.4 },
    { at: [AGUAS[0], AGUAS[1] + 2.75, AGUAS[2] - 0.29], h: 0.62, w: 0.4 },
  ]);
  const models = [...peel(b), ...b.build().children];
  models.forEach(hideBacks);
  object.add(...models, ...farCity(SHORE_Z + 0.02));
  object.add(groundPanel({ mayo: [-3.4, 4.1, -1.95, -0.45], republic: [OBELISCO[0], OBELISCO[2]], boca: [11.1, 15.75, -2.6, -0.45], quay: [15.8, 36, -4.2, -0.3], trees: NEAR.map(([x, z, s]) => [x, z, s / 2.4]) }));
  const birds = flock(rand);
  birds.position.set(OBELISCO[0], 3.7, OBELISCO[2]);
  const couple = tango();
  couple.position.set(13.55, 0.01, -1.0);
  object.add(cloth, birds, couple);
  grade(object, [0.98, 0.94, 0.88]);
  return {
    object,
    update(t) {
      cloth.userData.update(t);
      birds.rotation.y = -t * 0.32;
      birds.position.y = 3.7 + Math.sin(t * 0.6) * 0.2;
      couple.rotation.y = t * 0.7;
    },
  };
}
