/**
 * One painted sheet for the faces that are all pattern: the mosaic and the scales
 * of Casa Batlló, the plaster of Casa Amatller, the coloured skin of Torre
 * Glòries, the glass of the hotel by the sea and the tracery of the cathedral.
 * face() puts a cell of the sheet on a geometry by that geometry's own uv. The
 * painters are in ./patterns.js; joins the table of ../shared/skins.js.
 */
import { THREE, col } from '../../kit.js';
import { SKINS } from '../shared/skins.js';
import { batlloWall, glories, hotelGlass, scales, sgraffito, spireWork, tracery } from './patterns.js';

const SIZE = 2048,
  EDGE = 3; // pixels kept clear of each cell's border
// [painter, left, top, width, height] in pixels
const CELLS = {
  batllo: [batlloWall, 0, 0, 800, 640],
  scales: [scales, 0, 650, 800, 360],
  amatller: [sgraffito, 810, 0, 560, 1240],
  glories: [glories, 1380, 0, 668, 1500],
  hotel: [hotelGlass, 0, 1020, 640, 1028],
  window: [tracery, 650, 1260, 220, 480],
  spire: [spireWork, 890, 1260, 200, 780],
};

function sheet(c) {
  c.fillStyle = '#c8b890';
  c.fillRect(0, 0, SIZE, SIZE);
  for (const [paint, x, y, w, h] of Object.values(CELLS)) {
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.translate(x, y);
    paint(c, w, h);
    c.restore();
  }
}
SKINS.bcnFaces = [sheet, SIZE, 1, 1.16, false];

const WARMTH = [0.97, 0.89, 0.81]; // as grade() in ../shared/front.js, which leaves textured parts alone

/** Lay the cell `name` over `geometry`, whose uv must run from 0 to 1. */
export function face(b, name, geometry, { at = [0, 0, 0], rot = [0, 0, 0], tint = '#ffffff' } = {}) {
  const g = geometry.index ? geometry.toNonIndexed() : new THREE.BufferGeometry().copy(geometry),
    [, x, y, w, h] = CELLS[name],
    uv = g.attributes.uv,
    n = g.attributes.position.count,
    tone = col(tint).toArray().map((v, i) => WARMTH[i] * Math.pow(v, 1.32)),
    colours = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    uv.setXY(i, (x + EDGE + uv.getX(i) * (w - 2 * EDGE)) / SIZE, 1 - (y + EDGE + (1 - uv.getY(i)) * (h - 2 * EDGE)) / SIZE);
    colours.set(tone, i * 3);
  }
  if (!g.attributes.normal) g.computeVertexNormals();
  for (const key of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(key)) g.deleteAttribute(key);
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1)));
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  (b.parts.bcnFaces || (b.parts.bcnFaces = [])).push(g);
}

/** A flat outline [[x, y], ...] with uv running over its own bounds. */
export function outline(points) {
  const g = new THREE.ShapeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))));
  g.computeBoundingBox();
  const { min, max } = g.boundingBox,
    p = g.attributes.position,
    uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - min.x) / (max.x - min.x), (p.getY(i) - min.y) / (max.y - min.y));
  return g;
}

/** A sheet through at(u, v) with u and v from 0 to 1, for face(). */
export function curved(nx, ny, at) {
  const g = new THREE.PlaneGeometry(1, 1, nx, ny),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...at(p.getX(i) + 0.5, p.getY(i) + 0.5));
  g.computeVertexNormals();
  return g;
}

/** Points of a pointed arch `w` wide and `h` high, standing on y = 0. */
export function pointed(w, h, n = 5) {
  const s = Math.max(0, h - w * 0.95),
    right = [];
  // each side is an arc about the far springing point
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.acos(0.5);
    right.push([-w / 2 + w * Math.cos(a), s + ((h - s) * Math.sin(a)) / Math.sin(Math.acos(0.5))]);
  }
  return [[-w / 2, 0], [w / 2, 0], ...right, ...right.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
}
