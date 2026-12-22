/**
 * Bronze groups for Rome's skyline: a horse built from swept limbs, the king of
 * the Vittoriano in the saddle, a winged Victory driving four horses, and the
 * archangel of Castel Sant'Angelo sheathing his sword. Each stands on y = 0 and
 * faces +z. Uses kit.js, the swept limbs of ../shared/shapes.js and ./stonework.js.
 */
import { G } from '../../kit.js';
import { sweep } from '../shared/shapes.js';
import { statue } from './stonework.js';

const BRONZE = '#2c4a40',
  WORN = '#86b098';
const metal = (b, g, o = {}) => b.add(g, BRONZE, { to: WORN, mat: 'paint', ...o });

/** A horse about one unit from hoof to ears; `lift` raises a foreleg. */
function horse(b, { lift = 1, sides = 7, small = false } = {}) {
  metal(b, sweep([[0, 0.52, -0.36, 0.05], [0, 0.55, -0.3, 0.125, 0.135], [0, 0.55, -0.12, 0.125, 0.14], [0, 0.54, 0.08, 0.13, 0.15], [0, 0.57, 0.22, 0.11, 0.13], [0, 0.6, 0.29, 0.06]], sides));
  // arched neck, head, ears and mane
  metal(b, sweep([[0, 0.6, 0.18, 0.075, 0.12], [0, 0.76, 0.28, 0.055, 0.095], [0, 0.89, 0.32, 0.042, 0.066], [0, 0.93, 0.35, 0.036, 0.05]], sides));
  metal(b, sweep([[0, 0.95, 0.31, 0.034, 0.03], [0, 0.93, 0.38, 0.046, 0.055], [0, 0.84, 0.45, 0.032, 0.036], [0, 0.78, 0.48, 0.03, 0.03]], sides));
  for (const s of [-1, 1]) metal(b, G.cone(0.016, 0.07, 4), { at: [s * 0.025, 0.99, 0.33] });
  if (!small) for (let i = 0; i < 5; i++) metal(b, G.ico(0.04, 0), { at: [0, 0.7 + i * 0.062, 0.14 + i * 0.036], scale: [0.5, 1, 0.8] });
  metal(b, sweep([[0, 0.6, -0.36, 0.024], [0, 0.56, -0.46, 0.036], [0, 0.38, -0.49, 0.034], [0, 0.22, -0.46, 0.008]], small ? 3 : 5));
  for (const s of [-1, 1]) {
    metal(b, sweep([[s * 0.075, 0.55, -0.27, 0.06, 0.085], [s * 0.08, 0.36, -0.27, 0.036, 0.045], [s * 0.08, 0.26, -0.33, 0.024], [s * 0.08, 0.04, -0.3, 0.02], [s * 0.08, 0, -0.29, 0.032]], small ? 4 : 6));
    if (s === lift) metal(b, sweep([[s * 0.075, 0.52, 0.18, 0.05, 0.07], [s * 0.08, 0.4, 0.32, 0.03], [s * 0.08, 0.26, 0.29, 0.021], [s * 0.08, 0.2, 0.25, 0.03]], small ? 4 : 6));
    else metal(b, sweep([[s * 0.075, 0.52, 0.17, 0.05, 0.07], [s * 0.08, 0.3, 0.19, 0.028], [s * 0.08, 0.04, 0.19, 0.02], [s * 0.08, 0, 0.2, 0.032]], small ? 4 : 6));
  }
}

/** Victor Emmanuel II: plumed helmet, moustache, cloak, one hand on the reins. */
export function king(b) {
  horse(b, { sides: 10 });
  metal(b, G.lathe([[0.1, 0], [0.095, 0.06], [0.075, 0.16], [0.105, 0.3], [0.06, 0.37], [0.035, 0.4]], 9), { at: [0, 0.64, -0.06], scale: [1, 1, 0.8] });
  metal(b, G.sphere(0.052, 9, 7), { at: [0, 1.09, -0.05] });
  metal(b, G.lathe([[0.066, 0], [0.056, 0.03], [0.03, 0.066], [0, 0.07]], 9), { at: [0, 1.105, -0.05] });
  metal(b, sweep([[0, 1.16, -0.05, 0.02], [0, 1.24, -0.07, 0.034], [0, 1.2, -0.15, 0.03], [0, 1.1, -0.17, 0.006]], 5));
  metal(b, G.box(0.06, 0.014, 0.02), { at: [0, 1.075, 0.002] });
  metal(b, sweep([[0, 1.0, -0.14, 0.09, 0.04], [0, 0.8, -0.22, 0.14, 0.05], [0, 0.58, -0.3, 0.16, 0.03]], 7));
  for (const s of [-1, 1]) {
    metal(b, sweep([[s * 0.06, 0.68, -0.05, 0.05], [s * 0.15, 0.6, 0.05, 0.045], [s * 0.155, 0.42, 0.03, 0.03], [s * 0.155, 0.36, 0.07, 0.026]], 6));
    metal(b, sweep([[s * 0.09, 0.98, -0.05, 0.035], [s * 0.15, 0.85, -0.01, 0.03], [s * (s > 0 ? 0.16 : 0.05), s > 0 ? 0.76 : 0.8, 0.13, 0.022]], 6));
  }
  metal(b, G.tube([[0.16, 0.76, 0.12], [0.03, 0.82, 0.3], [0, 0.83, 0.44]], 0.006, 5, 3));
}

/** Four horses abreast with a winged Victory holding out a laurel wreath. */
export function quadriga(b) {
  [-0.42, -0.14, 0.14, 0.42].forEach((x, i) => b.sub({ at: [x, 0, 0.3], rot: [0, -x * 0.3, 0], scale: 0.86 }, (p) => horse(p, { lift: i % 2 ? 1 : -1, sides: 5, small: true })));
  metal(b, G.cyl(0.24, 0.2, 0.34, 10, { base: true, open: true }), { at: [0, 0.14, -0.42] });
  statue(b, 0, 0.34, -0.42, 1.02, { low: BRONZE, high: WORN, arm: 1, mat: 'paint' });
  metal(b, G.torus(0.09, 0.02, 5, 12), { at: [0.27, 1.36, -0.32] });
  for (const s of [-1, 1]) wing(b, s, [s * 0.05, 1.0, -0.54], 1.15);
}

// A raised wing: long feathers ending in points, shorter ones laid over them.
const LONG = [[0, 0.02], [0.05, 0.2], [0.16, 0.36], [0.32, 0.46], [0.46, 0.5], [0.43, 0.36], [0.39, 0.39], [0.37, 0.22], [0.32, 0.26], [0.29, 0.08], [0.24, 0.13], [0.2, -0.05], [0.15, 0.01], [0.11, -0.15], [0.05, -0.08]],
  SHORT = [[0, 0.04], [0.05, 0.19], [0.15, 0.33], [0.29, 0.41], [0.28, 0.32], [0.23, 0.33], [0.21, 0.22], [0.16, 0.24], [0.13, 0.12], [0.09, 0.14], [0.05, 0.01]];
function wing(b, s, at, size) {
  const side = (points) => points.map(([x, y]) => [s * x, y]);
  metal(b, G.extrude(side(LONG), 0.025), { at, scale: size });
  b.add(G.extrude(side(SHORT), 0.05), '#3e6456', { at: [at[0], at[1], at[2] + 0.015], scale: size, to: '#b8d4bc', mat: 'paint' });
}

/** Saint Michael above the castle: cuirass, cloak, great wings, sword going home. */
export function archangel(b) {
  metal(b, G.lathe([[0.15, 0.32], [0.13, 0.4], [0.07, 0.5], [0.095, 0.62], [0.1, 0.7], [0.05, 0.76], [0.028, 0.78]], 9), { scale: [1, 1, 0.75] });
  for (let i = 0; i < 9; i++) metal(b, G.box(0.028, 0.12, 0.012), { at: [0.135 * Math.sin((i - 4) * 0.42), 0.31, 0.1 * Math.cos((i - 4) * 0.42)], rot: [0, (i - 4) * 0.42, 0] });
  metal(b, G.sphere(0.05, 9, 7), { at: [0, 0.85, 0.005], scale: [0.9, 1.1, 1] });
  for (let i = 0; i < 9; i++) metal(b, G.ico(0.02, 0), { at: [0.045 * Math.sin(i * 0.7 + 1.6), 0.87 + (i % 3) * 0.014, 0.045 * Math.cos(i * 0.7 + 1.6)] });
  for (const s of [-1, 1]) {
    metal(b, sweep([[s * 0.05, 0.34, 0, 0.045], [s * 0.065, 0.2, s * 0.03, 0.032], [s * 0.07, 0.04, s * 0.02, 0.022], [s * 0.075, 0.01, s * 0.02 + 0.04, 0.026]], 6));
    wing(b, s, [s * 0.05, 0.62, -0.07], 1.0);
  }
  metal(b, sweep([[-0.09, 0.7, 0, 0.03], [-0.17, 0.62, 0.03, 0.026], [-0.12, 0.56, 0.12, 0.02]], 6));
  metal(b, sweep([[0.09, 0.7, 0, 0.03], [0.19, 0.74, 0.04, 0.026], [0.13, 0.8, 0.13, 0.02]], 6));
  metal(b, G.box(0.016, 0.42, 0.016), { at: [0.01, 0.66, 0.13], rot: [0, 0, -1.0], to: '#d8e4d0' });
  metal(b, G.box(0.016, 0.09, 0.016), { at: [0.1, 0.72, 0.13], rot: [0, 0, 0.57] });
  metal(b, sweep([[0.08, 0.72, -0.06, 0.03, 0.05], [0.16, 0.5, -0.12, 0.05, 0.03], [0.2, 0.26, -0.14, 0.03, 0.01]], 6));
}
