/**
 * Planting for warm cities: coconut palms, round almond trees and wooded
 * slopes, with the soft clumps of leaves they share. Near palms are full; a
 * lighter one serves the distance. Built from kit.js geometry; everything is
 * added to a Bake. `leafy` clumps wear the leaf skin of ./skins.js, and the city
 * must then peel().
 */
import { THREE, G, mulberry } from '../../kit.js';
import { loose } from './plants.js';
import { clad } from './skins.js';

// Four lumpy balls, each used at many sizes.
const lumps = [1, 2, 3, 4].map((seed) => {
  const g = G.ico(1, 1),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const k = 1 + 0.13 * Math.sin(x * 5 + seed * 2) + 0.1 * Math.sin(y * 7 + z * 4 + seed);
    p.setXYZ(i, x * k, y * k * 0.86, z * k);
  }
  g.computeVertexNormals();
  // Round the facets off part of the way: soft clumps with a hand-cut edge.
  const m = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i).normalize().multiplyScalar(2).add(new THREE.Vector3().fromBufferAttribute(m, i)).normalize();
    m.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
});
const LEAVES = {
  lime: [['#3f7a1c', '#a5cf35'], ['#4c861d', '#bcd944'], ['#37701d', '#93c233']],
  mid: [['#22591f', '#6fa92f'], ['#2a6424', '#84b838'], ['#1d5222', '#5b9a33']],
  deep: [['#123f22', '#3f7f33'], ['#174a27', '#4e8d38'], ['#0f3a22', '#357338']],
};
export function leaves(b, x, y, z, r, rand, tone = 'mid', leafy = false) {
  const [dark, light] = LEAVES[tone][Math.floor(rand() * 3)],
    lump = lumps[Math.floor(rand() * 4)];
  const o = {
    at: [x, y, z],
    rot: [0, rand() * 6.28, 0],
    scale: [r * (0.9 + rand() * 0.35), r * (0.8 + rand() * 0.3), r],
    to: light,
  };
  if (leafy) clad(b, 'leaf', lump, dark, o);
  else b.add(lump, dark, o);
}

// Fold each frond about a curved midrib. The two faces catch different
// amounts of sun, with notches along the outer edge of each leaflet.
function frond(lift, drop, steps, wide = 1) {
  const points = [];
  let last;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      h = lift * 4 * t * (1 - t) - drop * t * t;
    const w = 0.182 * Math.sin(Math.PI * t) * (t > 0.3 && i % 2 ? 0.66 : 1) * (steps < 10 ? 1.25 : 1) * wide;
    const row = [
      [t - 0.34 * w, h - 0.47 * w, -w],
      [t, h, 0],
      [t - 0.24 * w, h - 0.63 * w, w],
    ];
    if (last)
      for (let j = 0; j < 2; j++) {
        points.push(...last[j], ...last[j + 1], ...row[j], ...row[j], ...last[j + 1], ...row[j + 1]);
      }
    last = row;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  return geo;
}

const FRONDS = ['#789818', '#557608', '#afba13', '#447212'],
  LUSH = ['#a9cf2c', '#86b81f', '#cfdc35', '#75aa24'];

// `light` draws a palm for the distance, with fewer and simpler fronds;
// `trunk` thins or thickens the stem; `lush` gives the broad, bright fronds and
// grassy foot of the promenade palms.
export function palm(b, x, y, z, size, lean, rand, height = 1.23, { light = false, trunk = 1, lush = false } = {}) {
  const h = height * size,
    parts = light ? 2 : 6;
  for (let j = 0; j < parts; j++) {
    const t = j / parts;
    b.add(G.cyl((0.092 - t * 0.047) * size * trunk, (0.116 - t * 0.06) * size * trunk, h / parts + 0.012, light ? 6 : 9), '#743e24', {
      at: [x + lean * (t + 0.5 / parts), y + h * (t + 0.5 / parts), z],
      rot: [0, 0, -Math.atan(lean / h)],
      to: '#ca8d46',
    });
  }
  const top = [x + lean, y + h, z];
  if (!light) {
    for (let j = 0; j < 3; j++)
      b.add(G.ico(0.088 * size, 0), '#925724', { at: [top[0] + (j - 1) * size * 0.09, top[1] - 0.052 * size, z + size * 0.045] });
  }
  const phase = rand() * Math.PI,
    fronds = light ? 10 : 15;
  for (let j = 0; j < fronds; j++) {
    const high = j >= fronds * 0.6;
    const scale = (high ? 0.49 : 0.668) * size * (0.87 + rand() * 0.23);
    b.add(frond(high ? 0.56 : 0.31, high ? 0.09 : 0.25 + rand() * 0.17, light ? 5 : 10, lush ? 1.35 : 1), lush ? (high ? '#6f9a1c' : '#2f6d1f') : high ? '#466615' : '#133e1b', {
      at: top,
      rot: [0, phase + j * 2.4, 0],
      scale,
      to: (lush ? LUSH : FRONDS)[j % 4],
    });
  }
  if (lush) for (let j = 0; j < 7; j++) b.add(G.cone(0.03 * size, 0.17 * size, 4), '#3b7a22', { at: [x + (j - 3) * 0.035 * size, y + 0.06 * size, z + 0.05 * size], rot: [0, 0, (3 - j) * 0.2], to: '#a5cf35' });
}

export function almond(b, x, z, size, rand, leafy = false) {
  b.add(G.cyl(0.035 * size, 0.06 * size, 0.42 * size, 7, { base: true }), '#5b3a22', { at: [x, 0, z], to: '#8a5f38' });
  for (const s of [-1, 1])
    b.add(G.cyl(0.02 * size, 0.032 * size, 0.3 * size, 5), '#6f4a2b', { at: [x + s * 0.09 * size, 0.45 * size, z], rot: [0, 0, -s * 0.72] });
  const spots = [[x, 0.72 * size, z, 0.36 * size, 0.9]];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + 0.3;
    spots.push([x + 0.27 * size * Math.cos(a), (0.62 + 0.05 * (i % 3)) * size, z + 0.2 * size * Math.sin(a), 0.23 * size, 0.9]);
  }
  for (const [u, v, w, r] of spots) leaves(b, u, v, w, r, rand, 'lime', leafy);
  if (leafy) loose(b, spots, 90, 0.02 * size, LEAVES.lime, mulberry(Math.round(Math.abs(x) * 50) + 1));
}

// Clothe part of a hill. `surface` comes from hill(); angles run from the
// left (negative) to the right, heights from the foot to the top.
export function woods(b, surface, o, rand) {
  const { n, a0 = -1.5, a1 = 1.5, v0 = 0, v1 = 1, r = 0.3, tones = ['mid', 'deep', 'mid', 'lime'], keep, leafy } = o;
  for (let i = 0; i < n; i++) {
    const v = v0 + (v1 - v0) * ((i + 0.5) / n),
      a = a0 + (a1 - a0) * ((i * 0.618034 + rand() * 0.12) % 1);
    if (keep && !keep(a, v)) continue;
    const [x, y, z] = surface(a, v);
    leaves(b, x, y + 0.05, z, r * (0.72 + rand() * 0.6), rand, tones[i % tones.length], leafy);
  }
}
