/**
 * The Metropolitan Cathedral on the Plaza de Armas: a stone front of three
 * portals between giant columns, a pediment under a curved gable with the cross
 * and saints, twin towers with columned belfries, octagonal lanterns and pale
 * cupolas, and the nave with its crossing dome behind. `b` casts shadows, `n`
 * does not. Uses kit.js, ./parts.js and the shared skins and shapes.
 */
import { G } from '../../kit.js';
import { shaft } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { cross, figure, opening, balustrade } from './parts.js';

const STONE = '#cdbfa6',
  HIGH = '#e9dfcc',
  TRIM = '#fbf1dc',
  SHADE = '#a99a80',
  LEAD = '#9fb4b8';

const wall = (b, x, y, z, w, h, d) => clad(b, 'stone', G.box(w, h, d, { base: true }), STONE, { at: [x, y, z - d / 2], to: HIGH });
function ledge(b, x, y, z, w, d, t = 0.05) {
  box(b, SHADE, x, y - t * 0.35, z - d / 2, w - 0.03, t * 0.5, d - 0.03, STONE);
  box(b, TRIM, x, y + t * 0.2, z - d / 2 + 0.01, w, t * 0.6, d + 0.02);
}
function column(n, x, y, z, r, h) {
  box(n, STONE, x, y + r * 0.8, z, r * 3, r * 1.6, r * 3, TRIM);
  n.add(shaft(r, r * 0.84, h - r * 4, 7), STONE, { at: [x, y + r * 1.6, z], to: TRIM });
  n.add(G.cyl(r * 1.45, r * 0.9, r * 1.6, 8), TRIM, { at: [x, y + h - r * 1.6, z] });
  box(n, TRIM, x, y + h - r * 0.4, z, r * 3, r * 0.8, r * 3);
}

function tower(b, n, x, z) {
  const W = 0.56;
  wall(b, x, 0.08, z, W, 1.3, W);
  opening(n, x, 0.3, z, 0.17, 0.36, { dark: '#33404e', to: '#8fb0c8' });
  opening(n, x, 0.84, z, 0.14, 0.3, { dark: '#33404e', to: '#8fb0c8' });
  for (const s of [-1, 1]) {
    box(n, STONE, x + s * 0.235, 0.72, z + 0.018, 0.075, 1.26, 0.04, TRIM);
    box(n, TRIM, x + s * 0.235, 1.29, z + 0.022, 0.1, 0.05, 0.055);
  }
  box(n, TRIM, x, 0.76, z + 0.012, W, 0.03, 0.04);
  ledge(b, x, 1.38, z + 0.03, W + 0.1, W + 0.06, 0.07);
  for (let i = 0; i < 9; i++) box(n, TRIM, x + (i / 8 - 0.5) * W, 1.34, z + 0.04, 0.03, 0.03, 0.04);
  // belfry: an arch on each face, columns at the corners, urns above
  const y = 1.43,
    V = 0.46,
    c = z - W / 2;
  wall(b, x, y, c + V / 2, V, 0.55, V);
  for (const [a, u, v] of [[0, 0, V / 2], [Math.PI / 2, V / 2, 0], [-Math.PI / 2, -V / 2, 0]]) opening(n, x + u, y + 0.07, c + v, 0.19, 0.38, { turn: a, louvres: 4 });
  n.add(G.lathe([[0.075, 0], [0.066, 0.02], [0.05, 0.08], [0.03, 0.1], [0, 0.105]], 9), '#8a6a34', { at: [x, y + 0.27, c + V / 2 + 0.02], scale: [1, 1, 0.4], mat: 'metal' });
  for (const s of [-1, 1]) for (const f of [0, 1]) column(n, x + s * (V / 2 - 0.005 + f * 0.012), y, c + V / 2 - f * 0.1 + 0.02, 0.026, 0.54);
  ledge(b, x, y + 0.6, c + V / 2 + 0.05, V + 0.14, V + 0.1, 0.07);
  for (const s of [-1, 1]) for (const e of [-1, 1]) n.add(G.lathe([[0.02, 0], [0.03, 0.03], [0.02, 0.06], [0.008, 0.09], [0, 0.12]], 7), STONE, { at: [x + s * 0.23, y + 0.64, c + e * 0.23], to: TRIM });
  // octagonal lantern, cupola, small turret and cross
  const o = y + 0.65;
  n.add(G.cyl(0.19, 0.21, 0.07, 8, { base: true }), STONE, { at: [x, o, c], rot: [0, Math.PI / 8, 0], to: TRIM });
  clad(b, 'stone', G.cyl(0.165, 0.17, 0.32, 8, { base: true }), STONE, { at: [x, o + 0.07, c], rot: [0, Math.PI / 8, 0], to: HIGH });
  for (let i = -2; i < 3; i++) {
    const a = (i * Math.PI) / 4;
    opening(n, x + Math.sin(a) * 0.155, o + 0.11, c + Math.cos(a) * 0.155, 0.055, 0.2, { turn: a, key: false });
    const e = a + Math.PI / 8;
    n.add(G.cyl(0.013, 0.015, 0.29, 6, { base: true, open: true }), TRIM, { at: [x + Math.sin(e) * 0.182, o + 0.07, c + Math.cos(e) * 0.182] });
  }
  n.add(G.cyl(0.215, 0.19, 0.05, 8), TRIM, { at: [x, o + 0.4, c], rot: [0, Math.PI / 8, 0] });
  b.add(G.lathe([[0.19, 0], [0.185, 0.06], [0.155, 0.15], [0.1, 0.22], [0.045, 0.255], [0.03, 0.27]], 16), LEAD, { at: [x, o + 0.425, c], to: '#e0ebea' });
  for (let i = -3; i < 4; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    n.add(G.tube([0, 0.07, 0.155, 0.225, 0.262].map((v, k) => [x + Math.sin(a) * [0.194, 0.187, 0.158, 0.102, 0.045][k], o + 0.425 + v, c + Math.cos(a) * [0.194, 0.187, 0.158, 0.102, 0.045][k]]), 0.007, 6, 4), '#7f979c', { to: '#eef5f4' });
  }
  n.add(G.cyl(0.036, 0.042, 0.09, 8, { base: true }), TRIM, { at: [x, o + 0.69, c] });
  n.add(G.cone(0.05, 0.08, 8, { base: true }), LEAD, { at: [x, o + 0.78, c], to: '#e0ebea' });
  cross(n, x, o + 0.85, c, 0.95);
}

export function cathedral(b, n, x, z) {
  const W = 1.22;
  // steps and platform
  box(b, '#c4b698', x, 0.04, z - 0.95, 2.5, 0.08, 2.2, '#ddd0b6');
  for (let i = 0; i < 3; i++) box(n, '#d3c6ac', x, 0.065 - i * 0.025, z + 0.19 + i * 0.05, 1.5 + i * 0.1, 0.026, 0.12, '#efe5d0');
  for (const s of [-1, 1]) tower(b, n, x + s * 0.88, z + 0.03);
  wall(b, x, 0.08, z, W, 1.12, 1.9);
  // three portals: carved doors under fanlights, saints above the outer two
  for (const [u, w, h] of [[0, 0.24, 0.56], [-0.39, 0.17, 0.42], [0.39, 0.17, 0.42]]) {
    opening(n, x + u, 0.09, z, w, h, { frame: TRIM, dark: '#4c2c1c', to: '#7f5030' });
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) box(n, '#9c6a42', x + u + s * w * 0.24, 0.17 + k * 0.1, z + 0.02, w * 0.32, 0.066, 0.012, '#b98658');
    box(n, '#2d1a12', x + u, 0.09 + (h - w / 2) / 2, z + 0.024, 0.008, h - w / 2, 0.01);
    box(n, TRIM, x + u, 0.09 + h - w / 2, z + 0.024, w, 0.016, 0.016);
    if (u) {
      opening(n, x + u, 0.7, z, 0.1, 0.27, { dark: '#6d6458', to: '#9a8f7e' });
      figure(n, x + u, 0.7, z + 0.03, 0.72);
    }
  }
  n.add(G.torus(0.105, 0.02, 5, 20), TRIM, { at: [x, 0.89, z + 0.012] });
  n.add(G.cyl(0.095, 0.095, 0.014, 18), '#31506e', { at: [x, 0.89, z + 0.005], rot: [Math.PI / 2, 0, 0], to: '#c4624a' });
  for (let i = 0; i < 6; i++) n.add(G.box(0.008, 0.19, 0.008), TRIM, { at: [x, 0.89, z + 0.016], rot: [0, 0, (i * Math.PI) / 6] });
  for (const u of [-0.55, -0.235, 0.235, 0.55]) column(n, x + u, 0.08, z + 0.075, 0.036, 1.05);
  // entablature with triglyphs, then the pediment
  box(b, STONE, x, 1.175, z + 0.04, W + 0.06, 0.09, 0.2, HIGH);
  for (let i = 0; i < 17; i++) box(n, TRIM, x + (i / 16 - 0.5) * W, 1.18, z + 0.145, 0.03, 0.05, 0.012);
  box(b, TRIM, x, 1.24, z + 0.05, W + 0.14, 0.04, 0.26);
  b.add(G.extrude([[-0.68, 0], [0.68, 0], [0, 0.28]], 0.2), STONE, { at: [x, 1.255, z + 0.03], to: HIGH });
  for (const s of [-1, 1]) n.add(G.box(0.76, 0.034, 0.27), TRIM, { at: [x + s * 0.345, 1.41, z + 0.045], rot: [0, 0, -s * 0.39] });
  n.add(G.sphere(0.065, 9, 7), TRIM, { at: [x, 1.355, z + 0.125], scale: [1.3, 0.8, 0.35] });
  for (const s of [-1, 1]) for (let i = 1; i < 4; i++) n.add(G.torus(0.03 - i * 0.004, 0.009, 4, 8), TRIM, { at: [x + s * (0.06 + i * 0.085), 1.33 - i * 0.012, z + 0.133] });
  // the curved gable over it, with the cross, scrolls and saints
  wall(b, x, 1.24, z - 0.1, 0.86, 0.26, 0.2);
  b.add(G.cyl(0.43, 0.43, 0.2, 28), STONE, { at: [x, 1.49, z - 0.2], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.62], to: HIGH });
  n.add(G.torus(0.42, 0.028, 5, 24, Math.PI), TRIM, { at: [x, 1.49, z - 0.09], scale: [1, 0.62, 1.4] });
  n.add(G.sphere(0.075, 9, 7), HIGH, { at: [x, 1.63, z - 0.1], scale: [1.4, 1, 0.4], to: TRIM });
  cross(n, x, 1.56, z - 0.05, 1.0, '#c9b68e');
  box(n, TRIM, x, 1.78, z - 0.2, 0.16, 0.05, 0.16);
  figure(n, x, 1.8, z - 0.2, 1.05);
  for (const s of [-1, 1]) {
    box(n, STONE, x + s * 0.55, 1.31, z - 0.05, 0.1, 0.12, 0.12, TRIM);
    figure(n, x + s * 0.55, 1.37, z - 0.05, 0.9);
    balustrade(n, x + s * 0.88 - 0.24, x + s * 0.88 + 0.24, 1.42, z + 0.09, { h: 0.08, gap: 0.05, light: TRIM, dark: STONE });
  }
  // nave roof and the dome over the crossing
  clad(b, 'slate', G.prism(1.26, 0.3, 1.7), '#6f7c84', { at: [x, 1.2, z - 1.05], to: '#aab6bb' });
  clad(b, 'stone', G.cyl(0.3, 0.32, 0.55, 12, { base: true }), STONE, { at: [x, 1.35, z - 1.35], to: HIGH });
  for (let i = -2; i < 3; i++) opening(n, x + 0.302 * Math.sin(i * 0.52), 1.6, z - 1.35 + 0.302 * Math.cos(i * 0.52), 0.07, 0.2, { turn: i * 0.52, key: false });
  n.add(G.cyl(0.35, 0.33, 0.04, 16), TRIM, { at: [x, 1.91, z - 1.35] });
  clad(b, 'copper', G.lathe([[0.32, 0], [0.31, 0.1], [0.25, 0.24], [0.15, 0.34], [0.05, 0.39], [0.04, 0.4]], 18), '#5f9c8c', { at: [x, 1.93, z - 1.35], to: '#a9d2c2' });
  n.add(G.cyl(0.05, 0.06, 0.14, 8, { base: true }), TRIM, { at: [x, 2.32, z - 1.35] });
  n.add(G.cone(0.07, 0.1, 8, { base: true }), '#5f9c8c', { at: [x, 2.46, z - 1.35], to: '#a9d2c2' });
  cross(n, x, 2.55, z - 1.35, 0.9);
}
