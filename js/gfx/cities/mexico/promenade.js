/**
 * The far pavement of the Paseo and its planting: paving, lamps, papel picado,
 * the taco stand, kiosks, benches and people, with jacarandas along the kerb and
 * ash trees round the landmarks. Positions only; the models come from
 * ./street.js and ./plants.js. Uses kit.js and the shared planting.
 */
import { G, PROPS } from '../../kit.js';
import { box } from '../shared/streets.js';
import { DEEP, FRESH, MID, shrub } from '../shared/plants.js';
import { LILAC, ash, bloom, roofTree } from './plants.js';
import { farol, kiosk, papel, shoeshine, taqueria } from './street.js';
import { COATS, person } from './people.js';
import { slabOn } from './parts.js';

const Z = -0.42; // the line of lamps
const LEFT = [-20.6, -18.4, -16.2, -14.0, -11.8, -9.6, -7.4],
  RIGHT = [19.55, 21.75, 23.95, 26.15, 28.35, 30.55, 32.75],
  CORNER = [6.95, 8.35];
const POSTS = [...LEFT, ...CORNER, ...RIGHT, -5.75, 1.35, 2.35, 10.6, 14.95];
export const LAMPS = POSTS.map((x) => [x, Z, 0.62]);

// [x, z, size]; the first ones stand at the kerb.
const JACARANDAS = [
  [-19.5, -1.15, 1.2], [-17.3, -1.05, 1.1], [-15.1, -1.2, 1.2], [-12.9, -1.1, 1.1], [-10.7, -1.2, 1.2], [-8.5, -1.05, 1.05], [-6.35, -1.3, 1.15],
  [19.0, -1.35, 1.0], [20.7, -1.15, 1.05], [22.85, -1.15, 1.15], [25.05, -1.1, 1.05], [27.25, -1.2, 1.15], [29.45, -1.1, 1.05], [31.65, -1.2, 1.15],
  [2.15, -2.2, 1.05], [7.3, -2.6, 1.0], [15.75, -1.35, 0.95], [6.95, -4.0, 1.0],
];
const ASHES = [[-6.5, -3.2, 1.35], [-6.9, -4.6, 1.45], [-6.2, -5.8, 1.3], [2.0, -4.0, 1.25], [1.55, -5.3, 1.3], [7.05, -5.6, 1.2], [2.55, -5.2, 1.1], [15.95, -5.6, 1.25], [19.4, -4.4, 1.35], [19.75, -5.6, 1.4], [15.5, -4.9, 1.1]];

export function planting(b, rand) {
  for (const [x, z, s] of JACARANDAS) bloom(b, x, 0, z, s, rand, z > -1.6);
  for (const [x, z, s] of ASHES) ash(b, x, 0, z, s, rand);
  // green pockets among the roofs behind
  for (let i = 0; i < 36; i++) {
    const x = -24 + i * 1.74 + rand() * 0.8,
      z = [-8.4, -11.1, -13.9, -16.7][i % 4];
    if (x > -5.2 && x < 1 && z > -12) continue;
    if (i % 6 === 2) roofTree(b, x, 0.3, z, 1.15, rand, LILAC);
    else roofTree(b, x, 0.25, z, 1.2 + rand() * 0.35, rand, [MID, DEEP, FRESH][i % 3]);
  }
  // clipped hedges and beds at the foot of the towers
  for (let i = 0; i < 7; i++) shrub(b, 1.7 + i * 0.17, 0, -5.9, 0.13, rand, MID);
  garden(b, -6.3, -3.0, 0.62, 1.5, rand);
  garden(b, 19.42, -3.2, 0.4, 1.5, rand);
}

// A lawn with a stone edge, a clipped hedge round it and flowers inside.
function garden(b, x, z, w, d, rand) {
  slabOn(b, '#b8a898', x, 0, z, w, 0.05, d, '#e8dac6');
  box(b, '#5c8a3a', x, 0.052, z, w - 0.08, 0.02, d - 0.08, '#8fb84e');
  box(b, '#3f7238', x, 0.1, z + d / 2 - 0.09, w - 0.1, 0.09, 0.08, '#8cb850');
  for (const e of [-1, 1]) box(b, '#3f7238', x + e * (w / 2 - 0.09), 0.1, z, 0.08, 0.09, d - 0.18, '#8cb850');
  for (let i = 0; i < 26; i++) b.add(G.ico(0.026, 0), ['#e0388a', '#f6c81f', '#fff3e0', '#f07f2a'][i % 4], { at: [x + (rand() - 0.5) * (w - 0.32), 0.085, z + (rand() - 0.45) * (d - 0.35)] });
}

function paving(b, x0, x1) {
  const w = x1 - x0,
    x = (x0 + x1) / 2;
  box(b, '#d8c296', x, 0.004, -1.38, w, 0.02, 2.76);
  // rose and grey bands, as on the avenue's own pavements
  for (let u = x0 + 0.55; u < x1; u += 1.1) box(b, '#c49a80', u, 0.007, -1.38, 0.13, 0.02, 2.76);
  for (const z of [-0.2, -0.75, -1.3, -1.85, -2.4]) box(b, '#b4a078', x, 0.006, z, w, 0.02, 0.018);
}

export function promenade(b, rand) {
  paving(b, -23, -6.05);
  paving(b, 19.32, 37);
  paving(b, 6.72, 8.12);
  for (const x of POSTS) farol(b, x, Z);
  taqueria(b, 7.62, -1.2, rand);
  kiosk(b, 21.75, -1.35);
  kiosk(b, -11.75, -1.45);
  shoeshine(b, 23.9, -1.45, rand);
  shoeshine(b, -9.55, -1.4, rand);
  for (const x of [-18.4, -13.95, -7.45, 19.75, 26.2, 30.6]) PROPS.bench(b, x, -0.95, { color: '#8a5a3c' });
  for (let i = 0; i < 24; i++) person(b, i % 2 ? -20 + rand() * 13.4 : 19.6 + rand() * 13, 0.015, -0.7 - rand() * 1.5, rand, COATS);
  // beside the lake, by the palace and round the taco stand
  for (const [x, z] of [[-5.55, -1.0], [-5.35, -0.95], [1.05, -0.85], [1.7, -1.5], [1.85, -1.45], [2.5, -0.8], [3.6, -0.75], [3.75, -0.72], [4.6, -1.25], [4.95, -1.1], [5.5, -0.8], [6.55, -0.9], [8.05, -2.0], [7.0, -1.9], [4.72, -0.7], [-0.6, -0.62], [-3.1, -0.6]]) person(b, x, 0.015, z, rand, COATS);
  // paths of pale gravel in front of the palace
  b.add(G.box(1.55, 0.016, 1.3), '#ecd8b0', { at: [4.75, 0.004, -1.15] });
}

/** Paper strings from lamp to lamp, away from the lake and the square. */
export function strings(rand) {
  const pairs = (list) => list.slice(1).map((x, i) => [list[i] + 0.02, x - 0.02]);
  return papel([...pairs(LEFT), ...pairs(CORNER), ...pairs(RIGHT)], 0.99, Z, rand);
}
