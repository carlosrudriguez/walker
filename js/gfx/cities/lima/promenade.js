/**
 * The promenade right behind the field, under Barranco's terrace: the paving, palms,
 * benches, lamps, the anticucho cart and the people out for an evening walk, here
 * and on the levels above. What lies left of it is in ./ravine.js.
 * Uses kit.js, the shared people and palms, ./forms.js and ./street.js.
 */
import { G, PROPS } from '../../kit.js';
import { citizen, person } from '../shared/people.js';
import { palm } from '../shared/palms.js';
import { lerp, plaster } from './forms.js';
import { CLEFT, END, FRONT, HEAD, STEPS, TOP } from './land.js';
import { DECK } from './suspiros.js';
import { CLOTHES, foodCart, lamp } from './street.js';
import { fine } from './skim.js';

const WALL = 2.35; // where the sea wall ends

function pavement(b) {
  const long = END - WALL;
  plaster(b, G.box(long, 0.01, FRONT * -1), '#dccaac', { at: [(WALL + END) / 2, 0.004, FRONT / 2], seed: 0 }); // its scored courses pass for flagstones
  for (const z of [-0.42, -1.02]) b.add(G.box(long, 0.006, 0.035), '#f6ead2', { at: [(WALL + END) / 2, 0.012, z] });
  for (let x = WALL + 0.3, i = 0; x < 44; x += 0.6, i++) {
    b.add(G.box(0.02, 0.006, 0.6), '#bca88a', { at: [x, 0.011, -0.72] });
    if (i % 2) b.add(G.plane(0.26, 0.26), i % 4 === 1 ? '#c8745c' : '#7c9ca4', { at: [x + 0.3, 0.015, -0.72], rot: [-Math.PI / 2, 0, Math.PI / 4] });
  }
}

export function promenade(b, rand) {
  fine(b, (p) => strollers(p, rand));
  pavement(b);
  for (const x of [3.05, 7.5, 15, 18, 21, 24.6, 28, 32, 36]) fine(b, (p) => lamp(p, x, 0, -0.8, { h: 1.02, pool: 1.05 }));
  for (const [x, s, lean] of [[8.65, 0.95, 0.05], [17, 1.02, 0.03], [20, 0.96, -0.03], [23, 1.04, 0.05], [26.4, 1, -0.05], [30, 1, 0.05], [34, 1, -0.05]]) palm(b, x, 0, -1.08, s, lean, rand, 1.22, { trunk: 0.72, lush: true });
  for (const [x, s] of [[6.75, 1], [16, 0.7], [19, 0.7], [22, 0.7], [25.5, 1]]) b.sub({ at: [x, 0, -1.1], scale: s }, (p) => PROPS.bench(p, 0, 0, { color: '#2f7a5c' }));
  // on whole numbers and near them: the cyclists ride between, wherever the bridge is
  foodCart(b, 13, -0.92);
}

function strollers(b, rand) {
  // people on the promenade and round the cart
  for (const [x, z, turn] of [[3.7, -0.62, 1.2], [4.65, -0.95, 2.8], [5.55, -0.75, 0.4], [6.45, -0.6, -1.3], [8.05, -0.7, 1.5], [9.1, -0.55, 0.2], [10.6, -0.6, -0.4], [12.78, -0.6, 0.9], [13.22, -0.58, -0.8], [15.2, -0.62, -1.5], [17.2, -0.5, 1.4], [18.8, -0.6, 0.4], [22.1, -0.55, 1.4]])
    citizen(b, x, z, rand, CLOTHES, turn);
  const small = (x, y, z) => b.sub({ at: [x, y, z], scale: 1.25 }, (p) => person(p, 0, 0, 0, rand, CLOTHES));
  for (const [x, z] of [[24.0, -0.7], [27.2, -0.6], [27.45, -0.64]]) b.sub({ at: [x, 0, z], scale: 1.9 }, (p) => person(p, 0, 0, 0, rand, CLOTHES));
  // in the Bajada, on its steps and on the bridge
  for (const [k, z] of [[0.3, -1.75], [0.62, -2.15], [0.42, -2.35]]) small(lerp(CLEFT[0] + 0.1, CLEFT[1] - 0.1, k), 0.012, z);
  for (const [k, i] of [[0.35, 3], [0.66, 6]]) small(lerp(...HEAD, k), ((i + 1) * TOP) / 10, STEPS[0] - (i + 0.5) * 0.12);
  for (const x of [4.35, 4.72, 5.0, 5.55]) small(x, DECK.y, DECK.z + (x > 4.8 ? 0.06 : -0.05));
  // on the terrace, in the square and the park
  for (const [x, z] of [[4.72, -4.1], [5.6, -4.25], [5.42, -4.05], [3.1, -1.58], [6.75, -1.6], [7.7, -1.62], [9.7, -2.0], [10.05, -2.7], [11.0, -2.05], [11.35, -2.75], [10.5, -3.7], [10.75, -3.75], [9.4, -3.6], [13.3, -1.6], [15.2, -1.6], [17.8, -1.58], [21.3, -1.6]]) small(x, TOP + 0.01, z);
}
