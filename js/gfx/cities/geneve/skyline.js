/**
 * Assembles the Geneva skyline behind the far pavement and animates it: the
 * Jet d'Eau, flags, boats, swans and the second hand of the flower clock. The
 * numbers here are the composition; the models live beside this file in hotels,
 * signs, cathedral, garden, harbour, lake and swans. Called through `build` in
 * ../geneve.js.
 */
import { THREE, Bake, G, PROPS, flag, mulberry } from '../../kit.js';
import { PAVE_H } from '../../ground.js';
import { lantern } from '../streets.js';
import { water, sailboat } from '../rio/bay.js';
import { grade } from '../rio/shapes.js';
import { hotel, tower } from './hotels.js';
import { cathedral } from './cathedral.js';
import { garden, tree, secondHand, LAWN_TILT } from './garden.js';
import { harbour, yacht, MOLE } from './harbour.js';
import { jet, splash, lakeLevel, NEAR_Z } from './lake.js';
import { pieton, patience, zebrault } from './signs.js';
import { swans } from './swans.js';

const FRONT = -1.0;
const GARDEN = [4.6, 0, -0.78];
const GRAND = ['balcony', 'boxes', 'balcony', 'stone'],
  HOUSE = ['balcony', 'boxes', 'plain'],
  PLAINER = ['balcony', 'boxes', 'long', 'plain'],
  BEHIND = ['plain', 'plain', 'plain']; // mostly hidden, so no flowers
// x is the middle of each front; turn swings a wing back from the street.
const HOTELS = [
  { x: -7.35, w: 1.95, h: 1.95, bays: 5, dress: ['long', 'plain', 'boxes'], style: 'accaa', stacks: 3, rise: 0.55 },
  { x: -3.7, w: 3.0, h: 2.3, bays: 7, dress: ['balcony', 'boxes', 'balcony', 'stone'], style: 'arrrrra', rise: 0.7, dormers: 6, stacks: 3 },
  { x: -1.48, w: 1.44, h: 2.05, bays: 4, dress: ['balcony', 'boxes', 'plain', 'long'], style: 'raaa', stacks: 2 },
  { x: -0.2, w: 1.12, h: 2.42, bays: 3, dress: ['balcony', 'plain', 'plain', 'long'], style: 'cca', rise: 0.72 },
  // roofs behind
  { x: -7.6, z: -3.6, w: 2.6, h: 2.35, bays: 6, dress: BEHIND, stacks: 3 },
  { x: -4.6, z: -3.9, w: 2.4, h: 2.4, bays: 6, dress: BEHIND, stacks: 2 },
  { x: 0.3, z: -5.0, w: 2.0, h: 2.3, bays: 6, dress: HOUSE, rise: 0.52, stacks: 3 },
  // between the garden and the harbour
  { x: 9.42, w: 3.2, h: 2.02, bays: 8, dress: ['balcony', 'plain', 'long'], style: 'ccaaaccc', rise: 0.8, dormers: 7, stacks: 3 },
  { x: 7.32, z: -2.35, turn: -1.0, w: 2.5, h: 1.95, d: 1.3, bays: 6, dress: ['balcony', 'plain', 'plain'], rise: 0.62, stacks: 2, ends: [-1, -0.1] },
  // right of the harbour
  { x: 21.35, w: 4.3, h: 2.46, bays: 10, dress: GRAND, style: 'accaaaccaa', rise: 0.72, dormers: 8, stacks: 4 },
  { x: 18.75, z: -2.6, turn: -1.22, w: 2.2, h: 2.4, d: 1.2, bays: 5, dress: HOUSE, rise: 0.6, stacks: 1, ends: [0, 0] },
];
const TOWERS = [
  { x: -5.82, z: -1.42, r: 0.56, h: 2.0, floors: 3 },
  { x: 18.92, z: -1.45, r: 0.52, h: 2.32, floors: 4 },
  { x: 18.45, z: -3.9, r: 0.42, h: 2.5, floors: 4 },
];
// Watchmakers' signs along the front edge of the roofs: [sign, x, y].
const SIGNS = [[pieton, -3.7, 3.05], [patience, 9.42, 2.87], [zebrault, 20.32, 3.23]];
// Beyond the composition, for very wide screens.
const MORE = [
  { w: 2.6, h: 2.2, bays: 6, dress: PLAINER, style: 'accaaa' },
  { w: 1.9, h: 1.95, bays: 5, dress: HOUSE, style: 'arrra' },
  { w: 2.3, h: 2.4, bays: 6, dress: PLAINER, style: 'aaacca' },
];
const HILL = 0.76; // the cathedral stands above the garden
// [x, z, height, ground]
const TREES = [
  // along the pavement
  [-8.05, -0.5, 0.95], [-4.72, -0.5, 0.95], [-3.25, -0.5, 0.88], [-1.75, -0.5, 0.92], [0.42, -0.66, 1.62], [9.45, -0.5, 0.9], [19.25, -0.5, 0.92], [21.5, -0.5, 0.92], [23.7, -0.5, 0.95], [-10.2, -0.5, 0.95],
  // the garden's lawns and the terrace of the cathedral
  [2.0, -2.35, 1.22], [7.25, -1.75, 1.5], [2.72, -4.0, 1.12, HILL], [3.42, -4.05, 0.85, HILL], [4.75, -4.15, 0.7, HILL], [5.6, -3.9, 1.2, HILL], [6.35, -4.3, 1.25, HILL],
  // groves on both sides
  [0.75, -2.0, 0.95], [1.1, -3.4, 1.05], [0.3, -3.3, 1.3], [0.2, -4.6, 1.45], [0.75, -5.6, 1.7], [6.3, -6.3, 1.7, 0.3], [6.9, -6.9, 1.6, 0.3], [1.3, -6.4, 1.5],
  // the harbour quays
  [11.95, -2.3, 1.25], [12.15, -5.0, 1.3], [17.95, -2.9, 1.2, 0.1], [18.3, -6.0, 1.3, 0.3],
];
const YACHTS = [[13.75, -3.9, 1.12, true, 0.06], [15.3, -5.4, 1.0, false, 0.1], [15.65, -4.2, 1.1, false, -0.06], [15.75, -2.9, 1.15, false, 0.04]];
const SAILS = [[11.6, -16.2, 0.56], [15.0 - 1.1, -17, 0.56], [18.25, -13.4, 0.72], [19.9, -16.4, 0.6], [21.2, -12.4, 0.78], [-3, -16, 0.6], [27, -14, 0.7], [-13, -14, 0.7]];

function hotels(b) {
  const rand = mulberry(52);
  for (const { x, z = FRONT, turn = 0, ...o } of HOTELS) b.sub({ at: [x, 0, z], rot: [0, turn, 0] }, (p) => hotel(p, o, rand));
  for (const { x, z, ...o } of TOWERS) b.sub({ at: [x, 0, z] }, (p) => tower(p, o));
  for (const [draw, x, y] of SIGNS) b.sub({ at: [x, y, FRONT - 0.29] }, (p) => draw(p));
  for (const [start, dir] of [[-8.4, -1], [23.6, 1]]) {
    let x = start;
    for (let i = 0; i < 4; i++) {
      const o = MORE[i % MORE.length];
      b.sub({ at: [x + (dir * o.w) / 2, 0, FRONT] }, (p) => hotel(p, o, rand));
      x += dir * (o.w + 0.03);
    }
  }
}

const COATS = ['#d5322c', '#2c5aa0', '#e8862e', '#2f3c55', '#c9a13a', '#8d2f3f'];
function person(b, x, y, z, rand) {
  const coat = COATS[Math.floor(rand() * COATS.length)],
    s = 0.92 + rand() * 0.16;
  for (const e of [-1, 1]) b.add(G.box(0.022, 0.1, 0.028, { base: true }), '#27324a', { at: [x + e * 0.016, y, z + e * 0.012] });
  b.add(G.cyl(0.026, 0.038, 0.105 * s, 7, { base: true }), coat, { at: [x, y + 0.095, z] });
  for (const e of [-1, 1]) b.add(G.box(0.014, 0.085, 0.018), coat, { at: [x + e * 0.042, y + 0.15, z], rot: [0, 0, e * 0.18] });
  b.add(G.sphere(0.026, 7, 6), '#e9b48c', { at: [x, y + 0.226 * s, z] });
  b.add(G.sphere(0.028, 7, 4), ['#3a2a20', '#7a4c28', '#1f1d22'][Math.floor(rand() * 3)], { at: [x, y + 0.236 * s, z - 0.006] });
}

function promenade(b) {
  const rand = mulberry(64);
  for (let i = -44; i < 58; i++) b.add(G.box(0.012, 0.006, 0.98), '#cdbb9c', { at: [i, 0.003, -0.5] });
  for (const z of [-0.24, -0.62]) b.add(G.box(104, 0.006, 0.012), '#cdbb9c', { at: [6.5, 0.003, z] });
  for (const [x, z, s, y = 0] of TREES) {
    tree(b, x, y, z, s, rand);
  }
  for (const x of [-6.6, -2.5, 1.18, 8.12, 11.62, 17.5, 20.3, 22.6, -9.3]) lantern(b, x, -0.3);
  for (const x of [-2.95, 11.95]) PROPS.bench(b, x, -0.34, { color: '#1c6b43' });
  PROPS.bench(b, 11.75, -1.9, { color: '#2f8a58' });
  // white parasol of the pavement cafe
  b.add(G.cyl(0.012, 0.012, 0.5, 6, { base: true }), '#6b5a48', { at: [-0.35, 0, -0.52] });
  b.add(G.cone(0.29, 0.15, 10, { base: true }), '#efe4d2', { at: [-0.35, 0.42, -0.52], to: '#fffdf7' });
  // strollers, kept off the kerb where the player arrives
  for (let i = 0; i < 30; i++) {
    const x = -9 + i * 1.12 + rand() * 0.9,
      z = -0.26 - rand() * 0.5;
    person(b, x, 0, z, rand);
    if (i % 3 === 0) person(b, x + 0.12, 0, z - 0.05, rand); // couples
  }
  for (let i = 0; i < 9; i++) person(b, 1.3 + rand() * 0.55, 0, -1.2 - rand() * 2.4, rand);
  for (const [x, z] of [[11.35, -1.6], [11.4, -2.6]]) person(b, x, 0, z, rand);
  for (let i = 0; i < 11; i++) {
    const z = -1.7 - i * 0.52;
    person(b, 17.5 + rand() * 0.7, 0.05 + (0.37 * (-1.05 - z)) / 6.75, z, rand);
  }
  for (const x of [13.6, 14.2, 15.4]) person(b, x, MOLE.y, MOLE.z, rand);
}

// White cross on red.
function swiss(c, w, h) {
  c.fillStyle = '#e02222';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#ffffff';
  c.fillRect(w * 0.42, h * 0.18, w * 0.16, h * 0.64);
  c.fillRect(w * 0.3, h * 0.39, w * 0.4, h * 0.22);
}

export function buildSkyline() {
  const object = new THREE.Group();
  object.position.y = PAVE_H;
  const b = new Bake();
  hotels(b);
  promenade(b);
  b.add(G.box(5.6, HILL, 4.4, { base: true }), '#cbb692', { at: [4.1, 0, -5.75], to: '#eddcb9' });
  b.sub({ at: [3.35, HILL, -4.75], scale: 0.92 }, cathedral);
  b.sub({ at: GARDEN }, garden);
  const basin = harbour(b, YACHTS);
  object.add(b.build(), basin, water({ near: NEAR_Z, tones: ['#5cbaee', '#2596d8', '#1583c4'] }));

  const flags = [[-2.6, 2.95, -1.9, 1.5], [10.6, 2.8, -1.9, 1.2], [19.25, 3.0, -1.9, 1.5], [16.0, 0, -0.72, 2.75], [15.2, MOLE.y, MOLE.z, 1.1]].map(([x, y, z, h]) => {
    const f = flag(swiss, { h, w: 0.46, fh: 0.36 });
    f.position.set(x, y, z);
    f.traverse((part) => (part.castShadow = false)); // their shadows are too thin to notice
    return f;
  });
  const lawn = new THREE.Group();
  lawn.position.set(...GARDEN);
  lawn.rotation.x = LAWN_TILT;
  const seconds = secondHand();
  lawn.add(seconds);

  const moored = YACHTS.map(([x, z, s, sail, turn]) => {
    const boat = yacht({ sail, stripe: sail ? '#b8653a' : '#2d5f93' });
    boat.position.set(x, 0.006, z);
    boat.rotation.y = turn;
    boat.scale.setScalar(s);
    return boat;
  });
  const sails = SAILS.map(([x, z, s]) => {
    const boat = sailboat();
    boat.position.set(x, lakeLevel(z), z);
    boat.scale.setScalar(s);
    return boat;
  });
  const fountain = jet(),
    spray = splash(),
    family = swans();
  fountain.name = 'jet';
  fountain.position.set(16.15, lakeLevel(-14), -14);
  spray.position.set(13.25, lakeLevel(-14.2) + 0.28, -14.2);
  object.add(...flags, lawn, ...moored, ...sails, fountain, spray, family);
  grade(object);
  return {
    object,
    update(t) {
      for (const f of flags) f.userData.update(t);
      fountain.userData.update(t);
      family.userData.update(t);
      spray.scale.y = 1 + 0.12 * Math.sin(2.3 * t);
      seconds.rotation.y = -(Math.floor(t) + Math.min(1, (t % 1) * 6)) * (Math.PI / 30);
      moored.forEach((boat, i) => {
        boat.rotation.x = 0.03 * Math.sin(0.9 * t + i * 1.3);
        boat.position.y = 0.008 + 0.006 * Math.sin(1.1 * t + i * 2);
      });
      sails.forEach((boat, i) => {
        boat.position.x = SAILS[i][0] + 0.7 * Math.sin(0.08 * t + i * 1.7);
        boat.rotation.z = 0.04 * Math.sin(1.1 * t + i);
      });
    },
  };
}
