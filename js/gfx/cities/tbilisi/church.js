/**
 * The domed churches of old Tbilisi: a cross of steep gables over low aisles, a
 * tall drum with a ring of slender windows and a pointed roof under a flared
 * cross. One plan serves the small churches between the houses, St Nicholas inside
 * the fortress and Metekhi on its cliff, which adds an apse and an open porch.
 * Stands on y = 0, facing +z, about 2.2 units tall. Uses kit.js and ./shapes.js.
 */
import { THREE, G } from '../../kit.js';
import { hipped } from '../shared/roofs.js';
import { sweep } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { cross, gable, opening, pediment, raking, voussoirs, wall, window_ } from './shapes.js';

export const SAND = ['#d89a5c', '#f6d49a'],
  ROSE = ['#b87a68', '#e8b090'];
const RED = ['#8c4638', '#cc7054'];

// A drum with `n` windows, its cornice and its roof. Stands on y.
export function drum(b, x, y, z, r, h, cap, { stone, roof, n = 12, ribs = 12, gilt = false, crossed = 0.3 }) {
  clad(b, 'stone', new THREE.CylinderGeometry(r, r * 1.02, h, n * 2, 3, true).translate(0, h / 2, 0), stone[0], { at: [x, y, z], to: stone[1] });
  const w = (r * 2 * Math.PI) / n;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    if (Math.cos(a) < 0.1) continue;
    b.sub({ at: [x, y, z], rot: [0, a, 0] }, (p) => {
      p.add(opening(w * 0.72, h * 0.86, 'round'), stone[1], { at: [0, h * 0.05, r * 1.012] });
      window_(p, 0, h * 0.12, r * 1.015, w * 0.4, h * 0.68, { kind: 'round', cols: 1, rows: 4, trim: '#a87850', sill: false });
      p.add(G.cyl(0.012, 0.012, h * 0.8, 5, { base: true, open: true }), '#fff0cc', { at: [w * 0.5, h * 0.05, r * 1.0] });
    });
  }
  for (const [v, k, t] of [[0, 1.08, 0.04], [h, 1.1, 0.035], [h + 0.035, 1.17, 0.03]]) b.add(G.cyl(r * k, r * k, t, n * 2, { base: true }), stone[1], { at: [x, y + v, z] });
  // folded roof: every other line of the cone is raised into a rib
  const g = new THREE.CylinderGeometry(0.012, r * 1.2, cap, ribs * 2, 3, true),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if ((i % (ribs * 2 + 1)) % 2) p.setXYZ(i, p.getX(i) * 0.93, p.getY(i), p.getZ(i) * 0.93);
  g.translate(0, cap / 2, 0);
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  if (gilt) {
    b.add(flat, roof[0], { at: [x, y + h + 0.06, z], to: roof[1], mat: 'paint' });
    for (let i = 0; i < ribs; i++) {
      const a = (i / ribs) * Math.PI * 2,
        at = (k) => [x + r * 1.21 * (1 - k) * Math.sin(a), y + h + 0.062 + cap * k, z + r * 1.21 * (1 - k) * Math.cos(a), r * 0.02 + 0.003];
      if (Math.cos(a) > -0.2) b.add(sweep([at(0), at(0.99)], 4), '#ffe9a0', { mat: 'paint' });
    }
  }
  else clad(b, 'tile', flat, roof[0], { at: [x, y + h + 0.06, z], to: roof[1] });
  b.add(G.sphere(0.035, 8, 6), roof[1], { at: [x, y + h + cap + 0.05, z], mat: gilt ? 'paint' : 'matte' });
  cross(b, x, y + h + cap + 0.07, z, crossed);
}

// Three blind arches under a gable, the middle one with a window and a cross above.
function front(b, y, z, w, h, stone, lit = true) {
  for (const [x, t, k] of [[-w * 0.3, 0.17, 0.62], [0, 0.22, 0.86], [w * 0.3, 0.17, 0.62]]) {
    const tw = w * t * 1.25,
      th = h * k;
    b.add(opening(tw + 0.05, th, 'round'), stone[1], { at: [x, y, z + 0.004] });
    b.add(opening(tw, th - 0.03, 'round'), stone[0], { at: [x, y, z + 0.007], to: stone[1] });
  }
  window_(b, 0, y + h * 0.36, z + 0.008, w * 0.13, h * 0.38, { kind: 'round', lit, cols: 1, rows: 3, trim: '#fff0cc', sill: false });
}

export function church(b, night, { stone = SAND, roof = RED, metekhi = false, door = true, power = 1.5 } = {}) {
  const n = metekhi ? 12 : 10;
  const cap = (w, d, h, x, y, z) => clad(b, 'tile', hipped(w, d, h, 0.02), roof[0], { at: [x, y, z], to: roof[1] });
  wall(b, 'stone', 0, 0, -0.62, 1.44, 0.07, 1.44, stone[0], stone[1]);
  // aisles, the long arm and the arm towards the viewer
  wall(b, 'stone', 0, 0, -0.62, 1.26, 0.6, 1.1, stone[0], stone[1], 0.2);
  clad(b, 'tile', hipped(1.36, 1.2, 0.3, 0.42), roof[0], { at: [0, 0.6, -0.62], to: roof[1] });
  wall(b, 'stone', 0, 0, -0.62, 1.32, 0.88, 0.5, stone[0], stone[1], 0.22);
  cap(1.42, 0.6, 0.27, 0, 0.88, -0.62);
  wall(b, 'stone', 0, 0, -0.55, 0.62, 0.9, 1.14, stone[0], stone[1], 0.16);
  gable(b, 'tile', 0, 0.9, 0.06, 0.64, 0.3, 1.2, roof[0], roof[1], 0.05);
  b.add(pediment(0.62, 0.29), stone[1], { at: [0, 0.9, 0.021] });
  raking(b, 0, 0.9, 0.05, 0.66, 0.31, 0.03, '#fff0cc', 0.03);
  front(b, 0.1, 0.02, 0.62, 0.95, stone);
  cross(b, 0, 0.93, 0.03, 0.17, { mat: 'matte', low: '#c88a50', high: '#fff0cc' });
  for (const s of [-1, 1]) {
    window_(b, s * 0.47, 0.17, -0.068, 0.085, 0.27, { kind: 'round', cols: 1, rows: 3, trim: '#fff0cc', sill: false });
    b.add(G.box(0.34, 0.03, 0.03), stone[1], { at: [s * 0.47, 0.6, -0.05] });
  }
  if (door) {
    b.add(G.box(0.3, 0.05, 0.2, { base: true }), stone[1], { at: [0, 0, 0.1] });
    window_(b, 0, 0.05, 0.03, 0.15, 0.27, { kind: 'round', cols: 2, rows: 1, trim: '#c88a50', sill: false });
  }
  wall(b, 'stone', 0, 1.0, -0.62, 0.56, 0.18, 0.56, stone[0], stone[1]);
  drum(b, 0, 1.14, -0.62, 0.235, 0.46, 0.5, { stone, roof, n, ribs: n });
  if (metekhi) {
    // two round apses towards the river and a porch on the other side
    for (const [x, r, h] of [[-0.66, 0.2, 0.74], [-0.36, 0.13, 0.56]]) {
      clad(b, 'stone', new THREE.CylinderGeometry(r, r, h, 14, 3, true).translate(0, h / 2, 0), stone[0], { at: [x, 0, -0.1 - r * 0.4], to: stone[1] });
      clad(b, 'tile', G.cone(r * 1.16, 0.17, 14, { base: true }), roof[0], { at: [x, h, -0.1 - r * 0.4], to: roof[1] });
      window_(b, x, h * 0.45, -0.1 + r * 0.62, 0.06, 0.2, { kind: 'round', cols: 1, rows: 3, trim: '#fff0cc', sill: false });
    }
    wall(b, 'stone', 0.72, 0, -0.18, 0.4, 0.42, 0.42, stone[0], stone[1], 0.16);
    gable(b, 'tile', 0.72, 0.42, 0.07, 0.42, 0.18, 0.46, roof[0], roof[1], 0.04);
    b.add(pediment(0.4, 0.17), stone[1], { at: [0.72, 0.42, 0.032] });
    b.add(opening(0.24, 0.36, 'round'), '#5a2c1c', { at: [0.72, 0, 0.034], to: '#ffb45c', mat: 'glow' });
    voussoirs(b, 0.72, 0.24, 0.037, 0.12, 0.04, 9, ['#fff0cc', '#c88a50']);
  }
  for (const [x, z, k] of [[-0.75, 0.5, 1], [0.75, 0.5, 1], [0, 0.75, 1.1]]) night.lamp(x, 0.12, z, 1.5, power * k, '#ffb458');
  night.lamp(0.1, 1.05, 0.1, 1.0, power * 1.1, '#ffc070');
  night.pool(0, 0.03, 0.3, 2.0, 0.9, '#ffa848', 0.35);
}
