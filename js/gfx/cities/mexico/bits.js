/**
 * Small shapes shared by the art of México City's playing field: flat slabs cut
 * from an outline, stretched capsules, rods laid between two points, and the
 * jacarandas that stand in the far pavement and the central reservation.
 * Used by ./field.js and ./glorietas.js; depends on kit.js and ground.js.
 */
import { THREE, G } from '../../kit.js';
import { PAVE_H } from '../../ground.js';

const TAU = Math.PI * 2;
export const OCT = (r) => new THREE.OctahedronGeometry(r, 0);
export const FLOWERS = ['#e0388a', '#f59a1c', '#f6c81f', '#fff3e0', '#c83a6a', '#ff7a2a'];

// Lays geometry whose length runs along +y (height 1, centred) between two points.
const _up = new THREE.Vector3(0, 1, 0);
const _dv = new THREE.Vector3();
const _qa = new THREE.Quaternion();
const _ea = new THREE.Euler();
export function aim(b, geo, from, to, color, o = {}) {
  _dv.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const len = _dv.length();
  _dv.multiplyScalar(1 / len);
  _qa.setFromUnitVectors(_up, _dv);
  _ea.setFromQuaternion(_qa);
  const w = o.w || [1, 1];
  b.add(geo, color, { mat: o.mat, to: o.to, at: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2], rot: [_ea.x, _ea.y, _ea.z], scale: [w[0], len, w[1]] });
}

// points of a capsule (an ellipse when hx = hz) in the XY plane
export function capsule(hx, hz, n = 10) {
  const pts = [];
  const r = Math.min(hx, hz);
  const s = hx - r;
  for (let i = 0; i <= n; i++) {
    const a = -Math.PI / 2 + (i / n) * Math.PI;
    pts.push([s + Math.cos(a) * r, Math.sin(a) * hz]);
  }
  for (let i = 0; i <= n; i++) {
    const a = Math.PI / 2 + (i / n) * Math.PI;
    pts.push([-s + Math.cos(a) * r, Math.sin(a) * hz]);
  }
  return pts;
}
// a flat slab from an outline in plan (x, z), top at y
export function slab(b, pts, y, h, color, o = {}) {
  const g = G.extrude(pts.map(([x, z]) => [x, -z]), h, o.holes ? { holes: o.holes.map((hp) => hp.map(([x, z]) => [x, -z])) } : {});
  b.add(g, color, { at: [o.x || 0, y - h / 2, o.z || 0], rot: [-Math.PI / 2, 0, 0], mat: o.mat, to: o.to });
}

// A jacaranda in bloom. `fall` keeps the fallen blossom to a bed:
// { rx, rz, y } is the half size of the bed and the height of its top.
export function jacaranda(b, x, z, s, rng, y, fall) {
  const trunk = '#4b3a31';
  b.add(G.cyl(0.04 * s, 0.065 * s, 0.6 * s, 6, { base: true }), trunk, { at: [x, y, z], rot: [0, 0, 0.05] });
  b.add(G.cyl(0.02 * s, 0.035 * s, 0.4 * s, 5, { base: true }), trunk, { at: [x, y + 0.42 * s, z], rot: [0, 0, 0.75] });
  b.add(G.cyl(0.02 * s, 0.035 * s, 0.4 * s, 5, { base: true }), trunk, { at: [x, y + 0.45 * s, z], rot: [0.3, 0, -0.7] });
  const blobs = [
    [0, 0.98, 0, 0.4, 0],
    [-0.36, 0.84, 0.05, 0.3, 1],
    [0.36, 0.86, -0.04, 0.31, 2],
    [0.08, 0.86, 0.3, 0.27, 1],
    [-0.06, 0.88, -0.3, 0.27, 2],
    [0.22, 1.08, 0.1, 0.22, 0],
  ];
  const lo = ['#6f47ad', '#7d52bb', '#6a45a6'];
  const hi = ['#c9a4f2', '#d7b4f7', '#b98fe6'];
  for (const [dx, dy, dz, r, c] of blobs) {
    b.add(G.ico(r * s, 1), lo[c], {
      at: [x + dx * s, y + dy * s, z + dz * s],
      rot: [rng() * 3, rng() * 3, 0],
      scale: [1, 0.66, 1],
      to: hi[c],
      mat: 'flat',
    });
  }
  // fallen blossom
  for (let i = 0; i < 9; i++) {
    const a = rng() * TAU;
    const k = 0.2 + rng() * 0.8;
    b.add(G.cyl(0.03, 0.03, 0.006, 4, { base: true }), i % 2 ? '#b58ae6' : '#9a6fd4', { at: [x + Math.cos(a) * k * fall.rx, fall.y, z + Math.sin(a) * k * fall.rz] });
  }
}

// A young jacaranda of the central reservation, its crown kept low and round
// so that the lanes behind stay in view: none of it is more than 0.4 above the
// pavement. A few of its petals lie on the bed.
export function youngJacaranda(b, x, y, z, rng, fall) {
  const top = PAVE_H + 0.4;
  const cy = Math.min(y + 0.25, top - 0.1);
  b.add(G.cyl(0.014, 0.022, cy - y, 5, { base: true }), '#4b3a31', { at: [x, y, z], rot: [0, 0, 0.04] });
  // a wide, flat crown that spreads over the hedges either side
  const blobs = [[0, 0.01, 0, 0.17, 0], [-0.16, -0.02, 0.03, 0.12, 1], [0.16, -0.01, -0.03, 0.12, 2], [0.04, -0.02, 0.12, 0.11, 1], [-0.04, -0.02, -0.12, 0.11, 2]];
  const lo = ['#5f3c9e', '#6c45ad', '#5a3a96'];
  const hi = ['#bb93ee', '#c9a2f4', '#ab84e0'];
  for (const [dx, dy, dz, r, c] of blobs) {
    // turned about the upright only, so that the squashed crown stays low
    b.add(G.ico(r, 0), lo[c], { at: [x + dx, cy + dy, z + dz], rot: [0, rng() * 3, 0], scale: [1, 0.52, 1], to: hi[c], mat: 'flat' });
  }
  for (let i = 0; i < 6; i++) {
    const a = rng() * TAU;
    const k = 0.3 + rng() * 0.7;
    b.add(G.cyl(0.025, 0.025, 0.005, 4, { base: true }), i % 2 ? '#b58ae6' : '#9a6fd4', { at: [x + Math.cos(a) * k * fall.rx, fall.y, z + Math.sin(a) * k * fall.rz] });
  }
}
