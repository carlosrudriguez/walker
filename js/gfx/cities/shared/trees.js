/**
 * Two more street trees for the 3D skylines: elms with forked boughs and full
 * crowns, and round trees with a clear trunk and a faceted crown. Uses kit.js
 * and the foliage of ./plants.js and ./skins.js; everything is added to a Bake.
 */
import { G } from '../../kit.js';
import { bough, clump, loose } from './plants.js';
import { clad } from './skins.js';

export const SPRING = [['#5f9a26', '#c2e052'], ['#6aa62a', '#cce85c'], ['#54902a', '#b2d64a']],
  SUMMER = [['#45842c', '#96c848'], ['#4e8e2e', '#a2d04e'], ['#3e7a2c', '#88bc44']];
const BARK = ['#4e3c2a', '#8a7050'];

/** An elm `s` units tall. `full` adds the inner boughs and leaves of a near tree. */
export function elm(b, x, z, s, rand, { crown = SPRING, full = true } = {}) {
  const at = (u, v, w) => [x + u * s, v * s, z + w * s];
  bough(b, at(0, -0.01, 0), at(0.012, 0.3, 0), 0.058 * s, 0.04 * s, 9, BARK);
  // roots flare into the setts
  for (let i = 0; i < 5; i++) bough(b, at(0.085 * Math.sin(i * 1.26), -0.01, 0.085 * Math.cos(i * 1.26)), at(0.02 * Math.sin(i * 1.26), 0.075, 0.02 * Math.cos(i * 1.26)), 0.014 * s, 0.026 * s, 5, BARK);
  const limbs = [[-0.2, 0.55, 0.05], [0.21, 0.56, 0.04], [0.02, 0.66, -0.04], [-0.09, 0.58, 0.12], [0.11, 0.6, 0.13]];
  for (const [u, v, w] of full ? limbs : limbs.slice(0, 3)) {
    bough(b, at(0.012, 0.27, 0), at(u * 0.55, 0.27 + (v - 0.27) * 0.6, w * 0.6), 0.03 * s, 0.02 * s, 6, BARK);
    bough(b, at(u * 0.55, 0.27 + (v - 0.27) * 0.6, w * 0.6), at(u, v, w), 0.02 * s, 0.01 * s, 5, BARK);
  }
  const spots = [[0, 0.72, 0, 0.23], [0.02, 0.88, -0.02, 0.15], [-0.13, 0.83, 0.03, 0.14], [0.15, 0.81, 0.02, 0.15]];
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rand() * 0.3;
    spots.push([0.22 * Math.sin(a), 0.6 + 0.07 * Math.sin(i * 2.4), 0.17 * Math.cos(a), 0.12 + rand() * 0.035]);
  }
  if (full) spots.push([-0.07, 0.72, 0.19, 0.125], [0.1, 0.71, 0.18, 0.13], [0.0, 0.56, 0.18, 0.11]);
  const placed = spots.map(([u, v, w, r]) => [x + u * s, v * s, z + w * s, r * s, 0.95]);
  for (const [u, v, w, r, tall] of placed) clump(b, u, v, w, r, crown, rand, tall);
  loose(b, placed, full ? 90 : 60, 0.005 * s + 0.012, crown, rand);
}

// A round lime tree about `s` units tall: a clear trunk and a faceted crown.
// `leafy` clads the crown in leaves and frays its edge; the city must then peel().
const facets = [3, 8, 14].map((seed) => {
  const g = G.ico(1, 1),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      k = 1 + 0.09 * Math.sin(x * 5 + seed) * Math.cos(y * 4 + z * 3 + seed);
    p.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  return g;
});
const CROWN = [['#4f8a1c', '#b2d63c'], ['#5b981f', '#c0de48'], ['#437f1c', '#9fca34']];
export function roundTree(b, x, y, z, s, rand, { crown = CROWN, bed = true, leafy = false } = {}) {
  if (bed) b.add(G.cyl(0.24 * s, 0.26 * s, 0.03, 14, { base: true }), '#4f9030', { at: [x, y, z], to: '#7fbb3c' });
  b.add(G.cyl(0.036 * s, 0.06 * s, 0.46 * s, 7, { base: true }), '#5d3a20', { at: [x, y, z], to: '#8d6038' });
  for (const e of [-1, 1]) b.add(G.cyl(0.02 * s, 0.032 * s, 0.26 * s, 5), '#6f4a2b', { at: [x + e * 0.09 * s, y + 0.46 * s, z], rot: [0, 0, -e * 0.75] });
  const turn = rand() * 6;
  const spots = [];
  const lump = (u, v, w, r) => {
    const [dark, light] = crown[Math.floor(rand() * 3)],
      shape = facets[Math.floor(rand() * 3)],
      o = { at: [x + u * s, y + v * s, z + w * s], rot: [0, rand() * 6, 0], scale: [r * s, r * s * 0.92, r * s], to: light };
    if (leafy) clad(b, 'leaf', shape, dark, o);
    else b.add(shape, dark, o);
    spots.push([...o.at, r * s, 0.92]);
  };
  lump(0, 0.86, 0, 0.27);
  for (let i = 0; i < 5; i++) {
    const a = turn + i * 1.257;
    lump(0.27 * Math.cos(a), 0.68 + 0.035 * Math.sin(i * 2.4), 0.22 * Math.sin(a), 0.225);
  }
  if (!leafy) return;
  // smaller sprays between the great lumps
  for (let i = 0; i < 4; i++) {
    const a = turn + 0.6 + i * 1.57;
    lump(0.2 * Math.cos(a), 0.84 + 0.06 * Math.sin(i * 2.1), 0.17 + 0.06 * Math.sin(a), 0.125);
  }
  loose(b, spots, 90, 0.012 * s + 0.01, crown, rand);
}
