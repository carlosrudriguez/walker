/**
 * The Parque Municipal of Barranco between the terrace wall and the library: four
 * lawns round a fountain, flower beds, palms and jacarandas, benches and lamps, a
 * pergola heavy with bougainvillea and a balustrade over the promenade. Stands on
 * the terrace of ./land.js. Uses kit.js and the shared plants.
 */
import { G, PROPS } from '../../kit.js';
import { clump, farTree, flowers, loose, bough, FRESH, MID } from '../shared/plants.js';
import { palm } from '../shared/palms.js';
import { balustrade, halo, lerp, pick, pool } from './forms.js';
import { bougainvillea } from './bajada.js';
import { lamp } from './street.js';
import { FRONT, TOP } from './land.js';

/** Two bowls on a stem over a round basin, about 1.1 high. */
export function fountain(b) {
  const stone = '#cbbb9c',
    pale = '#fff4de',
    bronze = '#7c6a3c',
    gold = '#e0c070';
  b.add(G.cyl(0.68, 0.72, 0.05, 24, { base: true }), '#b8a88c', { to: '#e0d2b8' });
  b.add(G.lathe([[0.56, 0], [0.6, 0.03], [0.58, 0.15], [0.62, 0.19], [0.5, 0.2], [0.485, 0.1], [0, 0.1]], 24), stone, { at: [0, 0.05, 0], to: pale });
  b.add(G.cyl(0.5, 0.5, 0.02, 24, { base: true }), '#7cc0cc', { at: [0, 0.18, 0] });
  b.add(G.lathe([[0.19, 0.1], [0.13, 0.17], [0.07, 0.27], [0.055, 0.46], [0.11, 0.52], [0.33, 0.6], [0.35, 0.65], [0.06, 0.63], [0.045, 0.82], [0.09, 0.86], [0.2, 0.92], [0.21, 0.95], [0.04, 0.93], [0.03, 1.0]], 16), bronze, { to: gold });
  b.add(G.lathe([[0.03, 0], [0.045, 0.05], [0.02, 0.1], [0.03, 0.14], [0, 0.18]], 8), gold, { at: [0, 0.99, 0] });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.2,
      [c, s] = [Math.cos(a), Math.sin(a)];
    b.add(G.tube([[c * 0.2, 0.94, s * 0.2], [c * 0.28, 0.9, s * 0.28], [c * 0.31, 0.66, s * 0.31]], 0.009, 5, 4), '#f0fafc');
    b.add(G.tube([[c * 0.34, 0.65, s * 0.34], [c * 0.43, 0.6, s * 0.43], [c * 0.47, 0.2, s * 0.47]], 0.01, 5, 4), '#f0fafc');
    b.add(G.sphere(0.024, 6, 4), '#ffdf9c', { at: [c * 0.55, 0.265, s * 0.55], mat: 'glow' });
  }
  halo(b, 0, 0.5, 0.4, 0.95, '#ffc878', 0.42);
}

// A jacaranda in flower.
const LILAC = [['#7a54b0', '#c4a0ec'], ['#8a5cc0', '#d4b4f4'], ['#6c4aa4', '#b48ce0']];
function jacaranda(b, x, y, z, s, rand) {
  bough(b, [x, y, z], [x + 0.02 * s, y + 0.42 * s, z], 0.05 * s, 0.03 * s, 6);
  for (const e of [-1, 1]) bough(b, [x, y + 0.3 * s, z], [x + e * 0.2 * s, y + 0.6 * s, z + 0.03 * s], 0.025 * s, 0.012 * s, 4);
  const spots = [[0, 0.86, 0, 0.2], [0.23, 0.68, 0.04, 0.18], [-0.23, 0.68, 0.02, 0.18], [0.1, 0.66, 0.15, 0.15], [-0.12, 0.7, 0.13, 0.15]].map(([u, v, w, r]) => [x + u * s, y + v * s, z + w * s, r * s, 0.86]);
  for (const [u, v, w, r, tall] of spots) clump(b, u, v, w, r, LILAC, rand, tall);
  loose(b, spots, 60, 0.022 * s + 0.004, LILAC, rand);
  // petals on the ground
  for (let i = 0; i < 14; i++) b.add(G.plane(0.022, 0.022), '#c4a0ec', { at: [x + (rand() - 0.5) * 0.7 * s, y + 0.045, z + (rand() - 0.3) * 0.6 * s], rot: [-Math.PI / 2, 0, rand() * 3] });
}

function pergola(b, x, z0, z1, rand) {
  for (let i = 0; i < 5; i++) {
    const z = lerp(z0, z1, i / 4);
    for (const s of [-0.15, 0.15]) b.add(G.box(0.032, 0.5, 0.032, { base: true }), '#f4ecd8', { at: [x + s, TOP, z] });
    b.add(G.box(0.46, 0.03, 0.03), '#f4ecd8', { at: [x, TOP + 0.52, z] });
  }
  for (const s of [-0.15, 0.15]) b.add(G.box(0.03, 0.035, z0 - z1 + 0.2), '#f4ecd8', { at: [x + s, TOP + 0.5, (z0 + z1) / 2] });
  for (let i = 0; i < 5; i++) bougainvillea(b, x - 0.24, x + 0.24, TOP + 0.26, TOP + 0.62, lerp(z0 + 0.05, z1, i / 4), rand, 44);
}

export function park(b, x0, x1, rand) {
  const y = TOP,
    front = FRONT - 0.12,
    back = -3.95,
    cx = (x0 + x1) / 2,
    cz = (front + back) / 2 + 0.1;
  b.add(G.box(x1 - x0, 0.012, front - back, { base: true }), '#d8c8a8', { at: [cx, y, (front + back) / 2] });
  const g = 0.24;
  for (const [a0, a1] of [[x0 + 0.08, cx - g], [cx + g, x1 - 0.45]])
    for (const [c0, c1] of [[front - 0.08, cz + g], [cz - g, back + 0.1]]) {
      const [w, d, u, v] = [a1 - a0, c0 - c1, (a0 + a1) / 2, (c0 + c1) / 2];
      b.add(G.box(w + 0.05, 0.03, d + 0.05, { base: true }), '#f0e6d0', { at: [u, y, v] });
      b.add(G.box(w, 0.045, d, { base: true }), '#4c8430', { at: [u, y, v], to: '#86b848' });
      flowers(b, u, y + 0.03, c0 - 0.1, w - 0.1, 0.14, rand, ['#e8443c', '#ffd24a', '#ee5aa8', '#ffffff']);
      for (let i = 0; i < 12; i++) b.add(G.ico(0.024, 0), pick(['#e8443c', '#ffd24a', '#ee5aa8', '#ffffff'], rand), { at: [a0 + 0.06 + rand() * (w - 0.12), y + 0.055, c1 + 0.08 + rand() * (d - 0.3)], mat: 'flat' });
    }
  b.sub({ at: [cx, y, cz], scale: 0.62 }, fountain);
  pool(b, cx, y + 0.02, cz, 0.9, '#ffc070', 0.45, 0.6);
  for (const [x, z, s, lean] of [[x0 + 0.42, front - 0.4, 0.86, 0.05], [x1 - 0.72, front - 0.42, 0.9, -0.05], [x0 + 0.35, back + 0.5, 0.98, 0.04], [x1 - 0.65, back + 0.45, 0.95, -0.03]]) palm(b, x, y, z, s, lean, rand, 1.32, { trunk: 0.72, lush: true });
  jacaranda(b, x0 + 0.95, y, back + 0.55, 0.72, rand);
  jacaranda(b, x1 - 1.05, y, front - 0.7, 0.66, rand);
  farTree(b, x0 + 0.05, y, back + 0.15, 0.8, rand, MID);
  farTree(b, x1 - 0.1, y, back - 0.1, 0.85, rand, FRESH);
  for (const s of [-1, 1]) {
    b.sub({ at: [cx + s * 0.78, y, cz + 0.12], rot: [0, -s * 0.5, 0], scale: 0.62 }, (p) => PROPS.bench(p, 0, 0, { color: '#2f7a5c' }));
    lamp(b, cx + s * (g + 0.06), y, front - 0.16, { h: 0.78, arms: 1, slim: 0.8, pool: 0.5 });
    lamp(b, cx + s * (g + 0.1), y, back + 0.25, { h: 0.7, arms: 0, slim: 0.8, pool: 0.45 });
  }
  pergola(b, x1 - 0.16, front - 0.25, back + 0.4, rand);
  // the balustrade opens at the head of the double stair
  for (const s of [-1, 1]) {
    const w = (x1 - x0) / 2 - 0.3;
    balustrade(b, cx + s * (0.3 + w / 2), y + 0.03, FRONT - 0.04, w, 0.17, { piers: 3, step: 0.075 });
    for (const u of [0.33, 0.3 + w]) {
      b.add(G.cyl(0.05, 0.035, 0.07, 8, { base: true }), '#d8784c', { at: [cx + s * u, y + 0.23, FRONT - 0.04] });
      clump(b, cx + s * u, y + 0.34, FRONT - 0.04, 0.065, FRESH, rand, 0.9);
    }
  }
}
