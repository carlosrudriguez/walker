/**
 * The Little Mermaid on her granite boulder at the water's edge, in bronze gone
 * green, with the smaller stones around her. Stands on y = 0, the water, at
 * x = z = 0. Uses kit.js, ./parts.js and the shapes of ../shared/.
 */
import { G } from '../../kit.js';
import { sweep } from '../shared/shapes.js';
import { rod } from './parts.js';

/** A boulder worn round by the water: a sphere pushed in and out, always alike. */
function boulder(b, x, y, z, r, scale, seed, { low = '#4c4038', high = '#a8948a', turn = 0 } = {}) {
  const g = G.sphere(r, 14, 10),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [u, v, w] = [p.getX(i) / r, p.getY(i) / r, p.getZ(i) / r],
      k = 1 + 0.09 * Math.sin(u * 3.1 + seed) * Math.cos(w * 2.7 + seed * 2) + 0.06 * Math.sin(v * 4.3 + u * 3 + seed),
      flat = (n) => Math.sign(n) * Math.pow(Math.abs(n), 0.86);
    p.setXYZ(i, flat(u) * r * k, flat(v) * r * k, flat(w) * r * k);
  }
  g.computeVertexNormals();
  b.add(g, low, { at: [x, y, z], scale, rot: [0, 0, turn], to: high });
}

const BRONZE = '#3f4c40',
  LIGHT = '#a3b494';

function bronze(b) {
  const add = (g, o = {}) => b.add(g, BRONZE, { to: LIGHT, ...o });
  // legs folded to one side, knees forward, running out into fins
  add(sweep([[0, 0.065, 0, 0.078], [0.09, 0.075, 0.085, 0.072], [0.2, 0.085, 0.12, 0.058], [0.275, 0.05, 0.06, 0.044], [0.32, 0.022, -0.01, 0.03], [0.37, 0, -0.07, 0.014]], 9));
  add(sweep([[0, 0.09, -0.04, 0.07], [0.08, 0.11, 0.04, 0.062], [0.185, 0.125, 0.085, 0.05], [0.26, 0.085, 0.03, 0.04], [0.31, 0.045, -0.04, 0.026]], 9));
  for (const [x, z, a] of [[0.4, -0.1, -0.9], [0.37, -0.12, -1.5]]) add(G.cone(0.05, 0.13, 6), { at: [x, 0, z], rot: [Math.PI / 2, 0, a], scale: [1, 1, 0.32] });
  // the body, leaning on her right arm, the head bowed and turned to the harbour
  add(sweep([[0, 0.04, 0, 0.084, 0.075], [-0.014, 0.12, 0, 0.066, 0.055], [-0.026, 0.18, 0.004, 0.058, 0.05], [-0.04, 0.25, 0.012, 0.066, 0.056], [-0.05, 0.31, 0.02, 0.074, 0.054], [-0.058, 0.352, 0.026, 0.07, 0.042], [-0.064, 0.38, 0.034, 0.032, 0.03], [-0.07, 0.425, 0.05, 0.022, 0.023]], 12));
  for (const x of [-0.074, -0.018]) add(G.sphere(0.027, 9, 7), { at: [x, 0.28, 0.05], scale: [1, 0.95, 0.75] });
  add(G.sphere(0.047, 14, 10), { at: [-0.076, 0.458, 0.066], scale: [0.84, 1.08, 0.94], rot: [0.22, 0.2, 0] });
  add(G.cone(0.008, 0.026, 4), { at: [-0.066, 0.455, 0.108], rot: [0.5, 0.2, 0] });
  for (const x of [-0.081, -0.05]) b.add(G.box(0.016, 0.005, 0.006), BRONZE, { at: [x, 0.466, 0.105] });
  b.add(G.box(0.016, 0.005, 0.006), BRONZE, { at: [-0.065, 0.434, 0.106] });
  // hair drawn back and falling behind the shoulders
  b.add(G.sphere(0.051, 10, 7), '#2f3a30', { at: [-0.079, 0.474, 0.052], scale: [0.9, 1, 0.98], to: '#7c8c70' });
  b.add(sweep([[-0.08, 0.47, 0.02, 0.034], [-0.082, 0.41, -0.006, 0.026], [-0.076, 0.34, -0.02, 0.012]], 7), '#2f3a30', { to: '#6f7f66' });
  // arms
  add(sweep([[-0.09, 0.352, 0.024, 0.02], [-0.116, 0.338, 0.026, 0.028], [-0.134, 0.29, 0.03, 0.026], [-0.155, 0.2, 0.042, 0.021], [-0.165, 0.07, 0.06, 0.018], [-0.16, 0, 0.07, 0.02]], 7));
  add(sweep([[-0.022, 0.356, 0.034, 0.02], [0.004, 0.342, 0.04, 0.027], [0.026, 0.3, 0.052, 0.025], [0.058, 0.23, 0.08, 0.021], [0.085, 0.16, 0.12, 0.017], [0.12, 0.13, 0.13, 0.017]], 7));
}

export function mermaid(b) {
  boulder(b, 0.02, 0.27, 0, 0.27, [1.72, 0.66, 1.1], 3, { low: '#5c4c44', high: '#bca698', turn: -0.06 });
  boulder(b, -0.34, 0.06, 0.16, 0.2, [0.95, 1, 0.9], 8, { low: '#33302e', high: '#86786c', turn: 0.3 });
  boulder(b, 0.14, 0.04, 0.24, 0.2, [1.35, 0.8, 0.8], 5, { low: '#54443a', high: '#b49a84', turn: -0.45 });
  boulder(b, 0.42, 0.06, 0.02, 0.18, [1.1, 0.95, 1], 11, { turn: 0.2 });
  boulder(b, 0.76, 0.02, 0.14, 0.17, [1.15, 0.85, 1], 6, { low: '#33302e', high: '#8c8076', turn: -0.4 });
  boulder(b, -0.56, 0.01, 0.2, 0.14, [1.15, 0.75, 1], 14);
  boulder(b, -0.06, 0.01, 0.46, 0.12, [1, 0.9, 1], 9, { low: '#3c3634', high: '#988a80', turn: 0.5 });
  boulder(b, -0.38, 0, 0.44, 0.09, [1.3, 0.6, 1], 2);
  // weed at the waterline
  for (const [x, z, r] of [[-0.3, 0.22, 0.07], [0.3, 0.26, 0.06], [0.55, 0.3, 0.05]]) b.add(G.ico(r, 0), '#2f4a34', { at: [x, 0.01, z], scale: [1.6, 0.4, 0.8], to: '#6f8450' });
  b.sub({ at: [-0.06, 0.415, 0.02], rot: [0, -0.35, 0], scale: 1.42 }, bronze);
  rod(b, [-0.02, 0.38, 0.02], [-0.02, 0.44, 0.02], 0.1, BRONZE, { r2: 0.08, seg: 9, to: LIGHT });
}
