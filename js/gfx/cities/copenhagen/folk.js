/**
 * People and birds of Copenhagen in very few triangles: passers-by about a
 * sixth of a unit tall, parked bicycles, and gulls, perched or on the wing.
 * Passers-by throw no shadow. Uses kit.js, ./parts.js and ../shared/.
 */
import { THREE, Bake, G } from '../../kit.js';
import { mix, pane } from '../shared/shapes.js';
import { FINE, TAU, rod } from './parts.js';

const COATS = ['#c5283a', '#2f4e7c', '#e9e2d0', '#2f7f86', '#d98a2f', '#3b3f45', '#5b7a4a', '#f0bd3e', '#8a5fa8', '#e6a3b0'],
  SKIN = ['#f2c8a4', '#e0a880', '#a87050', '#f2c8a4'],
  HAIR = ['#e0b860', '#5c3c26', '#26201e', '#b8743c', '#d8c49a'];
const any = (list, rand) => list[Math.floor(rand() * list.length)];

/** Somebody on foot, `s` tall as a share of 0.24. */
export function folk(b, x, y, z, rand, s = 0.72) {
  const coat = any(COATS, rand);
  b.sub({ at: [x, y, z], scale: s }, (p) => {
    for (const e of [-1, 1]) p.add(pane(0.024, 0.1), '#1f2a40', { at: [e * 0.016, 0.05, e * 0.006], rot: [0, 0, e * 0.1], to: '#3a4a68', ...FINE });
    p.add(G.cyl(0.024, 0.04, 0.11, 5, { base: true, open: true }), mix(coat, '#000000', 0.12), { at: [0, 0.09, 0], to: mix(coat, '#ffffff', 0.16), ...FINE });
    for (const e of [-1, 1]) p.add(pane(0.016, 0.08), coat, { at: [e * 0.04, 0.145, 0.012], rot: [0, 0, e * (0.15 + rand() * 0.3)], ...FINE });
    p.add(G.ico(0.027, 0), any(SKIN, rand), { at: [0, 0.222, 0.004], ...FINE });
    p.add(G.cone(0.031, 0.03, 5), any(HAIR, rand), { at: [0, 0.244, -0.004], ...FINE });
    p.add(pane(0.1, 0.05), '#8a8276', { at: [0.02, 0.004, 0.0], rot: [-Math.PI / 2, 0, 0], ...FINE });
  });
}

/** A bicycle on its stand, seen from the side. */
export function bicycle(b, x, y, z, tone, turn = 0, s = 0.8) {
  b.sub({ at: [x, y, z], rot: [0, turn, 0], scale: s }, (p) => {
    for (const e of [-1, 1]) p.add(G.torus(0.055, 0.006, 3, 12), '#1f2326', { at: [e * 0.085, 0.06, 0], ...FINE });
    for (const [q, r] of [[[-0.085, 0.06], [-0.03, 0.13]], [[-0.03, 0.13], [0.06, 0.13]], [[-0.02, 0.05], [0.06, 0.13]], [[-0.02, 0.05], [-0.035, 0.15]], [[0.085, 0.06], [0.056, 0.165]], [[-0.085, 0.06], [-0.02, 0.05]]]) rod(p, [...q, 0], [...r, 0], 0.006, tone, { seg: 3, mat: 'fine' });
    p.add(G.box(0.045, 0.012, 0.02), '#3c2a1e', { at: [-0.036, 0.156, 0], ...FINE });
    p.add(G.box(0.035, 0.01, 0.06), '#3a3e42', { at: [0.05, 0.168, 0], ...FINE });
    p.add(G.box(0.05, 0.035, 0.04), '#a87c4c', { at: [0.1, 0.145, 0], to: '#d8b078', ...FINE });
  });
}

/** A gull standing on y, facing along `turn`. */
export function perched(b, x, y, z, turn = 0, s = 1) {
  b.sub({ at: [x, y, z], rot: [0, turn, 0], scale: s }, (p) => {
    p.add(G.sphere(0.03, 8, 6), '#e8ecee', { at: [0, 0.05, 0], scale: [0.8, 0.85, 1.5], to: '#ffffff' });
    p.add(G.sphere(0.02, 7, 5), '#ffffff', { at: [0, 0.086, 0.036] });
    for (const e of [-1, 1]) p.add(G.box(0.01, 0.026, 0.085), '#98a4ae', { at: [e * 0.024, 0.058, -0.016], rot: [0.12, 0, 0], to: '#c2ccd4' });
    p.add(G.box(0.02, 0.01, 0.03), '#23272c', { at: [0, 0.05, -0.062] });
    p.add(G.cone(0.007, 0.026, 4), '#f0b030', { at: [0, 0.082, 0.064], rot: [Math.PI / 2, 0, 0] });
    for (const e of [-1, 1]) rod(p, [e * 0.01, 0, 0], [e * 0.01, 0.034, 0], 0.004, '#f0b030', { seg: 3 });
  });
}

/** A swan on the water, about a quarter of a unit long, heading along `turn`. */
export function swan(b, x, y, z, turn = 0, s = 1) {
  b.sub({ at: [x, y, z], rot: [0, turn, 0], scale: s }, (p) => {
    p.add(G.sphere(0.06, 9, 6), '#dfe6ea', { at: [0, 0.03, 0], scale: [1.7, 0.75, 0.9], to: '#ffffff' });
    for (const e of [-1, 1]) p.add(G.cone(0.04, 0.15, 5), '#e8eef0', { at: [-0.035, 0.065, e * 0.03], rot: [0, 0, 1.25], scale: [1, 1, 0.6], to: '#ffffff' });
    for (const [q, r] of [[[0.075, 0.04], [0.11, 0.1]], [[0.11, 0.1], [0.1, 0.165]], [[0.1, 0.165], [0.13, 0.195]]]) rod(p, [...q, 0], [...r, 0], 0.014, '#ffffff', { r2: 0.012 });
    p.add(G.sphere(0.018, 6, 5), '#ffffff', { at: [0.136, 0.193, 0] });
    p.add(G.cone(0.009, 0.034, 4), '#e8792c', { at: [0.163, 0.183, 0], rot: [0, 0, -1.9] });
    p.add(pane(0.24, 0.06), '#cfe0e4', { at: [-0.01, 0.003, 0.055], rot: [-Math.PI / 2, 0, 0], ...FINE });
  });
}

// centre x, y, z, reach across and in depth, speed, phase
const FLOCK = [
  [3.6, 3.75, -1.6, 1.5, 0.5, 0.42, 0], [7.4, 3.3, -1.7, 1.7, 0.6, -0.36, 2.1], [13.6, 3.2, -1.5, 1.5, 0.5, 0.5, 4],
  [16.4, 2.9, -1.8, 1.4, 0.6, -0.55, 1], [20.4, 2.7, -2.4, 2.0, 0.9, 0.33, 3.2], [23.2, 1.9, -2.2, 1.4, 0.7, 0.46, 5.1],
  [-1.2, 4.3, -1.7, 1.3, 0.5, -0.4, 0.7], [18.4, 4.2, -2.4, 1.6, 0.8, 0.6, 2.6],
];

/** Gulls circling over the harbour, two instanced wings to each bird. */
export function gulls() {
  const b = new Bake(),
    wing = (points) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
  b.add(G.sphere(0.021, 7, 5), '#ffffff', { scale: [0.8, 0.75, 2.7] });
  b.add(G.cone(0.007, 0.03, 4), '#f0b030', { at: [0, 0, 0.066], rot: [Math.PI / 2, 0, 0] });
  const [rl, rt, ml, mt, tl, tp] = [[0, 0.004, 0.032], [0, 0.004, -0.022], [0.085, 0.018, 0.04], [0.085, 0.018, -0.012], [0.15, 0.006, 0.012], [0.185, 0, -0.014]];
  b.add(wing([rl, ml, rt, rt, ml, mt]), '#f4f6f8');
  b.add(wing([ml, tl, mt]), '#cfd6dd');
  b.add(wing([tl, tp, mt]), '#2c3037');
  const mesh = new THREE.InstancedMesh(b.build().children[0].geometry, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 }), FLOCK.length * 2);
  mesh.frustumCulled = false;
  const m = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(0, 0, 0, 'YXZ'),
    p = new THREE.Vector3(),
    size = new THREE.Vector3(1.3, 1.3, 1.3);
  const update = (t) => {
    FLOCK.forEach(([x, y, z, rx, rz, speed, phase], i) => {
      const a = (t * speed + phase) % TAU,
        way = Math.sign(speed),
        turn = Math.atan2(-Math.sin(a) * rx * way, Math.cos(a) * rz * way),
        flap = 0.12 + Math.sin(t * 8.5 + phase * 3) * 0.55 * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 0.7 + phase * 2))),
        bank = -0.28 * way;
      p.set(x + Math.cos(a) * rx, y + Math.sin(a * 2 + phase) * 0.14, z + Math.sin(a) * rz);
      for (const k of [0, 1]) mesh.setMatrixAt(i * 2 + k, m.compose(p, q.setFromEuler(e.set(0, turn, k ? Math.PI + bank - flap : bank + flap)), size));
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { object: mesh, update };
}
