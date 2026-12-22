/**
 * Assembles Tbilisi behind the far pavement and sets it in motion. The numbers
 * here are the composition: the avenue in front, the old town on its terraces,
 * the ridge with the fortress, the river with the Bridge of Peace, and the far
 * bank. Everything still goes into one Bake, then takes its lamplight from
 * night.js. The models live beside this file. Called through `build` in ../tbilisi.js.
 */
import { THREE, Bake, G, mulberry } from '../../kit.js';
import { PAVE_H } from '../../ground.js';
import { grade, hideBacks } from '../shared/front.js';
import { clad, peel } from '../shared/skins.js';
import { domes, mosque, orbeliani } from './baths.js';
import { bridge, canopy } from './bridge.js';
import { cabins, line } from './cablecar.js';
import { veil } from './carving.js';
import { church } from './church.js';
import { clockTower } from './clock.js';
import { deda } from './deda.js';
import { banners } from './flags.js';
import { vakhtang } from './horsemen.js';
import { mountain, rides } from './mtatsminda.js';
import { FLAG, narikala } from './narikala.js';
import { Night, kindle, place } from './night.js';
import { opera } from './opera.js';
import { MASTS, parliament } from './parliament.js';
import { planting } from './planting.js';
import { HILL, METEKHI, ground, land, level, quays } from './ridge.js';
import { rike } from './rike.js';
import { farBridge, tourBoat, water } from './river.js';
import { belltower, sameba } from './sameba.js';
import { square } from './square.js';
import { streetLife, town } from './town.js';

const PARLIAMENT = [0.15, 0, -2.4],
  KING = [15.05, 1.1, -4.55]; // the foot of King Vakhtang's plinth

export function buildSkyline() {
  const object = new THREE.Group();
  object.position.y = PAVE_H;
  const b = new Bake(),
    night = new Night(),
    rand = mulberry(41);
  const set = (draw, at, o = {}) => place(b, night, { at, ...o }, (p, n) => draw(p, n, rand));

  land(b);
  quays(b, night);
  mountain(b, night);
  town(b, night);
  planting(b);
  streetLife(b, night);

  // Rustaveli Avenue and Freedom Square
  set(opera, [-3.9, 0, -2.5]);
  set(parliament, PARLIAMENT);
  set(square, [3.3, 0, -1.75]);
  // the bath quarter
  set(orbeliani, [7.4, 0, -2.3]);
  set(domes, [9.2, 0, -1.3]);
  set(mosque, [7.95, 0.85, -4.55]);
  clad(b, 'stone', G.box(1.9, 0.46, 1.0, { base: true }), '#8c7c90', { at: [9.62, 0, -3.1], to: '#c8b4bc' });
  set(clockTower, [9.98, 0.46, -3.1], { scale: 0.94 });
  // the ridge
  narikala(b, night);
  set(deda, [-0.4, ground(-0.4, -8.2) - 0.05, -8.2], { scale: 0.86 });
  line(b, night, ground);
  // the river and the far bank
  bridge(b, night, rand);
  farBridge(b, night);
  set((p, n) => tourBoat(p, n, ['#2c4a90', '#f0e4d8']), [12.55, level(-11) + 0.01, -11], { scale: 0.56, rot: [0, Math.PI - 0.3, 0] });
  set((p, n) => tourBoat(p, n, ['#a83440', '#f0e4d8']), [12.95, level(-8.4) + 0.01, -8.4], { scale: 0.62, rot: [0, 0.3, 0] });
  set((p, n) => church(p, n, { metekhi: true, roof: ['#7c7488', '#b8aeb8'] }), [METEKHI[0] + 0.25, 1.6, METEKHI[1] + 0.1]);
  clad(b, 'stone', G.box(0.5, 0.97, 0.34, { base: true }), '#8c7484', { at: KING, to: '#e0c8c0' });
  // what is left of the wall of the old citadel, along the brink
  for (let i = 0; i < 6; i++) {
    const [x, z] = [15.52 + i * 0.27, -4.33 - 0.05 * (i - 3) ** 2 * 0.35];
    clad(b, 'stone', G.box(0.28, 0.42, 0.1, { base: true }), '#a87c60', { at: [x, 1.3, z], to: '#ecc898' });
    b.add(G.box(0.13, 0.07, 0.08, { base: true }), '#f4d8ac', { at: [x, 1.72, z] });
  }
  b.sub({ at: [KING[0], KING[1] + 0.97, KING[2]], rot: [0, Math.PI, 0], scale: 0.86 }, vakhtang);
  night.lamp(KING[0], KING[1] + 1.15, KING[2] + 0.9, 1.8, 2.8, '#ffd8a0');
  set(rike, [18.75, 0, -1.55]);
  set(sameba, [HILL[0], 1.72, HILL[1]], { scale: 0.9 });
  set(belltower, [HILL[0] + 2.55, 1.35, HILL[1] + 0.7], { scale: 0.9 });

  const skins = peel(b);
  veil(skins);
  const models = [...skins, ...b.build().children];
  for (const m of models) if (m.material.map === null) m.castShadow = false;
  kindle(models, night);
  models.forEach(hideBacks);
  const flags = banners([
    [FLAG[0], FLAG[1], FLAG[2], 0.62],
    ...MASTS.map(([x, y, z]) => [PARLIAMENT[0] + x, y, PARLIAMENT[2] + z, 0.44]),
  ]);
  const river = water(),
    glass = canopy(),
    park = rides(),
    cars = cabins();
  object.add(...models, ...river.meshes, ...glass.meshes, ...park.meshes, cars.mesh, flags.mesh, night.glow());
  grade(object, [0.98, 0.93, 0.92]);
  const moving = [river, glass, park, cars, flags];
  return {
    object,
    update(t) {
      for (const part of moving) part.update(t);
    },
  };
}
