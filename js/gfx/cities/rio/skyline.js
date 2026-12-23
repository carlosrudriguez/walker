/**
 * Assembles the Rio skyline behind the far pavement and animates it: tram,
 * cable cars and sailing boats. The positions here are the composition; the
 * models live beside this file in buildings, lapa, hills and bay.
 * Called once per city by the stage, through `build` in ../rio.js.
 */
import { THREE, Bake, G, PROPS, mulberry } from '../../kit.js';
import { PAVE_H } from '../../ground.js';
import { water, sailboat, seaLevel } from '../shared/water.js';
import { palm, almond, leaves } from '../shared/palms.js';
import { clad, peel } from '../shared/skins.js';
import { grade, hideBacks, hideBacksAt } from '../shared/front.js';
import { lantern } from '../shared/streets.js';
import { shuttle } from '../shared/shuttle.js';
import { slab, balconies, classic, colonial } from './buildings.js';
import { arcade, aqueduct, TRACK } from './lapa.js';
import { cathedral, louvres } from './cathedral.js';
import { tram } from './tram.js';
import { corcovado, santaTeresa, shoulder, sugarloaf, cableCar, cablePoint } from './hills.js';
import { island, bayWater } from './bay.js';
import { museum } from './museum.js';

const FRONT = -1.0;
const RIDE = [0.75, 9.22]; // from behind the Santa Teresa houses to behind the cathedral
const HARBOUR = [[4.1, -12.4], [5.0, -18], [11.6, -16.4], [24, -13.5], [26.5, -16.5], [-14, -14]]; // sailing boats: [x, z]
const STREET = [
  // left of the arches
  [slab, { x: -7.9, w: 1.45, h: 2.75, c: '#ece8dd', floors: 7 }],
  [classic, { x: -6.35, w: 1.55, h: 1.75, c: '#cbb595', to: '#ecdcc0', bays: 5, roof: 'flat' }],
  [slab, { x: -5.75, z: -2.6, w: 1.25, h: 2.75, c: '#f1eee6', floors: 8, bays: 5 }],
  [classic, { x: -4.3, w: 2.45, h: 2.15, c: '#e6b45c', to: '#f8dc9c', floors: 4, bays: 7 }],
  [slab, { x: -3.15, z: -2.6, w: 1.25, h: 3.0, c: '#f1eee6', floors: 8, bays: 5 }],
  [balconies, { x: -1.55, z: -2.6, w: 1.0, h: 2.6, c: '#dcc09c', floors: 7, bays: 3 }],
  [classic, { x: -2.3, w: 1.4, h: 1.75, c: '#c9532a', to: '#e97c48', bays: 5, roof: 'flat' }],
  [classic, { x: -0.75, w: 1.6, h: 1.8, c: '#e9dccb', to: '#fffaf0', bays: 4, roof: 'tile' }],
  [colonial, { x: 0.58, w: 0.98, h: 1.66, c: '#ec9c17', to: '#ffc23d', surround: false }],
  [colonial, { x: 1.57, w: 0.98, h: 1.72, c: '#4a93cf', to: '#8cc4ec' }],
  [colonial, { x: 2.58, w: 1.02, h: 1.66, c: '#d6484a', to: '#f3837a' }],
  // right of the cathedral
  [slab, { x: 11.75, z: -3.4, w: 1.2, h: 2.45, c: '#dfe6e8', floors: 7, bays: 5, shops: false }],
  [balconies, { x: 13.25, z: -3.0, w: 1.55, h: 2.55, c: '#e0cba9', floors: 7, bays: 4 }],
  [balconies, { x: 14.55, w: 1.35, h: 2.5, c: '#ddbf9f', floors: 8 }],
  [slab, { x: 15.6, w: 0.75, h: 1.95, c: '#dfe7ea', floors: 5, bays: 3 }],
  [balconies, { x: 16.8, w: 1.62, h: 2.55, c: '#6f6053', to: '#a8937c', rail: '#a08b75', floors: 8 }],
  [classic, { x: 18.55, w: 1.85, h: 1.98, c: '#ecbd66', to: '#fae0a2', floors: 4, bays: 6 }],
  [classic, { x: 20.1, w: 1.22, h: 1.76, c: '#d9575c', to: '#f0898a', bays: 5, roof: 'flat' }],
  [slab, { x: 21.5, w: 1.55, h: 2.75, c: '#eceae2', floors: 7 }],
  [slab, { x: 20.0, z: -2.7, w: 0.95, h: 2.5, c: '#f3f0e8', floors: 7, bays: 4 }],
];
// Beyond the composition, for very wide screens.
const MORE = [
  [classic, { w: 1.9, h: 1.85, c: '#e2a86a', to: '#ffe2b8', bays: 6 }],
  [balconies, { w: 1.5, h: 2.5, c: '#d8c3a6' }],
  [classic, { w: 1.5, h: 1.7, c: '#7fb0a4', to: '#c9e3d6', bays: 5, roof: 'tile' }],
  [slab, { w: 1.6, h: 2.8, c: '#ece8dd' }],
];

function streetFronts(b) {
  const rand = mulberry(29);
  for (const [draw, o] of STREET) draw(b, { z: FRONT, ...o }, rand);
  for (const [start, dir] of [[-8.7, -1], [22.35, 1]]) {
    let x = start;
    for (let i = 0; i < 7; i++) {
      const [draw, o] = MORE[i % MORE.length];
      draw(b, { z: FRONT, ...o, x: x + (dir * o.w) / 2 }, rand);
      x += dir * (o.w + 0.04);
    }
  }
}

function promenade(b) {
  const rand = mulberry(6);
  // small limestone setts, with two dark bands laid along them
  const paving = G.plane(104, 6.6);
  paving.rotateX(-Math.PI / 2);
  clad(b, 'setts', paving, '#f6e8ce', { at: [6.5, 0.004, -3.28] });
  for (const z of [-0.12, -0.9]) b.add(G.box(104, 0.003, 0.035), '#a3937c', { at: [6.5, 0.005, z] });
  for (const [x, s, lean] of [[-7.6, 1.02, 0.05], [-3.15, 1.06, 0.05], [4.7, 0.92, 0.03], [11.7, 1.18, 0.05], [13.3, 1.1, -0.05], [15.7, 0.98, 0.04], [17.35, 0.82, 0.05], [20.3, 1.0, -0.05], [-12.4, 1, 0.05], [25, 1, 0.05]])
    palm(b, x, 0, -0.52, s, lean, rand, 1.18, { trunk: 0.72, lush: true });
  for (const x of [-5.1, -1.05, 14.45, 21.4, -10, 23.2, 27]) almond(b, x, -0.55, 1.12, rand, true);
  for (const x of [-5.75, -2.2, 1.9, 6.0, 12.4, 16.5, 18.7, 22.4, -9]) lantern(b, x, -0.34);
  for (const x of [-1.7, 5.7, 18.1]) PROPS.bench(b, x, -0.5, { color: '#1f6b4c' });
  // bougainvillea at the foot of the garden
  for (let i = 0; i < 16; i++) leaves(b, 11.35 + rand() * 2.5, 0.14 + rand() * 0.16, -1.3 - rand() * 0.7, 0.26, rand, i % 3 ? 'mid' : 'lime', true);
  for (let i = 0; i < 26; i++) b.add(G.ico(0.06, 0), i % 3 ? '#e8431f' : '#ff7a2c', { at: [12.45 + rand() * 0.55, 0.28 + rand() * 0.28, -1.12 + rand() * 0.12] });
  // trees seen through the arches
  for (let i = 0; i < 12; i++) leaves(b, 3.4 + i * 0.44, 0.75, -5.2, 0.6, rand, 'mid', true);
  for (let i = 0; i < 12; i++) leaves(b, 3.2 + i * 0.44, 0.3, -5.0, 0.42, rand, 'mid', true);
  for (let i = 0; i < 60; i++) leaves(b, 3.4 + i * 0.084, 0.2 + ((i * 0.618) % 1) * 1.3, -4.7 - rand() * 0.4, 0.2 + rand() * 0.12, rand, i % 3 ? 'lime' : 'mid', true);
  for (let i = 0; i < 6; i++) palm(b, 3.68 + i * 0.665, 0, -4.25, 0.5, 0.02, rand, 1.05, { light: true, trunk: 0.7, lush: true });
}

// On an upright screen Corcovado and Sugarloaf stand closer together, so that
// both show: how far each moves along the street.
const CLOSER = { west: 7.1, slope: -2.5, east: -5 };

export function buildSkyline({ upright }) {
  const { west, slope, east } = upright ? CLOSER : { west: 0, slope: 0, east: 0 };
  const rope = (k, side) => {
    const [x, y, z] = cablePoint(k, side);
    return [x + east, y, z];
  };
  const object = new THREE.Group();
  object.position.y = PAVE_H;
  const b = new Bake();
  streetFronts(b);
  promenade(b);
  aqueduct(b);
  cathedral(b);
  b.sub({ at: [west, 0, 0] }, corcovado);
  santaTeresa(b);
  b.sub({ at: [slope, 0, 0] }, shoulder);
  b.sub({ at: [east, 0, 0] }, sugarloaf);
  island(b);
  museum(b);
  const models = [...peel(b), ...b.build().children];
  models.forEach(hideBacks);
  const arches = arcade();
  hideBacksAt(arches, [arches.position.toArray()]);
  object.add(...models, arches, louvres(), water({ detail: bayWater }));

  const bondinho = tram();
  bondinho.name = 'bondinho';
  bondinho.position.set(6, TRACK.y, TRACK.z);
  const cabins = [cableCar(), cableCar()];
  for (const cabin of cabins) cabin.name = 'cabin';
  // what moves is seen from anywhere along its line; the tram turns round at each end
  hideBacksAt(bondinho.children[0], RIDE.flatMap((x) => [1, -1].map((side) => [x, TRACK.y, TRACK.z, side])));
  const stops = Array.from({ length: 9 }, (_, i) => [1, -1].map((side) => rope(i / 8, side))).flat();
  for (const cabin of cabins) hideBacksAt(cabin.children[0], stops);
  // the boats share one mesh
  const { geometry, material } = sailboat().children[0],
    boats = new THREE.InstancedMesh(geometry, material, HARBOUR.length),
    boat = new THREE.Object3D();
  boats.name = 'boats';
  boats.frustumCulled = false;
  boats.receiveShadow = true;
  object.add(bondinho, ...cabins, boats);
  grade(object);
  return {
    object,
    update(t) {
      const tramRide = shuttle(t + 3, 11.7, 2);
      bondinho.position.x = THREE.MathUtils.lerp(RIDE[0], RIDE[1], tramRide.at);
      bondinho.scale.x = tramRide.back ? -1 : 1; // the trolley pole trails behind
      // one cabin climbs while the other comes down
      const { at } = shuttle(t + 5, 17, 2);
      cabins[0].position.set(...rope(at, 1));
      cabins[1].position.set(...rope(1 - at, -1));
      HARBOUR.forEach(([x, z], i) => {
        boat.position.set(x + 0.7 * Math.sin(0.09 * t + i * 1.7), seaLevel(z), z);
        boat.rotation.z = 0.05 * Math.sin(1.1 * t + i);
        boat.scale.setScalar(0.62 + 0.1 * (i % 3));
        boat.updateMatrix();
        boats.setMatrixAt(i, boat.matrix);
      });
      boats.instanceMatrix.needsUpdate = true;
    },
  };
}
