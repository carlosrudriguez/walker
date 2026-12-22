/**
 * The Plaza de la Ciudadanía before La Moneda: pale paving, two long water
 * mirrors with low jets, lawns, orange trees and palms, the bronze of Allende,
 * the guards at the gate, and the mast of the Bicentennial flag with the row of
 * smaller flags beside it. Then the Parque Forestal with its fountain, path,
 * benches and plane trees in green and ochre. `b` casts shadows, `n` does not.
 * Uses kit.js, ./parts.js, ./armas.js and the shared planting and skins.
 */
import { G, PROPS } from '../../kit.js';
import { FRESH, MID, tree } from '../shared/plants.js';
import { palm } from '../shared/palms.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { lawn } from './armas.js';
import { figure, folk, rod } from './parts.js';

const TRIM = '#fbf2e0';
export const OCHRE = [['#a8721c', '#ecc452'], ['#b5802a', '#f2d468'], ['#96682a', '#d8a83c']];

// A clipped orange tree in a square tub.
function orange(b, n, x, z, rand, s = 1) {
  box(b, '#b9a680', x, 0.06 * s, z, 0.13 * s, 0.12 * s, 0.13 * s, '#efe0bf');
  n.add(G.cyl(0.013 * s, 0.017 * s, 0.17 * s, 5, { base: true }), '#6b4a32', { at: [x, 0.12 * s, z], to: '#8d6a48' });
  clad(b, 'leaf', G.ico(0.115 * s, 1), '#2f7a34', { at: [x, 0.35 * s, z], to: '#8cc450' });
  for (let i = 0; i < 9; i++) {
    const a = -1.3 + (i / 8) * 2.6,
      e = -0.4 + rand() * 1.2;
    n.add(G.ico(0.017 * s, 0), '#ff8a1c', { at: [x + 0.112 * s * Math.sin(a) * Math.cos(e), 0.35 * s + 0.112 * s * Math.sin(e), z + 0.112 * s * Math.cos(a) * Math.cos(e)] });
  }
}

function mirror(b, n, x, z, w) {
  box(b, '#c6b89c', x, 0.035, z, w + 0.12, 0.07, 0.34, '#efe4cc');
  n.add(G.box(w, 0.008, 0.24), '#3f8fc0', { at: [x, 0.073, z], to: '#3f8fc0' });
  // the sky and the palace lie in the water as soft bars of light
  for (let i = 0; i < 9; i++) n.add(G.box(w * (0.05 + ((i * 37) % 11) * 0.008), 0.002, 0.014), i % 3 ? '#a9d8f2' : '#f4f0e2', { at: [x + (((i * 53) % 17) / 17 - 0.5) * w * 0.86, 0.079, z - 0.09 + ((i * 29) % 9) * 0.022] });
  for (let i = 0; i < 6; i++) {
    const u = x + ((i + 0.5) / 6 - 0.5) * w;
    n.add(G.cone(0.011, 0.13, 5, { base: true, open: true }), '#f4fcff', { at: [u, 0.075, z] });
    n.add(G.torus(0.026, 0.0035, 3, 9), '#ffffff', { at: [u, 0.081, z], rot: [Math.PI / 2, 0, 0], scale: [1.3, 0.8, 1] });
  }
}

/** The square in front of a palace centred on x, whose steps end at z. */
export function ciudadania(b, n, x, z, rand) {
  box(n, '#d8cbb0', x, 0.004, z + 0.42, 5.9, 0.008, 1.15, '#d8cbb0');
  for (let i = -9; i <= 9; i++) box(n, '#bfae90', x + i * 0.31, 0.009, z + 0.42, 0.012, 0.004, 1.15);
  for (const s of [-1, 1]) {
    mirror(b, n, x + s * 1.66, z + 0.33, 1.95);
    lawn(n, x + s * 1.66 - 1.0, x + s * 1.66 + 1.0, z + 0.62, z + 0.84);
    for (let i = 0; i < 5; i++) orange(b, n, x + s * (0.72 + i * 0.47), z + 0.02, rand, 0.86);
    for (let i = 0; i < 3; i++) palm(n, x + s * (0.84 + i * 0.82), 0.02, z + 0.73, 0.43, 0.02 * s, rand, 1.15, { light: true, trunk: 0.6, lush: true });
    for (let i = 0; i < 9; i++) n.add(G.ico(0.032, 0), ['#d8504a', '#f2c230', '#f4efe4'][i % 3], { at: [x + s * 1.66 + (i / 8 - 0.5) * 1.9, 0.06, z + 0.82], to: '#7fb04a' });
  }
  // Allende, walking forward on a tall block
  const [u, w] = [x - 2.92, z + 0.12];
  box(b, '#cbbd9f', u, 0.15, w, 0.2, 0.3, 0.2, TRIM);
  box(n, '#5a4a3c', u, 0.17, w + 0.102, 0.11, 0.07, 0.004);
  figure(b, u, 0.3, w, 0.95, '#3f5a4c', '#86a890');
  // sentries in green and white beside the gate
  for (const s of [-1, 1]) {
    const g = x + s * 0.3;
    n.add(G.cyl(0.02, 0.022, 0.1, 6, { base: true }), '#f4f1e8', { at: [g, 0.07, z + 0.02] });
    n.add(G.cyl(0.028, 0.032, 0.11, 7, { base: true }), '#3f5c3c', { at: [g, 0.16, z + 0.02], to: '#6d8c5c' });
    n.add(G.sphere(0.022, 7, 5), '#c98f66', { at: [g, 0.295, z + 0.02] });
    n.add(G.cyl(0.03, 0.026, 0.02, 9), '#3f5c3c', { at: [g, 0.315, z + 0.02] });
    rod(n, [g + s * 0.04, 0.08, z + 0.04], [g + s * 0.04, 0.36, z + 0.04], 0.004, '#4a3424');
  }
}

export const MAST = 3.72;
/** The mast on its round of steps; the cloth is added and moved by the skyline. */
export function flagpole(b, n, x, z) {
  for (let i = 0; i < 3; i++) b.add(G.cyl(0.24 - i * 0.055, 0.26 - i * 0.055, 0.04, 20, { base: true }), '#c4b598', { at: [x, i * 0.04, z], to: '#f0e6d0' });
  b.add(G.cyl(0.05, 0.075, 0.12, 12, { base: true }), '#cdbd9e', { at: [x, 0.12, z], to: TRIM });
  b.add(G.cyl(0.018, 0.036, MAST - 0.2, 10, { base: true }), '#dfe5e9', { at: [x, 0.2, z], to: '#ffffff' });
  n.add(G.sphere(0.04, 10, 7), '#e2b84a', { at: [x, MAST + 0.03, z], mat: 'metal' });
  for (let i = 0; i < 12; i++) n.add(G.ico(0.034, 0), i % 2 ? '#d8303a' : '#f4f1e8', { at: [x + 0.3 * Math.sin(i * 0.524), 0.03, z + 0.3 * Math.cos(i * 0.524)], to: '#7fb04a' });
}

/** The park between x0 and x1, from z1 back to z0. */
export function forestal(b, n, x0, x1, z0, z1, rand) {
  const x = (x0 + x1) / 2,
    z = (z0 + z1) / 2;
  lawn(n, x0, x1, z0, z1);
  box(n, '#d9c8a2', x, 0.05, z, 0.26, 0.008, z1 - z0, '#d9c8a2');
  box(n, '#d9c8a2', x, 0.05, z + 0.1, x1 - x0, 0.008, 0.2, '#d9c8a2');
  // the fountain: basin, shell and a cherub under the jet
  const f = z + 0.12;
  b.add(G.cyl(0.29, 0.32, 0.1, 20, { base: true }), '#bfae8c', { at: [x, 0.04, f], to: '#f2e7cf' });
  n.add(G.cyl(0.26, 0.26, 0.01, 20), '#3f94c2', { at: [x, 0.142, f], to: '#b8e2f4' });
  b.add(G.lathe([[0.05, 0], [0.028, 0.06], [0.03, 0.14], [0.13, 0.185], [0.135, 0.2], [0.03, 0.195], [0.024, 0.25], [0.06, 0.275], [0.06, 0.285], [0, 0.285]], 14), '#cbbb9a', { at: [x, 0.13, f], to: TRIM });
  for (let i = -2; i < 3; i++) {
    const [u, v] = [Math.sin(i * 0.8), Math.cos(i * 0.8)];
    n.add(G.tube([[x + u * 0.1, 0.33, f + v * 0.1], [x + u * 0.17, 0.32, f + v * 0.17], [x + u * 0.2, 0.15, f + v * 0.2]], 0.0065, 6, 4), '#f4fcff');
  }
  n.add(G.cone(0.016, 0.2, 6, { base: true, open: true }), '#f4fcff', { at: [x, 0.41, f] });
  for (const s of [-1, 1]) {
    n.sub({ at: [x + s * 0.42, 0.045, f + 0.1], scale: 0.62 }, (p) => PROPS.bench(p, 0, 0, { rot: -s * 0.7 }));
    for (let i = 0; i < 7; i++) n.add(G.ico(0.03, 0), ['#e2574c', '#f6c14a', '#fff4e4', '#d8709a'][i % 4], { at: [x + s * (0.2 + i * 0.12), 0.07, z1 - 0.05], to: '#7fb04a' });
  }
  const trees = [[0.12, 0.18, 0.92, 0], [0.9, 0.12, 0.86, 1], [0.07, 0.72, 1.0, 1], [0.94, 0.8, 1.02, 0], [0.7, 0.96, 0.84, 1], [0.28, 0.98, 0.8, 0]];
  for (const [u, v, s, dry] of trees) tree(b, x0 + u * (x1 - x0), 0.03, z1 - v * (z1 - z0), s, rand, { crown: dry ? OCHRE : rand() < 0.5 ? MID : FRESH });
  // fallen leaves in the grass
  for (let i = 0; i < 60; i++) n.add(G.box(0.022, 0.004, 0.016), ['#d8a83c', '#b8742a', '#ecc452'][i % 3], { at: [x0 + rand() * (x1 - x0), 0.049, z0 + rand() * (z1 - z0)], rot: [0, rand() * 3, 0] });
  for (let i = 0; i < 8; i++) folk(n, x + (i % 2 ? 1 : -1) * (0.42 + rand() * 0.42), 0.045, z + 0.2 + rand() * 0.45, rand);
}
