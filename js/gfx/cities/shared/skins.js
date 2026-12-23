/**
 * Surface detail that is painted instead of modelled. clad() adds a shape with a
 * skin from the table to a Bake; peel() takes the clad parts out again as one
 * mesh per skin, and must run before the Bake is built. The painters live in
 * ./surfaces.js. Uses kit.js and the vendored geometry merger.
 */
import { THREE, canvasTex, col } from '../../kit.js';
import { mergeGeometries } from '../../../../vendor/BufferGeometryUtils.js';
import { ashlar, brick, concrete, copper, leaf, marble, plaster, setts, slate, tile } from './surfaces.js';

// [painter, pixels, scene units across one tile, brightness, casts a shadow, and
// whether it shines by itself, as floodlit stone does at night].
// Patterns painted larger than STORED are kept at that size. A sheet of drawings,
// one unit across, keeps its own, so that letters and cut-out edges stay crisp.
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
const STORED = 512;
const DEPTH = 1.32,
  WARMTH = [0.97, 0.89, 0.81]; // as grade() in ./front.js, which leaves textured parts alone
export const deepen = (c) => WARMTH.map((k, i) => k * Math.pow([c.r, c.g, c.b][i], DEPTH));

/**
 * Add `geometry` with a skin. The pattern follows the scene's own units;
 * `wrap: [across, up]` repeats it along the geometry's own uv instead, for
 * domes and shafts. `to` is the colour at the top, as in Bake.add(). `painted`
 * keeps the colours the geometry already carries, as the facets of a hill do.
 */
export function clad(b, skin, geometry, colour, { at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], to = colour, wrap, painted = false } = {}) {
  const { position, normal, uv: own, color } = geometry.attributes;
  let g = new THREE.BufferGeometry();
  // take only what is used below; the rest would be copied and thrown away
  const take = (name, a) => a && g.setAttribute(name, geometry.index ? a : a.clone());
  take('position', position);
  take('normal', normal);
  if (wrap) take('uv', own);
  if (painted) take('color', color);
  if (geometry.index) g = g.setIndex(geometry.index).toNonIndexed();
  if (!normal) g.computeVertexNormals();
  g.scale(...(typeof scale === 'number' ? [scale, scale, scale] : scale));
  const p = g.attributes.position.array,
    uv = wrap && own ? repeat(g.attributes.uv.array, wrap) : unroll(p, SKINS[skin][2]);
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1)));
  const colours = painted && color ? deepenAll(g.attributes.color.array) : gradient(p, deepen(col(colour)), deepen(col(to)));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  (b.parts[skin] || (b.parts[skin] = [])).push(g);
}

// The steps of clad(), in plain numbers: a city asks them of some hundred
// thousand corners.
function repeat(own, [across, up]) {
  const uv = new Float32Array(own.length);
  for (let i = 0; i < uv.length; i += 2) {
    uv[i] = own[i] * across;
    uv[i + 1] = own[i + 1] * up;
  }
  return uv;
}

// Each face takes the pattern along its own level line and up its slope.
function unroll(p, size) {
  const uv = new Float32Array((p.length / 3) * 2);
  for (let i = 0, k = 0; i < p.length; i += 9) {
    const x = p[i],
      y = p[i + 1],
      z = p[i + 2],
      ex = p[i + 3] - x,
      ey = p[i + 4] - y,
      ez = p[i + 5] - z,
      fx = p[i + 6] - x,
      fy = p[i + 7] - y,
      fz = p[i + 8] - z;
    let nx = ey * fz - ez * fy,
      ny = ez * fx - ex * fz,
      nz = ex * fy - ey * fx;
    const long = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
    nx *= long;
    ny *= long;
    nz *= long;
    // (ax, 0, az) runs along the level line, (ux, uy, uz) up the slope
    let ax = 1,
      az = 0;
    if (Math.abs(ny) <= 0.98) {
      const level = 1 / (Math.sqrt(nz * nz + nx * nx) || 1);
      ax = nz * level;
      az = -nx * level;
    }
    const ux = ny * az,
      uy = nz * ax - nx * az,
      uz = -ny * ax;
    for (let j = i; j < i + 9; j += 3) {
      uv[k++] = (p[j] * ax + p[j + 2] * az) / size;
      uv[k++] = (p[j] * ux + p[j + 1] * uy + p[j + 2] * uz) / size;
    }
  }
  return uv;
}

function gradient(p, low, high) {
  const colours = new Float32Array(p.length);
  let y0 = Infinity,
    y1 = -Infinity;
  for (let i = 1; i < p.length; i += 3) {
    if (p[i] < y0) y0 = p[i];
    if (p[i] > y1) y1 = p[i];
  }
  const span = Math.max(1e-6, y1 - y0);
  for (let i = 0; i < p.length; i += 3) {
    const k = (p[i + 1] - y0) / span;
    for (let j = 0; j < 3; j++) colours[i + j] = low[j] + (high[j] - low[j]) * k;
  }
  return colours;
}

// Corners of one facet mostly share a colour: work each out once.
function deepenAll(tint) {
  const colours = new Float32Array(tint.length);
  for (let j = 0; j < 3; j++)
    for (let i = j, was = -1, now = 0; i < tint.length; i += 3) {
      if (tint[i] !== was) now = WARMTH[j] * Math.pow((was = tint[i]), DEPTH);
      colours[i] = now;
    }
  return colours;
}

// A painter that works at its full size, where its strokes are at home, and hands
// over a smaller copy: from where the camera stands nobody can tell, and it takes
// a quarter of the memory.
const reduced = (paint, px) => (c, w, h) => {
  const full = document.createElement('canvas');
  full.width = full.height = px;
  paint(full.getContext('2d'), px, px);
  c.imageSmoothingQuality = 'high';
  c.drawImage(full, 0, 0, w, h);
};

// Take every clad part out of the Bake and return one mesh per skin. A city that
// peels several Bakes passes them the same `maps`, to paint each skin only once.
export function peel(b, maps = {}) {
  const meshes = [];
  for (const [skin, [paint, px, across, bright, casts, shines]] of Object.entries(SKINS)) {
    const list = b.parts[skin];
    delete b.parts[skin];
    if (!list) continue;
    const size = across === 1 ? px : Math.min(px, STORED);
    const map = (maps[skin] ||= canvasTex(size, size, size < px ? reduced(paint, px) : paint, { repeat: [1, 1] }));
    const material = shines ? new THREE.MeshBasicMaterial({ map, vertexColors: true, toneMapped: false, fog: false }) : new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.92 });
    material.color.setScalar(bright);
    const mesh = new THREE.Mesh(mergeGeometries(list, false), material);
    for (const g of list) g.dispose();
    mesh.castShadow = casts;
    mesh.receiveShadow = !shines;
    meshes.push(mesh);
  }
  return meshes;
}
