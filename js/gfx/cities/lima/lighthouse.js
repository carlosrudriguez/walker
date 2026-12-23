/**
 * The lighthouse of the Miraflores cliffs, in bands of navy and white, with its
 * gallery and lit lantern, and the two beams that sweep the evening. Stands on
 * y = 0. Uses kit.js and the light helpers in ./forms.js.
 */
import { THREE, G } from '../../kit.js';
import { mix } from '../shared/shapes.js';
import { additive, archPts, halo, lerp, plaster, pool, wash } from './forms.js';

const NAVY = '#27479a',
  WHITE = '#f6f3ea';
const BASE = 0.36,
  SHAFT = 1.62,
  R0 = 0.215,
  R1 = 0.135;
export const LAMP = BASE + SHAFT + 0.19;

export function lighthouse(b) {
  // an eight-sided plinth with a door and its steps
  b.add(G.cyl(0.42, 0.45, 0.06, 8, { base: true }), '#cfc7b6', { to: '#e6dfd0' });
  b.add(G.cyl(0.3, 0.32, 0.26, 8, { base: true }), '#d8d4ca', { at: [0, 0.06, 0], to: WHITE });
  b.add(G.cyl(0.35, 0.35, 0.04, 8, { base: true }), NAVY, { at: [0, 0.32, 0] });
  b.add(G.extrude(archPts(0, 0, 0.15, 0.13, 6), 0.02), WHITE, { at: [0, 0.06, 0.305] });
  b.add(G.extrude(archPts(0, 0, 0.1, 0.12, 6), 0.02), '#182340', { at: [0, 0.06, 0.312] });
  for (let i = 0; i < 2; i++) b.add(G.box(0.2, 0.03, 0.08), '#e0d8c8', { at: [0, 0.045 - i * 0.03, 0.36 + i * 0.05] });
  // bands, each a little shaded underneath
  const bands = 6;
  for (let i = 0; i < bands; i++) {
    const [a, c] = [lerp(R0, R1, i / bands), lerp(R0, R1, (i + 1) / bands)],
      tone = i % 2 ? WHITE : NAVY;
    plaster(b, G.cyl(c, a, SHAFT / bands, 20, { base: true, open: true }), mix(tone, '#1c2038', 0.16), { at: [0, BASE + (i * SHAFT) / bands, 0], to: tone });
    b.add(G.torus(a + 0.003, 0.006, 3, 20), i % 2 ? '#d8d4ca' : '#1c3478', { at: [0, BASE + (i * SHAFT) / bands, 0], rot: [Math.PI / 2, 0, 0] });
  }
  for (let i = 0; i < 4; i++) {
    const v = 0.2 + i * 0.38,
      r = lerp(R0, R1, v / SHAFT),
      a = i % 2 ? 0.35 : -0.1;
    b.add(G.box(0.05, 0.085, 0.02), '#f6f3ea', { at: [r * Math.sin(a), BASE + v, r * Math.cos(a)], rot: [0, a, 0] });
    b.add(G.plane(0.03, 0.06), '#ffd98a', { at: [(r + 0.012) * Math.sin(a), BASE + v, (r + 0.012) * Math.cos(a)], rot: [0, a, 0], mat: 'glow' });
  }
  // gallery on brackets
  let y = BASE + SHAFT;
  b.add(G.lathe([[R1, -0.05], [0.16, -0.02], [0.225, 0.01], [0.23, 0.045], [0, 0.045]], 18), NAVY, { at: [0, y, 0], to: '#3f64b8' });
  y += 0.045;
  for (const h of [0.045, 0.09]) b.add(G.torus(0.215, 0.006, 3, 20), WHITE, { at: [0, y + h, 0], rot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 14; i++) b.add(G.box(0.009, 0.09, 0.009, { base: true }), WHITE, { at: [0.215 * Math.cos(i * 0.449), y, 0.215 * Math.sin(i * 0.449)] });
  // lantern room under a ribbed cap
  b.add(G.cyl(0.105, 0.105, 0.23, 12, { base: true }), '#ffe08a', { at: [0, y, 0], mat: 'glow', to: '#fff6cc' });
  for (let i = 0; i < 8; i++) b.add(G.box(0.012, 0.23, 0.012, { base: true }), NAVY, { at: [0.108 * Math.cos(i * 0.785), y, 0.108 * Math.sin(i * 0.785)] });
  b.add(G.torus(0.108, 0.006, 3, 12), NAVY, { at: [0, y + 0.115, 0], rot: [Math.PI / 2, 0, 0] });
  y += 0.23;
  b.add(G.lathe([[0.15, 0], [0.15, 0.025], [0.12, 0.06], [0.06, 0.13], [0.03, 0.16], [0.036, 0.185], [0, 0.21]], 12), NAVY, { at: [0, y, 0], to: '#5a7cc8' });
  b.add(G.cyl(0.005, 0.007, 0.14, 4, { base: true }), WHITE, { at: [0, y + 0.2, 0] });
  halo(b, 0, LAMP, 0.12, 0.95, '#fff0c0', 0.6);
  pool(b, 0, 0, 0.35, 0.6, '#ffb552', 0.4, 0.35);
  wash(b, 0, 0.55, 0.24, 0.6, 1.0, '#ffb552', 0.28);
}

/** Both beams as one additive mesh, turning about its own origin. */
export function beams() {
  const L = 7,
    pos = [],
    colours = [];
  for (const s of [1, -1]) {
    const g = new THREE.ConeGeometry(0.42, L, 14, 1, true);
    g.translate(0, -L / 2, 0);
    g.rotateZ((s * Math.PI) / 2);
    const p = g.toNonIndexed().attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = 0.02 * Math.pow(Math.max(0, 1 - Math.abs(p.getX(i)) / L), 2);
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      colours.push(k, k * 0.92, k * 0.7);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  const mesh = new THREE.Mesh(g, additive({ side: THREE.DoubleSide }));
  mesh.renderOrder = 4;
  mesh.frustumCulled = false;
  return mesh;
}
