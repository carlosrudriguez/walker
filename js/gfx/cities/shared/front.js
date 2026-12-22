/**
 * What a skyline in the front view needs: the depth of its sky wall, colours
 * that survive the sun it leans towards, and a way to spare the graphics card
 * the surfaces nobody can see. The camera only moves along the middle of the
 * skyline, nearer or farther with the screen's shape, so hideBacks() sorts the
 * triangles that face away from it on every screen to the end of each mesh and
 * leaves them out of the picture; shadows still use them all.
 * Depends on three.js alone.
 */
import { THREE } from '../../kit.js';

// Depth of the sky wall. A city passes it to the stage as `wallZ`.
export const SHORE_Z = -20;

// A leaning skyline faces the sun squarely, which bleaches pale colours.
// Deepen them once, after baking, so that the palettes can stay natural.
export function grade(object, warmth = [0.97, 0.89, 0.81]) {
  object.traverse((part) => {
    const colour = part.geometry?.attributes.color;
    if (!colour || part.material.map) return;
    const c = colour.array;
    for (let i = 0; i < c.length; i++) c[i] = warmth[i % 3] * Math.pow(c[i], 1.32);
  });
}

// Corners of the space the camera keeps to, in the skyline's own frame: from
// the widest screens (nearest) to the tallest phones (farthest).
const EYES = [];
for (const x of [5, 8]) for (const [y, z] of [[6, 31], [13, 31], [38, 195], [66, 195]]) EYES.push(new THREE.Vector3(x, y, z));

const a = new THREE.Vector3(),
  e = new THREE.Vector3(),
  f = new THREE.Vector3();

function facesAway(p, i) {
  a.fromBufferAttribute(p, i);
  e.fromBufferAttribute(p, i + 1).sub(a);
  f.fromBufferAttribute(p, i + 2).sub(a);
  e.cross(f);
  return EYES.every((eye) => f.copy(eye).sub(a).dot(e) <= 0);
}

// `mesh` must be unindexed, stand unmoved in the skyline and have a one-sided material.
export function hideBacks(mesh) {
  const g = mesh.geometry,
    p = g.attributes.position,
    seen = [],
    hidden = [];
  for (let i = 0; i < p.count; i += 3) (facesAway(p, i) ? hidden : seen).push(i);
  const order = [...seen, ...hidden];
  for (const attribute of Object.values(g.attributes)) {
    const size = attribute.itemSize * 3,
      from = attribute.array.slice();
    order.forEach((i, k) => attribute.array.set(from.subarray(i * attribute.itemSize, i * attribute.itemSize + size), k * size));
  }
  g.setDrawRange(0, seen.length * 3);
  mesh.onBeforeShadow = (renderer, object, camera, shadowCamera, geometry, depth) => {
    g.setDrawRange(0, Infinity);
    // Shadows need no texture. three.js would keep this one on its shared shadow
    // material and load it again after the city has been freed.
    depth.map = null;
  };
  mesh.onAfterShadow = () => g.setDrawRange(0, seen.length * 3);
}
