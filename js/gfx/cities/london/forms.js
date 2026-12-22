/**
 * London's palette and its smallest building blocks: thin bars between two
 * points, tapering square roofs, pointed and round-headed arch outlines, flat
 * faces cut from them, and coat(), which gives a shape one of the painted skins
 * of ../shared/skins.js in the cool light of a wet afternoon. Details marked
 * with the material `fine` cast no shadow; peelFine() collects them.
 * Uses kit.js and ../shared/. Everything is added to a Bake.
 */
import { THREE, G, MAT, col } from '../../kit.js';
import { mergeGeometries } from '../../../../vendor/BufferGeometryUtils.js';
import { clad } from '../shared/skins.js';
import { loft } from '../shared/shapes.js';
import './skins.js'; // adds London's own skins to the shared ones

export const C = {
  iron: '#1b1f24', gold: '#e6bb4c',
  slate: '#434e5b', slateHi: '#6a7683',
  tb: '#bab7ae', tbHi: '#dedbd3', tbDk: '#8c8981', // Tower Bridge's granite and Portland stone
  blue: '#6fabd0', blueHi: '#a9d6ee', white: '#eef1f3',
  warm: '#ffd98e', lamp: '#ffe9b8',
};

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _d = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _one = new THREE.Vector3(1, 1, 1);
const _q = new THREE.Quaternion();
const _m = new THREE.Matrix4();

// a thin round bar between two points
export function strut(b, p0, p1, r, color, o = {}) {
  _a.set(p0[0], p0[1], p0[2]);
  _b.set(p1[0], p1[1], p1[2]);
  const len = _a.distanceTo(_b);
  if (len < 1e-5) return;
  const g = new THREE.CylinderGeometry(o.r1 === undefined ? r : o.r1, r, len, o.seg || 5, 1, true);
  _d.subVectors(_b, _a).normalize();
  _q.setFromUnitVectors(_up, _d);
  _m.compose(_a.add(_b).multiplyScalar(0.5), _q, _one);
  g.applyMatrix4(_m);
  b.add(g, color, o);
}

// square (or rectangular) tapering roof, sitting on y = 0
export function frustum(top, bottom, h, zScale = 1) {
  const g = new THREE.CylinderGeometry(top * Math.SQRT1_2, bottom * Math.SQRT1_2, h, 4, 1);
  g.rotateY(Math.PI / 4);
  g.scale(1, 1, zScale);
  g.translate(0, h / 2, 0);
  return g;
}

// pointed (Gothic) arch outline, feet on y = 0
export function archPts(w, h, n = 6, spring = h * 0.45) {
  const pts = [[-w / 2, 0], [w / 2, 0]];
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    pts.push([(w / 2) * Math.cos((k * Math.PI) / 2) ** 0.8, spring + (h - spring) * Math.sin((k * Math.PI) / 2)]);
  }
  for (let i = n - 1; i >= 0; i--) {
    const k = i / n;
    pts.push([-(w / 2) * Math.cos((k * Math.PI) / 2) ** 0.8, spring + (h - spring) * Math.sin((k * Math.PI) / 2)]);
  }
  return pts;
}

// ---------- what the skyline adds ----------

const cutOut = (pts) => new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))));
// Flat faces towards +z, standing on y = 0: a pointed window, a round-headed one, any outline.
export const lancet = (w, h, n = 3) => cutOut(archPts(w, h, n, Math.max(h * 0.4, h - w * 0.95)));
export function roundHead(w, h, n = 6) {
  const pts = [[-w / 2, 0], [w / 2, 0]];
  for (let i = 0; i <= n; i++) pts.push([(w / 2) * Math.cos((i / n) * Math.PI), h - w / 2 + (w / 2) * Math.sin((i / n) * Math.PI)]);
  return cutOut(pts);
}
export const face = cutOut;
export const disc = (r, n = 14) => new THREE.CircleGeometry(r, n);
export const ring = (r, t, n = 12) => new THREE.RingGeometry(r - t, r, n);

// A box standing on y, centred on x and z.
export function slab(b, colour, x, y, z, w, h, d, to, mat) {
  b.add(G.box(w, h, d, { base: true }), colour, { at: [x, y, z], to, mat });
}
// A flat rectangle facing +z, centred on x and y.
export function pane(b, colour, x, y, z, w, h, to, mat = 'fine') {
  b.add(G.plane(w, h), colour, { at: [x, y, z], to, mat });
}
// A round post or drum standing on y.
export function post(b, colour, x, y, z, r, h, { top = r, n = 8, to, mat } = {}) {
  b.add(G.cyl(top, r, h, n, { base: true, open: n < 7 }), colour, { at: [x, y, z], to, mat });
}

// clad() warms its colours for sunny cities. Undo that, so that one palette
// serves both the painted skins and the plain parts, which COOL grades.
export const COOL = [0.97, 0.955, 0.965];
const UNDO = [0.97, 0.89, 0.81].map((k, i) => Math.pow(COOL[i] / k, 1 / 1.32));
const cool = (c) => {
  const t = col(c);
  return new THREE.Color(Math.min(1, t.r * UNDO[0]), Math.min(1, t.g * UNDO[1]), Math.min(1, t.b * UNDO[2]));
};
export function coat(b, skin, geometry, colour, o = {}) {
  clad(b, skin, geometry, cool(colour), { ...o, to: cool(o.to || colour) });
}
export const wall = (b, skin, colour, x, y, z, w, h, d, to) => coat(b, skin, G.box(w, h, d, { base: true }), colour, { at: [x, y, z], to });

// A block with softened edges, centred on x and z and standing on y = 0: far
// lighter than a rounded box, for car bodies and signs. `lean` pulls the top in.
export function softBox(w, h, d, r, lean = 0) {
  const ring = (k, z) => {
    const [u, v] = [w / 2 - k, h / 2 - k];
    return [[-u + r, -v], [u - r, -v], [u, -v + r], [u - lean, v - r], [u - r - lean, v], [-u + r + lean, v], [-u + lean, v - r], [-u, -v + r]].map(([x, y]) => [x, y + h / 2, z]);
  };
  const cap = (z) => Array.from({ length: 8 }, () => [0, h / 2, z]);
  const g = loft([cap(d / 2), ring(r, d / 2), ring(0, d / 2 - r), ring(0, r - d / 2), ring(r, -d / 2), cap(-d / 2)]).toNonIndexed();
  g.computeVertexNormals();
  return g;
}

// Run `fn` in the frame of chosen sides of a block: 0 front, 1 right, 3 left.
export function sides(b, x, z, w, d, which, fn) {
  for (const i of which) {
    const a = (i * Math.PI) / 2,
      out = i % 2 ? w / 2 : d / 2;
    b.sub({ at: [x + Math.sin(a) * out, 0, z + Math.cos(a) * out], rot: [0, a, 0] }, (p) => fn(p, i % 2 ? d : w));
  }
}

// Take the shadowless details out of the Bake, as one mesh. Plain parts that are
// tiny, or so far back that nobody sees their shadow, join them here: the shadow
// pass draws every casting triangle a second time.
const SMALL = 0.055,
  FAR = -5.4;
export function peelFine(b) {
  const list = b.parts.fine;
  // faceted parts carry their own flat normals and need no material of their own
  for (const g of b.parts.flat || []) {
    g.computeVertexNormals();
    b.parts.matte.push(g);
  }
  delete b.parts.flat;
  b.parts.matte = b.parts.matte.filter((g) => {
    g.computeBoundingSphere();
    if (g.boundingSphere.radius > SMALL && g.boundingSphere.center.z > FAR) return true;
    list.push(g);
    return false;
  });
  delete b.parts.fine;
  const mesh = new THREE.Mesh(mergeGeometries(list, false), MAT.matte);
  for (const g of list) g.dispose();
  mesh.receiveShadow = true;
  return mesh;
}
