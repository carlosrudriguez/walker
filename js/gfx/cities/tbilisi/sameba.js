/**
 * Sameba, the Holy Trinity Cathedral: gable behind gable in golden stone, each
 * tier with its nest of blind arches, small domes on the corners, a tall drum and
 * the great gilded dome under a flared cross. The bell tower stands apart. Stands
 * on y = 0, facing +z, about 4.1 units tall. Uses kit.js, ./shapes.js and the
 * drum of ./church.js.
 */
import { G } from '../../kit.js';
import { drum } from './church.js';
import { cross, gable, opening, pediment, raking, wall, window_ } from './shapes.js';

const STONE = ['#dc9c50', '#fbdc9c'],
  PALE = '#fff0c4',
  DARK = '#b87438',
  GILT = ['#e08c1c', '#ffd860'];

// Concentric arches carved round an opening.
function nest(b, x, y, z, w, h, n = 3) {
  for (let i = 0; i < n; i++) {
    const k = i * 0.075;
    b.add(opening(w - k, h - k * 0.55, 'round'), i % 2 ? DARK : PALE, { at: [x, y, z + 0.004 + i * 0.003], to: i % 2 ? STONE[0] : PALE });
  }
  b.add(opening(w - n * 0.075, h - n * 0.075 * 0.55, 'round'), STONE[0], { at: [x, y, z + 0.004 + n * 0.003], to: STONE[1] });
}

// One tier: a gabled front with lower shoulders and gilded roofs.
function tier(b, { w, eave, peak, z, d, side, low, foot = 0 }) {
  wall(b, 'stone', 0, foot, z - d / 2, w, eave - foot, d, STONE[0], STONE[1], 0.2);
  b.add(pediment(w, peak - eave), STONE[1], { at: [0, eave, z + 0.002] });
  gable(b, 'gilt', 0, eave + 0.015, z + 0.05, w + 0.04, peak - eave + 0.02, d + 0.05, GILT[0], GILT[1], 0.05);
  raking(b, 0, eave, z + 0.035, w + 0.06, peak - eave + 0.02, 0.045, PALE, 0.04);
  if (!side) return;
  for (const s of [-1, 1]) {
    const inner = w / 2 - 0.03,
      l = side - inner,
      x = s * (inner + l / 2);
    wall(b, 'stone', x, foot, z - 0.08 - (d - 0.08) / 2, l, low - foot, d - 0.08, STONE[0], STONE[1], 0.2);
    // lean-to roof falling outwards
    const rise = 0.24,
      a = Math.atan2(rise, l);
    b.add(G.box(Math.hypot(l, rise) + 0.09, 0.035, d), GILT[0], { at: [x + s * 0.02, low + rise / 2, z - 0.05 - d / 2], rot: [0, 0, -s * a], to: GILT[1], mat: 'paint' });
    b.add(G.extrude([[0, 0], [s * l, 0], [0, rise]].sort((p, q) => s * (p[0] - q[0])), 0.02), STONE[1], { at: [x - (s * l) / 2, low - 0.01, z - 0.09] });
    b.add(G.box(l + 0.05, 0.03, 0.04), PALE, { at: [x + s * 0.02, low - 0.01, z - 0.065] });
  }
}

function chapel(b, x, y, z, r) {
  drum(b, x, y, z, r, r * 1.5, r * 1.9, { stone: STONE, roof: GILT, gilt: true, n: 8, ribs: 8, crossed: r * 1.5 });
}

export function sameba(b, night) {
  // terrace and the wide steps
  wall(b, 'stone', 0, -0.4, -0.7, 4.1, 0.5, 2.5, '#a88468', '#f0d8ac', 0.35);
  b.add(G.box(4.2, 0.035, 2.6), '#ffeac4', { at: [0, 0.1, -0.7] });
  for (let i = 0; i < 6; i++) b.add(G.box(1.5 - i * 0.03, 0.05, 0.1), i % 2 ? '#ecd2a4' : '#ffeac4', { at: [0, 0.085 - i * 0.05, 0.6 + i * 0.09] });
  for (let i = 0; i <= 14; i++) if (Math.abs(i - 7) > 2.5) b.add(G.lathe([[0.022, 0], [0.013, 0.04], [0.026, 0.09], [0.018, 0.14]], 6), PALE, { at: [-2.02 + i * 0.289, 0.115, 0.55] });
  for (const s of [-1, 1]) b.add(G.box(1.25, 0.025, 0.045), PALE, { at: [s * 1.42, 0.265, 0.55] });

  b.sub({ at: [0, 0.11, 0] }, (p) => {
    tier(p, { w: 1.5, eave: 2.0, peak: 2.42, z: -0.62, d: 1.0, side: 1.2, low: 1.72 });
    tier(p, { w: 1.7, eave: 1.42, peak: 1.86, z: -0.32, d: 0.9, side: 1.42, low: 1.06 });
    tier(p, { w: 1.26, eave: 0.84, peak: 1.22, z: 0.02, d: 0.7, side: 1.6, low: 0.6 });
    // top tier: a fan of arches with a round window
    nest(p, 0, 1.78, -0.617, 0.78, 0.52);
    window_(p, 0, 1.86, -0.603, 0.12, 0.3, { kind: 'round', cols: 1, rows: 3, trim: PALE, sill: false });
    // middle tier: five arches that rise with the gable
    for (const [x, w, h] of [[-0.62, 0.24, 0.52], [-0.34, 0.26, 0.68], [0, 0.36, 0.86], [0.34, 0.26, 0.68], [0.62, 0.24, 0.52]]) {
      nest(p, x, 0.9, -0.317, w, h, 1);
      window_(p, x, 1.0, -0.308, w * 0.32, h * 0.52, { kind: 'round', cols: 1, rows: 4, trim: PALE, sill: false });
    }
    // lower tier: three doors, arches and the cross
    for (const [x, w, h] of [[-0.44, 0.26, 0.46], [0, 0.4, 0.62], [0.44, 0.26, 0.46]]) {
      nest(p, x, 0, 0.022, w, h, 2);
      window_(p, x, 0, 0.034, w * 0.52, h * 0.74, { kind: 'round', cols: 2, rows: 3, frame: '#7a3a1c', trim: DARK, sill: false, warm: 1 });
    }
    cross(p, 0, 0.66, 0.036, 0.3, { mat: 'matte', low: DARK, high: '#fff6dc' });
    for (const s of [-1, 1]) {
      for (const x of [0.78, 1.02, 1.36]) window_(p, s * x, 0.1, -0.056, 0.09, 0.3, { kind: 'round', cols: 1, rows: 3, trim: PALE, sill: false });
      window_(p, s * 1.12, 0.72, -0.396, 0.09, 0.26, { kind: 'round', cols: 1, rows: 3, trim: PALE, sill: false });
      window_(p, s * 0.98, 1.28, -0.697, 0.08, 0.28, { kind: 'round', cols: 1, rows: 3, trim: PALE, sill: false });
      chapel(p, s * 1.36, 0.78, -0.5, 0.17);
      chapel(p, s * 1.02, 1.86, -1.0, 0.17);
      for (const [x, y, z, h] of [[0.625, 0, 0.03, 0.84], [0.845, 0.84, -0.31, 0.58], [0.745, 1.42, -0.61, 0.58]]) p.add(G.cyl(0.02, 0.02, h, 6, { base: true }), PALE, { at: [s * x, y, z] });
    }
    // crossing, drum and dome
    wall(p, 'stone', 0, 1.9, -1.12, 1.06, 0.52, 1.0, STONE[0], STONE[1], 0.2);
    drum(p, 0, 2.38, -1.12, 0.46, 0.66, 0.7, { stone: STONE, roof: GILT, gilt: true, crossed: 0.42 });
  });
  for (const [x, y, z, r, k] of [[-1.2, 0.2, 1.0, 1.7, 1.6], [1.2, 0.2, 1.0, 1.7, 1.6], [0, 0.2, 1.1, 1.6, 1.4], [-0.9, 1.35, 0.45, 1.5, 1.6], [0.9, 1.35, 0.45, 1.5, 1.6], [-0.75, 2.3, 0.1, 1.3, 1.5], [0.75, 2.3, 0.1, 1.3, 1.5], [0, 3.2, 0.3, 1.5, 1.2]]) night.lamp(x, y, z, r, k, '#ffb650');
  for (const x of [-1.75, -0.95, 0.95, 1.75]) night.halo(x, 0.2, 0.66, 0.7, '#ffb650', 0.45);
  night.halo(0, 3.1, -0.6, 2.4, '#ffa838', 0.24);
}

// The bell tower beside the cathedral.
export function belltower(b, night) {
  wall(b, 'stone', 0, 0, 0, 0.56, 0.78, 0.56, STONE[0], STONE[1], 0.18);
  b.add(G.box(0.64, 0.045, 0.64), PALE, { at: [0, 0.78, 0] });
  nest(b, 0, 0.04, 0.282, 0.34, 0.62, 1);
  window_(b, 0, 0.04, 0.292, 0.17, 0.36, { kind: 'round', cols: 2, rows: 2, trim: DARK, sill: false });
  for (const [x, z] of [[-0.2, 0.2], [0.2, 0.2], [-0.2, -0.2], [0.2, -0.2]]) b.add(G.box(0.1, 0.42, 0.1, { base: true }), STONE[0], { at: [x, 0.8, z], to: STONE[1] });
  b.add(G.box(0.3, 0.4, 0.02, { base: true }), '#ffb048', { at: [0, 0.81, -0.16], mat: 'glow', to: '#ffd888' });
  b.add(G.lathe([[0.085, 0], [0.07, 0.03], [0.05, 0.1], [0.03, 0.13], [0, 0.135]], 12), '#8a5a28', { at: [0, 0.98, 0.05], to: '#e0a850', mat: 'paint' });
  b.add(G.box(0.58, 0.07, 0.58), STONE[1], { at: [0, 1.24, 0] });
  b.add(G.cyl(0.015, 0.4, 0.42, 8, { base: true }), GILT[0], { at: [0, 1.27, 0], to: GILT[1], mat: 'paint' });
  cross(b, 0, 1.68, 0, 0.26);
  night.lamp(0, 0.2, 0.9, 1.4, 1.6, '#ffb650');
}
