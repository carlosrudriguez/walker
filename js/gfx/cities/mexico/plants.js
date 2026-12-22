/**
 * Trees that belong to México City: jacarandas in full bloom, bare of leaves and
 * violet all over, with blossom on the ground, and the ash trees of the older
 * avenues. Crowns wear the shared leaf skin. Uses the clumps, loose leaves and
 * boughs of ../shared/plants.js and ./parts.js; everything is added to a Bake.
 */
import { flat } from './parts.js';
import { bough, clump, loose } from '../shared/plants.js';

export const LILAC = [['#7a52bc', '#d8b0ff'], ['#6f48b0', '#c8a0f8'], ['#8a5ec8', '#e4c4ff']];
const BARK = ['#4b3a34', '#8a6f62'],
  ASH = [['#3c6c34', '#9cba50'], ['#457638', '#aac65a'], ['#346038', '#86a84a']];

function crown(b, x, y, z, s, spots, tones, rand, leaves, size) {
  const placed = spots.map(([u, v, w, r, tall = 0.8]) => [x + u * s, y + v * s, z + w * s, r * s, tall]);
  for (const [u, v, w, r, tall] of placed) clump(b, u, v, w, r, tones, rand, tall);
  loose(b, placed, leaves, size * s + 0.004, tones, rand);
}

/** A jacaranda about `s` units tall and wider than that; `near` adds detail. */
export function bloom(b, x, y, z, s, rand, near = false) {
  const lean = (rand() - 0.5) * 0.08,
    at = (u, v, w) => [x + u * s, y + v * s, z + w * s];
  bough(b, at(0, -0.02, 0), at(lean, 0.36, 0), 0.045 * s, 0.03 * s, 6, BARK);
  for (const [u, v, w] of near ? [[-0.3, 0.68, 0.05], [0.31, 0.7, 0.02], [0.05, 0.8, -0.05], [-0.1, 0.66, 0.16]] : [[-0.26, 0.66, 0.04], [0.27, 0.68, 0]]) bough(b, at(lean, 0.33, 0), at(u, v, w), 0.026 * s, 0.01 * s, 4, BARK);
  const spots = near
    ? [[0, 0.9, 0, 0.2], [-0.3, 0.74, 0.04, 0.17], [0.31, 0.76, 0, 0.18], [0.1, 0.76, 0.18, 0.15], [-0.13, 0.8, 0.16, 0.14], [0.2, 0.92, 0.02, 0.13], [-0.18, 0.92, -0.04, 0.14]]
    : [[0, 0.88, 0, 0.22], [-0.27, 0.72, 0.04, 0.18], [0.28, 0.74, 0.02, 0.19], [0.04, 0.74, 0.16, 0.16]];
  crown(b, x, y, z, s, spots, LILAC, rand, near ? 70 : 30, 0.018);
  if (!near) return;
  // fallen blossom
  for (let i = 0; i < 26; i++) {
    const a = rand() * 6.3,
      r = Math.sqrt(rand()) * 0.42 * s;
    flat(b, LILAC[i % 3][1], x + r * Math.cos(a), y + 0.03, z + r * 0.6 * Math.sin(a), 0.028, 0.028);
  }
}

/** Two crowns that show between the roofs, for the middle distance. */
export function roofTree(b, x, y, z, s, rand, tones) {
  const e = rand() < 0.5 ? 1 : -1;
  clump(b, x + e * 0.1 * s, y + 0.74 * s, z, 0.27 * s, tones, rand, 1.05);
  clump(b, x - e * 0.16 * s, y + 0.58 * s, z + 0.05, 0.21 * s, tones, rand);
}

/** An ash: tall, upright and dense. */
export function ash(b, x, y, z, s, rand) {
  const at = (u, v, w) => [x + u * s, y + v * s, z + w * s];
  bough(b, at(0, -0.02, 0), at(0.01, 0.5, 0), 0.04 * s, 0.026 * s, 6);
  for (const e of [-1, 1]) bough(b, at(0.01, 0.36, 0), at(e * 0.16, 0.62, 0.05), 0.02 * s, 0.01 * s, 4);
  crown(b, x, y, z, s, [[0, 1.02, 0, 0.17, 1.15], [-0.15, 0.8, 0.04, 0.17, 1], [0.16, 0.82, 0, 0.18, 1], [0.03, 0.7, 0.14, 0.15, 1], [0.03, 0.88, 0.1, 0.15, 1]], ASH, rand, 46, 0.019);
}
