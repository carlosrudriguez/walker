/**
 * The heart of old Lima in the mist: the Plaza Mayor on its terrace before the
 * Cathedral, with the bronze fountain, palms and lamps, and the flat roofs of the
 * low houses that lie between it and Barranco. Stands on the ground of ./land.js;
 * uses kit.js, the shared plants and ./street.js.
 */
import { G } from '../../kit.js';
import { mix } from '../shared/shapes.js';
import { farTree, shrub, FRESH, MID } from '../shared/plants.js';
import { palm } from '../shared/palms.js';
import { person } from '../shared/people.js';
import { CREAM, DUSK, LIT, halo, lerp, pick, plaster, pool } from './forms.js';
import { fountain } from './park.js';
import { lamp } from './street.js';
import { ground } from './land.js';
import { fine } from './skim.js';

export const PLAZA = 2.36; // its level
const X = [5.3, 12.1],
  Z = [-9.25, -12.4];

export function plazaMayor(b, rand) {
  const [w, d] = [X[1] - X[0], Z[0] - Z[1]],
    cx = (X[0] + X[1]) / 2;
  plaster(b, G.box(w, 0.6, d), '#b09a84', { at: [cx, PLAZA - 0.3, (Z[0] + Z[1]) / 2], to: '#dcc9a8' });
  b.add(G.box(w + 0.06, 0.05, 0.1), CREAM, { at: [cx, PLAZA + 0.02, Z[0]] });
  for (const z of [-9.5, -9.95]) b.add(G.box(w - 0.3, 0.006, 0.03), '#fff4dc', { at: [cx, PLAZA + 0.004, z] });
  for (const [x, wide] of [[6.0, 0.8], [8.5, 0.9], [9.6, 0.8], [11.3, 0.9]]) {
    b.add(G.box(wide, 0.03, 0.34, { base: true }), '#5a8c3c', { at: [x, PLAZA, -9.55], to: '#86b04c' });
    for (let i = 0; i < 4; i++) shrub(b, x + (i / 3 - 0.5) * wide * 0.86, PLAZA + 0.03, -9.42, 0.045, rand, i % 2 ? MID : FRESH);
  }
  b.sub({ at: [7.2, PLAZA, -9.65], scale: 0.46 }, fountain);
  for (const [x, s] of [[5.62, 0.6], [6.35, 0.55], [8.85, 0.58], [11.75, 0.6]]) palm(b, x, PLAZA, -9.6, s, 0.03, rand, 1.2, { light: true, trunk: 0.7, lush: true });
  for (const x of [6.68, 7.72, 9.3, 10.7]) lamp(b, x, PLAZA, -9.42, { h: 0.42, arms: 0, slim: 0.6, pool: 0.5 });
  for (const [x, z] of [[6.5, -9.8], [6.95, -9.95], [7.5, -9.9], [8.2, -9.85], [9.9, -9.9], [10.3, -9.85]]) fine(b, (p) => person(p, x, PLAZA, z, rand));
}

const WALLS = ['#f0c070', '#f6e4c4', '#e8947c', '#90bcd0', '#f2d08c', '#d8a0a8', '#a8c49c', '#f4dcc0'];

// One low house: a door, windows with their lamps, a cornice and a used roof.
function low(b, x, y, z, w, h, rand) {
  const wall = pick(WALLS, rand),
    d = 0.8,
    n = Math.max(2, Math.round(w / 0.24));
  plaster(b, G.box(w, h, d, { base: true }), mix(wall, '#6c4c58', 0.25), { at: [x, y, z], to: wall });
  b.add(G.box(w + 0.05, 0.03, d + 0.05), CREAM, { at: [x, y + h, z] });
  b.add(G.box(w - 0.03, 0.09, 0.03, { base: true }), wall, { at: [x, y + h + 0.01, z + d / 2 - 0.02] });
  b.add(G.box(w - 0.1, 0.012, d - 0.12), pick(['#b49a86', '#c4ae98', '#a89a90'], rand), { at: [x, y + h + 0.02, z - 0.02] });
  for (let i = 0; i < n; i++) {
    const u = x + ((i + 0.5) / n - 0.5) * (w - 0.06),
      on = rand() < 0.5;
    b.add(G.plane(0.12, 0.23), CREAM, { at: [u, y + h - 0.2, z + d / 2 + 0.004] });
    b.add(G.plane(0.08, 0.19), on ? LIT[0] : DUSK[0], { at: [u, y + h - 0.2, z + d / 2 + 0.008], to: on ? LIT[1] : DUSK[1], mat: on ? 'glow' : 'matte' });
  }
  const k = rand(),
    u = x + (rand() - 0.5) * w * 0.4;
  if (k < 0.35) {
    // a roof light, a teatina
    b.add(G.extrude([[0, 0], [0.2, 0], [0, 0.2]], 0.16), CREAM, { at: [u, y + h + 0.02, z - 0.1] });
    b.add(G.plane(0.09, 0.09), '#5a6480', { at: [u + 0.07, y + h + 0.09, z - 0.018] });
  } else if (k < 0.65) {
    b.add(G.box(0.26, 0.22, 0.24, { base: true }), pick(WALLS, rand), { at: [u, y + h + 0.02, z - 0.1] });
    b.add(G.box(0.31, 0.024, 0.29), '#b8684a', { at: [u, y + h + 0.25, z - 0.1] });
    b.add(G.plane(0.08, 0.09), LIT[0], { at: [u, y + h + 0.13, z + 0.024], to: LIT[1], mat: 'glow' });
  } else b.add(G.cyl(0.06, 0.06, 0.13, 8, { base: true }), '#40587a', { at: [u, y + h + 0.02, z - 0.1], to: '#7690b0' });
}

/** Rows of roofs below the square, where the terrace drops towards Barranco. */
export function lowTown(b, rand) {
  for (const [x0, x1, z, h] of [[5.5, 12.4, -8.55, 0.42], [5.3, 12.5, -7.5, 0.56], [5.5, 12.4, -6.4, 0.68], [8.9, 12.6, -5.5, 0.85]])
    for (let x = x0; x < x1; ) {
      const w = 0.62 + rand() * 0.5;
      low(b, x + w / 2, ground(z), z - rand() * 0.12, w, h + rand() * 0.12, rand);
      x += w + (rand() < 0.25 ? 0.34 : 0.04);
    }
  for (const [x, z] of [[5.6, -7.0], [7.3, -8.0], [8.9, -7.0], [9.9, -8.0], [11.6, -8.0], [12.2, -5.9], [9.2, -5.9]]) farTree(b, x, ground(z), z, 0.55 + rand() * 0.2, rand, rand() < 0.5 ? MID : FRESH);
  for (let i = 0; i < 9; i++) {
    const z = lerp(-6.2, -8.3, rand());
    halo(b, lerp(5.6, 12, rand()), ground(z) + 0.4, z + 0.5, 0.5, '#ffb45c', 0.3);
  }
  pool(b, 8.7, PLAZA + 0.02, -9.7, 3.4, '#ffbe70', 0.22, 0.5);
}
