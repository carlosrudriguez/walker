/**
 * Trees after dark: planes and limes along the avenue and in Rike Park, dark
 * cypresses climbing to the fortress and round the cathedral, the wood along the
 * Sololaki ridge and on the hills of the far bank, and shrubs at the foot of the
 * rocks. Uses the trees of ../shared/ and the lie of the land in ./ridge.js.
 */
import { mulberry } from '../../kit.js';
import { bough, clump, cypress, shrub } from '../shared/plants.js';
import { roundTree } from '../shared/trees.js';
import { ground, river } from './ridge.js';

const LIT = [['#2f6a42', '#8cb45c'], ['#36703e', '#98bc60'], ['#2b6244', '#7ea85a']],
  DUSK = [['#2c5c4c', '#6c9c64'], ['#30604a', '#78a868'], ['#28544c', '#5c8c60']],
  WOOD = [['#28465a', '#4c7a6c'], ['#2c4c58', '#56866c'], ['#244054', '#446e68']];

// [x, z, height, crown]
const TREES = [
  [-6.05, -1.45, 1.05, LIT], [-1.7, -1.5, 1.0, LIT], [2.0, -1.75, 0.92, LIT], [4.62, -2.2, 0.8, LIT], [6.58, -2.0, 0.78, LIT],
  [-17.8, -1.35, 1.0, LIT], [-13.0, -1.35, 1.05, LIT], [-9.9, -1.35, 0.95, LIT], [22.6, -1.35, 1.0, LIT], [25.1, -1.35, 1.05, LIT], [29.9, -1.35, 1.0, LIT],
  [15.95, -1.5, 1.05, LIT], [19.0, -3.6, 1.35, DUSK], [20.4, -3.4, 1.4, DUSK], [21.3, -4.3, 1.2, DUSK],
  [2.75, -3.75, 0.95, DUSK], [7.6, -4.2, 0.9, DUSK], [-8.0, -4.05, 0.8, DUSK],
];
const CYPRESSES = [
  [-1.35, -7.9, 0.95], [-1.75, -7.5, 0.8], [0.45, -7.8, 0.9], [3.0, -6.75, 0.6], [3.3, -6.6, 0.55], [4.55, -6.6, 0.72], [5.6, -6.45, 0.62], [7.45, -6.4, 0.72], [8.85, -6.55, 0.62],
  [17.35, -6.6, 1.0], [17.0, -7.2, 1.15], [21.6, -6.5, 1.0], [21.95, -7.4, 1.15], [18.0, -5.7, 0.75], [18.75, -5.6, 0.8], [20.45, -5.6, 0.8], [21.1, -5.9, 0.9], [23.4, -7.3, 1.1],
  [-4.2, -7.7, 0.85], [-7.4, -7.6, 0.95], [-7.8, -7.9, 0.85], [-11.0, -7.7, 0.95], [-15.4, -7.8, 1.0], [-15.9, -7.5, 0.8], [26.8, -7.6, 1.1], [31.5, -7.6, 1.1],
];

// A tree of the wood: two crowns on a trunk.
function farTree(b, x, y, z, s, rand, crown) {
  bough(b, [x, y - 0.03, z], [x, y + 0.5 * s, z], 0.04 * s, 0.026 * s, 4);
  const side = rand() < 0.5 ? 1 : -1;
  clump(b, x - side * 0.05 * s, y + 0.62 * s, z, 0.27 * s, crown, rand, 1.2);
  clump(b, x + side * 0.14 * s, y + 0.44 * s, z + 0.06 * s, 0.21 * s, crown, rand);
}

export function planting(b) {
  const rand = mulberry(515);
  for (const [x, z, s, crown] of TREES) roundTree(b, x, ground(x, z), z, s, rand, { crown, bed: z > -2 });
  for (const [x, z, s] of CYPRESSES) cypress(b, x, ground(x, z) - 0.04, z, s);
  // the wood along the ridge, left clear round the statue and the station
  for (let x = -22.5; x < 3; x += 0.6 + rand() * 0.4) {
    if (Math.abs(x + 0.4) < 0.9 || Math.abs(x - 1.5) < 0.95) continue;
    const z = -8.7 - rand() * 1.3;
    farTree(b, x, ground(x, z) - 0.05, z, 0.62 + rand() * 0.4, rand, WOOD);
  }
  // trees on the rocky slope below it
  for (let x = -22; x < 3; x += 0.9 + rand() * 0.8) {
    const z = -6.95 - rand() * 0.6;
    shrub(b, x, ground(x, z) - 0.03, z, 0.13 + rand() * 0.12, rand, rand() < 0.5 ? DUSK : WOOD);
  }
  // hills of the far bank
  for (let i = 0; i < 56; i++) {
    const z = -8.6 - rand() * 5.6,
      x = river(z).x + river(z).half + 1.2 + Math.pow(rand(), 0.8) * 18;
    if (Math.abs(x - 19.6) < 2.1 && z > -10.2) continue;
    farTree(b, x, ground(x, z) - 0.05, z, 0.6 + rand() * 0.42, rand, WOOD);
  }
  for (const [x, z, s] of [[14.9, -3.5, 0.17], [15.4, -3.35, 0.2], [17.3, -3.7, 0.2], [14.5, -4.9, 0.16], [9.7, -6.6, 0.18], [3.7, -6.7, 0.2], [6.0, -6.45, 0.15], [7.1, -6.45, 0.13], [10.3, -7.6, 0.2], [10.2, -8.6, 0.24], [9.95, -9.4, 0.26], [18.3, -5.0, 0.2], [20.0, -5.0, 0.22], [19.3, -5.2, 0.17]]) shrub(b, x, ground(x, z) - 0.02, z, s, rand, DUSK);
  // the left bank above the river
  for (const [x, z, s] of [[10.75, -8.4, 0.62], [10.9, -9.4, 0.7], [10.7, -10.6, 0.8], [11.2, -11.4, 0.8], [11.6, -12.8, 0.9], [10.0, -11.6, 0.9], [9.0, -11.4, 0.9]]) farTree(b, x, ground(x, z) - 0.05, z, s, rand, WOOD);
}
