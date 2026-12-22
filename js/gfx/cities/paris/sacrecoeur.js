/**
 * The Sacré-Cœur in white travertine: portico with bronze riders, gable with
 * its niche, the great egg-shaped dome on a colonnaded drum among four smaller
 * ones, and the bell tower behind. Faces +z with its terrace on y = 0; the hill
 * under it is in ./montmartre.js. Uses kit.js, ./figures.js, ./forms.js,
 * ./materials.js and ../shared/.
 */
import { G } from '../../kit.js';
import { clad } from '../shared/skins.js';
import { archPane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { rider, saint } from './figures.js';
import { TAU, arcade, archBand, frustum, ovoid } from './forms.js';
import { thin } from './materials.js';

const [LO, ST, HI] = ['#c6c2c0', '#e6e2de', '#ffffff'],
  DARK = '#5a6074',
  BRONZE = { tone: '#3f8270', to: '#a2d8c0' };

function window(b, x, y, z, w, h, turn = 0) {
  b.sub({ at: [x, y, z], rot: [0, turn, 0] }, (p) => {
    thin(p, archPane(w + 0.05, h + 0.04), HI, { at: [0, -0.012, 0.004] });
    thin(p, archPane(w, h), DARK, { at: [0, 0, 0.009], to: '#98a4bc' });
    thin(p, G.box(0.012, h, 0.008, { base: true }), HI, { at: [0, 0, 0.012] });
  });
}

// Drum with columns, scaled dome with ribs and studs, lantern and cross.
function dome(b, x, y, z, R, drum, tall, n) {
  b.sub({ at: [x, y, z] }, (p) => {
    p.add(G.lathe([[R * 1.2, 0], [R * 1.2, drum * 0.1], [R * 1.1, drum * 0.16], [R * 1.1, drum * 0.2]], n + 4), ST, { to: HI });
    p.add(G.cyl(R * 0.88, R * 0.88, drum, n, { base: true, open: true }), '#a8a4a8', { to: LO });
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * TAU,
        [s, c] = [Math.sin(a), Math.cos(a)];
      if (c < -0.25) continue;
      p.add(G.cyl(R * 0.07, R * 0.08, drum * 0.66, 6, { base: true, open: true }), ST, { at: [s * R * 1.02, drum * 0.2, c * R * 1.02], to: HI });
      thin(p, archPane(R * 0.24, drum * 0.56), DARK, { at: [Math.sin(a + Math.PI / n) * R * 0.9, drum * 0.24, Math.cos(a + Math.PI / n) * R * 0.9], rot: [0, a + Math.PI / n, 0] });
      thin(p, G.extrude([[-R * 0.15, 0], [R * 0.15, 0], [0, R * 0.17]], 0.03), HI, { at: [Math.sin(a + Math.PI / n) * R * 1.08, drum * 1.02, Math.cos(a + Math.PI / n) * R * 1.08], rot: [0, a + Math.PI / n, 0] });
    }
    p.add(G.lathe([[R * 0.98, drum * 0.84], [R * 1.14, drum * 0.88], [R * 1.14, drum * 0.98], [R * 1.0, drum * 1.03]], n + 4), ST, { to: HI });
    const v = drum * 1.02,
      at = (k, a, lift) => [R * Math.cos(k * 1.571) * Math.sin(a) * lift, v + tall * Math.pow(Math.sin(k * 1.571), 0.9), R * Math.cos(k * 1.571) * Math.cos(a) * lift];
    p.add(ovoid(R, tall, n + 6, 10, 0.9), LO, { at: [0, v, 0], to: HI });
    // courses of scales catch the light
    for (let r = 1; r < 9; r++) thin(p, G.torus(R * Math.cos((r / 10) * 1.571) + 0.002, R * 0.02, 3, n + 6), r % 2 ? '#ffffff' : ST, { at: [0, at(r / 10, 0, 1)[1], 0], rot: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.2;
      if (Math.cos(a) < -0.1) continue;
      thin(p, G.tube([0, 0.2, 0.4, 0.6, 0.8, 0.95].map((k) => at(k, a, 1.02)), R * 0.028, 7, 4), '#ffffff');
    }
    const top = v + tall * 0.97;
    p.add(G.lathe([[R * 0.3, 0], [R * 0.3, R * 0.08], [R * 0.2, R * 0.1]], 8), ST, { at: [0, top, 0], to: HI });
    p.add(G.cyl(R * 0.13, R * 0.13, R * 0.42, 6, { base: true, open: true }), DARK, { at: [0, top + R * 0.08, 0] });
    for (let i = 0; i < 8; i++) if (Math.cos((i / 8) * TAU) > -0.2) p.add(G.cyl(R * 0.032, R * 0.032, R * 0.42, 4, { base: true, open: true }), HI, { at: [Math.sin((i / 8) * TAU) * R * 0.21, top + R * 0.08, Math.cos((i / 8) * TAU) * R * 0.21] });
    p.add(ovoid(R * 0.28, R * 0.46, 9, 4), LO, { at: [0, top + R * 0.5, 0], to: HI });
    cross(p, 0, top + R * 0.92, 0, R * 0.62);
  });
}

function cross(b, x, y, z, h) {
  b.add(G.cyl(0.008, 0.01, h, 4, { base: true }), '#d8ac48', { at: [x, y, z], to: '#ffe49a' });
  thin(b, G.box(h * 0.5, 0.016, 0.016), '#ffe49a', { at: [x, y + h * 0.66, z] });
}

export function sacreCoeur(b) {
  // the body of the church, stepping up to the drum
  clad(b, 'parisStone', G.box(1.56, 0.96, 1.5, { base: true }), LO, { at: [0, 0, 0], to: HI });
  box(b, ST, 0, 0.96, 0, 1.64, 0.05, 1.58, HI);
  b.add(frustum(1.56, 1.5, 0.92, 0.94, 0.16), ST, { at: [0, 0.98, 0], to: HI });
  for (const s of [-1, 1]) {
    // corner turrets of the front with paired windows
    clad(b, 'parisStone', G.box(0.4, 1.06, 0.14, { base: true }), LO, { at: [s * 0.6, 0, 0.8], to: HI });
    b.add(G.prism(0.46, 0.17, 0.2), ST, { at: [s * 0.6, 1.06, 0.8], to: HI });
    for (const u of [-0.085, 0.085]) window(b, s * 0.6 + u, 0.6, 0.872, 0.1, 0.32);
    window(b, s * 0.6, 0.14, 0.872, 0.17, 0.32);
    for (let i = 0; i < 4; i++) window(b, s * 0.782, 0.36, -0.52 + i * 0.34, 0.14, 0.44, (s * Math.PI) / 2);
    box(b, HI, s * 0.6, 0.52, 0.875, 0.42, 0.025, 0.03);
  }
  portico(b);
  gable(b);
  dome(b, 0, 1.12, -0.05, 0.47, 0.56, 1.02, 16);
  for (const s of [-1, 1]) for (const e of [-1, 1]) dome(b, s * 0.62, 1.0, -0.05 + e * 0.52, 0.2, 0.26, 0.42, 9);
  belfry(b);
}

function portico(b) {
  const z = 1.02;
  b.add(G.extrude(arcade(1.0, 0.64, [[-0.31, 0.21, 0.36, 0.105], [0, 0.21, 0.36, 0.105], [0.31, 0.21, 0.36, 0.105]], 8), 0.32), ST, { at: [0, 0, z], to: HI });
  thin(b, G.plane(0.94, 0.5), '#54505c', { at: [0, 0.25, z - 0.14], to: '#8c8890' });
  for (const u of [-0.31, 0, 0.31]) {
    b.add(G.extrude(archBand(0.105, 0.105, 0.14, 0.14, 9), 0.03), HI, { at: [u, 0.36, z + 0.165] });
    thin(b, archPane(0.13, 0.33), '#6a4a34', { at: [u, 0, z - 0.13], to: '#a07850' });
    thin(b, G.box(0.13, 0.012, 0.01), '#e0b860', { at: [u, 0.24, z - 0.125] });
  }
  for (const u of [-0.465, -0.155, 0.155, 0.465]) b.add(G.cyl(0.026, 0.03, 0.36, 7, { base: true, open: true }), ST, { at: [u, 0, z + 0.175], to: HI });
  box(b, ST, 0, 0.66, z, 1.08, 0.045, 0.4, HI);
  // balustrade with the two riders at its ends
  thin(b, G.box(0.66, 0.016, 0.026), HI, { at: [0, 0.77, z + 0.16] });
  for (let i = 0; i < 13; i++) thin(b, G.box(0.02, 0.09, 0.02), HI, { at: [-0.3 + i * 0.05, 0.72, z + 0.16] });
  for (const s of [-1, 1]) {
    box(b, ST, s * 0.43, 0.75, z + 0.02, 0.2, 0.14, 0.34, HI);
    b.sub({ at: [s * 0.43, 0.82, z + 0.02], rot: [0, -Math.PI / 2 + s * 0.55, 0], scale: 0.94 }, (p) => rider(p, BRONZE));
  }
  // steps before the doors
  for (let i = 0; i < 5; i++) box(b, ST, 0, -0.012 - i * 0.024, z + 0.24 + i * 0.05, 1.16 + i * 0.09, 0.026, 0.12, HI);
}

function gable(b) {
  clad(b, 'parisStone', G.box(0.72, 0.62, 0.16, { base: true }), LO, { at: [0, 0.64, 0.79], to: HI });
  b.add(G.prism(0.84, 0.25, 0.22), ST, { at: [0, 1.26, 0.79], to: HI });
  box(b, ST, 0, 1.26, 0.8, 0.8, 0.03, 0.22, HI);
  thin(b, archPane(0.24, 0.42), HI, { at: [0, 0.78, 0.876] });
  thin(b, archPane(0.18, 0.37), '#7c7884', { at: [0, 0.79, 0.882], to: '#b4b0b8' });
  saint(b, 0, 0.8, 0.9, 0.31, { tone: '#e4e0dc', to: '#ffffff', halo: true });
  for (const s of [-1, 1]) window(b, s * 0.25, 0.84, 0.872, 0.1, 0.27);
  cross(b, 0, 1.5, 0.79, 0.2);
}

function belfry(b) {
  const z = -1.12,
    w = 0.46,
    h = 2.5;
  clad(b, 'parisStone', G.box(w, h, w, { base: true }), LO, { at: [0, 0, z], to: HI });
  for (const [turn, out] of [[0, z + w / 2], [Math.PI / 2, 0], [-Math.PI / 2, 0]])
    b.sub({ at: turn ? [Math.sign(turn) * (w / 2), 0, z] : [0, 0, out], rot: [0, turn, 0] }, (p) => {
      for (const u of [-0.105, 0.105]) {
        window(p, u, 1.82, 0, 0.12, 0.5);
        for (let i = 0; i < 6; i++) thin(p, G.box(0.11, 0.014, 0.012), LO, { at: [u, 1.86 + i * 0.065, 0.014], rot: [0.5, 0, 0], to: HI });
      }
      for (const u of [-0.2, 0, 0.2]) p.add(G.cyl(0.02, 0.02, 0.52, 6, { base: true, open: true }), ST, { at: [u, 1.82, 0.02], to: HI });
    });
  for (const [y, k] of [[1.74, 0.08], [2.44, 0.08], [h, 0.14]]) box(b, ST, 0, y, z, w + k, 0.05, w + k, HI);
  for (const s of [-1, 1]) for (const e of [-1, 1]) b.add(G.cone(0.045, 0.2, 5, { base: true }), ST, { at: [s * 0.23, h + 0.02, z + e * 0.23], to: HI });
  b.add(G.cyl(0.2, 0.23, 0.16, 10, { base: true }), ST, { at: [0, h + 0.02, z], to: HI });
  b.add(ovoid(0.21, 0.42, 12, 7, 0.9), LO, { at: [0, h + 0.18, z], to: HI });
  cross(b, 0, h + 0.58, z, 0.22);
}
