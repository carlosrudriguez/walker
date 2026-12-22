/**
 * City Hall Square: striped paving, the Dragon Fountain with its bull and
 * dragon, the column of the two Lur Blowers, Hans Christian Andersen in bronze,
 * flagstaffs, benches and bicycles. y = 0 is the paving and z = 0 the steps of
 * City Hall. Uses kit.js, ./parts.js, ./folk.js and ../shared/.
 */
import { G } from '../../kit.js';
import { pane, sweep } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { FINE, PAL, TAU, gilt, lantern, rod } from './parts.js';
import { bicycle, folk } from './folk.js';

const BRONZE = '#33564c',
  LIGHT = '#94bca4';

export function dragonFountain(b) {
  b.add(G.cyl(0.62, 0.66, 0.05, 20, { base: true }), PAL.granite, { to: PAL.graniteLight });
  b.add(G.lathe([[0.5, 0.05], [0.53, 0.14], [0.47, 0.15], [0.45, 0.11]], 20), '#8c8478', { to: '#ddd5c6' });
  b.add(G.cyl(0.46, 0.46, 0.01, 20), '#3f86a4', { at: [0, 0.12, 0], to: '#7cbcd2', mat: 'spark' });
  // the upper basin on its foot
  b.add(G.lathe([[0.12, 0.1], [0.08, 0.2], [0.1, 0.26], [0.27, 0.33], [0.29, 0.37], [0.24, 0.37]], 14), BRONZE, { to: LIGHT });
  for (let i = 0; i < 8; i++) {
    // water falling from the rim
    const a = (i / 8) * TAU + 0.2;
    if (Math.cos(a) > -0.2) for (const [r, y, tilt] of [[0.305, 0.345, -0.75], [0.325, 0.29, -0.25], [0.335, 0.2, -0.05]]) b.add(pane(0.022, y > 0.25 ? 0.07 : 0.15), '#d8eef6', { at: [Math.sin(a) * r, y, Math.cos(a) * r], rot: [0, a, 0], to: '#ffffff', ...FINE });
  }
  const add = (g, o = {}) => b.add(g, BRONZE, { to: LIGHT, ...o });
  b.add(G.cyl(0.25, 0.25, 0.01, 16), '#4f94ae', { at: [0, 0.355, 0], to: '#8cc8da', mat: 'spark' });
  b.add(G.ico(0.13, 1), '#5c5a50', { at: [0, 0.36, 0], scale: [1.3, 0.45, 1], to: '#a49c8c', mat: 'flat' });
  // the bull braced with its head down
  add(sweep([[-0.15, 0.5, 0.04, 0.035], [-0.1, 0.505, 0.045, 0.062], [0, 0.5, 0.05, 0.056], [0.07, 0.52, 0.055, 0.068], [0.12, 0.5, 0.06, 0.046], [0.16, 0.45, 0.066, 0.03], [0.185, 0.41, 0.07, 0.022]], 8));
  for (const [x, z] of [[-0.12, 0.085], [-0.1, 0.02], [0.06, 0.09], [0.09, 0.02]]) rod(b, [x, 0.49, z], [x + 0.02, 0.39, z], 0.022, BRONZE, { r2: 0.011, to: LIGHT });
  for (const e of [-1, 1]) add(sweep([[0.14, 0.49, 0.062, 0.01], [0.16, 0.51, 0.062 + e * 0.045, 0.009], [0.2, 0.53, 0.062 + e * 0.05, 0.002]], 5));
  rod(b, [-0.15, 0.51, 0.04], [-0.2, 0.43, 0.06], 0.007, BRONZE, { to: LIGHT, seg: 4 });
  // the dragon rearing over it: coils, neck, jaws, a crest and spread wings
  add(sweep([[0.18, 0.4, -0.05, 0.006], [0.1, 0.42, -0.07, 0.022], [-0.04, 0.44, -0.07, 0.036], [-0.12, 0.52, -0.05, 0.05], [-0.09, 0.62, -0.03, 0.054], [-0.02, 0.69, -0.01, 0.036], [-0.02, 0.77, 0.01, 0.026], [0.03, 0.83, 0.03, 0.028]], 9));
  for (const [y, tilt] of [[0.845, 0.1], [0.815, -0.45]]) add(G.cone(0.024, 0.12, 5), { at: [0.09, y, 0.045], rot: [0, 0, -Math.PI / 2 + tilt], scale: [1, 1, 0.8] });
  for (const e of [-1, 1]) add(G.cone(0.008, 0.06, 4), { at: [0.005, 0.88, 0.03 + e * 0.018], rot: [e * 0.3, 0, 0.7] });
  for (let i = 0; i < 6; i++) add(G.cone(0.012, 0.045, 4), { at: [-0.055 - 0.065 * Math.sin(i * 0.6), 0.8 - i * 0.045, -0.02], rot: [0, 0, 1.2] });
  for (const e of [-1, 1]) {
    // each wing is a fan of three ribs with skin between them
    const outline = [[0, 0], [0.05, 0.13], [0.14, 0.25], [0.155, 0.15], [0.225, 0.17], [0.19, 0.08], [0.24, 0.04], [0.13, 0.0]];
    b.sub({ at: [-0.08, 0.6, -0.05], rot: [0, e > 0 ? 0.35 : Math.PI - 0.35, 0], scale: 1.05 }, (w) => {
      w.add(G.extrude(outline, 0.008), '#467466', { to: '#a8d0b8' });
      for (const [x, y] of [[0.14, 0.25], [0.225, 0.17], [0.24, 0.04]]) rod(w, [0, 0, 0], [x, y, 0], 0.009, BRONZE, { r2: 0.004, to: LIGHT, seg: 4 });
    });
  }
  // little dragons on the rim of the lower basin
  for (const a of [-0.9, 0, 0.9]) b.sub({ at: [Math.sin(a) * 0.52, 0.14, Math.cos(a) * 0.52], rot: [0, a, 0] }, (p) => {
    p.add(sweep([[0, 0, -0.03, 0.018], [0, 0.05, -0.01, 0.024], [0, 0.09, 0.0, 0.014], [0, 0.12, 0.03, 0.016], [0, 0.11, 0.065, 0.005]], 5), BRONZE, { to: LIGHT });
    for (const e of [-1, 1]) p.add(G.extrude([[0, 0], [e * 0.07, 0.07], [e * 0.06, 0.0]], 0.006), BRONZE, { at: [0, 0.04, -0.01], to: LIGHT });
  });
}

/** Two bronze heralds with their curved horns on a tall red column. */
export function lurBlowers(b) {
  box(b, '#8a4a3a', 0, 0.09, 0, 0.32, 0.18, 0.32, '#bf7c62');
  b.add(G.lathe([[0.09, 0.18], [0.082, 0.24], [0.07, 0.3], [0.062, 1.34], [0.085, 1.4], [0.1, 1.44], [0.1, 1.47]], 12), '#8a4434', { to: '#c07a60' });
  box(b, '#8a4434', 0, 1.475, 0, 0.22, 0.03, 0.16, '#c07a60');
  for (const e of [-1, 1]) {
    const x = e * 0.045;
    b.add(G.cyl(0.009, 0.011, 0.03, 6), LIGHT, { at: [x, 1.698, 0.002] });
    // arms raised to the horn, a belt and a short cloak
    rod(b, [x + e * 0.026, 1.672, 0], [x + e * 0.06, 1.655, 0.03], 0.0085, BRONZE, { to: LIGHT, seg: 4 });
    rod(b, [x + e * 0.06, 1.655, 0.03], [x + e * 0.055, 1.71, 0.05], 0.0075, BRONZE, { to: LIGHT, seg: 4 });
    rod(b, [x - e * 0.024, 1.67, 0.006], [x + e * 0.02, 1.7, 0.04], 0.008, BRONZE, { to: LIGHT, seg: 4 });
    b.add(G.torus(0.024, 0.005, 3, 10), PAL.gold, { at: [x, 1.6, 0], rot: [Math.PI / 2, 0, 0], to: PAL.goldLight });
    b.add(G.cone(0.02, 0.035, 6), BRONZE, { at: [x, 1.742, 0.002], to: LIGHT });
    b.add(G.lathe([[0.032, 1.47], [0.03, 1.54], [0.022, 1.6], [0.032, 1.67], [0.012, 1.695]], 7), BRONZE, { at: [x, 0, 0], to: LIGHT });
    b.add(G.sphere(0.017, 7, 5), LIGHT, { at: [x, 1.718, 0.004] });
    b.add(sweep([[x, 1.715, 0.02, 0.006], [x + e * 0.05, 1.7, 0.05, 0.007], [x + e * 0.1, 1.78, 0.03, 0.009], [x + e * 0.06, 1.86, 0.0, 0.012], [x + e * 0.02, 1.87, 0.01, 0.015]], 5), PAL.gold, { to: PAL.goldLight });
  }
}

/** Andersen seated with a book on his knee, looking up towards Tivoli. */
export function andersen(b) {
  box(b, PAL.granite, 0, 0.05, 0, 0.3, 0.1, 0.24, PAL.graniteLight);
  const add = (g, o = {}) => b.add(g, '#3c4438', { to: '#9cab8c', ...o });
  add(G.box(0.15, 0.1, 0.12, { base: true }), { at: [0, 0.1, -0.03] });
  add(G.lathe([[0.055, 0.2], [0.05, 0.26], [0.058, 0.33], [0.03, 0.37]], 8), { at: [0, 0, -0.02], scale: [1, 1, 0.8] });
  add(G.sphere(0.028, 8, 6), { at: [0.004, 0.405, 0], rot: [-0.3, 0, 0] });
  add(G.cyl(0.026, 0.026, 0.055, 9, { base: true }), { at: [0.002, 0.425, -0.008], rot: [-0.15, 0, 0] });
  add(G.cyl(0.042, 0.042, 0.006, 10), { at: [0.002, 0.428, -0.006], rot: [-0.15, 0, 0] });
  for (const e of [-1, 1]) {
    rod(b, [e * 0.03, 0.21, 0.0], [e * 0.036, 0.2, 0.11], 0.021, '#3c4438', { to: '#9cab8c' });
    rod(b, [e * 0.036, 0.21, 0.105], [e * 0.036, 0.1, 0.105], 0.016, '#3c4438', { to: '#8c9b7c' });
    rod(b, [e * 0.056, 0.33, -0.01], [e * 0.06, 0.23, 0.06], 0.014, '#3c4438', { to: '#9cab8c' });
  }
  box(b, '#5c6c50', 0.04, 0.24, 0.085, 0.06, 0.01, 0.05, '#b8c6a4');
}

/** The square, `w` wide and `d` deep; ties two flags to its staffs. */
export function citySquare(b, w, d, flags, [ox, oy, oz], rand) {
  clad(b, 'setts', G.box(w, 0.016, d, { base: true }), '#b8ad9a', { at: [0, 0, d / 2], to: '#d8cdb8' });
  for (let i = 0; i <= 9; i++) b.add(pane(0.035, d - 0.1), '#efe5d0', { at: [(i / 9 - 0.5) * (w - 0.3), 0.02, d / 2], rot: [-Math.PI / 2, 0, 0], ...FINE });
  for (const z of [0.5, d - 0.25]) b.add(pane(w - 0.2, 0.035), '#efe5d0', { at: [0, 0.022, z], rot: [-Math.PI / 2, 0, 0], ...FINE });
  b.sub({ at: [0.55, 0.016, d * 0.52], scale: 1.05 }, dragonFountain);
  b.sub({ at: [-0.62, 0.016, d * 0.3] }, lurBlowers);
  b.sub({ at: [w * 0.45, 0.016, d * 0.5], rot: [0, 0.5, 0], scale: 1.15 }, andersen);
  for (const x of [-w * 0.2, w * 0.27]) {
    const z = d * 0.72;
    b.add(G.lathe([[0.05, 0], [0.045, 0.06], [0.018, 0.09], [0.011, 1.62]], 7), '#e8e0d0', { at: [x, 0.016, z], to: '#ffffff' });
    gilt(b, G.sphere(0.026, 8, 6), [x, 1.655, z]);
    flags.add([ox + x + 0.012, oy + 1.62, oz + z], 0.46, 0.34, { phase: x });
  }
  for (const x of [-0.42, 0.42]) lantern(b, x * w, 0.016, d * 0.86, 0.5);
  for (const [x, z] of [[-0.95, 0.84], [-0.3, 0.9]]) {
    box(b, '#8a5c38', x, 0.09, d * z, 0.36, 0.016, 0.09, '#c79a64');
    box(b, '#8a5c38', x, 0.145, d * z - 0.045, 0.36, 0.06, 0.012, '#c79a64');
    for (const e of [-1, 1]) box(b, PAL.iron, x + e * 0.14, 0.05, d * z, 0.015, 0.08, 0.08);
  }
  for (let i = 0; i < 6; i++) bicycle(b, w * 0.2 + i * 0.19, 0.016, d * 0.93, ['#c5283a', '#2f6fb0', '#20242a', '#3f8f55', '#e9e2d0', '#d98a2f'][i], 0.5, 1);
  for (let i = 0; i < 16; i++) {
    const [x, z] = [(rand() - 0.5) * (w - 0.5), 0.25 + rand() * (d - 0.4)];
    if (Math.hypot(x - 0.55, z - d * 0.52) > 0.75) folk(b, x, 0.016, z, rand, 0.85);
  }
}
