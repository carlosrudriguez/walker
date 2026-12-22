/**
 * Assembles the Barcelona skyline behind the far pavement. From the left: the
 * beach and the sea, the hotel on its quay, Plaça Reial, Carrer del Bisbe, the
 * cathedral, the Sagrada Família with its crane, the houses of Passeig de Gràcia
 * and La Pedrera, Torre Glòries behind them, Park Güell and the Eixample below
 * Collserola. The numbers here are the composition; the models live beside this
 * file. Called through `build` in ../barcelona.js.
 */
import { THREE, Bake, G, mulberry } from '../../kit.js';
import { PAVE_H } from '../../ground.js';
import { SHORE_Z, grade, hideBacks } from '../shared/front.js';
import { DEEP, FRESH, MID, farTree } from '../shared/plants.js';
import { clad, peel } from '../shared/skins.js';
import './skins.js';
import { amatller } from './amatller.js';
import { batllo } from './batllo.js';
import { beach } from './beach.js';
import { cathedral } from './cathedral.js';
import { crane } from './crane.js';
import { block, house } from './eixample.js';
import { crowd } from './folk.js';
import { carrerDelBisbe, oldHouse } from './gothic.js';
import { parkGuell } from './guell.js';
import { collserola, upperTown } from './hills.js';
import { glories, hotel } from './modern.js';
import { pedrera } from './pedrera.js';
import { placaReial } from './reial.js';
import { sagrada } from './sagrada.js';
import { faded, fineMesh } from './sculpt.js';
import { HORIZON, SURF_Z, sea, sealine } from './sea.js';
import { benchLamp, canaletes, car, orangeTree, placaDeGaudi, plane, sardana } from './street.js';

// The terraces at the edge of the picture, and those that fill the widest screens.
const FRONTS = [
  { x: 10.52, w: 0.5, bays: 2, floors: 3, rise: 0.31, c: '#e0b070', shutter: '#a84a34' },
  { x: 13.54, w: 0.7, bays: 3, floors: 4, rise: 0.3, c: '#ecdcba', shutter: '#3f7a5c', crest: 'steps', stencil: '#c8704a' },
  { x: 23.72, w: 1.3, bays: 4, floors: 4, rise: 0.31, c: '#e8cc98', shutter: '#a84a34', crest: 'wave', bay: '#d8ecdc', stencil: '#b86c4c' },
  { x: 25.02, w: 1.24, bays: 4, floors: 4, rise: 0.29, c: '#dc9c78', to: '#f4ccac', shutter: '#2f7a6c' },
  { x: 26.36, w: 1.36, bays: 3, floors: 4, rise: 0.32, c: '#f0e0bc', shutter: '#3f74a0', tower: 1, bay: true },
  { x: 28.55, w: 1.36, bays: 3, floors: 4, rise: 0.31, c: '#e4bc7c', shutter: '#8a3a34', tower: -1, crest: 'wave' },
  { x: 29.88, w: 1.24, bays: 4, floors: 4, rise: 0.3, c: '#c8d0b0', to: '#ecf0d8', shutter: '#5c4a3c', crest: 'steps', stencil: '#7c9a6c' },
];
const WALLS = ['#e8c07c', '#d8946c', '#f0dcb0', '#c8b484', '#e8a88c', '#b8c4a4', '#e0a05c'],
  SHUTTERS = ['#3a7a5c', '#a84a34', '#4c7a94', '#7a5a3c'];

function backRows(b, rand) {
  const row = (z, from, to, h, floors, top, haze, skip = () => false) => {
    for (let x = from, i = 0; x < to; i++) {
      const w = 1.1 + rand() * 0.5,
        low = i < 2 ? top * 0.35 : top;
      if (!skip(x + w / 2)) block(b, { x: x + w / 2, z, w: w - 0.03, h: h * (0.86 + rand() * 0.24), floors, bays: Math.round(w / 0.27), haze, c: WALLS[(i * 3 + Math.floor(-z)) % 7], shutter: SHUTTERS[i % 4], top: i % 3 === 1 ? 'tile' : 'terrace', from: low }, rand);
      x += w + (i % 5 === 4 ? 0.35 : 0);
    }
  };
  const clear = (x) => Math.abs(x - 13.5) < 1.5;
  row(-4.4, 17.9, 31.4, 2.3, 7, 1.0, 0);
  row(-6.6, 10.6, 33, 2.6, 8, 1.6, 0.14, clear);
  row(-9.6, 10.0, 35, 2.85, 9, 2.2, 0.3, clear);
  // lower streets behind the basilica, so that its towers stand against the hills
  row(-7.6, 3.4, 10.4, 1.85, 6, 1.2, 0.18);
  // plane trees show between the roofs, and the park at the edge of the sea
  for (let i = 0; i < 14; i++) faded(farTree, b, 1.5 + ((i * 10.3) % 36), 0.75 + rand() * 0.2, i % 2 ? -8.6 : -11.6, 1.5 + rand() * 0.5, rand, i % 3 ? MID : FRESH);
  for (let i = 0; i < 7; i++) faded(farTree, b, -0.45 + rand() * 0.5, sealine(-6 - i * 1.6) - 0.05, -6 - i * 1.6, 1.0 + rand() * 0.4, rand, i % 3 ? MID : DEEP);
}

function oldTown(b, rand) {
  const tones = ['#e4bc84', '#d89c74', '#f0dcb4', '#dcb074', '#eccca0'];
  const spots = [[-0.72, -3.5, 0.72, 1.86], [0.02, -3.3, 0.7, 2.05], [1.55, -3.4, 0.78, 1.98], [2.38, -4.0, 0.8, 2.2], [3.2, -4.4, 0.8, 2.1], [4.0, -4.6, 0.8, 2.25], [-0.35, -5.2, 0.9, 2.35], [1.75, -5.4, 0.95, 2.5], [2.8, -5.8, 1.0, 2.6], [3.9, -6.2, 1.0, 2.7]];
  spots.forEach(([x, z, w, h], i) => oldHouse(b, { x, z, w, h, c: tones[i % 5], floors: 5, bays: 3, door: false, from: z > -4.2 ? 0.8 : 1.3, shutter: SHUTTERS[(i + 1) % 4] }, rand));
  // the octagonal belfry of Santa Maria del Pi, and the flat towers of the palace
  const pi = G.cyl(0.24, 0.26, 3.05, 8, { base: true });
  pi.rotateY(Math.PI / 8);
  clad(b, 'stone', pi, '#b89a6c', { at: [0.82, 0, -4.3], to: '#ecd8b0' });
  b.add(pi.clone().scale(0.96, 0.99, 0.96), '#b89a6c', { at: [0.82, 0, -4.3] });
  const crown = G.cyl(0.285, 0.265, 0.09, 8);
  crown.rotateY(Math.PI / 8);
  b.add(crown, '#f4e4c4', { at: [0.82, 3.06, -4.3] });
  for (let i = 0; i < 12; i++) b.add(G.box(0.05, 0.06, 0.05), '#f4e4c4', { at: [0.82 + 0.25 * Math.sin(i * 0.524), 3.13, -4.3 + 0.25 * Math.cos(i * 0.524)], mat: 'fine' });
  for (const a of [-Math.PI / 4, 0, Math.PI / 4])
    b.sub({ at: [0.82 + 0.224 * Math.sin(a), 2.5, -4.3 + 0.224 * Math.cos(a)], rot: [0, a, 0] }, (p) => {
      p.add(G.box(0.12, 0.34, 0.01), '#f4e4c4', { mat: 'fine' });
      p.add(G.box(0.085, 0.3, 0.014), '#3a2c22', { mat: 'fine' });
      p.add(G.cone(0.035, 0.06, 7), '#c89a4c', { at: [0, 0.04, 0.012], mat: 'fine' });
    });
}

function streets(b, rand) {
  // paving in front, and ground that climbs towards the hills behind
  clad(b, 'bcnPanot', G.box(62, 0.02, 3.4), '#cfc4b0', { at: [30.0, -0.005, -1.35] });
  clad(b, 'bcnPanot', G.box(48, 0.02, 1.05), '#cfc4b0', { at: [-25.0, -0.005, -0.5] });
  const depth = SURF_Z - SHORE_Z;
  b.add(G.plane(60, Math.hypot(depth, HORIZON)), '#b4ac88', { at: [29.45, sealine((SURF_Z + SHORE_Z) / 2) + 0.012, (SURF_Z + SHORE_Z) / 2], rot: [Math.atan(HORIZON / depth) - Math.PI / 2, 0, 0], mat: 'fine' });
  b.add(G.box(1.0, 0.012, 9), '#6c6a68', { at: [17.32, 0.012, -4.6], mat: 'fine' });
  // the square before the cathedral
  sardana(b, 3.9, -0.72, 10, 0.34, rand);
  for (const x of [3.0, 4.72]) orangeTree(b, x, -1.05, 0.95, rand);
  crowd(b, 5, [3.0, 4.8], [-1.1, -0.4], rand);
  canaletes(b, 2.68, -0.62);
  placaDeGaudi(b, 7.65, -1.12, 3.3, rand);
  for (const x of [5.2, 10.1]) orangeTree(b, x, -0.95, 1, rand);
  // Passeig de Gràcia
  for (const x of [10.95, 13.42]) benchLamp(b, x, -0.52, rand, 0.95);
  for (const [x, s] of [[13.95, 0.86], [16.78, 0.92], [17.86, 0.9]]) plane(b, x, -0.62, s, rand);
  crowd(b, 15, [10.4, 16.6], [-0.85, -0.3], rand, { s: 0.24 });
  // the side street with taxis waiting
  car(b, 17.24, -1.35, { taxi: true, turn: -1.5 });
  car(b, 17.28, -2.3, { c: '#c8402f', turn: -1.5 });
  car(b, 17.3, -3.2, { taxi: true, turn: -1.5 });
  for (const z of [-2.0, -3.1]) plane(b, 17.75, z, 0.95, rand);
  // the Eixample beyond the park
  for (const [x, s] of [[23.2, 0.9], [25.7, 0.86], [27.45, 0.95], [29.2, 0.88]]) plane(b, x, -0.55, s, rand);
  benchLamp(b, 24.4, -0.52, rand, 0.95);
  car(b, 27.45, -1.6, { taxi: true, turn: -1.52 });
  car(b, 27.5, -2.7, { c: '#3f74b8', turn: -1.52 });
  crowd(b, 9, [23.1, 30], [-0.85, -0.3], rand, { s: 0.24 });
}

export function buildSkyline() {
  const object = new THREE.Group();
  object.position.y = PAVE_H;
  const b = new Bake(),
    rand = mulberry(1882);
  const put = (draw, x, z) => b.sub({ at: [x, 0, z] }, (p) => draw(p, rand));
  streets(b, rand);
  beach(b, rand);
  faded(hotel, b, -2.35, 0.34, -7.4, rand);
  put(placaReial, 0.24, -0.98);
  put(carrerDelBisbe, 2.24, -1.2);
  oldTown(b, rand);
  put(cathedral, 3.9, -1.95);
  put(sagrada, 7.65, -2.2);
  const jib = crane(b, 5.7, -5.6, 4.75);
  for (const o of FRONTS) house(b, o, rand);
  put(amatller, 11.27, -1.1);
  put(batllo, 12.46, -1.1);
  put(pedrera, 15.38, -1.18);
  glories(b, 13.5, -8.4, 5.1, rand);
  put(parkGuell, 20.4, -0.85);
  backRows(b, rand);
  const models = [fineMesh(b), ...peel(b), ...b.build().children];
  models.forEach(hideBacks);
  const water = sea();
  object.add(...models, jib, water.group, collserola(SHORE_Z + 0.15), upperTown(-12.8));
  grade(object);
  return {
    object,
    update(t) {
      water.update(t);
      jib.rotation.y = Math.PI - 0.1 + Math.sin(t * 0.13) * 0.35;
    },
  };
}
