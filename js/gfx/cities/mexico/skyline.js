/**
 * Assembles México City's skyline behind the far pavement: Chapultepec with its
 * castle and lake, the towers of Reforma, Bellas Artes, the Torre
 * Latinoamericana, the Zócalo and the Monumento a la Revolución, with the old
 * town about them and the volcanoes beyond. The numbers here are the
 * composition; the models live beside this file. Boats, flags, paper strings,
 * smoke and a beacon move. Called through `build` in ../mexico.js.
 */
import { THREE, Bake, G, mulberry } from '../../kit.js';
import { PAVE_H } from '../../ground.js';
import { SHORE_Z, grade, hideBacks } from '../shared/front.js';
import { peel } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { HILL, SUMMIT, chapultepec } from './chapultepec.js';
import { castle } from './castle.js';
import { lake, rowing } from './lake.js';
import { torreBBVA, torreReforma } from './towers.js';
import { bellasArtes } from './bellasartes.js';
import { forecourt } from './bellasdome.js';
import { latino } from './latino.js';
import { cathedral } from './cathedral.js';
import { sagrario } from './sagrario.js';
import { HOIST, palacio } from './palacio.js';
import { POLE, zocalo } from './zocalo.js';
import { republica, revolucion } from './revolucion.js';
import { azulejos, behind, casona } from './town.js';
import { office } from './offices.js';
import { flags } from './flags.js';
import { farValley, smoke } from './volcanoes.js';
import { planting, promenade, strings, LAMPS } from './promenade.js';
import { pools } from './street.js';

// The low sun is nearly all orange. This balance keeps marble white, copper
// green and glass blue in its light, with some of the evening left in them.
const BALANCE = [0.8, 1.0, 1.5],
  SKIN_BALANCE = [0.8 / 0.97, 1.0 / 0.89, 1.5 / 0.81]; // clad() has already warmed its parts

const CASTLE = [HILL[0], SUMMIT, HILL[1] + 0.35],
  LATINO = [7.72, 0, -4.7],
  PALACIO = [14.4, 0, -3.7];

// Fronts near the kerb: x is the middle of each.
const FRONTS = [
  { x: -8.05, w: 2.35, floors: 3, kind: 'tezontle', turret: 1, cloth: '#1f9ac0' },
  { x: -10.5, w: 2.4, floors: 3, kind: 'cantera', pediment: true, cloth: '#d8362f' },
  { x: -12.85, w: 2.15, floors: 2, kind: 'rosa', bays: 5, cloth: '#3aa05c' },
  { x: -15.2, w: 2.4, floors: 3, kind: 'ocre', cloth: '#7a4ab0' },
  { x: -17.7, w: 2.45, floors: 3, kind: 'azul', pediment: true, cloth: '#e0388a' },
  { x: -20.2, w: 2.4, floors: 2, kind: 'cantera', cloth: '#1f9ac0' },
  { x: 22.95, w: 2.4, floors: 3, kind: 'cantera', pediment: true, cloth: '#3aa05c' },
  { x: 25.4, w: 2.35, floors: 2, kind: 'ocre', cloth: '#d8362f' },
  { x: 27.85, w: 2.4, floors: 3, kind: 'tezontle', turret: -1, cloth: '#1f9ac0' },
  { x: 30.3, w: 2.35, floors: 2, kind: 'verde', cloth: '#e0388a' },
  { x: 32.75, w: 2.4, floors: 3, kind: 'rosa', cloth: '#f07f2a' },
];
// Towers of Reforma: [x, z, width, height, glass, crown, fins]
const OFFICES = [
  [-7.6, -7.4, 1.35, 3.3, 0, 2, 5], [-9.4, -8.6, 1.3, 4.1, 3, 1, 0], [-11.3, -7.6, 1.45, 3.5, 1, 0, 6], [-13.6, -8.4, 1.3, 3.9, 2, 1, 4], [-15.7, -7.6, 1.5, 3.1, 0, 2, 0], [-18.2, -8.4, 1.4, 3.8, 3, 0, 5], [-20.9, -7.8, 1.4, 3.3, 1, 1, 0],
  [20.9, -7.6, 1.3, 3.5, 3, 0, 5], [22.9, -8.8, 1.35, 4.1, 0, 1, 0], [24.9, -7.4, 1.45, 3.2, 2, 2, 6], [27.2, -8.4, 1.3, 3.9, 1, 1, 4], [29.6, -7.8, 1.4, 3.4, 0, 0, 0], [32.0, -8.4, 1.4, 3.7, 3, 2, 5], [34.4, -7.6, 1.4, 3.2, 2, 1, 0],
];

// Roofs between the landmarks and the horizon, row after row.
function backstreets(b, rand) {
  const rows = [
    [-6.4, [[5.9, 0.9], [6.9, 1.2], [8.9, 1.15], [10.6, 1.25], [15.9, 1.4], [18.9, 1.45], [20.2, 1.3]]],
    [-9.6, 1.15, -23, 37],
    [-12.4, 1.2, -25, 39],
    [-15.2, 1.15, -27, 41],
    [-17.9, 1.1, -29, 43],
  ];
  let i = 0;
  for (const [z, first, x0, x1] of rows) {
    if (Array.isArray(first)) {
      for (const [x, h] of first) b.sub({ at: [x, 0, z] }, (p) => behind(p, { w: 1.35, h, kind: i++ }, rand));
      continue;
    }
    for (let x = x0; x < x1; ) {
      const w = 1.4 + rand() * 1.1;
      // the hill hides whatever stands straight behind it
      if (!(z > -12 && x + w > -4.6 && x < 0.4)) b.sub({ at: [x + w / 2, 0, z - rand() * 0.5], rot: [0, (rand() - 0.5) * 0.12, 0] }, (p) => behind(p, { w, h: first * (0.8 + rand() * 0.55), kind: Math.floor(rand() * 6), far: z < -13 }, rand));
      x += w + (rand() < 0.3 ? 0.45 : 0.06);
      i++;
    }
  }
}

function landmarks(b, rand) {
  chapultepec(b, rand);
  let hoist, mast;
  b.sub({ at: CASTLE }, (p) => (hoist = castle(p)));
  lake(b, rand);
  b.sub({ at: [2.3, 0, -6.9], rot: [0, -0.28, 0] }, (p) => torreReforma(p));
  b.sub({ at: [3.75, 0, -7.4], rot: [0, -0.2, 0] }, (p) => torreBBVA(p, rand));
  b.sub({ at: [4.75, 0, -2.5] }, (p) => {
    bellasArtes(p);
    forecourt(p, ['#cfc6be', '#fffaf2'], rand);
  });
  b.sub({ at: LATINO, rot: [0, -0.06, 0] }, (p) => (mast = latino(p)));
  zocalo(b, rand);
  b.sub({ at: [9.92, 0, -5.0], scale: 1.1 }, cathedral);
  b.sub({ at: [12.3, 0, -5.1] }, sagrario);
  b.sub({ at: PALACIO, rot: [0, -0.75, 0] }, palacio);
  republica(b, 17.45, -2.6, -0.5, rand);
  b.sub({ at: [17.45, 0, -4.0] }, revolucion);
  return { hoist: CASTLE.map((v, i) => v + hoist[i]), mast };
}

export function buildSkyline() {
  const object = new THREE.Group();
  object.position.y = PAVE_H;
  const b = new Bake(),
    rand = mulberry(521);
  box(b, '#cdb890', 6.5, -0.004, -10, 78, 0.01, 20);
  const { hoist, mast } = landmarks(b, rand);
  for (const { x, z = -2.75, ...o } of FRONTS) b.sub({ at: [x, 0, z] }, (p) => casona(p, o, rand));
  b.sub({ at: [20.55, 0, -2.75] }, (p) => azulejos(p, 2.2, rand));
  for (const [x, z, w, h, tone, crown, fins] of OFFICES) b.sub({ at: [x, 0, z], rot: [0, x < 6 ? 0.06 : -0.06, 0] }, (p) => office(p, { w, h, tone, crown, fins }, rand));
  backstreets(b, rand);
  planting(b, rand);
  promenade(b, rand);

  // what moves
  const boats = rowing(),
    paper = strings(rand),
    banners = flags([[...hoist, 0.5], [...POLE, 1.6], [PALACIO[0], HOIST, PALACIO[2] - 0.05, 0.42]]),
    plume = smoke(SHORE_Z + 0.03),
    beacon = new THREE.Mesh(G.sphere(0.045, 9, 7), new THREE.MeshBasicMaterial({ color: '#ff3b2a', toneMapped: false, fog: false })),
    far = new THREE.Group();
  beacon.position.set(LATINO[0], mast + 0.02, LATINO[2]);
  // the sky wall stands on the ground, a kerb lower than the pavement
  far.position.y = -PAVE_H;
  far.add(...farValley(SHORE_Z + 0.02), plume.object);

  const skins = peel(b);
  for (const { material } of skins) material.color.setRGB(...SKIN_BALANCE.map((k) => k * material.color.r));
  const parts = b.build().children,
    glow = parts.filter((m) => m.material.isMeshBasicMaterial),
    models = parts.filter((m) => !m.material.isMeshBasicMaterial);
  [...skins, ...models, ...glow].forEach(hideBacks);
  object.add(...models, boats.object);
  grade(object, BALANCE);
  object.add(...skins, ...glow, banners.object, paper.object, pools(LAMPS, 0.03), beacon, far);
  return {
    object,
    update(t) {
      boats.update(t);
      banners.update(t);
      paper.update(t);
      plume.update(t);
      beacon.scale.setScalar((t * 0.7) % 1 < 0.55 ? 1 : 0.3);
    },
  };
}
