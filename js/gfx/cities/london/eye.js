/**
 * The London Eye. eyeStand() bakes what stands still, in its own frame with the
 * ground on y = 0 under the hub: the leaning A-frame, the spindle, the backstays
 * and the boarding deck with its glazed pavilions. eyeWheel() returns the wheel
 * itself, a trussed rim on cable spokes, and 32 glass capsules that stay
 * upright as it turns. Uses kit.js and ./forms.js.
 */
import { THREE, G, Bake, MAT } from '../../kit.js';
import { mergeGeometries } from '../../../../vendor/BufferGeometryUtils.js';
import { C, pane, post, slab, strut } from './forms.js';

export const HUB = 3.44; // height of the axle
export const DECK = 0.97; // the boarding deck
const R = 1.8,
  N = 32,
  WHITE = '#f4f7f8',
  SHADE = '#b9c5cd';

export function eyeStand(b) {
  // two tapering legs lean in from the shore side and hold the spindle
  for (const e of [-1, 1]) {
    strut(b, [e * 1.18, 0, -1.5], [e * 0.6, HUB * 0.5, -0.86], 0.045, SHADE, { r1: 0.085, seg: 10, to: WHITE });
    strut(b, [e * 0.6, HUB * 0.5, -0.86], [e * 0.05, HUB, -0.24], 0.085, WHITE, { r1: 0.05, seg: 10 });
    post(b, '#a9adb0', e * 1.18, 0, -1.5, 0.16, 0.12, { n: 12, to: '#d5d8d8' });
    for (const u of [0.25, 0.85]) strut(b, [e * 0.04, HUB, -0.3], [e * u * 1.1, 0.1, -3.0], 0.011, '#dfe6ea', { mat: 'fine' });
  }
  strut(b, [-0.62, HUB * 0.48, -0.87], [0.62, HUB * 0.48, -0.87], 0.03, WHITE, { seg: 6 });
  b.add(G.cyl(0.085, 0.1, 0.5, 14), SHADE, { at: [0, HUB, -0.16], rot: [Math.PI / 2, 0, 0] });
  // the boarding deck under the wheel, on piles, with its rails and pavilions;
  // it lies low enough for umbrellas to clear the capsules
  slab(b, '#8f989e', 0, 0.9, 0, 2.5, 0.07, 0.5, '#cfd6da');
  slab(b, '#dfe5e8', 0, DECK, 0.25, 2.52, 0.025, 0.03);
  for (let i = 0; i < 7; i++) strut(b, [(i - 3) * 0.38, 0, 0.1], [(i - 3) * 0.38, 0.9, 0.1], 0.024, '#7e888f', { to: '#b4bdc3' });
  for (let i = 0; i <= 24; i++) pane(b, WHITE, (i - 12) * 0.104, DECK + 0.08, 0.262, 0.01, 0.13);
  pane(b, WHITE, 0, DECK + 0.15, 0.264, 2.5, 0.014);
  for (const e of [-1, 1]) {
    slab(b, '#a9c6d2', e * 0.96, DECK, 0.0, 0.46, 0.26, 0.36, '#e2f1f5');
    pane(b, '#ffd892', e * 0.96, DECK + 0.1, 0.186, 0.4, 0.15, '#fff2cc', 'glow');
    for (let i = 0; i < 5; i++) pane(b, WHITE, e * 0.96 + (i - 2) * 0.1, DECK + 0.12, 0.19, 0.012, 0.22);
    slab(b, WHITE, e * 0.96, DECK + 0.26, 0, 0.54, 0.03, 0.44);
    // the drive tyres that turn the rim, behind it
    for (const u of [0.22, 0.34]) b.add(G.torus(0.04, 0.018, 5, 10), '#2a2f34', { at: [e * u, 1.69, -0.15] });
    slab(b, WHITE, e * 0.28, DECK, -0.2, 0.2, 0.74, 0.06, SHADE);
  }
}

// A capsule: a glass egg between two steel hoops, with a floor, a bench and people.
function capsuleGeometry() {
  const b = new Bake();
  const o = { scale: [1.32, 0.88, 0.94] };
  b.add(G.sphere(0.086, 12, 7), '#2f6f92', { ...o, to: '#cfeaf6' });
  for (const u of [-0.042, 0.042]) b.add(G.torus(0.076, 0.0075, 3, 12), WHITE, { at: [u, 0, 0], rot: [0, Math.PI / 2, 0] });
  b.add(G.box(0.2, 0.014, 0.02), WHITE, { at: [0, -0.012, 0.078] });
  b.add(G.box(0.17, 0.028, 0.1), '#d7dee2', { at: [0, -0.068, 0.02] });
  for (const [x, c] of [[-0.055, '#c8322e'], [-0.018, '#2c4a80'], [0.02, '#e0b040'], [0.058, '#2f3438']]) {
    b.add(G.plane(0.02, 0.04), c, { at: [x, -0.028, 0.084] });
    b.add(G.plane(0.015, 0.017), '#edc4a0', { at: [x, 0.0, 0.085] });
  }
  b.add(G.plane(0.09, 0.018), '#ffffff', { at: [-0.03, 0.045, 0.067], rot: [-0.6, 0, 0] });
  const g = mergeGeometries(b.parts.matte, false);
  return g;
}

export function eyeWheel() {
  const wheel = new THREE.Group(),
    turning = new THREE.Group(),
    b = new Bake();
  const on = (r, a, z) => [Math.sin(a) * r, Math.cos(a) * r, z];
  // the rim: a triangular truss of three hoops
  for (const z of [-0.085, 0.085]) b.add(G.torus(R - 0.02, 0.017, 4, 64), WHITE, { at: [0, 0, z] });
  b.add(G.torus(R - 0.15, 0.015, 4, 64), WHITE, {});
  const bays = 64;
  for (let i = 0; i < bays; i++) {
    const a = (i / bays) * Math.PI * 2,
      n = ((i + 1) / bays) * Math.PI * 2;
    for (const z of [-0.085, 0.085]) strut(b, on(R - 0.02, a, z), on(R - 0.15, i % 2 ? a : n, 0), 0.0075, i % 2 ? WHITE : SHADE, { seg: 3 });
    if (i % 2) strut(b, on(R - 0.02, a, -0.085), on(R - 0.02, a, 0.085), 0.007, SHADE, { seg: 3 });
    // the cables, laid alternately to both ends of the hub
    strut(b, on(0.075, a + (i % 4 < 2 ? 0.5 : -0.5), i % 2 ? 0.13 : -0.13), on(R - 0.155, a, 0), 0.0052, '#eef3f5', { seg: 3 });
  }
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    strut(b, on(R - 0.03, a, 0.07), on(R + 0.045, a, 0.05), 0.011, WHITE, { seg: 4 });
  }
  // the hub, with a flange at each end
  b.add(G.cyl(0.07, 0.07, 0.34, 16), SHADE, { rot: [Math.PI / 2, 0, 0] });
  for (const z of [-0.14, 0.14]) b.add(G.cyl(0.115, 0.115, 0.03, 18), WHITE, { at: [0, 0, z], rot: [Math.PI / 2, 0, 0] });
  b.add(G.cyl(0.05, 0.05, 0.03, 14), '#c8322e', { at: [0, 0, 0.17], rot: [Math.PI / 2, 0, 0] });
  turning.add(...b.build().children);
  const pods = new THREE.InstancedMesh(capsuleGeometry(), MAT.matte, N),
    m = new THREE.Matrix4();
  pods.castShadow = true;
  wheel.add(turning, pods);
  const turn = (angle) => {
    turning.rotation.z = angle;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 - angle;
      pods.setMatrixAt(i, m.makeTranslation(Math.sin(a) * (R + 0.09), Math.cos(a) * (R + 0.09), 0.05));
    }
    pods.instanceMatrix.needsUpdate = true;
  };
  turn(0);
  // the frustum box of an instanced mesh is computed once; the wheel never leaves it
  pods.computeBoundingSphere();
  return { wheel, turn };
}

/** County Hall, low and pale on the bank behind the wheel. */
export function countyHall(b) {
  const lo = '#a4abaf',
    hi = '#c6cbcc';
  slab(b, lo, 0, 0, 0, 4.4, 0.95, 0.6, hi);
  b.add(G.prism(0.7, 0.42, 4.5), '#a88478', { at: [0, 0.95, 0], rot: [0, Math.PI / 2, 0], to: '#c4a598' });
  for (let i = 0; i < 26; i++) for (const y of [0.22, 0.48, 0.74]) pane(b, (i * 7 + y * 100) % 9 < 2 ? '#e9c48c' : '#5f6a76', (i - 12.5) * 0.165, y, 0.306, 0.07, 0.15);
  for (let i = 0; i < 9; i++) slab(b, hi, (i - 4) * 0.52, 1.1, 0.0, 0.1, 0.42, 0.14);
  for (let i = 0; i <= 14; i++) post(b, hi, (i - 7) * 0.075, 0.12, 0.33, 0.016, 0.7, { n: 5 });
  slab(b, hi, 0, 0.95, 0.1, 0.6, 0.45, 0.4);
  b.add(G.cone(0.13, 0.5, 6, { base: true }), '#7d8b8a', { at: [0, 1.4, 0.05], to: C.white });
}
