/**
 * Kartlis Deda, the Mother of Georgia: a tall pale figure on the ridge in a long
 * robe and veil, holding a bowl of wine for friends and a sword for enemies. She
 * stands on a stepped plinth between two white floodlights. Built from rings of
 * points, so the folds of the robe are real; stands on y = 0, facing +z, about
 * 2.9 units tall. Uses kit.js and the shapes of ../shared/.
 */
import { G } from '../../kit.js';
import { loft, sweep } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';

const LOW = '#a9b2d0',
  HIGH = '#f2f4ff';
const pale = (b, g, o = {}) => b.add(g, LOW, { to: HIGH, ...o });
const N = 36;

// Rings of the robe: [height, half width, half depth, depth of the folds].
const ROBE = [[0, 0.3, 0.25, 0.1], [0.1, 0.285, 0.235, 0.1], [0.45, 0.25, 0.2, 0.09], [0.8, 0.225, 0.178, 0.075], [1.05, 0.212, 0.162, 0.05], [1.2, 0.19, 0.142, 0.025], [1.3, 0.168, 0.13, 0.01], [1.42, 0.186, 0.14, 0.02], [1.56, 0.222, 0.156, 0.03], [1.68, 0.236, 0.144, 0.015], [1.77, 0.19, 0.118, 0], [1.84, 0.09, 0.08, 0], [1.94, 0.066, 0.066, 0]];
const ring = ([y, rx, rz, fold]) =>
  Array.from({ length: N }, (_, j) => {
    const a = (j / N) * Math.PI * 2,
      k = 1 + fold * Math.sin(a * 9 + Math.sin(y * 3) * 0.6) * (0.6 + 0.4 * Math.cos(a * 2));
    return [rx * k * Math.sin(a), y, rz * k * Math.cos(a)];
  });
// Bust modelled into the front of the bodice.
const bodice = (r) => (r.forEach((p) => p[2] > 0 && p[1] > 1.4 && p[1] < 1.72 && (p[2] += 0.035 * Math.exp(-(((Math.abs(p[0]) - 0.085) / 0.06) ** 2)))), r);

export const HEIGHT = 0.52; // of the plinth
export function deda(b, night) {
  // plinth
  for (const [w, y, h] of [[1.25, 0, 0.12], [1.0, 0.12, 0.12], [0.76, 0.24, 0.24]]) clad(b, 'stone', G.box(w, h, w * 0.86, { base: true }), '#8c8aa6', { at: [0, y, 0], to: '#d4d0e2' });
  b.add(G.box(0.82, 0.05, 0.72), '#e4e2f0', { at: [0, HEIGHT - 0.025, 0] });
  b.sub({ at: [0, HEIGHT, 0] }, (p) => {
    pale(p, loft(ROBE.map((r) => bodice(ring(r)))));
    // girdle with its long ends, hem and the edge of the mantle
    pale(p, G.torus(0.166, 0.016, 5, 24), { at: [0, 1.3, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 0.79, 1] });
    for (const s of [-1, 1]) pale(p, G.box(0.03, 0.62, 0.014), { at: [s * 0.03, 0.98, 0.168 + s * 0.004], rot: [-0.05, 0, s * 0.03] });
    for (const s of [-1, 1]) pale(p, sweep([[s * 0.05, 1.86, 0.03, 0.04, 0.03], [s * 0.2, 1.72, -0.03, 0.06, 0.05], [s * 0.26, 1.3, -0.1, 0.07, 0.05], [s * 0.3, 0.7, -0.12, 0.08, 0.05], [s * 0.31, 0.12, -0.13, 0.085, 0.05]], 8));
    // head, face, plaits and the flat Georgian crown over a veil
    pale(p, G.sphere(0.094, 14, 12), { at: [0, 2.05, 0.014], scale: [0.9, 1.2, 1] });
    pale(p, G.box(0.018, 0.05, 0.03), { at: [0, 2.045, 0.108] });
    p.add(G.box(0.045, 0.01, 0.012), '#8088b0', { at: [0, 1.995, 0.1] });
    for (const s of [-1, 1]) {
      p.add(G.box(0.028, 0.012, 0.012), '#7078a4', { at: [s * 0.036, 2.075, 0.1] });
      pale(p, sweep([[s * 0.085, 2.06, 0.04, 0.026], [s * 0.1, 1.86, 0.08, 0.028], [s * 0.095, 1.6, 0.15, 0.024], [s * 0.09, 1.42, 0.15, 0.014]], 6));
    }
    pale(p, G.cyl(0.108, 0.1, 0.075, 16), { at: [0, 2.165, 0.0] });
    pale(p, G.sphere(0.03, 8, 6), { at: [0, 2.165, 0.105] });
    pale(p, sweep([[0, 2.2, -0.01, 0.1, 0.07], [0, 2.1, -0.07, 0.125, 0.06], [0, 1.84, -0.11, 0.17, 0.05], [0, 1.3, -0.17, 0.22, 0.04], [0, 0.7, -0.2, 0.25, 0.04]], 10));
    // her left arm lifts the bowl; it stands clear of her shoulder
    pale(p, sweep([[0.19, 1.7, 0.02, 0.066], [0.3, 1.52, 0.06, 0.062], [0.375, 1.4, 0.12, 0.052], [0.42, 1.52, 0.2, 0.044], [0.45, 1.68, 0.24, 0.034]], 9));
    pale(p, sweep([[0.36, 1.42, 0.1, 0.06], [0.37, 1.28, 0.08, 0.07, 0.04], [0.36, 1.1, 0.05, 0.05, 0.03]], 7));
    pale(p, G.lathe([[0.03, 0], [0.05, 0.01], [0.12, 0.05], [0.148, 0.105], [0.14, 0.105], [0.1, 0.07], [0.01, 0.055]], 18), { at: [0.46, 1.71, 0.25] });
    p.add(G.cyl(0.125, 0.125, 0.006, 14), '#8c2848', { at: [0.46, 1.796, 0.25] });
    // her right hand holds the sword level across the robe
    pale(p, sweep([[-0.19, 1.7, 0.02, 0.066], [-0.31, 1.5, 0.04, 0.062], [-0.35, 1.3, 0.1, 0.052], [-0.27, 1.17, 0.2, 0.044], [-0.19, 1.13, 0.245, 0.034]], 9));
    pale(p, G.sphere(0.042, 8, 6), { at: [-0.18, 1.125, 0.25] });
    p.sub({ at: [-0.18, 1.12, 0.262], rot: [0, 0, 0.16] }, (q) => {
      q.add(G.extrude([[0.05, -0.026], [0.52, -0.016], [0.6, 0], [0.52, 0.016], [0.05, 0.026]], 0.016), '#c4cce8', { to: '#ffffff', rot: [0, 0, Math.PI] });
      q.add(G.box(0.026, 0.2, 0.034), '#dce0f4', { at: [-0.05, 0, 0] });
      q.add(G.box(0.17, 0.034, 0.03), '#aab2d4', { at: [0.05, 0, 0] });
      q.add(G.sphere(0.028, 8, 6), '#f2f4ff', { at: [0.145, 0, 0] });
    });
  });
  for (const s of [-1, 1]) {
    b.add(G.box(0.1, 0.08, 0.08), '#2c2c40', { at: [s * 0.85, 0.08, 0.62], rot: [-0.5, -s * 0.5, 0] });
    b.add(G.plane(0.08, 0.06), '#f0f6ff', { at: [s * 0.83, 0.11, 0.67], mat: 'glow' });
    night.halo(s * 0.84, 0.12, 0.7, 0.7, '#a8c0ff', 0.6);
    night.lamp(s * 0.8, 0.5, 1.3, 2.4, 2.6, '#d4deff');
    night.lamp(s * 0.7, 2.2, 1.5, 2.2, 2.4, '#e0e8ff');
  }
  night.pool(0, 0.02, 0.4, 2.4, 1.4, '#7c94f0', 0.35);
}
