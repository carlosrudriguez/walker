/**
 * Geometry helpers for Paris: tapered blocks, flat and raised plans, pointed
 * and round arches, egg-shaped domes, bars between two points, and placer(),
 * which gives a model a frame of its own inside a Bake. Used by the bridges and
 * boats of the field and by the landmarks of the skyline. Depends on kit.js.
 */
import { THREE, G } from '../../kit.js';

export const TAU = Math.PI * 2;
/** A bud, a pebble, a fruit: eight faces, for things a pixel or two wide. */
export const bud = (r) => new THREE.OctahedronGeometry(r, 0);
export const lerp = (a, b, k) => a + (b - a) * k;

// A box that tapers: bottom w0 x d0 on y = 0, top w1 x d1 at y = h (top centre may be shifted).
export function frustum(w0, d0, w1, d1, h, ox = 0, oz = 0) {
  const A = [[-w0 / 2, 0, d0 / 2], [w0 / 2, 0, d0 / 2], [w0 / 2, 0, -d0 / 2], [-w0 / 2, 0, -d0 / 2]];
  const B = [[ox - w1 / 2, h, oz + d1 / 2], [ox + w1 / 2, h, oz + d1 / 2], [ox + w1 / 2, h, oz - d1 / 2], [ox - w1 / 2, h, oz - d1 / 2]];
  const p = [];
  const quad = (a, b, c, d) => p.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    quad(A[i], A[j], B[j], B[i]);
  }
  quad(B[0], B[1], B[2], B[3]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3));
  g.computeVertexNormals();
  return g;
}

// A flat polygon [[x, z], ...] lying on y = 0, facing up.
export function flat(pts) {
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))));
  g.rotateX(-Math.PI / 2);
  return g;
}

// Elongated (egg-shaped) dome as a surface of revolution, base on y = 0.
export function ovoid(R, H, seg = 16, n = 8, pow = 1) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI / 2;
    pts.push([Math.max(0.002, R * Math.cos(a)), H * Math.pow(Math.sin(a), pow)]);
  }
  return G.lathe(pts, seg);
}
// A half-ring (arch band) in the XY plane, springing from y = 0.
export function archBand(a0, b0, a1, b1, seg = 14) {
  const pts = [];
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI;
    pts.push([Math.cos(a) * a1, Math.sin(a) * b1]);
  }
  for (let i = seg; i >= 0; i--) {
    const a = (i / seg) * Math.PI;
    pts.push([Math.cos(a) * a0, Math.sin(a) * b0]);
  }
  return pts;
}

const _m4 = new THREE.Matrix4();
const _q4 = new THREE.Quaternion();
const _e4 = new THREE.Euler();
const _p4 = new THREE.Vector3();
const _s4 = new THREE.Vector3();
const _va = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const ZERO = [0, 0, 0];
const ONE = [1, 1, 1];

// A frame of its own inside a baker. Returns add(geo, colour, o), which works
// like Bake.add but places the part relative to (x, y, z), turned by ry and
// scaled by s. add.M is the frame's matrix, add.pt() converts a point.
export function placer(b, x, y, z, ry = 0, s = 1) {
  const M = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(_up, ry), new THREE.Vector3(s, s, s));
  const add = (geo, color, o = {}) => {
    const at = o.at || ZERO;
    const rot = o.rot || ZERO;
    const sc = o.scale === undefined ? ONE : typeof o.scale === 'number' ? [o.scale, o.scale, o.scale] : o.scale;
    geo.applyMatrix4(_m4.compose(_p4.set(at[0], at[1], at[2]), _q4.setFromEuler(_e4.set(rot[0], rot[1], rot[2])), _s4.set(sc[0], sc[1], sc[2])));
    geo.applyMatrix4(M);
    b.add(geo, color, { mat: o.mat, to: o.to });
  };
  add.M = M;
  add.pt = (px, py, pz) => {
    _p4.set(px, py, pz).applyMatrix4(M);
    return [_p4.x, _p4.y, _p4.z];
  };
  return add;
}

// Outline of a pointed (Gothic) arch w wide and h tall, standing on y = 0.
export function pointed(w, h, seg = 5) {
  const sp = Math.max(0, h - w * 0.866);
  const pts = [[-w / 2, 0]];
  for (let i = 0; i <= seg; i++) {
    const a = Math.PI - (i / seg) * (Math.PI / 3);
    pts.push([w / 2 + Math.cos(a) * w, sp + Math.sin(a) * w]);
  }
  for (let i = 1; i <= seg; i++) {
    const a = Math.PI / 3 - (i / seg) * (Math.PI / 3);
    pts.push([-w / 2 + Math.cos(a) * w, sp + Math.sin(a) * w]);
  }
  pts.push([w / 2, 0]);
  return pts;
}

// A plan outline [[x, z], ...] raised into a slab h thick, sitting on y = 0.
export function slab(pts, h) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: h, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  return g;
}

// A thin bar from p0 to p1.
export function bar(p0, p1, r, seg = 4) {
  _va.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
  const len = _va.length();
  const g = new THREE.CylinderGeometry(r, r, len, seg, 1);
  g.applyQuaternion(_q4.setFromUnitVectors(_up, _va.normalize()));
  g.translate((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2);
  return g;
}

// Outline of a wall w x h standing on y = 0 with arched openings cut up from
// the base line. openings: [[centreX, width, springHeight, rise], ...] by x.
export function arcade(w, h, openings, seg = 10) {
  const pts = [[-w / 2, 0]];
  for (const [cx, ow, sp, rise] of openings) {
    pts.push([cx - ow / 2, 0]);
    for (let i = 0; i <= seg; i++) {
      const a = Math.PI - (i / seg) * Math.PI;
      pts.push([cx + (Math.cos(a) * ow) / 2, sp + Math.sin(a) * rise]);
    }
    pts.push([cx + ow / 2, 0]);
  }
  pts.push([w / 2, 0], [w / 2, h], [-w / 2, h]);
  return pts;
}
