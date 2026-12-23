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
    // flat colours repeat from corner to corner: work each out once
    for (let k = 0; k < 3; k++) {
      let was = -1,
        now = 0;
      for (let i = k; i < c.length; i += 3) {
        if (c[i] !== was) now = warmth[k] * Math.pow((was = c[i]), 1.32);
        c[i] = now;
      }
    }
  });
}

// Corners of the space the camera keeps to, in the skyline's own frame: from
// the widest screens (nearest) to the tallest phones (farthest), and sideways as
// far as `upright.x` slides a skyline: x - 6.5 must stay between -1.9 and 3.1.
const EYES = [];
for (const x of [4.6, 9.6]) for (const [y, z] of [[6, 31], [13, 31], [38, 195], [66, 195]]) EYES.push(x, y, z);

// Does the triangle starting at p[i] turn its back on all `eyes`? Plain numbers,
// as a city asks this of some hundred thousand triangles.
function facesAway(p, i, eyes) {
  const x = p[i],
    y = p[i + 1],
    z = p[i + 2],
    ex = p[i + 3] - x,
    ey = p[i + 4] - y,
    ez = p[i + 5] - z,
    fx = p[i + 6] - x,
    fy = p[i + 7] - y,
    fz = p[i + 8] - z,
    nx = ey * fz - ez * fy,
    ny = ez * fx - ex * fz,
    nz = ex * fy - ey * fx;
  for (let e = 0; e < eyes.length; e += 3) if (!((eyes[e] - x) * nx + (eyes[e + 1] - y) * ny + (eyes[e + 2] - z) * nz <= 0)) return false;
  return true;
}

// `mesh` must be unindexed, stand unmoved in the skyline and have a one-sided material.
export const hideBacks = (mesh) => sortBacks(mesh, EYES);

// The same for a mesh that moves, or stands in a group: `places` are the points
// [x, y, z] it passes, with a fourth number of -1 where it is mirrored along x.
export const hideBacksAt = (mesh, places) =>
  sortBacks(mesh, places.flatMap(([x, y, z, side = 1]) => EYES.map((v, i) => [(v - x) * side, v - y, v - z][i % 3])));

function sortBacks(mesh, eyes) {
  const g = mesh.geometry,
    p = g.attributes.position,
    seen = [],
    hidden = [];
  for (let i = 0; i < p.count; i += 3) (facesAway(p.array, i * 3, eyes) ? hidden : seen).push(i);
  const order = seen.concat(hidden);
  for (const { array, itemSize } of Object.values(g.attributes)) {
    const from = array.slice();
    let to = 0;
    for (const i of order) for (let j = i * itemSize, end = j + 3 * itemSize; j < end; j++) array[to++] = from[j];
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
