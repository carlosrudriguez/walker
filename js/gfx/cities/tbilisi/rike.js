/**
 * Rike Park: the lawn round the two horns of the concert hall, with its paths,
 * benches, fountain jets and flower beds. On y = 0, facing +z. The horns are in
 * ./tubes.js. Uses kit.js and the beds of ../shared/plants.js.
 */
import { G, PROPS } from '../../kit.js';
import { flowers } from '../shared/plants.js';
import { place } from './night.js';
import { tubes } from './tubes.js';

export function rike(b, night, rand) {
  // paths across the lawn
  for (const [x, z, w, d, turn] of [[-1.0, 0.55, 2.4, 0.26, 0.16], [1.6, 1.0, 3.6, 0.2, -0.02]]) b.add(G.box(w, 0.02, d), '#d8c8c8', { at: [x, 0.012, z], rot: [0, turn, 0] });
  place(b, night, { at: [-0.17, 0, 0.12], scale: 0.89 }, (p, n) => tubes(p, n, rand));
  for (const [x, z, turn] of [[-1.05, 0.98, 0.1], [0.72, 1.08, -0.05]]) b.sub({ at: [x, 0, z], scale: 0.68, rot: [0, turn, 0] }, (p) => PROPS.bench(p, 0, 0, { color: '#8a6048' }));
  // dancing jets in a round basin
  const fx = -1.75;
  b.add(G.cyl(0.36, 0.38, 0.06, 22, { base: true }), '#d4c8d4', { at: [fx, 0, 0.25] });
  b.add(G.cyl(0.32, 0.32, 0.066, 22, { base: true }), '#3c78e0', { at: [fx, 0, 0.25], mat: 'glow' });
  for (let i = 0; i < 9; i++) {
    const a = i * 0.785,
      r = i < 8 ? 0.2 : 0,
      h = i < 8 ? 0.3 : 0.62;
    b.add(G.cone(0.02, h, 5, { base: true }), '#8cc4ff', { at: [fx + r * Math.cos(a), 0.06, 0.25 + r * Math.sin(a)], to: '#f4fbff', mat: 'glow' });
  }
  night.halo(fx, 0.35, 0.4, 1.0, '#5c94ff', 0.45);
  night.lamp(fx, 0.5, 0.5, 1.2, 1.1, '#7cacff');
  for (const [x, z, w] of [[-0.62, 1.0, 0.5], [2.75, 1.0, 0.9]]) flowers(b, x, 0, z, w, 0.2, rand, ['#f04a5c', '#ffd060', '#fff0e0', '#e070b0']);
}
