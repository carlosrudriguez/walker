/**
 * Small shaping helpers used across the Buenos Aires models: round rods between
 * two points, tapered blocks and prisms with a drawn section. Depends only on
 * the shared toolkit in kit.js.
 */
import { THREE, G } from '../../kit.js';

const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _rq = new THREE.Quaternion();
const _re = new THREE.Euler();

// A round rod from p to q, radius r0 at p and r1 at q; `open` leaves out its ends.
export function rod(b, p, q, r0, r1, color, mat = 'matte', seg = 6, open = false) {
  _dir.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
  const len = _dir.length();
  if (len < 1e-5) return;
  _dir.divideScalar(len);
  _rq.setFromUnitVectors(_up, _dir);
  _re.setFromQuaternion(_rq);
  b.add(G.cyl(r1, r0, len, seg, { open }), color, { at: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], rot: [_re.x, _re.y, _re.z], mat });
}

// A box whose top is smaller than its bottom (obelisk shaft, mansard roof).
export function taper(w, h, d, tw, td = tw) {
  const g = new THREE.BoxGeometry(w, h, d);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) > 0) {
      p.setX(i, (p.getX(i) * tw) / w);
      p.setZ(i, (p.getZ(i) * td) / d);
    }
  }
  g.translate(0, h / 2, 0);
  const out = g.toNonIndexed();
  out.computeVertexNormals();
  return out;
}

// A prism with the given (z, y) section, w wide along x.
export function section(pts, w) {
  const g = G.extrude(pts, w);
  g.rotateY(-Math.PI / 2);
  return g;
}

// A small bud, stone or leaf: eight facets.
export const bud = (r) => new THREE.OctahedronGeometry(r, 0);

// One wedge of a parasol: a triangle from the tip down to the rim, seen from both sides.
export function wedge(r, h, from, to) {
  const g = new THREE.BufferGeometry(),
    [a, b] = [from, to].map((t) => [r * Math.sin(t), 0, r * Math.cos(t)]);
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, h, 0, ...a, ...b, 0, h - 0.01, 0, ...b, ...a], 3));
  g.computeVertexNormals();
  return g;
}
