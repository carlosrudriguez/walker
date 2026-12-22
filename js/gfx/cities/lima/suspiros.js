/**
 * The Puente de los Suspiros: a footbridge of dark wood over the Bajada, on knee
 * braces from the walls of the cleft, with latticed railings, turned posts and
 * four iron lamps. Placed by ./land.js; uses kit.js and ./forms.js.
 */
import { G } from '../../kit.js';
import { mix } from '../shared/shapes.js';
import { pool, rod, wash } from './forms.js';
import { lamp } from './street.js';
import { CLEFT, FRONT, TOP } from './land.js';

const WOOD = '#8a5230',
  DARK = '#4a2a1a',
  RAIL = '#a8663c',
  PALE = '#c88a54';
export const DECK = { y: TOP + 0.045, z: FRONT - 0.28, w: 0.5 };

export function suspiros(b) {
  const x0 = CLEFT[0] - 0.36,
    x1 = CLEFT[1] + 0.36,
    long = x1 - x0,
    mid = (x0 + x1) / 2,
    { y, z, w } = DECK;
  // deck boards on two beams, the ends of the joists showing
  for (let x = x0 + 0.03, i = 0; x < x1; x += 0.062, i++) b.add(G.box(0.056, 0.03, w), mix(WOOD, i % 3 ? PALE : DARK, 0.15 + (i % 4) * 0.06), { at: [x, y - 0.015, z] });
  for (const s of [-1, 1]) {
    const u = z + s * 0.17;
    b.add(G.box(long - 0.06, 0.085, 0.06), DARK, { at: [mid, y - 0.075, u], to: WOOD });
    for (const e of [-1, 1]) {
      const wall = e < 0 ? CLEFT[0] : CLEFT[1];
      rod(b, [wall + e * 0.02, 0.3, u], [wall - e * 0.44, y - 0.11, u], 0.027, DARK, { seg: 5 });
      b.add(G.box(0.1, 0.09, 0.09), '#d8c8ac', { at: [wall - e * 0.01, 0.29, u] });
    }
    b.add(G.box(CLEFT[1] - CLEFT[0] - 0.84, 0.05, 0.05), DARK, { at: [mid, y - 0.135, u] });
  }
  for (let x = x0 + 0.1; x < x1; x += 0.19) b.add(G.box(0.035, 0.04, w + 0.05), DARK, { at: [x, y - 0.045, z] });
  for (const s of [-1, 1]) {
    const v = z + s * (w / 2 - 0.02),
      n = 12;
    for (let i = 0; i <= n; i++) {
      const x = x0 + 0.03 + (i * (long - 0.06)) / n,
        next = x + (long - 0.06) / n;
      if (i % 3 === 0) {
        b.add(G.box(0.045, 0.29, 0.045, { base: true }), WOOD, { at: [x, y, v], to: RAIL });
        b.add(G.sphere(0.03, 6, 5), PALE, { at: [x, y + 0.31, v] });
      } else b.add(G.box(0.022, 0.23, 0.022, { base: true }), WOOD, { at: [x, y, v], to: RAIL });
      if (i === n) continue;
      rod(b, [x, y + 0.045, v], [next, y + 0.195, v], 0.007, PALE, { seg: 3 });
      rod(b, [x, y + 0.195, v], [next, y + 0.045, v], 0.007, PALE, { seg: 3 });
      b.add(G.ico(0.013, 0), RAIL, { at: [(x + next) / 2, y + 0.12, v + 0.006] });
    }
    for (const [h, t] of [[0.03, 0.02], [0.215, 0.018], [0.245, 0.026]]) b.add(G.box(long - 0.04, t, t * 1.6), h > 0.23 ? PALE : RAIL, { at: [mid, y + h, v] });
  }
  for (const x of [x0 + 0.03, x1 - 0.03]) for (const s of [-1, 1]) lamp(b, x, y + 0.2, z + s * (w / 2 - 0.02), { h: 0.42, arms: 0, slim: 0.7, pool: 0 });
  pool(b, mid, y + 0.004, z, 0.9, '#ffb552', 0.4, 0.3);
  wash(b, mid, y + 0.02, z + w / 2, 1.9, 0.75, '#ffb552', 0.24);
}
