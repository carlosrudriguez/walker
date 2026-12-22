/**
 * Street furniture of Barranco and the promenade: ornate lamp posts with one or
 * three lanterns, the anticucho cart with its glowing coals and parasol, and the
 * colours people wear.
 * Uses kit.js and the lamplight in ./forms.js.
 */
import { THREE, G } from '../../kit.js';
import { rod, halo, pool, IRON, WARM } from './forms.js';

export const CLOTHES = ['#d8403a', '#2f6db0', '#f2b83a', '#f4ece0', '#2f8a68', '#8a4ab0', '#e8762a', '#3c4a78', '#e86a9c'];
const lit = '#ffe6ae';

export function lantern(b, x, y, z, s) {
  b.add(G.cyl(0.036 * s, 0.022 * s, 0.075 * s, 6, { base: true }), WARM, { at: [x, y, z], mat: 'glow', to: lit });
  b.add(G.cone(0.052 * s, 0.045 * s, 6, { base: true }), IRON, { at: [x, y + 0.075 * s, z] });
  b.add(G.ico(0.012 * s, 0), IRON, { at: [x, y + 0.13 * s, z] });
  b.add(G.cyl(0.03 * s, 0.016 * s, 0.02 * s, 6), IRON, { at: [x, y - 0.008 * s, z] });
  halo(b, x, y + 0.04 * s, z, 0.3 * s, WARM, 0.55);
}

/** An iron lamp post; `arms: 0` leaves a single lantern on top. */
export function lamp(b, x, y, z, { h = 1, arms = 1, slim = 1, pool: r = 0.9, deep = r * 0.55 } = {}) {
  const w = slim;
  b.add(G.cyl(0.05 * w, 0.068 * w, 0.06, 8, { base: true }), IRON, { at: [x, y, z], to: '#4a4852' });
  b.add(G.lathe([[0.04 * w, 0], [0.046 * w, 0.03], [0.026 * w, 0.06], [0.03 * w, 0.1], [0.018 * w, 0.13]], 6), IRON, { at: [x, y + 0.06, z], to: '#4a4852' });
  b.add(G.cyl(0.012 * w, 0.018 * w, h - 0.17, 6, { base: true }), IRON, { at: [x, y + 0.17, z], to: '#4a4852' });
  for (const k of [0.46, 0.8]) b.add(G.sphere(0.024 * w, 5, 3), IRON, { at: [x, y + h * k, z] });
  if (arms) {
    for (const s of [-1, 1]) {
      b.add(G.tube([[x, y + h * 0.8, z], [x + s * 0.07, y + h * 0.76, z], [x + s * 0.15, y + h * 0.79, z], [x + s * 0.18, y + h * 0.88, z]], 0.009, 5, 3), IRON);
      b.add(G.torus(0.026, 0.006, 3, 6), IRON, { at: [x + s * 0.06, y + h * 0.86, z] });
      lantern(b, x + s * 0.18, y + h * 0.89, z, 0.85);
    }
  }
  lantern(b, x, y + h, z, 1.1 * Math.max(0.75, slim));
  if (r) pool(b, x, y, z + 0.04, r, WARM, 0.34, deep);
}

/** The anticucho cart, in the colours of the flag. */
export function foodCart(b, x, z) {
  for (const s of [-1, 1]) {
    b.add(G.cyl(0.09, 0.09, 0.03, 12), '#27272b', { at: [x - 0.14, 0.09, z + s * 0.18], rot: [Math.PI / 2, 0, 0] });
    b.add(G.cyl(0.05, 0.05, 0.036, 8), '#d8d4cc', { at: [x - 0.14, 0.09, z + s * 0.18], rot: [Math.PI / 2, 0, 0] });
    b.add(G.box(0.03, 0.16, 0.03, { base: true }), '#3a3a3e', { at: [x + 0.22, 0, z + s * 0.12] });
  }
  b.add(G.rbox(0.58, 0.3, 0.34, 0.03, { base: true }), '#c40e1e', { at: [x, 0.14, z], to: '#ee3a3a' });
  b.add(G.box(0.2, 0.26, 0.346, { base: true }), '#f4f1ea', { at: [x, 0.16, z] });
  b.add(G.box(0.64, 0.03, 0.4, { base: true }), '#c9ccd0', { at: [x, 0.44, z], to: '#f0f0f0' });
  // the grill, with skewers over the coals
  b.add(G.box(0.24, 0.05, 0.26, { base: true }), '#2b2b2e', { at: [x - 0.17, 0.47, z] });
  b.add(G.box(0.2, 0.012, 0.22, { base: true }), '#ff7a2a', { at: [x - 0.17, 0.52, z], mat: 'glow' });
  for (let i = 0; i < 4; i++) {
    rod(b, [x - 0.3, 0.546, z - 0.075 + i * 0.05], [x - 0.04, 0.546, z - 0.075 + i * 0.05], 0.004, '#e0c890', { seg: 3 });
    for (let k = 0; k < 3; k++) b.add(G.box(0.045, 0.026, 0.026), k % 2 ? '#8a4426' : '#6c301c', { at: [x - 0.23 + k * 0.06, 0.55, z - 0.075 + i * 0.05] });
  }
  halo(b, x - 0.17, 0.56, z + 0.1, 0.34, '#ff8a3a', 0.5);
  // a glass case of food and a pot
  b.add(G.box(0.22, 0.13, 0.22, { base: true }), '#9fc6cc', { at: [x + 0.16, 0.47, z - 0.04], to: '#e4f4f0' });
  for (let i = 0; i < 3; i++) b.add(G.sphere(0.03, 6, 4), ['#e8b44c', '#c8702c', '#f0dca0'][i], { at: [x + 0.09 + i * 0.07, 0.5, z + 0.076] });
  b.add(G.cyl(0.05, 0.045, 0.08, 8, { base: true }), '#d8d8dc', { at: [x + 0.24, 0.47, z + 0.13] });
  // the parasol, in eight gores with a scalloped edge
  b.add(G.cyl(0.011, 0.011, 0.78, 5, { base: true }), '#e8e8e8', { at: [x, 0.47, z - 0.08] });
  for (let i = 0; i < 8; i++) {
    const tone = i % 2 ? '#fbf4e8' : '#e01c2a',
      a = ((i + 0.5) * Math.PI) / 4;
    b.add(new THREE.ConeGeometry(0.47, 0.17, 2, 1, true, (i * Math.PI) / 4, Math.PI / 4), tone, { at: [x, 1.22, z - 0.08] });
    b.add(G.plane(0.34, 0.05), tone, { at: [x + 0.435 * Math.sin(a), 1.115, z - 0.08 + 0.435 * Math.cos(a)], rot: [0, a, 0] });
  }
  b.add(G.sphere(0.02, 6, 4), '#e2b84a', { at: [x, 1.31, z - 0.08] });
  b.add(G.sphere(0.035, 8, 6), '#ffe2a0', { at: [x + 0.12, 1.0, z - 0.08], mat: 'glow' });
  halo(b, x + 0.12, 1.0, z, 0.36, '#ffd28a', 0.5);
  pool(b, x, 0, z + 0.1, 0.9, '#ffb060', 0.4, 0.5);
  for (const u of [0.16, -0.16]) {
    b.add(G.cyl(0.07, 0.07, 0.025, 8, { base: true }), '#2f6fb0', { at: [x + u, 0.18, z + 0.56] });
    b.add(G.cyl(0.012, 0.03, 0.18, 5, { base: true }), '#3a3a3e', { at: [x + u, 0, z + 0.56] });
  }
}
