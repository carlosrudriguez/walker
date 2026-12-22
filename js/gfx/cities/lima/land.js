/**
 * The lie of the land behind Lima's far pavement: the sea, the edge of the Costa
 * Verde cliffs in plan, the terrace Barranco stands on with the cleft of the
 * Bajada, and the ground that climbs from there to the level of the cliff tops.
 * The other models ask here how high they stand. Uses three.js through kit.js.
 */
import { THREE } from '../../kit.js';
import { lerp, smooth } from './forms.js';

// ---------- Barranco ----------
export const TOP = 0.95, // the terrace above the promenade
  FRONT = -1.35, // its wall
  START = 2.55, // where it begins, beside the cliffs
  END = 60,
  CLEFT = [4.3, 5.95], // the Bajada at the wall
  HEAD = [4.5, 5.75], // and at the foot of its steps
  STEPS = [-2.55, -3.75]; // foot and top of the steps

// The ground behind the terrace rises to meet the cliff tops.
export const ground = (z) => lerp(TOP, 2.0, smooth((-4.6 - z) / 3.6)) + Math.max(0, -8.2 - z) * 0.05;

// ---------- the Costa Verde ----------
const CLIFF = 2.05;
export const sea = (z) => 0.02 + Math.max(0, -5.6 - z) * 0.09;
export const cliffTop = (z) => CLIFF + Math.max(0, -5.6 - z) * 0.1;

const PLAN = [
  [2.5, -7.4], [2.46, -5.6], [2.36, -4.1], [2.05, -3.0], [1.3, -2.62], [0.3, -2.86], [-1.2, -3.5], [-2.8, -4.05], [-4.6, -4.95], [-6.2, -6.1], [-8, -7.3], [-10.2, -8.5], [-12.4, -10.4],
  [-15, -12.4], [-18.5, -14.4], [-23, -16.2], [-30, -17.5], [-42, -18.6],
];
const COUNT = 190;
export const edge = (() => {
  const line = new THREE.CatmullRomCurve3(PLAN.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'),
    points = line.getSpacedPoints(COUNT * 2);
  // closer together near the viewer
  const list = [];
  for (let i = 0; i <= COUNT; i++) {
    const k = i / COUNT,
      j = Math.min(COUNT * 2 - 1, Math.round(COUNT * 2 * (0.62 * k + 0.38 * k * k)));
    const p = points[j],
      a = points[Math.max(0, j - 2)],
      c = points[Math.min(COUNT * 2, j + 2)],
      l = Math.hypot(c.x - a.x, c.z - a.z);
    // `out` points to the sea
    list.push({ x: p.x, z: p.z, out: [(c.z - a.z) / l, -(c.x - a.x) / l] });
  }
  return list;
})();
export const off = (p, d) => [p.x + p.out[0] * d, p.z + p.out[1] * d];

// Depth of the cliff edge at x, for what stands along it.
export function edgeZ(x) {
  let best = edge[60];
  for (const p of edge) if (p.z < -2.5 && Math.abs(p.x - x) < Math.abs(best.x - x)) best = p;
  return best.z;
}
