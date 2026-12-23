/**
 * The high ground of the Rio skyline: Corcovado with Christ the Redeemer, the
 * Santa Teresa hillside and its stacked houses, the wooded shoulder behind the
 * cathedral, Sugarloaf, Morro da Urca and the cable car between them.
 * Built from hill() and leaves() of ../shared/, palms and cottages. The bare
 * granite painted here joins the table of ../shared/skins.js.
 */
import { THREE, Bake, G, mulberry } from '../../kit.js';
import { hill, curve, granite, turf, mix } from '../shared/shapes.js';
import * as planting from '../shared/palms.js';
import { SKINS, clad } from '../shared/skins.js';
import { blotches, grey } from '../shared/surfaces.js';
import { cottage } from './buildings.js';
import { redeemer, stairway } from './redeemer.js';

const FAR = { light: true, trunk: 0.7, lush: true }; // palms on the slopes
const PALE = '#fffaf0';

// Every clump on these slopes wears leaves.
const { palm } = planting;
const leaves = (b, x, y, z, r, rand, tone) => planting.leaves(b, x, y, z, r, rand, tone, true);
const woods = (b, surface, o, rand) => planting.woods(b, surface, { ...o, leafy: true }, rand);

// Weathered granite: long dark streaks where the rain runs, pale scars, sheets
// that split along the slope, and lichen. It repeats across the edges, but for a few streaks.
function weathered(c, w, h) {
  const rand = mulberry(66);
  c.fillStyle = grey(0.86);
  c.fillRect(0, 0, w, h);
  blotches(c, w, h, rand, 60, 'rgba(255,248,236,0.4)', 30, 130);
  blotches(c, w, h, rand, 50, 'rgba(92,70,62,0.24)', 20, 110);
  for (let i = 0; i < 420; i++) {
    const x = rand() * w,
      y = rand() * h,
      l = h * (0.1 + rand() * 0.42),
      t = 1.5 + rand() * rand() * 15;
    for (const v of [y - h, y]) {
      const g = c.createLinearGradient(0, v, 0, v + l),
        tone = i % 3 ? '66,48,44' : '255,240,220';
      g.addColorStop(0, `rgba(${tone},0)`);
      g.addColorStop(0.25, `rgba(${tone},${0.12 + rand() * 0.24})`);
      g.addColorStop(1, `rgba(${tone},0)`);
      c.fillStyle = g;
      c.fillRect(x, v, t, l);
    }
  }
  // curved joints, each with a lit lip
  for (let i = 0; i < 46; i++) {
    const x = rand() * w,
      y = 20 + rand() * (h - 60),
      l = 40 + rand() * 170,
      dip = (rand() - 0.3) * 34;
    for (const u of [x - w, x])
      for (const [lift, tone] of [[2.4, 'rgba(255,246,230,0.5)'], [0, 'rgba(56,40,38,0.62)']]) {
        c.strokeStyle = tone;
        c.lineWidth = 1.8;
        c.beginPath();
        c.moveTo(u, y + lift);
        c.quadraticCurveTo(u + l * 0.5, y + dip + lift, u + l, y + dip * 0.3 + lift);
        c.stroke();
      }
  }
  blotches(c, w, h, rand, 40, 'rgba(120,136,82,0.34)', 8, 34);
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = i % 2 ? 'rgba(60,46,44,0.22)' : 'rgba(255,250,240,0.3)';
    c.fillRect(rand() * w, rand() * h, 1 + rand() * 2.4, 1 + rand() * 2);
  }
}
Object.assign(SKINS, { rioRock: [weathered, 1024, 2.6, 1.34, true] });

// Lay the granite over a hill as seen from the street, so that streaks run on
// from facet to facet.
function rocky(b, g) {
  const p = g.attributes.position,
    uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) uv.set([p.getX(i) / 2.6, (p.getY(i) - p.getZ(i) * 0.5) / 2.6], i * 2);
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  clad(b, 'rioRock', g, null, { painted: true, wrap: [1, 1] });
}

function box(b, c, x, y, z, w, h, d, to) {
  b.add(G.box(w, h, d), c, { at: [x, y, z], to });
}

const PATHS = [[-0.75, -0.5], [0.72, 0.42]]; // stair angles, top to bottom
export function corcovado(b) {
  const rand = mulberry(41);
  const x = -5.7,
    z = -6.6,
    h = 3.62;
  const rock = granite('#6f4e3c', '#b98a63'),
    grass = turf('#2c5f26', '#6d9f38');
  const surface = hill(b, {
    x, z, h, rx: 4.7, rz: 3.0, seed: 3, rough: 0.09, add: rocky,
    profile: curve([[0, 1], [0.3, 0.86], [0.55, 0.66], [0.78, 0.42], [0.93, 0.24], [1, 0.17]]),
    paint: (a, v, r) => (v > 0.42 && v < 0.9 && a > 0.7 && a < 1.2 ? rock(a, v, r) : grass(a, v, r)),
  });
  // keep trees off the bare rock and the two stairways
  const bare = (a, v) => {
    if (v > 0.5 && v < 0.82 && a > 0.75 && a < 1.15) return false;
    const k = (0.95 - v) / 0.39;
    return k > 1 || PATHS.every(([a0, a1]) => Math.abs(a - a0 - (a1 - a0) * k) > 0.17);
  };
  woods(b, surface, { n: 190, v0: 0.12, v1: 0.9, r: 0.29, keep: bare }, rand);
  woods(b, surface, { n: 30, v0: 0.88, v1: 0.97, r: 0.19, keep: bare }, rand);
  for (const [a, v, s] of [[-0.9, 0.62, 0.72], [-0.35, 0.5, 0.66], [0.15, 0.62, 0.6], [-1.15, 0.36, 0.76], [0.5, 0.36, 0.7], [-0.6, 0.3, 0.7]]) {
    const [u, y, w] = surface(a, v, 0.05);
    palm(b, u, y, w, s, 0.05, rand, 1.3, FAR);
  }
  // the monument, with a stairway down each flank
  for (const [a0, a1] of PATHS) stairway(b, [0, 1, 2, 3].map((k) => surface(a0 + ((a1 - a0) * k) / 3 + (k === 2 ? 0.05 : 0), 0.95 - k * 0.13, 0.12)));
  redeemer(b, x, h - 0.06, z + 0.25);
  // a few houses on the western foot
  for (const [a, v, c] of [[-1.05, 0.5, '#f0ede2'], [-1.2, 0.36, '#e9853f'], [-0.92, 0.35, '#f0c25a'], [-1.32, 0.24, '#d9583c'], [-0.75, 0.22, '#f3e7cf']])
    cottage(b, surface(a, v, 0.06), 0.72, 0.44, a * 0.3, c, rand);
}

// Two rows of houses in front of the track: [x, y, z, height, turn, colour].
// The tram and its cable vanish behind them.
const TRACKSIDE = [
  [2.15, 2.3, -2.95, 0.62, -0.4, 4], [1.5, 2.34, -2.92, 0.7, 0.45, 1], [0.85, 2.3, -2.96, 0.64, -0.45, 0], [0.2, 2.36, -2.92, 0.7, 0.4, 2], [-0.42, 2.3, -2.95, 0.66, -0.4, 3],
  [1.85, 1.68, -2.62, 0.5, 0.4, 3], [1.15, 1.72, -2.6, 0.56, -0.4, 7], [0.5, 1.66, -2.62, 0.52, 0.45, 5], [-0.15, 1.7, -2.6, 0.54, -0.4, 6],
];
const PAINT = ['#ee8f3e', '#f3ead9', '#5f9fd0', '#e2674b', '#f1c25c', '#f6f0e4', '#e97f38', '#8dbb9c', '#d9573f', '#f0b06a'];
export function santaTeresa(b) {
  const rand = mulberry(77);
  const surface = hill(b, {
    x: -0.3, z: -5.2, h: 3.75, rx: 4.3, rz: 2.5, seed: 8, rough: 0.05, lean: -0.35,
    profile: curve([[0, 1], [0.35, 0.86], [0.65, 0.62], [0.85, 0.4], [1, 0.2]]),
    paint: turf('#2b5a22', '#5f9434'),
  });
  // Terraces of houses, every other row set half a house along.
  for (let i = 0; i < 7; i++) {
    const v = 0.3 + i * 0.112,
      n = [11, 11, 10, 9, 7, 5, 3][i];
    for (let j = 0; j < n; j++) {
      const a = ((j + (i % 2) * 0.5 + 0.25) / n - 0.5) * 2.5 + (rand() - 0.5) * 0.1;
      const p = surface(a, v, -0.02);
      if (rand() < 0.2) {
        leaves(b, p[0], p[1] + 0.2, p[2], 0.33, rand, 'mid');
        leaves(b, p[0] + 0.25, p[1] + 0.12, p[2] + 0.1, 0.25, rand, 'lime');
        continue;
      }
      const size = [0.52 + rand() * 0.16, 0.42 + rand() * 0.24, a * 0.2 + ((i + j) % 2 ? 0.55 : -0.5) + (rand() - 0.5) * 0.2];
      if (p[0] > -0.7 && p[2] > -4.2) rand(); // leave room for the tram and its row
      else cottage(b, p, ...size, PAINT[(i * 3 + j) % PAINT.length], rand);
    }
  }
  for (const [x, y, z, h, turn, k] of TRACKSIDE) cottage(b, [x, y, z], 0.64, h, turn, PAINT[k], rand);
  for (const [x, y, r] of [[2.62, 2.1, 0.24], [2.45, 1.85, 0.26], [0.52, 2.3, 0.17], [1.83, 2.28, 0.17]]) leaves(b, x, y, -2.62, r, rand, 'mid');
  woods(b, surface, { n: 70, v0: 0.18, v1: 1, r: 0.21, a0: -1.6, a1: 1.6 }, rand);
  woods(b, surface, { n: 26, v0: 0.14, v1: 0.34, r: 0.36, a0: -0.3, a1: 1.5 }, rand);
  for (const [a, v, s] of [[0, 1, 0.72], [1.2, 0.72, 0.85], [1.35, 0.46, 0.75], [1.4, 0.3, 0.7], [-1.1, 0.8, 0.7], [0.6, 0.3, 0.62], [-0.5, 0.42, 0.6]]) {
    const [x, y, z] = surface(a, v, 0.03);
    palm(b, x, y, z, s, 0.05, rand, 1.35, FAR);
  }
}

// The green slope that falls from Sugarloaf to the cathedral.
export function shoulder(b) {
  const rand = mulberry(19);
  const surface = hill(b, {
    x: 13.9, z: -5.4, h: 3.5, rx: 3.9, rz: 2.3, seed: 12, rough: 0.09, lean: 0.7,
    profile: curve([[0, 1], [0.4, 0.78], [0.75, 0.45], [1, 0.14]]),
    paint: turf('#1f4f25', '#4f8a32'),
  });
  woods(b, surface, { n: 86, v0: 0.25, v1: 1, r: 0.37, tones: ['deep', 'mid', 'deep', 'mid', 'lime'] }, rand);
  // the garden between the cathedral and the first tower
  for (let i = 0; i < 34; i++) leaves(b, 11.3 + rand() * 2.6, 0.12 + rand() * 0.75, -2.5 - rand() * 1.3, 0.3, rand, ['deep', 'mid', 'lime'][i % 3]);
  for (const [x, z, s] of [[11.5, -2.9, 0.95], [12.2, -2.3, 0.8], [12.75, -3.1, 1.0], [13.4, -2.4, 0.78], [11.9, -3.6, 1.15], [13.2, -3.5, 1.1]]) palm(b, x, 0, z, s, 0.06, rand, 1.25, FAR);
}

// The cable runs from behind Sugarloaf's summit to behind the hill at the far
// end, so the cabins arrive and turn back where the player cannot see them.
const CABLE = [[16.86, 5.41, -8.5], [26, 2.83, -8.6]];
// The point `k` of the way along the sagging cable; `side` picks one of the two.
export function cablePoint(k, side) {
  const [x, y, z] = CABLE[0].map((v, i) => v + (CABLE[1][i] - v) * k);
  return [x, y - 0.45 * k * (1 - k), z + side * 0.2];
}

export function sugarloaf(b) {
  const rand = mulberry(63);
  const face = granite('#5d4a45', '#bd9474');
  const loaf = hill(b, {
    x: 16.2, z: -7.8, h: 5.3, rx: 2.75, rz: 2.2, seed: 5, rough: 0.05, lean: 0.55, rings: 14, sides: 30, add: rocky,
    profile: curve([[0, 1], [0.3, 0.94], [0.52, 0.85], [0.7, 0.72], [0.83, 0.56], [0.92, 0.4], [0.98, 0.24], [1, 0.14]]),
    paint: (a, v, r) => (v > 0.93 ? mix('#4b7d2c', '#86ab3f', r()) : face(a, v, r)),
  });
  woods(b, loaf, { n: 20, v0: 0.86, v1: 1, r: 0.18, a0: -1.7, a1: 0.7, tones: ['mid', 'lime', 'deep'] }, rand);
  woods(b, loaf, { n: 12, v0: 0.62, v1: 0.86, r: 0.13, a0: 0.55, a1: 0.95 }, rand);
  const x = 16.75,
    z = -7.4;
  box(b, '#d8cbb2', x - 0.1, 5.4, z - 0.1, 0.64, 0.34, 0.5, PALE);
  box(b, PALE, x - 0.1, 5.59, z - 0.1, 0.71, 0.05, 0.58);
  for (let i = -1; i <= 1; i++) box(b, '#3e5a6b', x - 0.1 + i * 0.2, 5.42, z + 0.16, 0.12, 0.16, 0.02);

  const urca = hill(b, {
    x: 19.0, z: -6.0, h: 4.0, rx: 3.7, rz: 2.1, seed: 21, rough: 0.06, rings: 11, sides: 30, lean: -0.3, add: rocky,
    profile: curve([[0, 1], [0.25, 0.94], [0.5, 0.82], [0.72, 0.64], [0.9, 0.38], [1, 0.16]]),
    paint: (a, v, r) => (v > 0.8 ? mix('#4b7d2c', '#93b445', r()) : face(a, v, r)),
  });
  woods(b, urca, { n: 66, v0: 0.77, v1: 1, r: 0.25, tones: ['mid', 'lime', 'mid', 'deep'] }, rand);
  woods(b, urca, { n: 26, v0: 0.2, v1: 0.75, r: 0.2, a0: 1.05, a1: 1.5 }, rand);
  woods(b, urca, { n: 40, v0: 0.05, v1: 0.36, r: 0.34, a0: -1.6, a1: 1.6, tones: ['mid', 'lime', 'deep'] }, rand);

  // lower station on its own hill, and the two cables
  const [u, v, w] = [25.4, 3.3, -7.0];
  const foot = hill(b, { x: u + 0.6, z: w - 0.5, h: 3.05, rx: 2.9, rz: 1.6, seed: 9, profile: curve([[0, 1], [0.5, 0.75], [1, 0.2]]), paint: turf('#2c5f26', '#6d9f38') });
  woods(b, foot, { n: 60, r: 0.32, v0: 0.1 }, rand);
  box(b, '#d8cbb2', u + 0.2, v - 0.1, w, 0.6, 0.36, 0.5, PALE);
  for (const s of [-1, 1])
    b.add(G.tube(Array.from({ length: 9 }, (_, i) => cablePoint(i / 8, s)), 0.013, 16, 4), '#2c3136');
}

export function cableCar() {
  const b = new Bake();
  b.add(G.rbox(0.52, 0.36, 0.36, 0.07), '#e2562a', { at: [0, -0.5, 0] });
  box(b, '#2b4a60', 0, -0.44, 0, 0.535, 0.15, 0.3);
  for (const s of [-1, 0, 1]) box(b, '#fff3df', s * 0.13, -0.44, 0.176, 0.022, 0.16, 0.016);
  box(b, '#fff3df', 0, -0.33, 0, 0.5, 0.05, 0.36);
  b.add(G.cyl(0.018, 0.018, 0.3, 6), '#2c3136', { at: [0, -0.16, 0] });
  box(b, '#2c3136', 0, -0.01, 0, 0.24, 0.05, 0.08);
  return b.build();
}
