/**
 * The Quadriga in green bronze: four horses fanned out before a chariot, and
 * winged Victory holding the staff with its wreath, iron cross and eagle.
 * Drawn on y = 0, driving towards +z. The figures are swept limb by limb with
 * sweep() from ../shared/shapes.js.
 */
import { G } from '../../kit.js';
import { sweep } from '../shared/shapes.js';

const DEEP = '#0a8a5c',
  BRONZE = '#14b87c',
  BRIGHT = '#8dffce';
const metal = (b, g, o = {}) => b.add(g, o.dark ? DEEP : BRONZE, { ...o, to: BRIGHT, mat: 'paint' });

// About 0.8 tall to the ears; `lift` picks the raised foreleg.
function horse(b, lift) {
  // barrel, chest and rump
  metal(b, sweep([[0, 0.45, -0.3, 0.05, 0.07], [0, 0.47, -0.25, 0.095, 0.115], [0, 0.46, -0.12, 0.092, 0.11], [0, 0.45, 0.02, 0.09, 0.105], [0, 0.47, 0.14, 0.1, 0.125], [0, 0.49, 0.21, 0.07, 0.1]], 10), { dark: true });
  // arched neck, head and muzzle
  metal(b, sweep([[0, 0.5, 0.13, 0.078, 0.11], [0, 0.6, 0.2, 0.062, 0.088], [0, 0.7, 0.235, 0.05, 0.068], [0, 0.775, 0.235, 0.045, 0.055]], 9));
  metal(b, sweep([[0, 0.79, 0.2, 0.04, 0.045], [0, 0.785, 0.26, 0.046, 0.055], [0, 0.735, 0.32, 0.034, 0.042], [0, 0.685, 0.365, 0.029, 0.034], [0, 0.665, 0.38, 0.018, 0.022]], 8));
  for (const s of [-1, 1]) metal(b, G.cone(0.016, 0.06, 5), { at: [s * 0.028, 0.845, 0.215], rot: [-0.2, 0, -s * 0.15] });
  // cropped mane and flowing tail
  for (let i = 0; i < 6; i++) metal(b, G.box(0.02, 0.05, 0.045), { at: [0, 0.6 + i * 0.045, 0.1 + i * 0.016 - (i > 4 ? 0.01 : 0)], rot: [-0.5, 0, 0] });
  metal(b, sweep([[0, 0.51, -0.3, 0.022], [0, 0.5, -0.37, 0.034], [0, 0.38, -0.41, 0.036], [0, 0.24, -0.4, 0.012]], 6), { dark: true });
  const leg = (x, z, pts) => metal(b, sweep(pts.map(([y, dz, r]) => [x, y, z + dz, r]), 6), { dark: true });
  for (const s of [-1, 1]) {
    leg(s * 0.055, -0.22, [[0.45, 0, 0.066], [0.31, 0.025, 0.044], [0.21, -0.035, 0.026], [0.07, -0.01, 0.02], [0.045, 0.0, 0.03], [0, 0.02, 0.034]]);
    if (s === lift) leg(s * 0.056, 0.15, [[0.44, 0, 0.052], [0.33, 0.09, 0.036], [0.3, 0.15, 0.028], [0.19, 0.11, 0.019], [0.16, 0.11, 0.027], [0.13, 0.13, 0.027]]);
    else leg(s * 0.056, 0.15, [[0.44, 0, 0.052], [0.3, 0.01, 0.034], [0.21, 0.015, 0.027], [0.07, 0.005, 0.019], [0.045, 0.01, 0.028], [0, 0.03, 0.032]]);
  }
  // harness
  metal(b, G.torus(0.112, 0.011, 4, 16), { at: [0, 0.47, 0.1], scale: [0.92, 1.1, 1] });
}

function chariot(b) {
  for (const s of [-1, 1]) {
    b.sub({ at: [s * 0.25, 0.17, -0.02], rot: [0, Math.PI / 2, 0] }, (p) => {
      metal(p, G.torus(0.155, 0.02, 6, 22));
      for (let i = 0; i < 4; i++) metal(p, G.box(0.3, 0.018, 0.016), { rot: [0, 0, (i * Math.PI) / 4] });
      metal(p, G.cyl(0.032, 0.032, 0.06, 8), { rot: [Math.PI / 2, 0, 0] });
    });
  }
  metal(b, G.cyl(0.018, 0.018, 0.52, 6), { at: [0, 0.17, -0.02], rot: [0, 0, Math.PI / 2] });
  // the curved front shield
  metal(b, G.lathe([[0.18, 0.2], [0.2, 0.32], [0.215, 0.5], [0.23, 0.52], [0.205, 0.53], [0.19, 0.42]], 18), { dark: true });
  metal(b, G.box(0.36, 0.05, 0.36), { at: [0, 0.2, -0.05], dark: true });
}

function victory(b) {
  // long pleated dress
  const folds = 16;
  metal(b, sweep([[0, 0.24, -0.02, 0.12, 0.12], [0, 0.42, -0.02, 0.1, 0.095], [0, 0.6, -0.02, 0.066, 0.058], [0, 0.69, -0.02, 0.082, 0.064], [0, 0.77, -0.02, 0.078, 0.052], [0, 0.81, -0.02, 0.026, 0.026], [0, 0.85, -0.02, 0.022, 0.022]], folds));
  for (let i = 0; i < 9; i++) {
    const a = -1.4 + i * 0.35;
    metal(b, G.tube([[0.12 * Math.sin(a), 0.26, -0.02 + 0.12 * Math.cos(a)], [0.068 * Math.sin(a), 0.6, -0.02 + 0.06 * Math.cos(a)]], 0.011, 2, 4));
  }
  metal(b, G.sphere(0.048, 10, 8), { at: [0, 0.895, -0.01], scale: [0.9, 1.12, 1] });
  metal(b, G.sphere(0.03, 8, 6), { at: [0, 0.935, -0.045] });
  // arms: one with the reins, one with the staff
  metal(b, sweep([[-0.075, 0.76, -0.01, 0.026], [-0.13, 0.66, 0.05, 0.021], [-0.09, 0.62, 0.15, 0.016]], 6));
  metal(b, sweep([[0.075, 0.76, -0.01, 0.026], [0.14, 0.68, 0.04, 0.021], [0.13, 0.76, 0.12, 0.016]], 6));
  // wings: three rows of feathers sweeping up and out
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const k = i / 8,
        a = 0.22 + k * 1.15,
        long = 0.52 - 0.3 * k;
      const root = [s * (0.05 + 0.2 * k), 0.74 + 0.17 * (1 - k) * k * 2, -0.1];
      const tip = [root[0] + s * long * Math.sin(a) * 0.95, root[1] + long * Math.cos(a), -0.14 - 0.05 * k];
      metal(b, sweep([[...root, 0.034, 0.012], [(root[0] + tip[0]) / 2, (root[1] + tip[1]) / 2 + 0.015, -0.115, 0.04, 0.012], [...tip, 0.012, 0.008]], 6));
    }
    metal(b, sweep([[s * 0.04, 0.72, -0.09, 0.03], [s * 0.15, 0.84, -0.1, 0.034], [s * 0.21, 1.0, -0.11, 0.026], [s * 0.2, 1.12, -0.12, 0.014]], 7));
  }
  // staff, oak wreath with the cross, eagle with spread wings
  const x = 0.13,
    z = 0.14;
  metal(b, G.cyl(0.011, 0.011, 0.95, 6, { base: true }), { at: [x, 0.3, z] });
  metal(b, G.torus(0.075, 0.018, 6, 18), { at: [x, 1.17, z] });
  for (const r of [0, Math.PI / 2]) metal(b, G.box(0.09, 0.024, 0.018), { at: [x, 1.17, z], rot: [0, 0, r] });
  metal(b, G.sphere(0.026, 7, 6), { at: [x, 1.29, z], scale: [0.9, 1.5, 0.9] });
  metal(b, G.sphere(0.014, 6, 5), { at: [x, 1.34, z + 0.01] });
  for (const s of [-1, 1]) metal(b, sweep([[x + s * 0.015, 1.28, z, 0.022, 0.009], [x + s * 0.07, 1.33, z, 0.026, 0.008], [x + s * 0.1, 1.37, z, 0.006]], 6));
}

export function quadriga(b) {
  metal(b, G.box(1.9, 0.06, 0.95, { base: true }), { dark: true });
  b.sub({ at: [0, 0.06, -0.12], scale: 1.26 }, (p) => {
    [[-0.68, 0.06, -0.62], [-0.25, 0.22, -0.2], [0.25, 0.22, 0.2], [0.68, 0.06, 0.62]].forEach(([x, z, turn], i) => p.sub({ at: [x, 0, z], rot: [0, turn, 0], scale: 0.92 }, (q) => horse(q, i % 2 ? 1 : -1)));
    p.sub({ at: [0, 0, -0.18] }, (q) => {
      chariot(q);
      victory(q);
    });
  });
}
