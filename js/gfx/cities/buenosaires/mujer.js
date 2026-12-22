/**
 * The Puente de la Mujer, the way over the dock in the playing field:
 * Calatrava's footbridge with a slim white deck, a timber walkway and one white
 * mast leaning hard out over the water with its harp of cables. The mast stands
 * on a round pier beside the deck and leans away from it, so nothing rises over
 * the walkway. Uses kit.js, the levels of ground.js and ./rods.js.
 */
import { G } from '../../kit.js';
import { PAVE_H, WATER_H } from '../../ground.js';
import { rod } from './rods.js';

const PI = Math.PI,
  lerp = (a, b, k) => a + (b - a) * k;

export function puenteMujer(b, box) {
  const { x0, x1, z0, z1 } = box;
  const W = x1 - x0;
  const L = z1 - z0;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const P = PAVE_H;
  const white = '#f3f4f1';
  const whiteLo = '#c9cfd4';
  // the steel box girder under the deck, tapering to a keel
  const girder = G.extrude([[-W / 2 + 0.05, 0], [W / 2 - 0.05, 0], [W / 2 - 0.32, -0.15], [-W / 2 + 0.32, -0.15]], L + 0.02);
  b.add(girder, whiteLo, { at: [cx, P - 0.035, cz], to: white });
  // the deck plate and the pale timber walkway, flush at PAVE_H
  b.add(G.box(W, 0.035, L, { base: true }), white, { at: [cx, P - 0.035, cz] });
  b.add(G.box(W - 0.14, 0.004, L, { base: true }), '#cfa877', { at: [cx, P - 0.003, cz] });
  const n = Math.round(L / 0.1);
  for (let i = 1; i < n; i++) b.add(G.box(W - 0.14, 0.003, 0.01, { base: true }), '#9c7a52', { at: [cx, P, z0 + (L * i) / n] });
  b.add(G.box(0.03, 0.003, L, { base: true }), '#eef0ee', { at: [cx, P, cz] });
  // white edge beams with a line of lights, and low open railings
  for (const s of [-1, 1]) {
    const ex = cx + s * (W / 2 - 0.035);
    b.add(G.box(0.07, 0.04, L, { base: true }), white, { at: [ex, P, cz], mat: 'paint' });
    b.add(G.box(0.012, 0.012, L), '#eaf7ff', { at: [ex - s * 0.04, P + 0.008, cz], mat: 'glow' });
    // a fin on the outer face, as on the real deck
    b.add(G.box(0.02, 0.14, L, { base: true }), white, { at: [cx + s * (W / 2 + 0.01), P - 0.12, cz], mat: 'paint' });
    const np = Math.round(L / 0.24);
    for (let i = 0; i <= np; i++) b.add(G.box(0.012, 0.14, 0.012, { base: true }), '#e9ecef', { at: [ex, P + 0.04, z0 + 0.02 + ((L - 0.04) * i) / np], mat: 'metal' });
    b.add(G.cyl(0.011, 0.011, L, 6), '#f6f7f5', { at: [ex, P + 0.185, cz], rot: [PI / 2, 0, 0], mat: 'paint' });
    b.add(G.cyl(0.004, 0.004, L, 4), '#b9c0c6', { at: [ex, P + 0.11, cz], rot: [PI / 2, 0, 0], mat: 'metal' });
  }
  // the round pier and the stub that ties it to the deck
  const px = x1 + 0.34;
  const pz = z1 - Math.min(0.36, L * 0.18);
  b.add(G.cyl(0.29, 0.31, P - WATER_H + 0.1, 24, { base: true }), '#e3e5e2', { at: [px, WATER_H - 0.1, pz], to: white });
  b.add(G.cyl(0.33, 0.33, 0.04, 24, { base: true }), white, { at: [px, P - 0.04, pz], mat: 'paint' });
  b.add(G.box(0.36, 0.06, 0.4, { base: true }), white, { at: [x1 + 0.1, P - 0.06, pz] });
  b.add(G.torus(0.31, 0.012, 4, 24), '#eaf7ff', { at: [px, P - 0.02, pz], rot: [PI / 2, 0, 0], mat: 'glow' });
  // the mast: leaning 39 degrees from the horizontal, out and a little back
  const elev = (39 * PI) / 180;
  const yaw = 0.32;
  const Lm = 3.1;
  const dir = [Math.cos(elev) * Math.cos(yaw), Math.sin(elev), -Math.cos(elev) * Math.sin(yaw)];
  const base = [px, P, pz];
  const at = (u) => [base[0] + dir[0] * Lm * u, base[1] + dir[1] * Lm * u, base[2] + dir[2] * Lm * u];
  b.add(G.sphere(0.07, 12, 8), white, { at: [px, P + 0.02, pz], mat: 'paint' });
  rod(b, base, at(0.35), 0.06, 0.055, white, 'paint', 10);
  rod(b, at(0.35), at(0.75), 0.055, 0.038, white, 'paint', 10);
  rod(b, at(0.75), at(1), 0.038, 0.01, white, 'paint', 8);
  // the harp of cables: higher on the mast, further along the deck
  const nc = 9;
  for (let i = 0; i < nc; i++) {
    const k = i / (nc - 1);
    const m = at(0.3 + 0.66 * k);
    const dz = lerp(z1 - 0.25, z0 + 0.25, k);
    rod(b, m, [x1 - 0.03, P + 0.04, dz], 0.007, 0.007, '#f4f6f7', 'paint', 4);
    b.add(G.box(0.03, 0.03, 0.03), whiteLo, { at: [x1 - 0.03, P + 0.04, dz] });
  }
}
