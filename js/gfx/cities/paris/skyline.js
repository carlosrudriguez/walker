/**
 * Assembles the Paris skyline behind the far pavement. Left to right: two
 * Haussmann blocks, the Louvre, the Champs-Élysées climbing to the Arc de
 * Triomphe, the Eiffel Tower before the Champ de Mars, Notre-Dame on its
 * island, the Moulin Rouge below Montmartre with the Sacré-Cœur, and two more
 * blocks. The numbers here are the composition; the models live beside this
 * file. Sails and flag move. Called through `build` in ../paris.js.
 */
import { THREE, Bake, G, flag, mulberry } from '../../kit.js';
import { PAVE_H } from '../../ground.js';
import { hideBacks, SHORE_Z, grade } from '../shared/front.js';
import { clad, peel } from '../shared/skins.js';
import { arc, avenue, etoile } from './arc.js';
import { eiffel } from './eiffel.js';
import { charlemagne } from './figures.js';
import { champDeMars, promenade, street, tuileries } from './gardens.js';
import { farCity } from './horizon.js';
import { BLOCKS, REAR } from './houselist.js';
import { house, rearHouse, rotunda } from './houses.js';
import { DECK, island } from './island.js';
import { louvre } from './louvre.js';
import { unpick } from './materials.js';
import { HEIGHT, montmartre } from './montmartre.js';
import { AXLE, moulin, sails } from './moulin.js';
import { nave, parvis } from './nave.js';
import { westFront } from './notredame.js';
import { courtyard } from './pyramid.js';
import { sacreCoeur } from './sacrecoeur.js';
import { lamp, plane } from './street.js';

const ROW = -1.55, // the house fronts
  LOUVRE = { at: [-0.3, 0, -1.55], rot: [0, 0.16, 0] },
  ARC = { at: [4.0, 0.5, -7.4], rot: [0, 0.06, 0], scale: 1.05 },
  TOWER = [6.5, 0, -2.6],
  CATHEDRAL = { at: [10.15, DECK, -3.62], rot: [0, -0.78, 0] },
  MOULIN = { at: [14.35, 0, -1.7], rot: [0, 0, 0], scale: 1.14 },
  HILL = [16.2, 0, -9.8];

const tricolore = (c, w, h) =>
  ['#21409a', '#f7f5ef', '#d7313a'].forEach((tone, i) => {
    c.fillStyle = tone;
    c.fillRect((i * w) / 3, 0, w / 3 + 1, h);
  });

function blocks(b, rand) {
  for (const { x: start, first, row, last } of BLOCKS) {
    let x = start;
    const tower = (o) => {
      b.sub({ at: [x + o.r, 0, ROW + 0.1 - o.r] }, (p) => rotunda(p, o, rand));
      x += o.r * 2 - 0.08;
    };
    if (first) tower(first);
    for (const o of row) {
      b.sub({ at: [x + o.w / 2, 0, ROW - rand() * 0.05] }, (p) => house(p, o, rand));
      x += o.w + 0.01;
    }
    if (last) {
      x -= 0.08;
      tower(last);
    }
  }
  for (const [x, z, w, h, cover, stone, rise, haze, full] of REAR) b.sub({ at: [x, 0, z] }, (p) => rearHouse(p, { w, h, cover, stone, rise, haze, full }, rand));
}

function cathedral(b, rand) {
  island(b, rand);
  b.sub(CATHEDRAL, (p) => {
    westFront(p, rand);
    nave(p);
    parvis(p);
    p.sub({ at: [-0.35, 0.02, 0.95], rot: [0, 0.78, 0] }, charlemagne);
    for (const [x, z] of [[-1.35, 0.6], [0.75, 0.72]]) lamp(p, x, z, { y: 0.02, h: 0.6 });
  });
  for (const [x, z, s] of [[8.4, -3.3, 0.62], [8.35, -4.7, 0.75], [12.85, -3.1, 0.55]]) plane(b, x, z, s, rand, { y: DECK, grate: false });
}

export function buildSkyline() {
  const rand = mulberry(20250714),
    b = new Bake(),
    object = new THREE.Group();
  object.name = 'paris-band';
  object.position.y = PAVE_H;
  clad(b, 'setts', G.box(62, 0.02, 20), '#cabfac', { at: [6.5, -0.012, -10] });
  blocks(b, rand);
  street(b, -8.2, -7.25, rand);
  street(b, 20.3, 21.6, rand, 3);
  let mast;
  b.sub(LOUVRE, (p) => {
    mast = louvre(p, rand);
    p.sub({ at: [0, 0, -1.35], scale: 0.98 }, (q) => courtyard(q, rand));
  });
  tuileries(b, rand);
  avenue(b, [3.85, 0.016, -1.15, 0.72], [4.0, 0.5, -5.6, 0.62], rand);
  b.sub(ARC, (p) => {
    etoile(p, rand);
    arc(p, rand);
  });
  champDeMars(b, TOWER[0], rand);
  b.sub({ at: TOWER }, (p) => eiffel(p, rand));
  cathedral(b, rand);
  b.sub(MOULIN, (p) => moulin(p));
  b.sub({ at: HILL }, (p) => {
    montmartre(p, rand);
    p.sub({ at: [0, HEIGHT, 0] }, sacreCoeur);
  });
  promenade(b, rand);

  const models = [...unpick(b), ...peel(b), ...b.build().children];
  models.forEach(hideBacks);
  // what moves: the sails of the mill and the flag of the Louvre
  const arms = sails();
  const place = (o, [x, y, z], { at, rot, scale = 1 }) => {
    o.position.set(x, y, z).multiplyScalar(scale).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot[1]).add(new THREE.Vector3(...at));
    o.scale.setScalar(scale);
    return o;
  };
  place(arms, AXLE, MOULIN);
  const colours = place(flag(tricolore, { h: 0.62, w: 0.42 }), mast, LOUVRE);
  object.add(...models, ...farCity(SHORE_Z + 0.02), arms, colours);
  grade(object, [0.96, 0.91, 0.86]);
  return {
    object,
    update(t) {
      arms.rotation.z = -t * 0.45;
      colours.userData.update(t);
    },
  };
}
