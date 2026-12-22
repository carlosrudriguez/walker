/**
 * Plain roof shapes for the 3D skylines, as geometry standing on y = 0: a hipped
 * block with a ridge, and the steep lower slope of a mansard. Tiles, ridge caps,
 * dormers and chimneys belong to each city. Depends on three.js through kit.js.
 */
import { THREE } from '../../kit.js';

// Hipped block; the ridge runs along x and stops `inset` short of each end.
export function hipped(w, d, h, inset) {
  const x = w / 2,
    z = d / 2,
    u = Math.max(0.01, x - inset);
  const [a, b, c, e, p, q] = [[-x, 0, z], [x, 0, z], [x, 0, -z], [-x, 0, -z], [-u, h, 0], [u, h, 0]];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, q, a, q, p, b, c, q, e, a, p, c, e, p, c, p, q].flat(), 3));
  g.computeVertexNormals();
  return g;
}

// Truncated pyramid on y = 0: the steep lower slope of a mansard.
export function slope(w, d, h, inset) {
  const x = w / 2,
    z = d / 2,
    u = x - inset,
    v = z - inset;
  const low = [[-x, 0, z], [x, 0, z], [x, 0, -z], [-x, 0, -z]],
    high = [[-u, h, v], [u, h, v], [u, h, -v], [-u, h, -v]];
  const pos = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    pos.push(...low[i], ...low[j], ...high[j], ...low[i], ...high[j], ...high[i]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}
