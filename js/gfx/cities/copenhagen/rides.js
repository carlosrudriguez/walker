/**
 * Two rides of Tivoli that turn: the Star Flyer, a striped mast under a gilded
 * star with a carriage of flying chairs, and the balloon wheel, whose baskets
 * hang upright under little balloons. The *Mast and *Frame functions add the
 * still parts to a Bake; the others return the moving parts. Each stands on
 * y = 0 at x = z = 0. Uses kit.js, ./parts.js and the streets of ../shared/.
 */
import { THREE, Bake, G, MAT } from '../../kit.js';
import { mix, pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { FINE, PAL, TAU, rod } from './parts.js';
import { bulbs } from './nimb.js';

export const MAST = 4.7; // height of the Star Flyer up to its star
const HANG = MAST - 0.62;

export function flyerMast(b) {
  // the platform, with a striped skirt and a paling round it
  b.add(G.cyl(0.62, 0.66, 0.08, 20, { base: true }), '#b8ac98', { to: '#e8dcc6' });
  b.add(G.cyl(0.34, 0.36, 0.3, 14, { base: true }), '#a81e2a', { at: [0, 0.08, 0], to: '#e4504a' });
  for (let i = 0; i < 7; i++) {
    const a = -1.35 + i * 0.45;
    b.add(pane(0.075, 0.27), '#fff4dc', { at: [Math.sin(a) * 0.358, 0.23, Math.cos(a) * 0.358], rot: [0, a, 0], ...FINE });
  }
  b.add(G.cone(0.42, 0.16, 14, { base: true }), '#f0e6d0', { at: [0, 0.38, 0], to: '#fffaf0' });
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU;
    rod(b, [Math.sin(a) * 0.62, 0.08, Math.cos(a) * 0.62], [Math.sin(a) * 0.62, 0.24, Math.cos(a) * 0.62], 0.008, '#fffaf0', { seg: 3 });
  }
  b.add(G.torus(0.62, 0.012, 4, 24), PAL.gold, { at: [0, 0.24, 0], rot: [Math.PI / 2, 0, 0], to: PAL.goldLight });
  // the lattice mast: a pale core, four legs and gilded braces
  b.add(G.cyl(0.05, 0.085, MAST - 0.5, 8, { base: true }), '#c4b8a4', { at: [0, 0.5, 0], to: '#fffaf0' });
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) rod(b, [x * 0.1, 0.5, z * 0.1], [x * 0.05, MAST - 0.04, z * 0.05], 0.014, '#c8303a', { to: '#ee6a58', seg: 4 });
  for (let i = 0; i < 17; i++) {
    const y = 0.6 + i * 0.235,
      w = 0.1 - 0.05 * ((y - 0.5) / (MAST - 0.5));
    for (const e of [-1, 1]) rod(b, [-e * w, y, w + 0.004], [e * w, y + 0.22, w + 0.004], 0.0085, e > 0 ? PAL.gold : '#fffaf0', { to: e > 0 ? PAL.goldLight : '#ffffff', seg: 3, mat: 'fine' });
    if (i % 2) for (const s of [-1, 1]) b.add(pane(0.032, 0.032), PAL.bulb, { at: [s * (w + 0.012), y, w + 0.02], rot: [0, 0, 0.785], mat: 'glow' });
  }
  // the star
  b.add(G.sphere(0.12, 14, 10), PAL.gold, { at: [0, MAST + 0.06, 0], to: PAL.goldLight });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU,
      l = i % 3 ? 0.17 : 0.28;
    b.add(G.cone(i % 3 ? 0.024 : 0.034, l, 4), PAL.gold, { at: [Math.cos(a) * (0.1 + l / 2), MAST + 0.06 + Math.sin(a) * (0.1 + l / 2), 0], rot: [0, 0, a - Math.PI / 2], to: PAL.goldLight });
  }
}

/** The turning carriage: a painted canopy, twelve pairs of chains and riders. */
export function flyerCarriage() {
  const b = new Bake(),
    N = 12;
  b.add(G.cyl(0.13, 0.13, 0.3, 12), '#a81e2a', { to: '#e4504a' });
  for (let i = 0; i < 24; i++) {
    // gores of red and gold
    const [a, c] = [(i / 24) * TAU, ((i + 1) / 24) * TAU],
      g = new THREE.BufferGeometry(),
      p = (w, r, y) => [Math.sin(w) * r, y, Math.cos(w) * r];
    g.setAttribute('position', new THREE.Float32BufferAttribute([...p(a, 0.8, 0.03), ...p(c, 0.8, 0.03), ...p(c, 0.13, 0.2), ...p(a, 0.8, 0.03), ...p(c, 0.13, 0.2), ...p(a, 0.13, 0.2)], 3));
    b.add(g, i % 2 ? '#c5283a' : '#f0b83a', { to: i % 2 ? '#ee6a58' : '#ffe28a' });
  }
  b.add(G.cyl(0.79, 0.72, 0.03, 24), '#7c1a22', { at: [0, 0.01, 0] });
  b.add(G.cyl(0.81, 0.81, 0.07, 24, { open: true }), '#e8a828', { at: [0, 0.01, 0], to: '#ffe07a' });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    b.add(G.ico(0.022, 0), i % 2 ? '#fff6d0' : '#ff9a5a', { at: [Math.sin(a) * 0.825, 0.01, Math.cos(a) * 0.825], mat: 'glow' });
  }
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU,
      coat = ['#c5283a', '#2f6fb0', '#f0bd3e', '#3f8f55', '#e8772e', '#fffaf0'][i % 6];
    b.sub({ rot: [0, a, 0] }, (p) => {
      const [y, z] = [-0.74, 1.16];
      for (const e of [-1, 1]) rod(p, [e * 0.05, -0.02, 0.74], [e * 0.045, y + 0.12, z], 0.0055, '#4c545c', { seg: 3 });
      p.sub({ at: [0, y, z], rot: [-0.45, 0, 0] }, (q) => {
        q.add(G.box(0.1, 0.012, 0.08), '#a81e2a', { to: '#e4504a' });
        q.add(G.box(0.1, 0.1, 0.012), '#a81e2a', { at: [0, 0.05, -0.042], to: '#e4504a' });
        q.add(G.cyl(0.026, 0.034, 0.1, 6, { base: true }), coat, { at: [0, 0.01, -0.01], to: mix(coat, '#ffffff', 0.25) });
        q.add(G.sphere(0.028, 7, 5), ['#f2c8a4', '#c98a60'][i % 2], { at: [0, 0.14, -0.008] });
        q.add(G.dome(0.031, 7, 3), ['#5c3c26', '#e0b860', '#26201e'][i % 3], { at: [0, 0.145, -0.014], rot: [0.3, 0, 0] });
        for (const e of [-1, 1]) {
          rod(q, [e * 0.018, 0.018, 0.03], [e * 0.018, -0.07, 0.065], 0.011, '#2c3a58', { seg: 4 });
          rod(q, [e * 0.028, 0.1, 0], [e * 0.048, 0.12, 0.02], 0.008, coat, { seg: 3 });
        }
      });
    });
  }
  const object = b.build({ receiveShadow: false });
  object.position.y = HANG;
  return { object, update: (t) => void (object.rotation.y = t * 0.9) };
}

const HUB = 1.16,
  R = 0.84;
export function wheelFrame(b) {
  box(b, '#a8794e', 0, 0.03, 0, 1.3, 0.06, 0.6, '#d0a472');
  for (const s of [-1, 1]) {
    for (const e of [-1, 1]) rod(b, [e * 0.44, 0.05, s * 0.2], [0, HUB, s * 0.12], 0.024, '#d8cdb6', { r2: 0.018, to: '#fffaf0', seg: 5 });
    rod(b, [-0.26, 0.52, s * 0.17], [0.26, 0.52, s * 0.17], 0.014, '#c8303a', { seg: 4 });
  }
  rod(b, [0, HUB, -0.16], [0, HUB, 0.16], 0.05, '#c8303a', { seg: 9 });
  bulbs(b, [-0.44, 0.06, 0.24], [-0.02, HUB, 0.15], 0.13);
  bulbs(b, [0.44, 0.06, 0.24], [0.02, HUB, 0.15], 0.13);
}

function gondola(tones) {
  const b = new Bake();
  // a striped balloon over a little basket
  for (let i = 0; i < 10; i++) b.add(new THREE.SphereGeometry(0.125, 2, 8, (i / 10) * TAU, TAU / 10), tones[i % 2], { at: [0, 0.09, 0], scale: [1, 1.12, 1], to: mix(tones[i % 2], '#ffffff', 0.3) });
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) rod(b, [x * 0.055, -0.15, z * 0.04], [x * 0.06, 0.02, z * 0.06], 0.005, '#5c4632', { seg: 3 });
  b.add(G.box(0.15, 0.085, 0.11), '#8a5c30', { at: [0, -0.18, 0], to: '#d0a060' });
  b.add(G.box(0.165, 0.016, 0.125), tones[0], { at: [0, -0.135, 0] });
  for (const x of [-0.035, 0.035]) b.add(G.sphere(0.022, 6, 5), '#f0c8a4', { at: [x, -0.105, 0.01] });
  return b.build().children[0].geometry;
}
/** The turning wheel; its baskets are placed anew each frame so that they hang. */
export function balloonWheel() {
  const b = new Bake();
  for (const s of [-1, 1]) {
    for (const r of [R, R * 0.9]) b.add(G.torus(r, 0.012, 4, 32), '#fffaf0', { at: [0, 0, s * 0.085] });
    for (let i = 0; i < 16; i++) {
      const [a, c] = [(i / 16) * TAU, ((i + 1) / 16) * TAU];
      rod(b, [Math.cos(a) * R * 0.9, Math.sin(a) * R * 0.9, s * 0.085], [Math.cos(c) * R, Math.sin(c) * R, s * 0.085], 0.006, '#c8303a', { seg: 3 });
      if (s > 0) b.add(pane(0.036, 0.036), PAL.bulb, { at: [Math.cos(a) * R, Math.sin(a) * R, 0.102], mat: 'glow' });
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      rod(b, [0, 0, s * 0.1], [Math.cos(a) * R, Math.sin(a) * R, s * 0.085], 0.009, i % 2 ? '#f0bd3e' : '#c8303a', { seg: 4 });
    }
  }
  const object = new THREE.Group(),
    wheel = b.build({ receiveShadow: false }),
    M = new THREE.Matrix4(),
    sets = [['#d6453f', '#fff4dc'], ['#2f76bc', '#ffd85a']].map((tones) => new THREE.InstancedMesh(gondola(tones), MAT.matte, 4));
  for (const s of sets) s.frustumCulled = false;
  object.add(wheel, ...sets);
  object.position.y = HUB;
  const update = (t) => {
    wheel.rotation.z = t * 0.3;
    for (let i = 0; i < 8; i++) {
      const a = t * 0.3 + (i / 8) * TAU;
      sets[i % 2].setMatrixAt(i >> 1, M.makeTranslation(Math.cos(a) * R, Math.sin(a) * R - 0.05, 0));
    }
    for (const s of sets) s.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { object, update };
}
