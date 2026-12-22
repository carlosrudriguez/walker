/**
 * The street before Santiago's skyline: patterned paving still wet in places,
 * slim LED lamps, the green newspaper kiosk with its rows of magazines, a bus
 * shelter with people waiting, benches, plane trees in their gratings, a cart
 * with roasted peanuts, bicycles and pigeons. Everything stands on y = 0.
 * `b` casts shadows, `n` does not. Uses kit.js, ./parts.js and shared planting.
 */
import { G, PROPS } from '../../kit.js';
import { FRESH, MID, tree } from '../shared/plants.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { OCHRE } from './plaza.js';
import { awning } from './blocks.js';
import { folk, rod } from './parts.js';

const STEEL = '#3f4854';

export function lamp(b, n, x, z, h = 1.02) {
  n.add(G.cyl(0.032, 0.042, 0.07, 8, { base: true }), '#2f3742', { at: [x, 0, z] });
  b.add(G.cyl(0.011, 0.02, h, 7, { base: true }), '#3a4450', { at: [x, 0, z], to: '#7c8894' });
  for (const s of [-1, 1]) {
    n.add(G.tube([[x, h - 0.1, z], [x + s * 0.06, h + 0.01, z], [x + s * 0.2, h + 0.03, z]], 0.009, 5, 4), '#7c8894');
    n.add(G.box(0.17, 0.022, 0.06), '#e8edf0', { at: [x + s * 0.24, h + 0.035, z] });
    n.add(G.box(0.12, 0.006, 0.04), '#fff5d6', { at: [x + s * 0.24, h + 0.021, z], mat: 'glow' });
  }
  // banner of the season
  box(n, '#f4efe4', x + 0.055, h - 0.3, z, 0.075, 0.2, 0.006);
  n.add(G.ico(0.022, 0), '#d8402f', { at: [x + 0.055, h - 0.27, z + 0.004], scale: [1, 1, 0.2] });
}

export function kiosk(b, n, x, z) {
  const GREEN = '#1f5c46',
    LIGHT = '#4a9a78';
  box(b, GREEN, x, 0.3, z, 0.66, 0.6, 0.42, LIGHT);
  for (const s of [-1, 1]) {
    box(n, '#173f32', x + s * 0.32, 0.3, z + 0.215, 0.03, 0.6, 0.02, GREEN);
    // open shutters hung with papers
    n.add(G.box(0.2, 0.42, 0.014), LIGHT, { at: [x + s * 0.41, 0.34, z + 0.27], rot: [0, s * 0.75, 0] });
    for (let i = 0; i < 4; i++) n.add(G.box(0.066, 0.085, 0.006), ['#f4f1e8', '#e2483a', '#f3c63a', '#3d7fd0'][(i + (s > 0 ? 2 : 0)) % 4], { at: [x + s * 0.41 + (i % 2 ? 0.032 : -0.032), 0.25 + Math.floor(i / 2) * 0.13, z + 0.282 + (i % 2 ? -s : s) * 0.028], rot: [0, s * 0.75, 0] });
  }
  box(n, '#1c2a28', x, 0.37, z + 0.212, 0.54, 0.3, 0.01, '#4a4238');
  box(n, '#e8dcc0', x, 0.215, z + 0.26, 0.56, 0.025, 0.12);
  const tones = ['#e2483a', '#f3c63a', '#3d7fd0', '#f4f1e8', '#e67a2e', '#59b06a', '#8a4a8c'];
  for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) {
    const y = r ? 0.33 + (r - 1) * 0.1 : 0.24;
    n.add(G.box(0.053, r ? 0.075 : 0.012, r ? 0.01 : 0.07), tones[(i * 3 + r * 2) % 7], { at: [x - 0.23 + i * 0.066, y, z + (r ? 0.226 : 0.265)], rot: [r ? -0.15 : 0, 0, 0] });
    if (r) n.add(G.box(0.035, 0.016, 0.004), '#ffffff', { at: [x - 0.23 + i * 0.066, y + 0.022, z + 0.235], rot: [-0.15, 0, 0] });
  }
  folk(n, x + 0.12, 0.12, z + 0.1, () => 0.42, 0);
  awning(n, x, 0.6, z + 0.2, 0.7, '#e0a820');
  b.add(G.cyl(0.24, 0.46, 0.15, 4, { base: true }), '#174a38', { at: [x, 0.6, z], rot: [0, Math.PI / 4, 0], scale: [1.08, 1, 0.76], to: LIGHT });
  box(n, '#f7f1e2', x, 0.79, z + 0.06, 0.44, 0.09, 0.03);
  for (const [u, w] of [[-0.13, 0.12], [0.02, 0.1], [0.14, 0.08]]) box(n, '#c8362c', x + u, 0.79, z + 0.078, w, 0.035, 0.006);
}

export function shelter(b, n, x, z, rand) {
  for (const s of [-1, 1]) for (const e of [-0.13, 0.12]) n.add(G.cyl(0.011, 0.011, 0.6, 6, { base: true }), STEEL, { at: [x + s * 0.5, 0, z + e] });
  for (let i = 0; i < 3; i++) {
    box(n, '#8fb8cc', x + (i - 1) * 0.33, 0.33, z - 0.14, 0.31, 0.42, 0.01, '#d4ecf6');
    n.add(G.box(0.02, 0.4, 0.004), '#ffffff', { at: [x + (i - 1) * 0.33 - 0.05, 0.33, z - 0.133], rot: [0, 0, -0.35] });
  }
  b.add(G.rbox(1.16, 0.035, 0.42, 0.015), '#c8302a', { at: [x, 0.62, z], to: '#e8574a' });
  box(n, '#fff4e4', x, 0.62, z + 0.212, 1.1, 0.012, 0.004);
  box(n, '#a8704a', x - 0.05, 0.17, z - 0.05, 0.66, 0.022, 0.12, '#d09a68');
  for (const s of [-0.3, 0.2]) box(n, STEEL, x + s, 0.08, z - 0.05, 0.02, 0.16, 0.1);
  // stop sign with a small bus drawn on it
  n.add(G.cyl(0.01, 0.012, 0.78, 6, { base: true }), STEEL, { at: [x + 0.7, 0, z + 0.06] });
  box(n, '#c8302a', x + 0.7, 0.72, z + 0.07, 0.17, 0.2, 0.012);
  box(n, '#ffffff', x + 0.7, 0.74, z + 0.078, 0.11, 0.062, 0.004);
  for (const s of [-1, 0, 1]) box(n, '#c8302a', x + 0.7 + s * 0.032, 0.75, z + 0.082, 0.022, 0.022, 0.004);
  for (const s of [-1, 1]) n.add(G.cyl(0.012, 0.012, 0.006, 8), '#ffffff', { at: [x + 0.7 + s * 0.032, 0.708, z + 0.08], rot: [Math.PI / 2, 0, 0] });
  for (const u of [-0.42, -0.12, 0.12, 0.42]) folk(n, x + u, 0, z + 0.1 + rand() * 0.06, rand, (rand() - 0.5) * 1.2);
}

// A cart with roasted peanuts under a striped roof.
export function cart(b, n, x, z) {
  box(b, '#a8342a', x, 0.2, z, 0.36, 0.17, 0.2, '#d85a44');
  for (const s of [-1, 1]) {
    n.add(G.torus(0.062, 0.009, 5, 14), '#2a2f38', { at: [x + s * 0.11, 0.07, z + 0.11] });
    for (let i = 0; i < 3; i++) n.add(G.box(0.12, 0.007, 0.007), '#d8b04a', { at: [x + s * 0.11, 0.07, z + 0.11], rot: [0, 0, i * 1.05] });
    rod(n, [x + s * 0.17, 0.28, z + 0.09], [x + s * 0.17, 0.52, z + 0.09], 0.006, '#f4efe4');
  }
  box(n, '#5a3a24', x, 0.295, z, 0.32, 0.025, 0.17);
  for (let i = 0; i < 14; i++) n.add(G.ico(0.017, 0), i % 3 ? '#c08a4c' : '#e0b878', { at: [x - 0.13 + (i % 7) * 0.043, 0.315, z - 0.03 + Math.floor(i / 7) * 0.06] });
  awning(n, x, 0.55, z - 0.02, 0.44, '#d8402f');
  n.add(G.cyl(0.014, 0.014, 0.12, 6, { base: true }), '#59616c', { at: [x + 0.12, 0.3, z - 0.06] });
}

export function planeTree(b, n, x, z, s, rand, dry = false) {
  box(n, '#5f564c', x, 0.006, z, 0.3, 0.012, 0.3, '#5f564c');
  for (const e of [-0.09, 0, 0.09]) box(n, '#8d8274', x + e, 0.014, z, 0.012, 0.004, 0.28);
  tree(b, x, 0.01, z, s, rand, { crown: dry ? OCHRE : rand() < 0.5 ? FRESH : MID });
  for (let i = 0; i < (dry ? 16 : 6); i++) n.add(G.box(0.024, 0.004, 0.017), ['#d8a83c', '#b8742a', '#ecc452'][i % 3], { at: [x + (rand() - 0.5) * 0.7, 0.012, z + (rand() - 0.4) * 0.4], rot: [0, rand() * 3, 0] });
}

export const bench = (n, x, z) => n.sub({ at: [x, 0, z], scale: 0.62 }, (p) => PROPS.bench(p, 0, 0, { color: '#9a6238' }));

export function pigeons(n, x, z, count, rand) {
  for (let i = 0; i < count; i++) {
    const [u, w, a] = [x + (rand() - 0.5) * 0.6, z + (rand() - 0.5) * 0.2, rand() * 6];
    n.add(G.sphere(1, 6, 4), i % 3 ? '#7f8a9a' : '#d8d4cc', { at: [u, 0.026, w], rot: [0, a, 0], scale: [0.026, 0.016, 0.014] });
    n.add(G.sphere(0.009, 5, 4), '#55687c', { at: [u + 0.022 * Math.cos(a), 0.044, w - 0.022 * Math.sin(a)] });
  }
}

/** Paving from x0 to x1 with bands, kerb and the last of the rain. */
export function paving(n, x0, x1, rand) {
  const [x, w] = [(x0 + x1) / 2, x1 - x0];
  clad(n, 'setts', G.box(w, 0.02, 20), '#c4b8a4', { at: [x, -0.011, -10] });
  for (const z of [-0.14, -0.86]) box(n, '#a59880', x, 0.003, z, w, 0.006, 0.05, '#a59880');
  for (let i = Math.ceil(x0 / 1.4); i < x1 / 1.4; i++) box(n, '#b8a988', i * 1.4, 0.003, -0.5, 0.05, 0.006, 0.68, '#b8a988');
  for (let i = 0; i < 26; i++) {
    // puddles that hold the sky
    const [u, z, r] = [x0 + ((i + rand()) / 26) * w, -0.2 - rand() * 0.6, 0.07 + rand() * 0.1];
    n.add(G.cyl(r * 1.12, r * 1.12, 0.002, 12), '#978c7c', { at: [u, 0.0075, z], scale: [1.9, 1, 0.5] });
    n.add(G.cyl(r, r, 0.002, 12), '#6fb0dc', { at: [u, 0.009, z], scale: [1.9, 1, 0.5] });
    n.add(G.box(r * 1.3, 0.001, r * 0.09), '#eaf6fd', { at: [u, 0.0112, z + r * 0.12] });
  }
}
