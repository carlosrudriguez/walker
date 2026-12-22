/**
 * The grounds of Tivoli between its sights: gravel walks, lawns, flower beds,
 * the clipped wall with its lamps, the lake with lilies and the dragon boat,
 * strings of coloured lights, booths, trees and visitors. The buildings and
 * rides have files of their own; skyline.js sets them down. Positions are in
 * skyline coordinates. Uses kit.js, ./parts.js, ./water.js and ../shared/.
 */
import { THREE, Bake, G } from '../../kit.js';
import { mix, pane, sweep } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { flowers, tree, farTree, FRESH, MID } from '../shared/plants.js';
import { box } from '../shared/streets.js';
import { FINE, PAL, TAU, lantern, rod } from './parts.js';
import { bulbs } from './nimb.js';
import { folk } from './folk.js';
import { LAKE, shore } from './water.js';

export const FLOOR = 0.12, // height of the gardens
  UPPER = 0.42; // and of the terrace behind the lake
const X0 = -7.35,
  X1 = 2.95,
  FRONT = -0.86;
const GLOW = ['#ff7a5c', '#ffd860', '#8fe08c', '#7cc8f4', '#ffb0d0'];

/** A flat patch from an outline of [x, z] points, facing up. */
function patch(b, points, y, low, high = low, mat = 'fine') {
  const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z))),
    g = new THREE.ShapeGeometry(shape);
  g.rotateX(-Math.PI / 2);
  b.add(g, low, { at: [0, y, 0], to: high, mat });
}
const oval = (x, z, rx, rz, n = 26, edge = () => 1) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * TAU;
  return [x + Math.cos(a) * rx * edge(a), z - Math.sin(a) * rz * edge(a)];
});

function wall(b, x0, x1) {
  const w = x1 - x0,
    x = (x0 + x1) / 2;
  clad(b, 'plaster', G.box(w, 0.15, 0.09, { base: true }), '#d2bd94', { at: [x, 0, FRONT], to: '#f3e4c2' });
  box(b, '#efe0c0', x, 0.158, FRONT, w, 0.02, 0.12, '#fffaf0');
  clad(b, 'leaf', G.box(w, 0.17, 0.1, { base: true }), '#2f6030', { at: [x, 0.16, FRONT - 0.02], to: '#8cb450' });
  const n = Math.round(w / 0.9);
  for (let i = 0; i <= n; i++) {
    const u = x0 + (i * w) / n;
    clad(b, 'plaster', G.box(0.13, 0.34, 0.14, { base: true }), '#cdb486', { at: [u, 0, FRONT], to: '#fbeecd' });
    box(b, '#efe0c0', u, 0.35, FRONT, 0.17, 0.025, 0.18, '#fffaf0');
    b.add(G.sphere(0.05, 9, 7), '#fff0b8', { at: [u, 0.42, FRONT], mat: 'glow' });
  }
}

function lake(b, rand) {
  patch(b, oval(LAKE.x, LAKE.z, LAKE.rx * 1.05, LAKE.rz * 1.08, 34, shore), FLOOR + 0.008, '#cbbf9e');
  // boulders, reeds and iris along the shore
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * TAU,
      [x, z] = [LAKE.x + Math.cos(a) * LAKE.rx * shore(a) * 1.02, LAKE.z - Math.sin(a) * LAKE.rz * shore(a) * 1.03],
      r = 0.035 + rand() * 0.03;
    b.add(G.ico(r, 0), '#8a8478', { at: [x, FLOOR + 0.012, z], scale: [1.3, 0.7, 1], rot: [0, a * 3, 0], to: '#d6cfc0', mat: 'fine' });
    if (i % 3 === 0) for (let k = 0; k < 5; k++) {
      const u = x + (rand() - 0.5) * 0.12,
        tall = 0.12 + rand() * 0.12;
      rod(b, [u, FLOOR, z], [u + (rand() - 0.5) * 0.06, FLOOR + tall, z + 0.01], 0.007, '#3f7038', { r2: 0.001, seg: 3, to: '#a4c860', mat: 'fine' });
      if (k > 2) b.add(G.ico(0.016, 0), ['#7c5cc0', '#f6d94a'][i % 2], { at: [u, FLOOR + tall, z + 0.01], ...FINE });
    }
  }
  for (let i = 0; i < 26; i++) {
    // water lilies in drifts
    const [cx, cz] = [[-2.35, -2.6], [-0.6, -3.25], [-1.9, -3.45]][i % 3],
      [x, z] = [cx + (rand() - 0.5) * 0.7, cz + (rand() - 0.5) * 0.3];
    b.add(G.cyl(0.05, 0.05, 0.006, 7), '#3f8a44', { at: [x, LAKE.y + 0.006, z], to: '#7cbc5c', ...FINE });
    if (i % 2) b.add(G.cone(0.02, 0.035, 5), i % 4 > 1 ? '#fff4f6' : '#f4a0b8', { at: [x, LAKE.y + 0.024, z], rot: [Math.PI, 0, 0], ...FINE });
  }
}

/** The dragon boat that carries visitors round the lake. A Group at its waterline. */
export function dragonBoat() {
  const b = new Bake(),
    red = '#b0202c';
  b.add(sweep([[-0.36, 0.09, 0, 0.012, 0.03], [-0.28, 0.045, 0, 0.05, 0.1], [0, 0.03, 0, 0.055, 0.125], [0.26, 0.045, 0, 0.05, 0.1], [0.36, 0.1, 0, 0.02, 0.03]].map(([x, y, z, u, v]) => [x, y, z, v, u]), 8), red, { to: '#e8483c' });
  b.add(G.box(0.62, 0.014, 0.2), PAL.gold, { at: [0, 0.075, 0], to: PAL.goldLight });
  // neck and head at the bow, the curling tail astern
  b.add(sweep([[0.3, 0.06, 0, 0.034], [0.4, 0.16, 0, 0.03], [0.38, 0.26, 0, 0.026], [0.44, 0.32, 0, 0.034], [0.53, 0.3, 0, 0.018]], 7), '#c8901c', { to: '#ffd850' });
  for (const e of [-1, 1]) {
    b.add(G.cone(0.01, 0.07, 4), '#fff4d8', { at: [0.4, 0.37, e * 0.02], rot: [0, 0, 0.6] });
    b.add(G.sphere(0.009, 5, 4), '#1c1c20', { at: [0.46, 0.335, e * 0.028] });
  }
  for (let k = 0; k < 5; k++) b.add(G.cone(0.014, 0.04, 4), '#d6303a', { at: [0.385 - 0.02 * Math.sin(k), 0.14 + k * 0.045, 0], rot: [0, 0, 1.1] });
  b.add(sweep([[-0.3, 0.07, 0, 0.026], [-0.42, 0.14, 0, 0.022], [-0.44, 0.24, 0, 0.018], [-0.38, 0.27, 0, 0.012], [-0.36, 0.23, 0, 0.004]], 6), '#c8901c', { to: '#ffd850' });
  // the canopy, a dragon's scales in gold, and two passengers
  for (const x of [-0.17, 0.17]) for (const e of [-1, 1]) rod(b, [x, 0.08, e * 0.08], [x, 0.29, e * 0.08], 0.007, '#fff4d8', { seg: 4 });
  b.add(G.prism(0.24, 0.08, 0.44), red, { at: [0, 0.285, 0], rot: [0, Math.PI / 2, 0], to: '#f06048' });
  for (let i = 0; i < 8; i++) b.add(G.ico(0.013, 0), PAL.bulb, { at: [-0.21 + i * 0.06, 0.283, 0.122] });
  for (let i = 0; i < 9; i++) b.add(pane(0.03, 0.03), PAL.goldLight, { at: [-0.24 + i * 0.06, 0.04, 0.128], rot: [0, 0, 0.785] });
  for (const [x, c, h] of [[-0.08, '#2f6fb0', '#5c3c26'], [0.06, '#fff4d8', '#e0b860']]) {
    b.add(G.cyl(0.02, 0.026, 0.08, 6, { base: true }), c, { at: [x, 0.08, 0.02] });
    b.add(G.sphere(0.02, 6, 5), '#f0c8a4', { at: [x, 0.182, 0.02] });
    b.add(G.dome(0.022, 6, 3), h, { at: [x, 0.186, 0.018] });
  }
  return { group: b.build() };
}

/** Coloured bulbs on a sagging wire. */
function festoon(b, p, q, n) {
  let last = p;
  for (let i = 1; i <= n; i++) {
    const u = i / n,
      at = p.map((v, k) => v + (q[k] - v) * u);
    at[1] -= Math.sin(u * Math.PI) * 0.12;
    rod(b, last, at, 0.0035, '#2a2a2c', { seg: 3, mat: 'fine' });
    if (i < n) b.add(G.ico(0.021, 0), GLOW[i % 5], { at: [at[0], at[1] - 0.022, at[2]], mat: 'glow' });
    last = at;
  }
}

/** A striped booth selling sweets, balloons beside it. */
function booth(b, tones) {
  box(b, tones[0], 0, 0.1, 0, 0.42, 0.2, 0.24, mix(tones[0], '#ffffff', 0.3));
  for (let i = 0; i < 4; i++) b.add(pane(0.05, 0.19), tones[1], { at: [-0.155 + i * 0.104, 0.1, 0.123], ...FINE });
  box(b, '#fff4dc', 0, 0.21, 0.01, 0.46, 0.02, 0.28);
  b.add(pane(0.38, 0.17), '#5c3a26', { at: [0, 0.305, 0.0], to: '#ffd898', ...FINE });
  for (const e of [-1, 1]) for (const z of [-0.1, 0.12]) rod(b, [e * 0.2, 0.2, z], [e * 0.2, 0.42, z], 0.009, '#fff4dc', { seg: 4 });
  for (let i = 0; i < 8; i++) b.add(G.box(0.062, 0.012, 0.2), tones[i % 2], { at: [-0.217 + i * 0.062, 0.445, 0.07], rot: [0.5, 0, 0], to: mix(tones[i % 2], '#ffffff', 0.2) });
  box(b, tones[0], 0, 0.46, -0.07, 0.5, 0.07, 0.12, mix(tones[0], '#ffffff', 0.3));
  bulbs(b, [-0.24, 0.396, 0.166], [0.24, 0.396, 0.166], 0.06, 0.02);
  for (let i = 0; i < 6; i++) b.add(G.ico(0.024, 0), ['#d6453f', '#ffd84a', '#8fd08c', '#f4a0c0'][i % 4], { at: [-0.15 + i * 0.06, 0.235, 0.08], ...FINE });
}

function balloons(b, x, y, z) {
  [[-0.06, 0.5, '#d6303a'], [0.03, 0.56, '#ffd040'], [0.09, 0.47, '#3f86c8'], [-0.01, 0.44, '#f08cb0'], [-0.1, 0.42, '#6cbc5c']].forEach(([u, v, c]) => {
    rod(b, [x, y + 0.16, z], [x + u, y + v, z], 0.002, '#f4efe2', { seg: 3, mat: 'fine' });
    b.add(G.sphere(0.042, 8, 6), c, { at: [x + u, y + v + 0.04, z], scale: [1, 1.18, 1], to: mix(c, '#ffffff', 0.45) });
  });
  folk(b, x, y, z + 0.01, () => 0.3, 0.85);
}

export function grounds(b, rand) {
  // gravel over the whole garden, the terrace behind with its low wall
  box(b, '#cdbf9e', (X0 + X1) / 2, FLOOR / 2, -2.75, X1 - X0, FLOOR, 3.78, '#ded1b0', 'fine');
  box(b, '#cdbf9e', (X0 + X1) / 2, UPPER / 2, -5.9, X1 - X0, UPPER, 2.7, '#dccfae', 'fine');
  clad(b, 'stone', G.box(X1 - X0, UPPER - FLOOR, 0.1, { base: true }), '#b8ab90', { at: [(X0 + X1) / 2, FLOOR, -4.58], to: '#eee0c2' });
  box(b, '#efe0c0', (X0 + X1) / 2, UPPER + 0.012, -4.57, X1 - X0, 0.03, 0.16, '#fffaf0');
  // lawns edged with flowers
  const lawn = (x, z, rx, rz) => patch(b, oval(x, z, rx, rz, 22), FLOOR + 0.014, '#8cba5c');
  for (const [x, z, rx, rz] of [[-4.55, -1.6, 0.95, 0.36], [-6.45, -1.85, 0.62, 0.52], [-5.5, -3.0, 1.35, 0.45], [2.35, -3.0, 0.5, 0.95], [-2.6, -1.42, 0.7, 0.22]]) {
    lawn(x, z, rx, rz);
    flowers(b, x, FLOOR, z + rz * 0.35, rx * 1.1, rz * 0.4, rand, [['#e2574c', '#fff4e4', '#e2574c'], ['#f6c14a', '#d8709a', '#fff4e4'], ['#8a68c8', '#f6d94a', '#f4b0c4']][Math.floor(rand() * 3)]);
  }
  for (const [x, w] of [[-6.6, 1.0], [-4.9, 1.1], [-3.2, 1.0], [-1.5, 1.1], [0.0, 0.7]]) flowers(b, x, 0.02, FRONT - 0.2, w, 0.12, rand, ['#d6453f', '#f6d94a', '#fff4e4', '#d8709a']);
  wall(b, X0 + 0.1, 0.5);
  lake(b, rand);
  // booths and a balloon seller
  b.sub({ at: [-6.75, FLOOR, -2.75], rot: [0, 0.3, 0], scale: 1.15 }, (p) => booth(p, ['#c5283a', '#fff4dc']));
  b.sub({ at: [-3.95, FLOOR, -2.45], rot: [0, -0.1, 0], scale: 1.1 }, (p) => booth(p, ['#2f76a4', '#fff4dc']));
  b.sub({ at: [2.35, FLOOR, -3.75], rot: [0, -0.3, 0], scale: 1.1 }, (p) => booth(p, ['#3f8f55', '#fff4dc']));
  balloons(b, -3.45, FLOOR, -1.75);
  // posts and strings of light over the walks
  const posts = [[-7.1, -1.35], [-5.75, -2.25], [-3.75, -1.25], [-3.55, -3.5], [0.75, -1.75], [0.85, -3.4], [-5.9, -3.9]],
    top = FLOOR + 0.95;
  for (const [x, z] of posts) {
    rod(b, [x, FLOOR, z], [x, top + 0.03, z], 0.013, '#2f5a48', { seg: 5, to: '#6c9c84' });
    b.add(G.sphere(0.036, 8, 6), '#fff0b8', { at: [x, top + 0.06, z], mat: 'glow' });
  }
  for (const [i, j, n] of [[0, 1, 11], [1, 2, 13], [2, 3, 12], [1, 6, 9], [3, 6, 13], [4, 5, 10]]) festoon(b, [posts[i][0], top, posts[i][1]], [posts[j][0], top, posts[j][1]], n);
  for (const x of [-6.1, -4.4, -2.9, -0.6]) lantern(b, x, FLOOR, FRONT - 0.42, 0.42);
  // trees between the sights, tall ones only at the back
  for (const [x, z, s] of [[-7.1, -3.5, 1.0], [-3.6, -4.15, 0.72]]) tree(b, x, FLOOR, z, s, rand, { kind: 'chestnut', crown: FRESH });
  for (const [x, z, s, y] of [[-7.45, -6.6, 1.35, UPPER], [-3.75, -6.4, 1.25, UPPER], [-0.35, -6.2, 1.2, UPPER], [2.55, -5.7, 1.05, UPPER], [2.75, -2.1, 0.62, FLOOR], [0.55, -6.9, 1.35, UPPER], [2.3, -7.0, 1.3, UPPER], [-6.95, -1.6, 0.62, FLOOR]]) farTree(b, x, y, z, s, rand, rand() < 0.5 ? FRESH : MID);
  for (let i = 0; i < 34; i++) {
    const x = X0 + 0.4 + rand() * 9.2,
      z = -1.2 - rand() * 3.1,
      a = Math.atan2(LAKE.z - z, x - LAKE.x);
    if (Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz) < shore(a) + 0.12 || (x > 0.5 && z > -1.75)) continue;
    folk(b, x, FLOOR + 0.01, z, rand, 0.8);
  }
}
