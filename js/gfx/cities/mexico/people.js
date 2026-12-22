/**
 * Passers-by for México City: figures about a quarter of a unit tall, in bright
 * clothes, some with a sombrero, a rebozo or a bag. They cost less than half of
 * the shared ones, because the squares here need so many. Added to a Bake with
 * their feet on y. Uses kit.js and the flat panes of ../shared/shapes.js.
 */
import { G } from '../../kit.js';
import { mix, pane } from '../shared/shapes.js';

export const COATS = ['#e0388a', '#f59a1c', '#1f9ac0', '#f6c81f', '#7a4ab0', '#3aa05c', '#d8362f', '#fff4e4', '#3d5f94', '#7fc4b8'];
const SKIN = ['#c98e62', '#a87450', '#d8a278'],
  HAIR = ['#2a211c', '#3c2a20', '#1f1b1e'],
  LEGS = ['#33405a', '#4a3c3a', '#2c2e38', '#6a5c4c'];

export function person(b, x, y, z, rand, coats = COATS) {
  const pick = (list) => list[Math.floor(rand() * list.length)],
    coat = pick(coats),
    light = mix(coat, '#ffffff', 0.25),
    s = 0.92 + rand() * 0.18,
    skirt = rand() < 0.3,
    legs = pick(LEGS);
  for (const e of [-1, 1]) b.add(G.box(0.022, 0.1 * s, 0.026, { base: true }), skirt ? '#a87450' : legs, { at: [x + e * 0.016, y, z + e * 0.012] });
  b.add(G.cyl(0.026, skirt ? 0.05 : 0.036, (skirt ? 0.14 : 0.11) * s, 6, { base: true, open: true }), coat, { at: [x, y + (skirt ? 0.06 : 0.09) * s, z], to: light });
  for (const e of [-1, 1]) b.add(pane(0.014, 0.085), light, { at: [x + e * 0.041, y + 0.148 * s, z + 0.008], rot: [0, 0, e * 0.2] });
  b.add(G.sphere(0.026, 6, 4), pick(SKIN), { at: [x, y + 0.224 * s, z] });
  const kind = rand();
  if (kind < 0.22) {
    b.add(G.cone(0.052, 0.012, 8, { base: true }), '#e8c880', { at: [x, y + 0.236 * s, z], to: '#fff0c0' });
    b.add(G.cone(0.02, 0.034, 5, { base: true }), '#e8c880', { at: [x, y + 0.24 * s, z], to: '#fff0c0' });
  } else b.add(G.sphere(0.028, 6, 3), pick(HAIR), { at: [x, y + 0.236 * s, z - 0.007] });
  if (kind > 0.8) b.add(pane(0.03, 0.034), pick(coats), { at: [x + 0.05, y + 0.1 * s, z + 0.02] });
}
