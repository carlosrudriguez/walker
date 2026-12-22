/**
 * Where London's ordinary streets stand: the terraces on both sides of the
 * landmarks with their shops, pubs and side streets, the rows that climb behind
 * them, and the roofs in the haze that close the view. The houses themselves
 * are in ./terraces.js. Everything is added to a Bake.
 */
import { mulberry } from '../../kit.js';
import { farHouse, house, rearHouse } from './terraces.js';
import { pub, shopfront } from './shops.js';
import { sideStreet } from './street.js';
import { bus, cab } from './traffic.js';

const FRONT = -2.1;

// Houses side by side: [width, kind, floors, roof, shop].
function front(b, x, list, rand) {
  for (const [w, kind, floors, top, trade] of list) {
    house(b, x + w / 2, 0, FRONT, w, rand, { kind, floors, top, shop: trade || null });
    x += w;
  }
  return x;
}
const S = shopfront;

export function nearRows(b) {
  const rand = mulberry(303);
  // left: a pub on the corner of the square, a side street, a parade of shops
  front(b, -6.98, [[1.24, 'red', 3, 'gable', pub(1)]], rand);
  sideStreet(b, -7.55, 0.94, -0.42, -4.2);
  front(b, -11.92, [[0.94, 'stucco', 3, 'mansard', S('tea')], [0.92, 'red', 4, 'gable', S('books')], [0.96, 'stock', 3, 'gable', S('florist', false)], [0.94, 'red', 3, 'mansard', S('bakery')]], rand);
  front(b, -15.3, [[0.86, 'stucco', 4, 'mansard'], [0.84, 'stucco', 4, 'mansard'], [0.84, 'stucco', 4, 'mansard'], [0.84, 'stucco', 4, 'mansard']], rand);
  sideStreet(b, -15.86, 0.94, -0.42, -4.2);
  front(b, -20.7, [[1.0, 'stock', 3, 'gable'], [0.86, 'stock', 3, 'gable'], [0.86, 'stock', 3, 'gable'], [0.86, 'red', 3, 'mansard', S('fish')], [0.78, 'red', 3, 'mansard', S('tailor')]], rand);
  // right of the Tower
  front(b, 20.36, [[0.94, 'stock', 4, 'gable', S('bakery')], [0.9, 'red', 3, 'mansard', S('tailor')], [0.92, 'stucco', 3, 'mansard', S('fish')]], rand);
  sideStreet(b, 23.68, 0.94, -0.42, -4.2);
  front(b, 24.22, [[1.24, 'brown', 3, 'gable', pub(-1)], [0.92, 'stock', 3, 'gable', S('books')], [0.92, 'red', 4, 'mansard', S('florist')]], rand);
  front(b, 27.4, [[0.86, 'stucco', 4, 'mansard'], [0.86, 'stucco', 4, 'mansard'], [0.86, 'stucco', 4, 'mansard'], [0.86, 'stock', 3, 'gable'], [0.86, 'stock', 3, 'gable'], [0.86, 'stock', 3, 'gable'], [1.0, 'red', 3, 'mansard', S('tea')]], rand);
  // shops face each street from across its far end
  for (const [x, name] of [[-9.25, 'tea'], [-8.35, 'books'], [24.65, 'florist'], [25.55, 'tea'], [-18.1, 'bakery'], [-17.2, 'fish']]) S(name)(b, x, 0, -5.16, 0.9, rand);
  // buses and cabs come down the side streets
  bus(b, -7.74, 0.012, -1.62, { scale: 0.86 });
  cab(b, -7.34, 0.012, -1.0, { turn: Math.PI });
  bus(b, 23.46, 0.012, -2.3, { scale: 0.86 });
  cab(b, 23.9, 0.012, -1.3, { turn: 0 });
  cab(b, -16.08, 0.012, -1.4);
  bus(b, -15.66, 0.012, -2.6, { scale: 0.86 });
}

function rear(b, x, x1, y, z, seed, show, kinds = ['stock', 'red', 'stucco', 'brown']) {
  const rand = mulberry(seed);
  while (x < x1 - 0.3) {
    const run = 3 + Math.floor(rand() * 3),
      kind = kinds[Math.floor(rand() * kinds.length)],
      top = kind === 'stucco' || rand() < 0.4 ? 'mansard' : 'gable',
      step = (rand() - 0.5) * 0.4,
      w = 0.86 + rand() * 0.16;
    for (let i = 0; i < run && x < x1 - 0.3; i++) {
      rearHouse(b, x + w / 2, y + step, z, w, rand, { kind, top, show });
      x += w;
    }
  }
}

export function farRows(b) {
  rear(b, -23, -6.1, 2.75, -5.2, 7, 2.75);
  rear(b, 21.3, 36.5, 2.75, -5.2, 8, 2.75);
  // brick behind the Abbey, so that its pale pinnacles stand out
  rear(b, -10.6, 3.4, 2.85, -9.6, 31, 1.9, ['brown', 'stock', 'red']);
  // roofs beyond, paler with every street
  for (const [z, x0, x1, h, haze, seed] of [[-9.4, -26, -10.4, 3.0, 0.26, 21], [-9.8, 23.4, 39, 3.0, 0.26, 22], [-13.4, 2, 24.5, 2.0, 0.44, 23]]) {
    const rand = mulberry(seed);
    for (let x = x0; x < x1; ) {
      const run = 3 + Math.floor(rand() * 3),
        w = 0.9 + rand() * 0.3,
        tall = h + (rand() - 0.5) * 0.5;
      for (let i = 0; i < run && x < x1; i++, x += w) farHouse(b, x + w / 2, 0, z, w, tall, rand, haze, z > -10 && x > 0 && x < 25 ? 4 : z < -13 ? 3 : 1);
      x += rand() * 0.5;
    }
  }
}
