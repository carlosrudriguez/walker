/**
 * The Casa Rosada, seen from the Plaza de Mayo: two rose-coloured palaces joined
 * by the great arch, with its loggia and coat of arms above, arcaded wings, end
 * pavilions under grey-green domes and mansards with skylights, chimneys, and
 * the palms of the inner patio. The front stands on z = 0, 6 units wide, with
 * the arch right of the middle as in life. Uses kit.js, ./parts.js and ../shared/.
 */
import { THREE, G } from '../../kit.js';
import { palm } from '../shared/palms.js';
import { archPane, pane } from '../shared/shapes.js';
import { slope } from '../shared/roofs.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { balusters, chimney, cornice, joints, pilaster, win } from './parts.js';
import { bud } from './rods.js';

const ROSE = '#d57e76',
  PINK = '#f3aca0',
  BLUSH = '#ffd2c6',
  SHADE = '#b4625e',
  DEEP = '#59303a',
  VERDE = '#74897f',
  VERDE_LIGHT = '#b9c9bc',
  LEAD = '#58695f',
  CREAM = '#fff4ea';
export const ARCH = 0.665; // the middle of the great arch
const FIRST = 0.68, // floor of the upper storey
  EAVES = 1.36;
const WIN = { trim: BLUSH, frame: CREAM };

const wall = (b, x0, x1, y0, y1, z, d) => clad(b, 'plaster', G.box(x1 - x0, y1 - y0, d), ROSE, { at: [(x0 + x1) / 2, (y0 + y1) / 2, z - d / 2], to: PINK });

// An open gallery of `n` arches: a dark back wall with doors, piers and columns.
function loggia(b, x0, x1, y, h, z, n, rand) {
  const w = x1 - x0,
    dx = w / n;
  b.add(pane(w, h), DEEP, { at: [(x0 + x1) / 2, y + h / 2, z + 0.003], to: '#8c4e50' });
  const s = new THREE.Shape([[x0, 0], [x1, 0], [x1, h], [x0, h]].map(([u, v]) => new THREE.Vector2(u, v)));
  for (let i = 0; i < n; i++) {
    const u = x0 + (i + 0.5) * dx,
      r = dx * 0.37,
      p = new THREE.Path();
    p.moveTo(u - r, 0.004);
    p.lineTo(u + r, 0.004);
    p.lineTo(u + r, h * 0.93 - r);
    p.absarc(u, h * 0.93 - r, r, 0, Math.PI, false);
    p.closePath();
    s.holes.push(p);
    // a door in the shade behind
    b.add(archPane(r * 1.05, h * 0.66), i % 2 ? '#7f5550' : '#4c4450', { at: [u, y, z + 0.006], to: i % 2 ? '#b88478' : '#7c8494' });
    b.add(G.torus(r + 0.008, 0.008, 4, 8, Math.PI), BLUSH, { at: [u, y + h * 0.93 - r, z + 0.066] });
  }
  b.add(new THREE.ExtrudeGeometry(s, { depth: 0.055, bevelEnabled: false, curveSegments: 5 }), ROSE, { at: [0, y, z + 0.008], to: PINK });
  for (let i = 0; i <= n; i++) {
    const u = x0 + i * dx;
    b.add(G.cyl(0.013, 0.016, h * 0.62, 7, { base: true }), PINK, { at: [u, y, z + 0.078], to: BLUSH });
    box(b, BLUSH, u, y + h * 0.63, z + 0.076, 0.042, 0.02, 0.04);
  }
  balusters(b, x0 + 0.01, x1 - 0.01, y, z + 0.082, 0.095, BLUSH, { step: 0.052 });
}

// Two storeys between x0 and x1; `upper` draws what fills the first floor.
function wing(b, x0, x1, { z = 0, bays = 4, upper, rand, eaves = EAVES, doors = [] }) {
  const w = x1 - x0,
    dx = w / bays;
  wall(b, x0, x1, 0, eaves, z, 1.3);
  box(b, SHADE, (x0 + x1) / 2, 0.045, z + 0.014, w + 0.01, 0.09, 0.05, '#cf8a80');
  joints(b, x0, x1, 0.09, FIRST - 0.05, 6, z + 0.003, SHADE);
  for (let i = 0; i < bays; i++) {
    const u = x0 + (i + 0.5) * dx;
    if (doors.includes(i)) {
      win(b, u, 0.05, 0.15, 0.46, rand, { z, arch: true, ...WIN, frame: '#6a4038', sill: false, rows: 2 });
      box(b, '#e8d4c8', u, 0.02, z + 0.07, 0.26, 0.04, 0.12, '#fbeee4');
    } else win(b, u, 0.17, 0.115, 0.32, rand, { z, hood: i % 2 ? 3 : 1, ...WIN });
  }
  cornice(b, x0, x1, FIRST - 0.075, z, PINK, { to: BLUSH, out: 0.045 });
  upper(x0, x1, z);
  cornice(b, x0, x1, eaves - 0.04, z, PINK, { to: BLUSH });
}

// Zinc slope with skylights, a ridge and iron finials.
function mansard(b, x0, x1, z, rise = 0.29, lights = 4) {
  const w = x1 - x0,
    x = (x0 + x1) / 2,
    y = EAVES + 0.04;
  clad(b, 'copper', slope(w, 1.36, rise, 0.17), VERDE, { at: [x, y, z - 0.65], to: VERDE_LIGHT });
  box(b, LEAD, x, y + rise + 0.008, z - 0.65, w - 0.3, 0.03, 1.04, VERDE_LIGHT);
  for (let i = 0; i < lights; i++) {
    const u = x0 + ((i + 0.5) / lights) * w;
    b.add(G.box(0.1, 0.02, 0.11), '#e8efe6', { at: [u, y + rise * 0.5, z - 0.055], rot: [1.05, 0, 0] });
    b.add(G.box(0.074, 0.02, 0.084), '#41566a', { at: [u, y + rise * 0.5 + 0.002, z - 0.05], rot: [1.05, 0, 0], to: '#a4c4d8' });
  }
  for (let i = 0; i <= 10; i++) b.add(G.cone(0.007, 0.045, 4, { base: true }), LEAD, { at: [x + (i / 10 - 0.5) * (w - 0.34), y + rise + 0.02, z - 0.14] });
}

// A pavilion of three bays under a four-sided dome with an oculus and a lantern.
function domed(b, x0, x1, z, rand, bays = 2) {
  const w = x1 - x0,
    x = (x0 + x1) / 2,
    top = EAVES + 0.09;
  wing(b, x0, x1, {
    z, bays, rand, eaves: top, doors: bays === 3 ? [1] : [],
    upper: (a, e, v) => {
      for (let i = 0; i < bays; i++) win(b, a + ((i + 0.5) / bays) * w, FIRST + 0.13, 0.125, 0.4, rand, { z: v, arch: true, ...WIN, frame: '#f4f6f4' });
      balusters(b, a + 0.05, e - 0.05, FIRST + 0.02, v + 0.055, 0.085, BLUSH, { step: 0.05, posts: bays });
    },
  });
  for (const e of [x0 + 0.045, x1 - 0.045]) pilaster(b, e, FIRST + 0.02, 0.06, top - FIRST - 0.07, z, PINK, { to: BLUSH, flutes: 2 });
  // attic with a round window and a curved pediment between scrolls
  box(b, PINK, x, top + 0.11, z - 0.04, w * 0.94, 0.12, 0.12, BLUSH);
  b.add(G.extrude([[-0.17, 0], [0.17, 0], [0.17, 0.12], [0.1, 0.2], [0, 0.235], [-0.1, 0.2], [-0.17, 0.12]], 0.07), PINK, { at: [x, top + 0.06, z + 0.02], to: BLUSH });
  b.add(G.torus(0.062, 0.014, 5, 14), BLUSH, { at: [x, top + 0.17, z + 0.058] });
  b.add(new THREE.CircleGeometry(0.056, 12), '#3a4658', { at: [x, top + 0.17, z + 0.058], to: '#9cb4c8' });
  for (const e of [-1, 1]) {
    b.add(G.torus(0.03, 0.012, 4, 8), BLUSH, { at: [x + e * 0.2, top + 0.1, z + 0.03] });
    b.add(G.lathe([[0.028, 0], [0.018, 0.03], [0.034, 0.075], [0.014, 0.11], [0.02, 0.13], [0, 0.16]], 7), PINK, { at: [x + e * (w / 2 - 0.05), top + 0.17, z - 0.03], to: CREAM });
  }
  const g = G.lathe([[0.71, 0], [0.7, 0.16], [0.64, 0.4], [0.5, 0.68], [0.3, 0.9], [0.2, 0.96]], 4);
  g.rotateY(Math.PI / 4);
  g.scale(w * 0.94, 0.52, 0.72);
  const dome = g.toNonIndexed();
  dome.computeVertexNormals();
  clad(b, 'copper', dome, VERDE, { at: [x, top + 0.13, z - 0.45], to: VERDE_LIGHT });
  // ribs down the hips and a railed lantern
  for (const e of [-1, 1]) b.add(G.tube([[0.5, 0], [0.495, 0.16], [0.452, 0.4], [0.354, 0.68], [0.21, 0.9]].map(([u, v]) => [x + e * u * w * 0.94, top + 0.13 + v * 0.52, z - 0.45 + u * 0.72]), 0.013, 8, 5), LEAD, { to: VERDE_LIGHT });
  box(b, LEAD, x, top + 0.635, z - 0.45, w * 0.32, 0.03, 0.26, VERDE_LIGHT);
  for (let i = 0; i < 6; i++) b.add(pane(0.008, 0.06), LEAD, { at: [x + (i / 5 - 0.5) * w * 0.28, top + 0.68, z - 0.33] });
  box(b, LEAD, x, top + 0.712, z - 0.33, w * 0.3, 0.01, 0.01);
}

// Coat of arms: an oval shield with the rising sun and a laurel wreath.
function arms(b, x, y, z, s) {
  b.sub({ at: [x, y, z], scale: s }, (p) => {
    p.add(G.sphere(1, 12, 8), CREAM, { scale: [0.07, 0.09, 0.02] });
    p.add(new THREE.CircleGeometry(1, 12, 0, Math.PI), '#6cb0e4', { at: [0, 0, 0.021], scale: [0.052, 0.07, 1] });
    p.add(new THREE.CircleGeometry(0.03, 10), '#f4c030', { at: [0, 0.095, 0.016] });
    for (let i = 0; i < 14; i++) {
      const a = -0.8 + (i / 13) * (Math.PI + 1.6);
      p.add(bud(0.017), i % 2 ? '#e8b46a' : '#c89048', { at: [0.092 * Math.cos(a), 0.112 * Math.sin(a) - 0.005, 0.008] });
    }
  });
}

// The middle block: arch, balcony, loggia and crest.
function gatehouse(b, rand) {
  const x0 = -0.2,
    x1 = 1.53,
    w = x1 - x0,
    x = ARCH,
    z = 0.16,
    top = 2.02,
    r = 0.235;
  // the wall is pierced by the arch; the hall behind it runs back into shade
  const s = new THREE.Shape([[x0, 0], [x1, 0], [x1, top], [x0, top]].map(([u, v]) => new THREE.Vector2(u, v))),
    hole = new THREE.Path();
  hole.moveTo(x - r, 0.002);
  hole.lineTo(x + r, 0.002);
  hole.lineTo(x + r, 0.86);
  hole.absarc(x, 0.86, r, 0, Math.PI, false);
  hole.closePath();
  s.holes.push(hole);
  clad(b, 'plaster', new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false, curveSegments: 12 }), ROSE, { at: [0, 0, z - 0.3], to: PINK });
  wall(b, x0, x1, 0, top, z - 0.32, 1.1);
  b.add(archPane(r * 2, 0.86 + r), '#4a2832', { at: [x, 0, z - 0.3], to: '#9a5c58' });
  for (const [v, k] of [[z - 0.22, 0.94], [z - 0.13, 0.97]]) b.add(G.torus(r * k, 0.012, 4, 14, Math.PI), PINK, { at: [x, 0.86, v] });
  // gates of black iron with gilded roses and the lamp of the hall
  b.add(archPane(r * 1.5, 0.74), '#2e2a30', { at: [x, 0, z - 0.29], to: '#5c4448' });
  for (let i = 0; i < 9; i++) b.add(pane(0.008, 0.6), '#c89a4c', { at: [x + (i / 8 - 0.5) * r * 1.4, 0.31, z - 0.284] });
  for (const e of [-1, 1]) b.add(new THREE.CircleGeometry(0.035, 10), '#e8bc58', { at: [x + e * r * 0.38, 0.4, z - 0.28] });
  b.add(G.lathe([[0.012, 0], [0.036, 0.03], [0.03, 0.085], [0.006, 0.11]], 7), '#ffe6a4', { at: [x, 0.76, z - 0.14], to: '#ffffff' });
  b.add(pane(0.006, 0.22), '#3a3030', { at: [x, 0.97, z - 0.14] });
  // archivolt, keystone and the coupled columns beside the arch
  b.add(G.torus(r + 0.03, 0.026, 6, 20, Math.PI), PINK, { at: [x, 0.86, z + 0.012], to: BLUSH });
  b.add(G.torus(r + 0.072, 0.01, 4, 20, Math.PI), BLUSH, { at: [x, 0.86, z + 0.012] });
  for (let i = 0; i < 11; i++) {
    const a = (i / 10) * Math.PI;
    b.add(G.box(0.05, 0.012, 0.02), SHADE, { at: [x + (r + 0.03) * Math.cos(a), 0.86 + (r + 0.03) * Math.sin(a), z + 0.03], rot: [0, 0, a] });
  }
  box(b, BLUSH, x, 0.86 + r + 0.045, z + 0.035, 0.07, 0.12, 0.06, CREAM);
  for (const e of [-1, 1]) {
    for (const u of [0.31, 0.385]) {
      b.add(G.cyl(0.02, 0.024, 0.68, 8, { base: true }), PINK, { at: [x + e * u, 0.1, z + 0.045], to: BLUSH });
      box(b, BLUSH, x + e * u, 0.05, z + 0.045, 0.062, 0.1, 0.062);
      box(b, BLUSH, x + e * u, 0.795, z + 0.045, 0.06, 0.035, 0.06);
    }
    box(b, PINK, x + e * 0.35, 0.845, z + 0.035, 0.18, 0.05, 0.09, BLUSH);
    // ground and first floor windows either side
    win(b, x + e * 0.62, 0.14, 0.13, 0.4, rand, { z, arch: true, ...WIN, frame: '#f4f6f4' });
    win(b, x + e * 0.62, 0.8, 0.13, 0.42, rand, { z, hood: 2, ...WIN });
    pilaster(b, x + e * 0.8, 0.05, 0.075, 1.24, z, PINK, { to: BLUSH, flutes: 2 });
    pilaster(b, x + e * 0.48, 0.92, 0.055, 0.37, z, PINK, { to: BLUSH });
    // medallions in the spandrels
    b.add(G.torus(0.036, 0.01, 4, 10), BLUSH, { at: [x + e * 0.31, 1.14, z + 0.01] });
    b.add(G.sphere(1, 8, 5), CREAM, { at: [x + e * 0.31, 1.14, z + 0.006], scale: [0.024, 0.026, 0.014] });
  }
  joints(b, x0, x - 0.47, 0.09, 0.62, 6, z + 0.003, SHADE);
  joints(b, x + 0.47, x1, 0.09, 0.62, 6, z + 0.003, SHADE);
  box(b, SHADE, x0 + 0.21, 0.045, z + 0.014, 0.42, 0.09, 0.05, '#cf8a80');
  box(b, SHADE, x1 - 0.21, 0.045, z + 0.014, 0.42, 0.09, 0.05, '#cf8a80');
  for (const e of [-1, 1]) cornice(b, e < 0 ? x0 : x + 0.44, e < 0 ? x - 0.44 : x1, 0.62, z, PINK, { to: BLUSH, out: 0.04 });
  cornice(b, x0, x1, 1.29, z, PINK, { to: BLUSH, out: 0.08 });
  // the balcony on its brackets, with a flag of the season over the rail
  box(b, BLUSH, x, 1.375, z + 0.13, 0.86, 0.03, 0.2, CREAM);
  for (let i = 0; i < 6; i++) b.add(G.extrude([[0, 0], [0.13, 0], [0, -0.11]], 0.03), PINK, { at: [x + (i / 5 - 0.5) * 0.76, 1.365, z + 0.03], rot: [0, -Math.PI / 2, 0], to: BLUSH });
  balusters(b, x - 0.42, x + 0.42, 1.39, z + 0.205, 0.1, CREAM, { step: 0.05, posts: 4 });
  // the loggia of five arches with paired windows beside it, statues between
  loggia(b, x - 0.38, x + 0.38, 1.4, 0.45, z, 5, rand);
  for (const e of [-1, 1]) {
    for (const u of [0.61, 0.71]) win(b, x + e * u, 1.46, 0.062, 0.32, rand, { z, arch: true, ...WIN, edge: 0.02, rows: 2, cols: 1 });
    b.add(archPane(0.1, 0.34), SHADE, { at: [x + e * 0.475, 1.42, z + 0.004], to: '#d08478' });
    b.add(G.lathe([[0.03, 0], [0.026, 0.09], [0.018, 0.15], [0.026, 0.2], [0.01, 0.225]], 7), BLUSH, { at: [x + e * 0.475, 1.44, z + 0.03], to: CREAM });
    b.add(G.sphere(0.018, 7, 5), CREAM, { at: [x + e * 0.475, 1.685, z + 0.03] });
    pilaster(b, x + e * 0.81, 1.39, 0.06, 0.52, z, PINK, { to: BLUSH });
    pilaster(b, x + e * 0.55, 1.39, 0.035, 0.5, z, PINK, { to: BLUSH });
  }
  cornice(b, x0, x1, 1.93, z, PINK, { to: BLUSH, out: 0.1 });
  // attic, parapet with urns, and the crest with its arms
  balusters(b, x0 + 0.02, x - 0.32, 2.02, z, 0.095, BLUSH, { posts: 3 });
  balusters(b, x + 0.32, x1 - 0.02, 2.02, z, 0.095, BLUSH, { posts: 3 });
  for (const e of [-1, 1]) for (const u of [0.83, 0.58]) b.add(G.lathe([[0.024, 0], [0.012, 0.025], [0.032, 0.06], [0.036, 0.085], [0.012, 0.11], [0, 0.13]], 7), PINK, { at: [x + e * u, 2.12, z], to: CREAM });
  b.add(G.extrude([[-0.33, 0], [0.33, 0], [0.31, 0.13], [0.2, 0.17], [0.15, 0.28], [0, 0.345], [-0.15, 0.28], [-0.2, 0.17], [-0.31, 0.13]], 0.11), PINK, { at: [x, 2.02, z - 0.01], to: BLUSH });
  b.add(G.tube([[-0.31, 0.14, 0], [-0.2, 0.18, 0], [-0.15, 0.29, 0], [0, 0.355, 0], [0.15, 0.29, 0], [0.2, 0.18, 0], [0.31, 0.14, 0]], 0.014, 18, 5), CREAM, { at: [x, 2.02, z + 0.03] });
  arms(b, x, 2.17, z + 0.06, 0.95);
  for (const e of [-1, 1]) {
    b.add(G.torus(0.045, 0.014, 4, 9), BLUSH, { at: [x + e * 0.25, 2.09, z + 0.05] });
    // figures leaning on the crest
    b.add(G.lathe([[0.045, 0], [0.036, 0.05], [0.022, 0.09], [0.028, 0.12], [0, 0.14]], 7), CREAM, { at: [x + e * 0.27, 2.15, z + 0.01], rot: [0, 0, e * 0.5] });
    b.add(G.sphere(0.02, 7, 5), CREAM, { at: [x + e * 0.2, 2.295, z + 0.01] });
  }
  box(b, '#c88f86', x, top + 0.02, z - 0.62, w - 0.1, 0.03, 1.0, '#e0aca0');
}

export function rosada(b, rand) {
  // granite pavement in front, then the fronts from left to right
  box(b, '#d8c4ba', 0, 0.012, 0.16, 6.16, 0.024, 0.34, '#f4e4da');
  const gallery = (n) => (x0, x1, z) => loggia(b, x0 + 0.02, x1 - 0.02, FIRST + 0.04, 0.52, z, n, rand);
  const pairs = (n) => (x0, x1, z) => {
    for (let i = 0; i < n; i++) for (const e of [-1, 1]) win(b, x0 + ((i + 0.5) / n) * (x1 - x0) + e * 0.055, FIRST + 0.14, 0.08, 0.38, rand, { z, arch: true, ...WIN, edge: 0.024, cols: 1 });
    balusters(b, x0 + 0.02, x1 - 0.02, FIRST + 0.02, z + 0.045, 0.08, BLUSH, { step: 0.052 });
  };
  wing(b, -3, -2.42, { z: 0.06, bays: 2, rand, upper: pairs(2), eaves: EAVES + 0.06 });
  mansard(b, -3, -2.42, 0.06, 0.4, 2);
  chimney(b, -2.86, EAVES + 0.2, -0.5, 0.44, ROSE, { pots: 3, to: PINK });
  wing(b, -2.42, -1.68, { bays: 4, rand, upper: gallery(5) });
  mansard(b, -2.42, -1.68, 0);
  domed(b, -1.68, -1.0, 0.07, rand);
  wing(b, -1.0, -0.2, { bays: 4, rand, upper: gallery(5), doors: [1] });
  mansard(b, -1.0, -0.2, 0);
  gatehouse(b, rand);
  wing(b, 1.53, 2.27, { bays: 3, rand, upper: pairs(3) });
  mansard(b, 1.53, 2.27, 0, 0.29, 3);
  domed(b, 2.27, 3, 0.07, rand, 3);
  for (const [x, z, pots] of [[-1.78, -0.62, 2], [-0.92, -0.75, 3], [-0.3, -0.6, 2], [1.66, -0.7, 3], [2.2, -0.62, 2]]) chimney(b, x, EAVES + 0.2, z, 0.36, ROSE, { pots, to: PINK });
  // the right flank, seen from the avenue
  b.sub({ at: [3, 0, -0.62], rot: [0, Math.PI / 2, 0] }, (p) => {
    for (let i = 0; i < 4; i++) {
      win(p, -0.48 + i * 0.32, 0.17, 0.12, 0.32, rand, { hood: 1, ...WIN });
      win(p, -0.48 + i * 0.32, FIRST + 0.13, 0.12, 0.4, rand, { arch: true, ...WIN });
    }
    cornice(p, -0.65, 0.65, FIRST - 0.075, 0, PINK, { to: BLUSH, out: 0.045 });
  });
  // the palms of the inner patio rise over the roofs
  for (const [x, z, s] of [[1.72, -1.2, 0.95], [2.05, -1.45, 1.1]]) palm(b, x, 0, z, s, 0.06, rand, 1.75);
}
