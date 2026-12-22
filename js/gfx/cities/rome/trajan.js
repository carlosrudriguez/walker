/**
 * Trajan's Column: the carved pedestal with its trophies and eagles, the laurel
 * base, the frieze that winds round the shaft, and Saint Peter in
 * bronze on the platform. A few broken granite columns of the Basilica Ulpia
 * stand in the grass beside it. Uses kit.js, ./stonework.js, ./surfaces.js and
 * ../shared/.
 */
import { THREE, G } from '../../kit.js';
import { pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { DARK, PALE, STONE, TAU, TRIM, cornice, statue } from './stonework.js';
import { FRIEZE, SENATE, rowsOf, signboard } from './surfaces.js';

const TURNS = 11,
  LOW = 0.14,
  HIGH = 0.122;

// One strip of carving climbing round the shaft.
function frieze(y, h) {
  const pos = [],
    uv = [],
    n = 26,
    pitch = h / (TURNS + 1);
  const at = (t, up) => {
    const v = y + (t + up) * pitch,
      r = LOW + (HIGH - LOW) * ((v - y) / h) + (up ? 0.007 : 0.01);
    return [r * Math.sin(t * TAU), v, r * Math.cos(t * TAU)];
  };
  for (let i = 0; i < n * TURNS; i++) {
    const [p, q] = [i / n, (i + 1) / n];
    pos.push(...at(p, 0), ...at(q, 0), ...at(q, 1), ...at(p, 0), ...at(q, 1), ...at(p, 1));
    const [s, e] = [p * 0.35, q * 0.35];
    uv.push(s, 0, e, 0, e, 1, s, 0, e, 1, s, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

export function trajan(b) {
  for (let i = 0; i < 3; i++) box(b, STONE, 0, 0.02 + i * 0.04, 0, 0.84 - i * 0.1, 0.04, 0.84 - i * 0.1, TRIM);
  clad(b, 'travertine', G.box(0.5, 0.44, 0.5, { base: true }), '#cbbca2', { at: [0, 0.12, 0], to: PALE });
  cornice(b, 0, 0.6, 0, 0.5, { d: 0.5, dentils: 11 });
  // trophies of arms on either side of the door, an inscription above it
  b.add(pane(0.12, 0.22), DARK, { at: [0, 0.24, 0.253], to: '#6a5040' });
  for (const e of [-1, 1]) {
    b.add(G.cyl(0.045, 0.045, 0.012, 10), STONE, { at: [e * 0.13, 0.25, 0.256], rot: [Math.PI / 2, 0, 0], to: TRIM });
    b.add(G.cyl(0.035, 0.035, 0.012, 6), STONE, { at: [e * 0.19, 0.33, 0.256], rot: [Math.PI / 2, 0, 0], to: TRIM });
    box(b, TRIM, e * 0.16, 0.28, 0.258, 0.01, 0.24, 0.01);
    b.add(G.box(0.01, 0.2, 0.01), TRIM, { at: [e * 0.15, 0.28, 0.258], rot: [0, 0, e * 0.7] });
    // the eagles on the corners, holding garlands
    b.sub({ at: [e * 0.23, 0.6, 0.23], rot: [0, e * 0.5, 0] }, (p) => {
      p.add(G.ico(0.035, 1), STONE, { at: [0, 0.05, 0], scale: [0.8, 1.2, 0.9], to: '#fff6e4' });
      p.add(G.ico(0.017, 0), TRIM, { at: [0, 0.105, 0.012] });
      for (const s of [-1, 1]) p.add(G.extrude([[0, 0.02], [s * 0.06, 0.05], [s * 0.05, -0.03], [s * 0.01, -0.04]], 0.012), STONE, { at: [s * 0.015, 0.05, -0.005], to: '#fff6e4' });
    });
  }
  b.add(G.tube([[-0.2, 0.635, 0.24], [-0.1, 0.6, 0.262], [0, 0.592, 0.268], [0.1, 0.6, 0.262], [0.2, 0.635, 0.24]], 0.014, 10, 5), '#b8a47e', { to: TRIM });
  signboard(b, SENATE, 0.4, 0.055, [0, 0.42, 0.254]);
  // torus of laurel, shaft, capital and platform
  b.add(G.torus(0.16, 0.042, 7, 20), STONE, { at: [0, 0.655, 0], rot: [Math.PI / 2, 0, 0], to: TRIM });
  for (let i = 0; i < 18; i++) b.add(G.box(0.012, 0.07, 0.03), TRIM, { at: [0.186 * Math.sin((i * TAU) / 18), 0.66, 0.186 * Math.cos((i * TAU) / 18)], rot: [0, (i * TAU) / 18, 0.4] });
  const y = 0.69,
    h = 2.1;
  b.add(G.cyl(HIGH, LOW, h, 26, { base: true, open: true }), STONE, { at: [0, y, 0], to: PALE });
  clad(b, 'rome-letters', rowsOf(frieze(y, h), ...FRIEZE), '#d8c8ae', { to: '#f4e8d2', wrap: [1, 1] });
  const top = y + h;
  b.add(G.lathe([[HIGH, 0], [HIGH + 0.02, 0.02], [HIGH + 0.01, 0.035], [HIGH + 0.06, 0.085], [0, 0.085]], 22), STONE, { at: [0, top, 0], to: TRIM });
  box(b, STONE, 0, top + 0.105, 0, 0.42, 0.045, 0.42, '#fff8ea');
  for (let i = 0; i < 5; i++) box(b, '#5a4c40', (i - 2) * 0.09, top + 0.17, 0.195, 0.008, 0.085, 0.008);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box(b, '#5a4c40', s * 0.195, top + 0.17, 0.15 - i * 0.09, 0.008, 0.085, 0.008);
  box(b, '#5a4c40', 0, top + 0.213, 0.195, 0.4, 0.01, 0.012);
  for (const s of [-1, 1]) box(b, '#5a4c40', s * 0.195, top + 0.213, 0, 0.012, 0.01, 0.4);
  b.add(G.cyl(0.095, 0.1, 0.16, 14, { base: true }), STONE, { at: [0, top + 0.13, 0], to: PALE });
  b.add(G.lathe([[0.11, 0], [0.1, 0.025], [0.05, 0.06], [0, 0.065]], 14), STONE, { at: [0, top + 0.29, 0], to: TRIM });
  statue(b, 0, top + 0.345, 0, 0.42, { low: '#35544a', high: '#94bca4', arm: 1, staff: false, mat: 'paint', seg: 10 });
  box(b, '#dc9f2c', 0.115, top + 0.75, 0.035, 0.014, 0.09, 0.014, '#ffe48c'); // the key
}

/** Two rows of broken granite columns. */
export function basilica(b, rand) {
  for (let r = 0; r < 2; r++)
    for (let i = 0; i < 5; i++) {
      const [x, z] = [(i - 2) * 0.3, -r * 0.42],
        h = [0.72, 0.4, 0.56, 0.86, 0.24][(i + r * 2) % 5];
      box(b, STONE, x, 0.03, z, 0.15, 0.06, 0.15, TRIM);
      b.add(G.cyl(0.062, 0.062, 0.03, 10, { base: true }), TRIM, { at: [x, 0.06, z] });
      b.add(G.cyl(0.044, 0.05, h, 10, { base: true }), '#7c7470', { at: [x, 0.09, z], rot: [(rand() - 0.5) * 0.04, 0, (rand() - 0.5) * 0.04], to: '#cabfb4' });
    }
}
