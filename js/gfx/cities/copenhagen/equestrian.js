/**
 * Frederik V on horseback, in green bronze: the horse at a walk with one foreleg
 * raised, the rider in Roman dress with a cloak, laurel and baton, on a tall
 * marble plinth with bronze plaques, inside a ring of stones and chains. The
 * horse walks towards +x; the plinth stands on y = 0, centred. The lathed and
 * swept limbs use the shapes of ../shared/, kit.js and ./parts.js.
 */
import { G } from '../../kit.js';
import { loft, sweep } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { PAL, TAU, rod } from './parts.js';

const LOW = '#2f6656',
  HIGH = '#a6d8c4';

/** An oval ring of the horse's body: centre, half height and half width. */
const rib = (x, y, h, w, n = 12) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * TAU;
  return [x, y + h * Math.cos(a), w * Math.sin(a)];
});

function horse(b) {
  const add = (g, o = {}) => b.add(g, LOW, { to: HIGH, ...o });
  add(loft([rib(-0.235, 0.42, 0.01, 0.01), rib(-0.225, 0.425, 0.05, 0.05), rib(-0.17, 0.425, 0.088, 0.08), rib(-0.07, 0.405, 0.087, 0.082), rib(0.04, 0.4, 0.09, 0.083), rib(0.13, 0.42, 0.092, 0.078), rib(0.19, 0.44, 0.07, 0.058), rib(0.22, 0.45, 0.02, 0.02)]));
  // the arched neck, head and mane
  add(sweep([[0.14, 0.45, 0, 0.075, 0.05], [0.2, 0.54, 0, 0.06, 0.042], [0.235, 0.63, 0, 0.046, 0.034], [0.265, 0.68, 0, 0.036, 0.03]], 9));
  add(sweep([[0.245, 0.69, 0, 0.038, 0.03], [0.29, 0.665, 0, 0.036, 0.028], [0.335, 0.615, 0, 0.026, 0.022], [0.355, 0.585, 0, 0.02, 0.018]], 8));
  for (const e of [-1, 1]) add(G.cone(0.011, 0.04, 4), { at: [0.25, 0.735, e * 0.02] });
  for (let i = 0; i < 6; i++) add(G.sphere(0.024, 6, 4), { at: [0.105 + i * 0.026, 0.53 + i * 0.036, 0.012], scale: [1, 1.3, 1.1] });
  // legs: thigh, knee, pastern and hoof
  const leg = (pts, z) => {
    add(sweep(pts.map(([x, y, r]) => [x, y, z, r, r]), 7));
    const [x, y] = pts[pts.length - 1];
    b.add(G.cyl(0.019, 0.027, 0.03, 7), LOW, { at: [x + 0.004, y - 0.004, z], to: HIGH });
  };
  leg([[-0.17, 0.41, 0.062], [-0.195, 0.29, 0.038], [-0.225, 0.19, 0.022], [-0.205, 0.08, 0.016], [-0.195, 0.02, 0.02]], -0.045);
  leg([[-0.16, 0.41, 0.064], [-0.145, 0.29, 0.04], [-0.16, 0.19, 0.022], [-0.115, 0.08, 0.016], [-0.1, 0.02, 0.02]], 0.047);
  leg([[0.13, 0.4, 0.05], [0.125, 0.28, 0.032], [0.12, 0.19, 0.021], [0.115, 0.08, 0.016], [0.12, 0.02, 0.02]], 0.044);
  leg([[0.15, 0.4, 0.05], [0.225, 0.32, 0.032], [0.27, 0.27, 0.022], [0.245, 0.17, 0.016], [0.225, 0.13, 0.018]], -0.044);
  add(sweep([[-0.225, 0.47, 0, 0.022, 0.022], [-0.275, 0.45, 0, 0.034, 0.03], [-0.305, 0.34, 0, 0.036, 0.032], [-0.3, 0.22, 0, 0.026, 0.024], [-0.32, 0.13, 0, 0.008, 0.008]], 8));
}

function rider(b) {
  const add = (g, o = {}) => b.add(g, LOW, { to: HIGH, ...o });
  // saddle cloth with a fringe, breastplate, pleated skirt
  add(G.sphere(1, 12, 7), { at: [-0.01, 0.46, 0], scale: [0.095, 0.05, 0.096] });
  add(G.lathe([[0.075, 0], [0.056, 0.05], [0.045, 0.08], [0.058, 0.14], [0.062, 0.175], [0.024, 0.2], [0.02, 0.215]], 10), { at: [0, 0.48, 0], scale: [0.86, 1, 1.1] });
  add(G.sphere(0.034, 10, 8), { at: [0.004, 0.725, 0], scale: [1, 1.18, 0.95] });
  add(G.torus(0.029, 0.006, 4, 10), { at: [-0.004, 0.745, 0], rot: [1.57, 0.25, 0] });
  add(G.box(0.012, 0.012, 0.01), { at: [0.034, 0.722, 0] });
  for (const e of [-1, 1]) add(sweep([[0.02, 0.485, e * 0.055, 0.034, 0.034], [0.085, 0.43, e * 0.085, 0.026, 0.026], [0.075, 0.33, e * 0.092, 0.018, 0.018], [0.105, 0.3, e * 0.094, 0.014, 0.012]], 7));
  add(sweep([[0.005, 0.645, 0.062, 0.024, 0.024], [0.055, 0.595, 0.095, 0.019, 0.019], [0.13, 0.59, 0.075, 0.015, 0.015]], 6));
  add(sweep([[0.005, 0.645, -0.062, 0.024, 0.024], [0.06, 0.61, -0.09, 0.019, 0.019], [0.115, 0.66, -0.07, 0.014, 0.014]], 6));
  rod(b, [0.09, 0.615, 0.076], [0.175, 0.665, 0.076], 0.011, LOW, { to: HIGH, seg: 6 });
  rod(b, [0.13, 0.59, 0.07], [0.33, 0.61, 0.026], 0.004, LOW, { to: HIGH, seg: 3 });
  // the cloak falls over the horse's back
  add(sweep([[-0.03, 0.655, 0, 0.022, 0.07], [-0.075, 0.6, 0, 0.022, 0.082], [-0.115, 0.54, 0, 0.02, 0.092], [-0.165, 0.5, 0, 0.012, 0.09]], 9));
}

export function equestrian(b) {
  // three steps, the plinth with its cornice and plaques
  for (const [w, d, y] of [[0.98, 0.7, 0], [0.84, 0.56, 0.035], [0.72, 0.44, 0.07]]) box(b, PAL.granite, 0, y + 0.018, 0, w, 0.036, d, PAL.graniteLight);
  box(b, '#c4bcac', 0, 0.33, 0, 0.56, 0.44, 0.27, '#fff8ea');
  for (const [y, w, d, h] of [[0.125, 0.62, 0.33, 0.045], [0.535, 0.61, 0.32, 0.025], [0.565, 0.67, 0.38, 0.03]]) box(b, '#d2cabb', 0, y, 0, w, h, d, '#fffaf0');
  b.add(G.cyl(0.085, 0.085, 0.014, 16), LOW, { at: [0, 0.34, 0.139], rot: [Math.PI / 2, 0, 0], scale: [1.35, 1, 1], to: HIGH });
  b.add(G.torus(0.085, 0.012, 4, 18), PAL.gold, { at: [0, 0.34, 0.146], scale: [1.35, 1, 1], to: PAL.goldLight });
  for (const e of [-1, 1]) box(b, '#d2cabb', e * 0.25, 0.33, 0.14, 0.045, 0.38, 0.02, '#fffaf0');
  b.sub({ at: [0, 0.575, 0], scale: 1.18 }, (p) => {
    box(p, LOW, 0, 0.008, 0, 0.5, 0.018, 0.2, HIGH);
    horse(p);
    rider(p);
  });
  // stones and chains
  const n = 12,
    at = (i) => [Math.sin((i / n) * TAU) * 0.78, 0, Math.cos((i / n) * TAU) * 0.52];
  for (let i = 0; i < n; i++) {
    const [x, , z] = at(i),
      [u, , v] = at(i + 1);
    b.add(G.cyl(0.02, 0.03, 0.15, 6, { base: true }), PAL.granite, { at: [x, 0, z], to: PAL.graniteLight });
    b.add(G.sphere(0.024, 6, 5), PAL.graniteLight, { at: [x, 0.16, z] });
    rod(b, [x, 0.13, z], [(x + u) / 2, 0.09, (z + v) / 2], 0.007, PAL.iron, { seg: 3 });
    rod(b, [(x + u) / 2, 0.09, (z + v) / 2], [u, 0.13, v], 0.007, PAL.iron, { seg: 3 });
  }
}
