/**
 * Cerro Santa Lucía: a rocky, wooded knoll ringed with crenellated walls, the
 * ochre arcades of the Hidalgo castle on its shoulder, the round lookout and flag
 * on the summit, paths with lamps, and at its foot the yellow Neptune terrace
 * with its triumphal arch, fountain and twin curving stairs. `b` casts shadows,
 * `n` does not. Uses kit.js, ./parts.js and the shared shapes, skins and plants.
 */
import { G } from '../../kit.js';
import { curve, hill, mix } from '../shared/shapes.js';
import { clump, cypress, farTree, loose, MID, DEEP } from '../shared/plants.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { balustrade, figure, opening, rod } from './parts.js';

const WALL = '#c0a47a',
  WALL_HIGH = '#ecd8ae',
  OCHRE = '#dd9a34',
  OCHRE_HIGH = '#f6c662',
  TRIM = '#fff4dc';
const H = 2.05;

export function santaLucia(b, n, x, z, rand) {
  const surface = hill(b, {
    x, z, rx: 1.72, rz: 1.5, h: H, seed: 5, rough: 0.09, rings: 13, sides: 34,
    profile: curve([[0, 1], [0.16, 0.93], [0.2, 0.83], [0.42, 0.73], [0.47, 0.6], [0.72, 0.47], [0.77, 0.34], [1, 0.2]]),
    paint: (a, v, r) => {
      const scar = Math.sin(a * 7 + v * 9) + Math.sin(a * 3.1 - v * 14);
      return scar > 0.65 ? mix('#8d7a66', '#cdb79a', r()) : mix('#3a6a34', '#7ea04c', r() * 0.8 + v * 0.2);
    },
  });
  // crenellated walls along three contours, with round bastions
  for (const [v, steps, tall] of [[0.18, 26, 0.17], [0.445, 20, 0.16], [0.745, 13, 0.15]]) {
    for (let i = 0; i < steps; i++) {
      const [p, q] = [surface(-1.45 + (2.9 * i) / steps, v, 0.03), surface(-1.45 + (2.9 * (i + 1)) / steps, v, 0.03)],
        turn = -Math.atan2(q[2] - p[2], q[0] - p[0]),
        len = Math.hypot(q[0] - p[0], q[2] - p[2]);
      const [u, w] = [(p[0] + q[0]) / 2, (p[2] + q[2]) / 2];
      clad(b, 'stone', G.box(len + 0.015, tall, 0.07), WALL, { at: [u, p[1] + 0.02, w], rot: [0, turn, 0], to: WALL_HIGH });
      n.add(G.box(len * 0.52, 0.05, 0.075), WALL_HIGH, { at: [u, p[1] + tall / 2 + 0.042, w], rot: [0, turn, 0] });
    }
    for (const a of [-1.12, 0.95]) {
      const p = surface(a + v * 0.4, v, 0.05);
      clad(b, 'stone', G.cyl(0.1, 0.115, tall + 0.16, 10, { base: true }), WALL, { at: [p[0], p[1] - 0.09, p[2]], to: WALL_HIGH });
      for (let i = 0; i < 7; i++) n.add(G.box(0.034, 0.045, 0.03), WALL_HIGH, { at: [p[0] + 0.085 * Math.sin(i * 0.9 - 2.7), p[1] + tall + 0.09, p[2] + 0.085 * Math.cos(i * 0.9 - 2.7)], rot: [0, i * 0.9 - 2.7, 0] });
    }
  }
  castle(b, n, ...surface(-0.5, 0.45, -0.3));
  lookout(b, n, x - 0.05, H - 0.04, z);
  // woods on every terrace, lighter towards the sun, with cypresses by the stairs
  for (const [v0, v1, count] of [[0.02, 0.15, 13], [0.22, 0.4, 24], [0.5, 0.7, 17], [0.8, 0.94, 7]])
    for (let i = 0; i < count; i++) {
      const a = -1.5 + (3 * (i + rand())) / count,
        v = v0 + rand() * (v1 - v0),
        p = surface(a, v);
      if (v > 0.35 && v < 0.75 && a > -1.0 && a < 0.12) continue; // the castle's own terrace
      if (v < 0.2 && Math.abs(p[0] - x) < 0.78) continue; // behind the Neptune terrace
      if (p[0] - x > 1.0 && v < 0.6) continue; // behind the Portal
      const s = 0.13 + rand() * 0.07;
      if (i % 6 === 2) cypress(n, p[0], p[1] - 0.02, p[2], 0.3 + rand() * 0.1);
      else if (i % 5 === 4) farTree(n, p[0], p[1], p[2], 0.42 + rand() * 0.1, rand, MID);
      else {
        clump(n, p[0], p[1] + s * 0.55, p[2], s, rand() < 0.45 ? DEEP : MID, rand, 1.05);
        clump(n, p[0] + s * 0.7, p[1] + s * 0.3, p[2] + s * 0.3, s * 0.7, MID, rand);
        if (i % 2) loose(n, [[p[0], p[1] + s * 0.55, p[2], s]], 12, 0.012, MID, rand);
      }
    }
  neptune(b, n, x, z + 1.62, rand);
}

// The Hidalgo castle: two storeys of ochre arches between corner towers.
function castle(b, n, x, y, z) {
  const W = 0.86;
  clad(b, 'plaster', G.box(W, 0.44, 0.34, { base: true }), OCHRE, { at: [x, y, z + 0.13], to: OCHRE_HIGH });
  for (let i = 0; i < 7; i++) opening(n, x + ((i + 0.5) / 7 - 0.5) * W * 0.96, y + 0.03, z + 0.3, 0.07, 0.17, { frame: TRIM, dark: '#5c3a22', to: '#a86c34', key: false });
  for (let i = 0; i < 7; i++) opening(n, x + ((i + 0.5) / 7 - 0.5) * W * 0.96, y + 0.27, z + 0.3, 0.05, 0.11, { frame: TRIM, key: false });
  box(n, TRIM, x, y + 0.235, z + 0.3, W + 0.02, 0.018, 0.05);
  box(n, TRIM, x, y + 0.45, z + 0.13, W + 0.05, 0.025, 0.4);
  for (let i = 0; i < 11; i++) box(n, OCHRE_HIGH, x + (i / 10 - 0.5) * W, y + 0.485, z + 0.3, 0.045, 0.05, 0.04);
  for (const s of [-1, 1]) {
    clad(b, 'plaster', G.cyl(0.1, 0.11, 0.6, 10, { base: true }), OCHRE, { at: [x + (s * W) / 2, y, z + 0.25], to: OCHRE_HIGH });
    opening(n, x + (s * W) / 2, y + 0.36, z + 0.352, 0.045, 0.12, { frame: TRIM, key: false });
    n.add(G.cyl(0.12, 0.11, 0.03, 10), TRIM, { at: [x + (s * W) / 2, y + 0.6, z + 0.25] });
    for (let i = 0; i < 7; i++) n.add(G.box(0.036, 0.05, 0.03), OCHRE_HIGH, { at: [x + (s * W) / 2 + 0.1 * Math.sin(i * 0.9 - 2.7), y + 0.64, z + 0.25 + 0.1 * Math.cos(i * 0.9 - 2.7)], rot: [0, i * 0.9 - 2.7, 0] });
  }
  clad(b, 'tile', G.prism(0.34, 0.12, W - 0.2), '#a8543c', { at: [x, y + 0.46, z + 0.1], rot: [0, Math.PI / 2, 0], to: '#d98a66' });
}

// Summit: a square keep with a round turret, battlements and the flag.
function lookout(b, n, x, y, z) {
  clad(b, 'stone', G.box(0.5, 0.26, 0.36, { base: true }), WALL, { at: [x, y, z], to: WALL_HIGH });
  for (let i = 0; i < 6; i++) box(n, WALL_HIGH, x + (i / 5 - 0.5) * 0.46, y + 0.285, z + 0.165, 0.048, 0.055, 0.035);
  opening(n, x - 0.09, y + 0.03, z + 0.18, 0.08, 0.17, { frame: TRIM, dark: '#4a3424', key: false });
  clad(b, 'stone', G.cyl(0.12, 0.13, 0.46, 12, { base: true }), WALL, { at: [x + 0.17, y, z + 0.1], to: WALL_HIGH });
  n.add(G.cyl(0.145, 0.125, 0.035, 12), WALL_HIGH, { at: [x + 0.17, y + 0.47, z + 0.1] });
  for (let i = 0; i < 9; i++) n.add(G.box(0.036, 0.05, 0.03), WALL_HIGH, { at: [x + 0.17 + 0.125 * Math.sin(i * 0.7), y + 0.51, z + 0.1 + 0.125 * Math.cos(i * 0.7)], rot: [0, i * 0.7, 0] });
  for (const u of [-0.05, 0.05]) box(n, '#3a2f2a', x + 0.17 + u, y + 0.3, z + 0.224, 0.014, 0.08, 0.012);
  rod(n, [x - 0.12, y + 0.26, z], [x - 0.12, y + 0.86, z], 0.007, '#f0f2f3');
  // the flag, blown out in three soft folds
  for (let i = 0; i < 6; i++) {
    const u = x - 0.095 + i * 0.042,
      w = z + 0.014 * Math.sin(i * 1.5);
    box(n, '#d52b1e', u, y + 0.72, w, 0.043, 0.075, 0.006);
    box(n, i < 2 ? '#0039a6' : '#ffffff', u, y + 0.795, w, 0.043, 0.075, 0.006);
  }
  box(n, '#ffffff', x - 0.075, y + 0.795, z + 0.012, 0.018, 0.018, 0.004);
}

// The Neptune terrace: arch of triumph on a balustraded platform over the fountain.
function neptune(b, n, x, z, rand) {
  const plaster = (u, y, w, h, d, back) => clad(b, 'plaster', G.box(w, h, d, { base: true }), OCHRE, { at: [x + u, y, z - back - d / 2], to: OCHRE_HIGH });
  const pillar = (u, y, h, r, front) => {
    box(n, TRIM, x + u, y + r, front, r * 3.2, r * 2, r * 3.2);
    n.add(G.cyl(r * 0.86, r, h - r * 4, 8, { base: true, open: true }), '#f0dfba', { at: [x + u, y + r * 2, front], to: TRIM });
    box(n, TRIM, x + u, y + h - r, front, r * 3.1, r * 2, r * 3.1);
  };
  // lower storey: niches, pilasters and the grotto
  plaster(0, 0, 1.36, 0.5, 0.5, 0.1);
  opening(n, x, 0.08, z - 0.1, 0.26, 0.36, { frame: TRIM, dark: '#4a5a5c', to: '#7f9c98' });
  for (const s of [-1, 1]) {
    opening(n, x + s * 0.41, 0.1, z - 0.1, 0.13, 0.28, { frame: TRIM, dark: '#8a6430', to: '#c08c3c' });
    figure(n, x + s * 0.41, 0.1, z - 0.07, 0.72);
    for (const u of [0.24, 0.58]) pillar(s * u, 0.03, 0.46, 0.027, z - 0.065);
  }
  box(n, TRIM, x, 0.51, z - 0.32, 1.44, 0.04, 0.56);
  balustrade(n, x - 0.68, x + 0.68, 0.53, z - 0.08, { h: 0.1, gap: 0.05, light: TRIM, dark: '#ead6a8', urns: 4 });
  // upper storey: the arch with a curved pediment and small dome
  plaster(0, 0.52, 0.72, 0.52, 0.26, 0.28);
  opening(n, x, 0.55, z - 0.28, 0.25, 0.42, { frame: TRIM, dark: '#5a6f58', to: '#b9cfa4' });
  for (const s of [-1, 1]) for (const u of [0.2, 0.31]) pillar(s * u, 0.53, 0.47, 0.026, z - 0.245);
  box(b, TRIM, x, 1.05, z - 0.4, 0.82, 0.045, 0.36);
  n.add(G.cyl(0.3, 0.3, 0.2, 20), OCHRE_HIGH, { at: [x, 1.07, z - 0.36], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.5] });
  n.add(G.torus(0.3, 0.022, 4, 18, Math.PI), TRIM, { at: [x, 1.07, z - 0.25], scale: [1, 0.5, 1] });
  n.add(G.sphere(0.05, 8, 6), TRIM, { at: [x, 1.14, z - 0.255], scale: [1.2, 1, 0.4] });
  for (const s of [-1, 1]) figure(n, x + s * 0.34, 1.07, z - 0.34, 0.62);
  figure(n, x, 1.22, z - 0.36, 0.78);
  // Neptune over the basin with his trident, jets and falling water
  n.add(G.ico(0.09, 1), '#8f8a80', { at: [x, 0.12, z + 0.02], scale: [1.3, 0.9, 0.9], to: '#cfc8ba' });
  figure(n, x, 0.18, z + 0.02, 0.82, '#5f7f70', '#a9c6b4');
  rod(n, [x + 0.06, 0.18, z + 0.05], [x + 0.075, 0.5, z + 0.05], 0.005, '#d8b04a');
  for (const u of [-0.018, 0, 0.018]) rod(n, [x + 0.075 + u, 0.49, z + 0.05], [x + 0.076 + u, 0.54, z + 0.05], 0.004, '#d8b04a');
  b.add(G.cyl(0.46, 0.49, 0.09, 24, { base: true }), '#d2bd92', { at: [x, 0, z + 0.14], scale: [1, 1, 0.52], to: TRIM });
  n.add(G.cyl(0.42, 0.42, 0.012, 24), '#3f94c2', { at: [x, 0.092, z + 0.14], scale: [1, 1, 0.5], to: '#bfe6f6' });
  for (const u of [-0.28, -0.15, 0.15, 0.28]) {
    n.add(G.tube([[x + u * 0.35, 0.16, z + 0.06], [x + u * 0.7, 0.27, z + 0.12], [x + u, 0.1, z + 0.2]], 0.0065, 7, 4), '#f4fcff');
    n.add(G.torus(0.024, 0.003, 3, 9), '#ffffff', { at: [x + u, 0.101, z + 0.2], rot: [Math.PI / 2, 0, 0] });
  }
  // twin stairs that curve up and back to the terrace
  for (const s of [-1, 1]) {
    const at = (k) => [x + s * (0.62 + 0.36 * Math.sin(k * 2.2)), k * 0.5, z + 0.22 - k * 0.62];
    for (let i = 0; i < 11; i++) {
      const p = at(i / 10);
      box(b, '#d8c49a', p[0], p[1] / 2 + 0.022, p[2], 0.27, p[1] + 0.044, 0.085, TRIM);
    }
    for (const side of [-0.14, 0.14]) for (let i = 0; i < 10; i++) {
      const p = at(i / 10),
        q = at((i + 1) / 10);
      rod(n, [p[0] + side, p[1] + 0.13, p[2]], [q[0] + side, q[1] + 0.13, q[2]], 0.012, TRIM);
      n.add(G.cyl(0.009, 0.014, 0.1, 5, { base: true, open: true }), '#ead6a8', { at: [p[0] + side, p[1] + 0.03, p[2]], to: TRIM });
    }
    const foot = at(0);
    for (const side of [-0.15, 0.15]) {
      box(b, OCHRE, foot[0] + side, 0.09, foot[2] + 0.03, 0.07, 0.18, 0.07, OCHRE_HIGH);
      n.add(G.lathe([[0.02, 0], [0.036, 0.03], [0.03, 0.05]], 8), TRIM, { at: [foot[0] + side, 0.18, foot[2] + 0.03] });
      n.add(G.ico(0.036, 0), side * s > 0 ? '#5f9440' : '#d8504a', { at: [foot[0] + side, 0.25, foot[2] + 0.03], rot: [rand() * 3, 0, 0], to: '#9cc25a' });
    }
  }
}
