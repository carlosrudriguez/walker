/**
 * What stands in and lies on the far hedges of the playing field: jacarandas in
 * bloom with plain, light crowns, the three-lantern street lamp of the city, and
 * drifts of fallen blossom. The richer trees of the skyline are in ./trees.js.
 * Uses kit.js and the pavement height of ground.js; everything goes into a Bake.
 */
import { THREE, G } from '../../kit.js';
import { PAVE_H } from '../../ground.js';

const PI = Math.PI,
  IRON = '#27352f';

export function jacaranda(b, x, z, s, rng, o = {}) {
  const y = o.y === undefined ? PAVE_H : o.y;
  const trunk = '#4a3a33';
  const h = (o.trunk || 0.6) * s;
  const pal = o.pal || [['#7352be', '#a98de9'], ['#8562cc', '#c0a9f5'], ['#6a4ab4', '#9d81e0']];
  const lean = (rng() - 0.5) * 0.24;
  b.add(G.cyl(0.03 * s, 0.058 * s, h, 6, { base: true }), trunk, { at: [x, y, z], rot: [0, 0, lean] });
  const tx = x - Math.sin(lean) * h;
  for (let k = 0; k < 3; k++) {
    const a = rng() * PI * 2;
    b.add(G.cyl(0.014 * s, 0.028 * s, 0.46 * s, 5, { base: true }), trunk, {
      at: [tx, y + h * 0.88, z],
      rot: [Math.sin(a) * 0.75, 0, -Math.cos(a) * 0.75],
    });
  }
  const cy = y + h + 0.32 * s;
  const flat = o.flat || 0.6;
  // o.lo: the outer clumps are plainer (for trees in the playing field)
  const add = (dx, dy, dz, r, i) => {
    const p = pal[i % pal.length];
    b.add(G.ico(r * s, o.lo && i > 1 ? 0 : 1), p[0], {
      at: [tx + dx * s, cy + dy * s, z + dz * s],
      scale: [1.12, flat, 1.12],
      rot: [0, rng() * 3, 0],
      to: p[1],
      mat: 'flat',
    });
  };
  add(0, 0.08, 0, 0.4, 0);
  const n = o.blobs || 5;
  const a0 = rng() * 6;
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * PI * 2;
    const r = 0.25 + rng() * 0.1;
    const dist = (o.spread || 0.34) * (0.85 + rng() * 0.3);
    add(Math.cos(a) * dist, -0.06 + rng() * 0.1, Math.sin(a) * dist, r, i + 1);
  }
  // sprays of the lightest blossom on the sunny side
  if (o.spray) {
    for (let i = 0; i < 5; i++) {
      const a = rng() * PI * 2;
      const d = rng() * 0.36;
      b.add(G.ico(0.07 * s, 0), o.spray, {
        at: [tx + Math.cos(a) * d * s, cy + (0.3 - d * 0.35) * s * flat * 1.3, z + Math.sin(a) * d * s],
        mat: 'flat',
      });
    }
  }
}

const PETAL = (() => {
  const g = new THREE.PlaneGeometry(0.06, 0.04);
  g.rotateX(-PI / 2);
  return g;
})();
export const PETAL_COLS = ['#9a79d9', '#b79df0', '#8660cc', '#c7b3f4'];
// a little clump of fallen blossom (8 triangles)
export const BLOSSOM = new THREE.OctahedronGeometry(0.03, 0);

// The classic three-lantern Buenos Aires street lamp.
export function lamp(b, x, z, y = PAVE_H) {
  const c = IRON;
  b.add(G.cyl(0.04, 0.056, 0.1, 8, { base: true }), c, { at: [x, y, z], mat: 'metal' });
  b.add(G.cyl(0.015, 0.022, 0.9, 6, { base: true }), c, { at: [x, y + 0.1, z], mat: 'metal' });
  b.add(G.sphere(0.03, 6, 4), c, { at: [x, y + 0.99, z], mat: 'metal' });
  for (const s of [-1, 1]) {
    b.add(G.box(0.17, 0.014, 0.014), c, { at: [x + s * 0.085, y + 0.975, z], mat: 'metal' });
    b.add(G.cyl(0.032, 0.022, 0.07, 6, { base: true }), '#fff6da', { at: [x + s * 0.17, y + 0.885, z], mat: 'glow' });
    b.add(G.cone(0.042, 0.035, 6, { base: true }), c, { at: [x + s * 0.17, y + 0.955, z], mat: 'metal' });
  }
  b.add(G.cyl(0.036, 0.025, 0.08, 6, { base: true }), '#fff6da', { at: [x, y + 1.03, z], mat: 'glow' });
  b.add(G.cone(0.047, 0.045, 6, { base: true }), c, { at: [x, y + 1.11, z], mat: 'metal' });
}

// petals drifted in a long heap along x
export function drift(b, x, z, rx, rz, n, rng, y, keep) {
  for (let i = 0; i < n; i++) {
    const a = rng() * PI * 2;
    const r = Math.pow(rng(), 0.6);
    const px = x + Math.cos(a) * rx * r;
    const pz = z + Math.sin(a) * rz * r;
    if (keep && !keep(px, pz)) continue;
    b.add(PETAL, PETAL_COLS[(rng() * 4) | 0], { at: [px, y + 0.003 + rng() * 0.003, pz], rot: [0, rng() * 3, 0], scale: 0.8 + rng() * 0.8 });
  }
}
