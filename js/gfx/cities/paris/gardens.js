/**
 * The open spaces between the landmarks: the Champ de Mars with its lawns,
 * clipped alleys and flower beds, the avenues between the blocks with their
 * cars and crossings, and the promenade along the far pavement with its trees,
 * lamps, kiosks and people. Uses kit.js, ./street.js and ../shared/.
 */
import { G } from '../../kit.js';
import { clad } from '../shared/skins.js';
import { flowers, FRESH, MID } from '../shared/plants.js';
import { citizen } from '../shared/people.js';
import { box } from '../shared/streets.js';
import { hedgeTree } from './arc.js';
import { stroller } from './figures.js';
import { bar } from './forms.js';
import { thin } from './materials.js';
import { bench, car, kiosk, lamp, metro, morris, plane, wallace } from './street.js';

const PAINTS = ['#c2483e', '#f1ece0', '#2f3f55', '#e8c057', '#23272e', '#9aa5b0', '#2f6a5a'],
  COATS = ['#b83c34', '#2f5a94', '#d8a44c', '#3c4456', '#6a8a6c', '#94506c', '#ece0cc', '#8c6444'];

export function champDeMars(b, x, rand) {
  box(b, '#d8ccb4', x, 0.008, -7.6, 3.2, 0.016, 10.2, '#f0e6d0');
  for (const s of [-1, 1]) box(b, '#5c8a3c', x + s * 2.3, 0.01, -9.4, 1.4, 0.02, 7.4, '#8cb455');
  for (const [z0, z1] of [[-6.3, -4.4], [-8.7, -6.6], [-11.6, -9.0]]) {
    box(b, '#f0e8d4', x, 0.018, (z0 + z1) / 2, 1.56, 0.03, z1 - z0 + 0.1);
    box(b, '#6a9a44', x, 0.034, (z0 + z1) / 2, 1.42, 0.03, z1 - z0, '#9cc25c');
    for (let i = 0; i < 5; i++) stroller(b, x + (rand() - 0.5) * 1.2, 0.05, z0 + rand() * (z1 - z0), rand);
  }
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) hedgeTree(b, x + s * 1.1, 0.01, -4.5 - i * 0.95, 0.84, rand);
  for (let i = 0; i < 6; i++) hedgeTree(b, x - 2.4 + i * 0.96, 0, -12.8 - rand() * 0.6, 1.5 + rand() * 0.4, rand, MID);
  for (const [u, z] of [[-1.9, -9.6], [2.0, -9.0], [2.3, -11.2], [-2.1, -11.6]]) hedgeTree(b, x + u, 0, z, 1.45 + rand() * 0.3, rand, FRESH);
  clad(b, 'leaf', G.box(62, 0.012, 7), '#6c9444', { at: [x, 0.006, -16.6], to: '#8cb058' });
  // gravel under the tower, the two oval beds and the visitors
  box(b, '#e4d8c0', x, 0.008, -2.6, 2.95, 0.016, 3.0, '#f6eedc');
  for (const s of [-1, 1]) {
    b.add(G.cyl(0.32, 0.34, 0.06, 18, { base: true }), '#4f8440', { at: [x + s * 0.72, 0, -0.78], scale: [1.35, 1, 0.55], to: '#8cb860' });
    flowers(b, x + s * 0.72, 0.05, -0.78, 0.66, 0.2, rand, ['#d9433f', '#f3d9e0', '#f0b540', '#e87a9c']);
  }
  for (let i = 0; i < 17; i++) stroller(b, x + (rand() - 0.5) * 1.5, 0.015, -1.4 - rand() * 2.4, rand);
}

/** A street running back between two blocks, with a zebra crossing at its mouth. */
export function street(b, x0, x1, rand, seed = 0) {
  const x = (x0 + x1) / 2,
    w = x1 - x0,
    far = -5.3;
  thin(b, G.box(w - 0.3, 0.008, -far - 1.1), '#5e5d66', { at: [x, 0.008, (far - 1.1) / 2] });
  for (const s of [-1, 1]) box(b, '#d8ccb8', x + s * (w / 2 - 0.09), 0.02, (far - 1.1) / 2, 0.18, 0.04, -far - 1.1, '#f0e6d4');
  for (let i = 0; i < 6; i++) thin(b, G.box(0.028, 0.004, 0.3), '#f1ecde', { at: [x, 0.014, -2.1 - i * 0.55] });
  const n = Math.round((w - 0.34) / 0.13);
  for (let i = 0; i < n; i++) thin(b, G.box(0.07, 0.004, 0.34), '#f6f1e4', { at: [x + ((i + 0.5) / n - 0.5) * (w - 0.34), 0.014, -1.4] });
  for (let i = 0; i < 4; i++) car(b, x + (i % 2 ? 1 : -1) * w * 0.17, 0.012, -1.95 - i * 0.72, i % 2 ? Math.PI / 2 : -Math.PI / 2, PAINTS[(i + seed) % 7]);
  stroller(b, x - 0.2, 0.016, -1.38, rand);
  stroller(b, x + 0.12, 0.016, -1.46, rand);
}

/** Garden behind the Louvre: a belt of trees against the haze. */
export function tuileries(b, rand) {
  for (let i = 0; i < 9; i++) hedgeTree(b, -4.6 + i * 1.0, 0, -7.6 - (i % 3) * 0.6, 1.75 + rand() * 0.35, rand, i % 2 ? MID : FRESH);
}

// x of the things along the promenade
const TREES = [[-17.9, 0.9], [-15.2, 0.98], [-12.7, 0.9], [-10.2, 0.95], [-5.75, 0.92], [16.55, 0.92], [18.35, 0.88], [23.2, 0.95], [25.6, 0.9], [28.0, 0.97], [30.6, 0.9]],
  LAMPS = [-14.0, -9.0, -6.95, -3.7, 3.05, 7.95, 13.1, 15.75, 17.75, 20.1, 24.4, 29.3],
  BENCHES = [[-16.5, 0], [-11.4, 0], [-4.75, 0], [4.55, 0], [17.15, 0], [27.1, 0]],
  WALKERS = [-18.5, -17.1, -15.9, -14.6, -13.3, -12.0, -10.8, -9.5, -8.6, -7.6, -6.4, -5.2, -4.2, -2.2, -1.95, 1.2, 1.45, 2.3, 4.0, 5.1, 6.35, 7.6, 14.0, 14.25, 15.1, 16.0, 18.3, 19.6, 20.6, 21.4, 22.4, 24.0, 25.0, 26.4, 28.7, 30.0];

// A painter at an easel, at work on the view of the cathedral.
function painter(b, x, z, rand) {
  citizen(b, x, z, rand, ['#4c6c94'], 2.5);
  const [u, v] = [x + 0.24, z - 0.16];
  for (const [e, f] of [[-0.09, 0.04], [0.09, 0.04], [0, -0.13]]) thin(b, bar([u + e, 0.01, v + f], [u + e * 0.15, 0.5, v], 0.008, 4), '#8c5c34', { to: '#c89058' });
  b.sub({ at: [u, 0.33, v + 0.03], rot: [-0.14, 0.35, 0] }, (p) => {
    p.add(G.box(0.27, 0.21, 0.014), '#fff8ea');
    for (const [y, h, tone, to] of [[0.045, 0.1, '#f4c08c', '#8cb0dc'], [-0.03, 0.05, '#7c9c5c', '#c8b890'], [-0.075, 0.04, '#3c6c80', '#6c9cac']]) thin(p, G.plane(0.24, h), tone, { at: [0, y, 0.009], to });
    for (const [k, h] of [[-0.03, 0.09], [0.02, 0.09], [0.06, 0.05]]) thin(p, G.plane(0.034, h), '#e8dcc4', { at: [k, -0.005 + h / 4, 0.011] });
  });
}

export function promenade(b, rand) {
  clad(b, 'parisStone', G.box(62, 0.012, 1.0), '#d2c6b0', { at: [6.5, 0.004, -0.5], to: '#e8dec8' });
  for (const [x, w] of [[-7, 28.8], [22.2, 18.4], [7.55, -0.3]]) if (w > 0) box(b, '#e8dcc6', x, 0.014, -1.02, w, 0.028, 0.06, '#fff6e4');
  for (const [x, s] of TREES) plane(b, x, -0.7, s, rand);
  LAMPS.forEach((x, i) => lamp(b, x, -0.62, { h: 1.0, twin: i % 3 === 1 }));
  for (const [x, turn] of BENCHES) bench(b, x, -0.55, turn);
  metro(b, 3.75, -0.75);
  morris(b, 2.45, -0.72, 0.98);
  morris(b, -8.75, -0.78, 0.95, 0.5);
  morris(b, 21.0, -0.8, 0.95, -0.6);
  kiosk(b, 19.55, -0.62, -0.12, rand);
  kiosk(b, -13.35, -0.72, 0.15, rand);
  wallace(b, 13.2, -0.62);
  painter(b, 8.55, -0.5, rand);
  WALKERS.forEach((x, i) => (i % 5 % 2 && x > -9 && x < 21 && (x < 13 || x > 16) ? citizen(b, x, -0.36 - rand() * 0.5, rand, COATS, (rand() - 0.5) * 2.6) : stroller(b, x, 0.012, -0.9 - rand() * 0.25, rand)));
}
