/**
 * Surface detail that is painted instead of modelled. clad() adds a shape with a
 * skin from the table to a Bake; peel() takes the clad parts out again as one
 * mesh per skin, and must run before the Bake is built. The painters live in
 * ./surfaces.js. Uses kit.js and the vendored geometry merger.
 */
import { THREE, canvasTex, col } from '../../kit.js';
import { mergeGeometries } from '../../../../vendor/BufferGeometryUtils.js';
import { ashlar, brick, concrete, copper, leaf, marble, plaster, setts, slate, tile } from './surfaces.js';

// [painter, pixels, scene units across one tile, brightness, casts a shadow].
// A city adds a surface of its own with Object.assign, as belgrade/signs.js does.
export const SKINS = {
  stone: [ashlar, 1024, 3.4, 1.16, false],
  tile: [tile, 512, 0.86, 1.24, true],
  marble: [marble, 1024, 2.1, 1.04, true],
  copper: [copper, 512, 1, 1.14, true],
  concrete: [concrete, 1024, 3.0, 1.12, true],
  plaster: [plaster, 512, 1.7, 1.06, true],
  leaf: [leaf, 512, 0.5, 1.5, true],
  brick: [brick, 1024, 1.55, 1.32, true],
  slate: [slate, 512, 0.95, 1.3, true],
  setts: [setts, 1024, 2.6, 1.08, false],
};
const WARMTH = [0.97, 0.89, 0.81]; // as grade() in ./front.js, which leaves textured parts alone
const deepen = (c) => WARMTH.map((k, i) => k * Math.pow([c.r, c.g, c.b][i], 1.32));

/**
 * Add `geometry` with a skin. The pattern follows the scene's own units;
 * `wrap: [across, up]` repeats it along the geometry's own uv instead, for
 * domes and shafts. `to` is the colour at the top, as in Bake.add().
 */
export function clad(b, skin, geometry, colour, { at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], to = colour, wrap } = {}) {
  const g = geometry.index ? geometry.toNonIndexed() : new THREE.BufferGeometry().copy(geometry);
  if (!g.attributes.normal) g.computeVertexNormals();
  const s = typeof scale === 'number' ? [scale, scale, scale] : scale;
  g.scale(...s);
  const p = g.attributes.position,
    uv = new Float32Array(p.count * 2),
    own = g.attributes.uv,
    size = SKINS[skin][2];
  const e = new THREE.Vector3(),
    f = new THREE.Vector3(),
    q = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    q.fromBufferAttribute(p, i);
    e.fromBufferAttribute(p, i + 1).sub(q);
    f.fromBufferAttribute(p, i + 2).sub(q);
    // each face takes the pattern along its own level line and up its slope
    const n = e.cross(f).normalize(),
      across = Math.abs(n.y) > 0.98 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(n.z, 0, -n.x).normalize(),
      up = n.cross(across);
    for (let k = i; k < i + 3; k++) {
      q.fromBufferAttribute(p, k);
      uv.set(wrap && own ? [own.getX(k) * wrap[0], own.getY(k) * wrap[1]] : [q.dot(across) / size, q.dot(up) / size], k * 2);
    }
  }
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1));
  g.applyMatrix4(m);
  g.computeBoundingBox();
  const y0 = g.boundingBox.min.y,
    span = Math.max(1e-6, g.boundingBox.max.y - y0),
    low = deepen(col(colour)),
    high = deepen(col(to)),
    colours = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const k = (p.getY(i) - y0) / span;
    for (let j = 0; j < 3; j++) colours[i * 3 + j] = low[j] + (high[j] - low[j]) * k;
  }
  for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  (b.parts[skin] || (b.parts[skin] = [])).push(g);
}

// Take every clad part out of the Bake and return one mesh per skin.
export function peel(b) {
  const meshes = [];
  for (const [skin, [paint, px, , bright, casts]] of Object.entries(SKINS)) {
    const list = b.parts[skin];
    delete b.parts[skin];
    if (!list) continue;
    const material = new THREE.MeshStandardMaterial({ map: canvasTex(px, px, paint, { repeat: [1, 1] }), vertexColors: true, roughness: 0.92 });
    material.color.setScalar(bright);
    const mesh = new THREE.Mesh(mergeGeometries(list, false), material);
    for (const g of list) g.dispose();
    mesh.castShadow = casts;
    mesh.receiveShadow = true;
    meshes.push(mesh);
  }
  return meshes;
}
