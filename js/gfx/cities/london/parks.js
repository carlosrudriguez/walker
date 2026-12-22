/**
 * London's green: mown lawns in stripes with a stone edge, Parliament Square
 * with its statues, the slope of St James's Park with its lake, willows and
 * pelicans below Buckingham Palace, and the plane trees of the streets.
 * Uses kit.js, ./forms.js, ./statues.js and ../shared/.
 */
import { THREE, G } from '../../kit.js';
import { flowers, shrub, tree, farTree } from '../shared/plants.js';
import { C, disc, pane, slab } from './forms.js';
import { figure, plinth, rider } from './statues.js';

// Rain-washed greens, a little bluer than in the sunny cities.
const PLANE = [['#4c7a34', '#a4c260'], ['#56863a', '#aecb6a'], ['#467234', '#98b85a']],
  FAR = [['#5c8050', '#a0b97c'], ['#668a56', '#a9c186'], ['#567a4e', '#96b078']];

export function lawn(b, x0, x1, z0, z1) {
  const n = Math.max(1, Math.round((x1 - x0) / 0.28)),
    w = (x1 - x0) / n;
  slab(b, '#b4b6b0', (x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0 + 0.08, 0.03, z1 - z0 + 0.08, '#d4d6d0');
  for (let i = 0; i < n; i++) slab(b, i % 2 ? '#5f9446' : '#6da350', x0 + (i + 0.5) * w, 0.02, (z0 + z1) / 2, w, 0.022, z1 - z0, i % 2 ? '#6fa652' : '#80b65e');
}

export function planeTree(b, x, y, z, s, rand) {
  tree(b, x, y, z, s, rand, { crown: PLANE });
}

/** Parliament Square: lawn, flower beds and three statesmen. */
export function parliamentSquare(b, x0, x1, z0, z1, rand) {
  lawn(b, x0, x1, z0, z1);
  const m = (z0 + z1) / 2,
    w = x1 - x0;
  for (const k of [0.06, 0.36, 0.67]) {
    const x = x0 + w * k,
      y = plinth(b, x, 0.03, m - 0.05, 0.19, 0.17, 0.3);
    figure(b, x, y, m - 0.05, 0.44, undefined, { stick: k < 0.1, arm: k > 0.5 ? 0.9 : 0, turn: (0.5 - k) * -0.5 });
  }
  for (const k of [0.21, 0.515, 0.85]) flowers(b, x0 + w * k, 0.035, z1 - 0.12, w * 0.2, 0.12, rand);
}

/** The lawn before the Palace of Westminster with Richard the Lionheart. */
export function oldPalaceYard(b, x0, x1, z0, z1, rand) {
  lawn(b, x0, x1, z0, z1);
  const x = x0 + (x1 - x0) * 0.42,
    m = (z0 + z1) / 2,
    y = plinth(b, x, 0.03, m, 0.46, 0.22, 0.3);
  rider(b, x, y, m, 0.5, undefined, { turn: 0.2, arm: 1 });
  for (const k of [0.16, 0.66, 0.88]) flowers(b, x0 + (x1 - x0) * k, 0.035, z1 - 0.1, (x1 - x0) * 0.16, 0.1, rand, ['#d8323c', '#f4efe4', '#2f55a4']);
  // black railings with gilded tips along the street
  const n = Math.round((x1 - x0) / 0.06);
  for (let i = 0; i <= n; i++) {
    const u = x0 + (i / n) * (x1 - x0);
    pane(b, C.iron, u, 0.09, z1 + 0.09, 0.011, 0.18);
    b.add(G.cone(0.011, 0.03, 3, { base: true }), C.gold, { at: [u, 0.18, z1 + 0.09], mat: 'fine' });
  }
  for (const y0 of [0.035, 0.145]) pane(b, C.iron, (x0 + x1) / 2, y0, z1 + 0.092, x1 - x0, 0.013);
}

/** St James's Park: a green slope from [z0, 0] up to [z1, h], then level to z2. */
export function park(b, x0, x1, z0, z1, z2, h, rand) {
  const w = x1 - x0,
    m = (x0 + x1) / 2,
    run = z0 - z1,
    at = (k) => [z0 - run * k, h * k];
  const plate = (za, ya, zb, yb, lo, hi) => {
    const g = new THREE.PlaneGeometry(w, Math.hypot(za - zb, yb - ya), 12, 3);
    b.add(g, lo, { at: [m, (ya + yb) / 2, (za + zb) / 2], rot: [-Math.PI / 2 + Math.atan2(yb - ya, za - zb), 0, 0], to: hi });
  };
  plate(z0, 0, z1, h, '#4f7d40', '#86ad60');
  plate(z1, h, z2, h, '#7ea45c', '#8fb56a');
  // the lake lies across the slope as a bright strip, with an island and birds
  const [lz, ly] = at(0.66),
    tilt = -Math.PI / 2 + Math.atan2(h, run);
  b.add(disc(0.5, 26), '#c4cfc4', { at: [m, ly + 0.03, lz], rot: [tilt, 0, 0], scale: [3.3, 0.86, 1], mat: 'fine' });
  b.add(disc(0.5, 26), '#7f9ca6', { at: [m, ly + 0.034, lz], rot: [tilt, 0, 0], scale: [3.2, 0.78, 1], to: '#c0d2d8', mat: 'fine' });
  for (let i = 0; i < 9; i++) pane(b, '#e4eef0', m - 1.2 + i * 0.3, ly + 0.05 + (i % 3) * 0.03, lz + 0.12 - (i % 3) * 0.07, 0.16, 0.008);
  for (let i = 0; i < 4; i++) {
    const x = m - 0.9 + i * 0.55 + rand() * 0.2;
    b.add(G.sphere(0.034, 6, 5), '#eceae4', { at: [x, ly + 0.09, lz + 0.05], scale: [1.4, 0.8, 0.8] });
    b.add(G.tube([[x + 0.03, ly + 0.1, lz + 0.05], [x + 0.05, ly + 0.17, lz + 0.05], [x + 0.085, ly + 0.155, lz + 0.05]], 0.008, 4, 4), '#f6f4ee', { mat: 'fine' });
  }
  const far = [];
  for (let i = 0; i < 9; i++) far.push([x0 + ((i + 0.5) / 9) * w, 0.3 + rand() * 0.25, 0.7 + rand() * 0.2]);
  for (const [x, k, s] of far) {
    const [z, y] = at(k);
    farTree(b, x, y, z, s, rand, FAR);
  }
  for (const k of [0.04, 0.1, 0.9, 0.96]) for (const d of [0.15, 0.8]) farTree(b, x0 + w * k, h, z1 - d, 0.95 + rand() * 0.2, rand, FAR);
  for (let i = 0; i < 10; i++) shrub(b, x0 + rand() * w, h * 0.9, at(0.9)[0], 0.07 + rand() * 0.05, rand, FAR);
  flowers(b, m - 0.1, h + 0.01, z1 - 0.12, 2.0, 0.14, rand, ['#c8323c', '#f0c04c', '#c8323c']);
}
