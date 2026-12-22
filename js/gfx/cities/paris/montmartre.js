/**
 * The hill of Montmartre: terraces with retaining walls, the great steps with
 * balustrades and lanterns, lawns and trees, the crooked houses on its flanks,
 * the funicular cabin and the vineyard. The top is flat at HEIGHT round the
 * origin, where the Sacré-Cœur stands; the hill falls away towards +z.
 * Uses kit.js, ./figures.js, ./forms.js, ./materials.js, ./street.js and ../shared/.
 */
import { G } from '../../kit.js';
import { clad } from '../shared/skins.js';
import { hill, turf, mix } from '../shared/shapes.js';
import { DEEP, MID, FRESH, farTree, shrub, cypress } from '../shared/plants.js';
import { box } from '../shared/streets.js';
import { bar, lerp } from './forms.js';
import { GLASS, SKY } from './facade.js';
import { stroller } from './figures.js';
import { thin } from './materials.js';
import { chimney } from './roofs.js';
import { lamp } from './street.js';

export const HEIGHT = 1.92;
const [LO, HI] = ['#cbbfa8', '#fff6e6'];
// Terraces from the top down: [y, front z, half width]
const TERRACES = [
  [HEIGHT, 1.55, 1.55],
  [1.36, 2.5, 1.95],
  [0.8, 3.45, 2.3],
];

export function montmartre(b, rand) {
  clad(b, 'parisStone', G.cyl(2.0, 2.05, 0.1, 28), '#d8ccb8', { at: [0, HEIGHT - 0.05, 0], to: HI });
  TERRACES.forEach(([y, z, w], i) => {
    const under = TERRACES[i + 1]?.[0] ?? 0.2,
      back = i ? TERRACES[i - 1][1] - 0.4 : -1.6;
    // lawn on top, wall in front, balustrade above it
    box(b, '#5f8a3a', 0, y - 0.03, (z + back) / 2, w * 2, 0.06, z - back, '#9cbc58');
    clad(b, 'parisStone', G.box(w * 2, 0.34, 0.12, { base: true }), LO, { at: [0, y - 0.34, z], to: HI });
    clad(b, 'leaf', G.extrude([[0, 0], [0.62, 0], [0, y - 0.3 - under]], w * 2 + 0.4), '#4c7834', { at: [0, under, z], rot: [0, -Math.PI / 2, 0], to: '#94b850' });
    for (const s of [-1, 1]) {
      const l = w - 0.42;
      thin(b, G.box(l, 0.018, 0.04), '#ffffff', { at: [s * (0.42 + l / 2), y + 0.11, z + 0.03] });
      const n = Math.round(l / 0.07);
      for (let k = 0; k < n; k++) thin(b, G.plane(0.024, 0.1), HI, { at: [s * (0.42 + ((k + 0.5) / n) * l), y + 0.05, z + 0.03] });
      for (const u of [0.44, w - 0.03]) box(b, LO, s * u, y + 0.07, z + 0.02, 0.09, 0.17, 0.09, '#ffffff');
      shrub(b, s * (w * 0.55), y, z - 0.25, 0.14 + rand() * 0.06, rand, FRESH);
      shrub(b, s * (w * 0.86), y, z - 0.3, 0.16 + rand() * 0.06, rand, MID);
    }
  });
  steps(b, rand);
  slopes(b, rand);
  funicular(b);
}

// The great flight, broken by landings, with lanterns on both sides.
function steps(b, rand) {
  const z0 = 1.42,
    z1 = 4.55,
    n = 30,
    y0 = HEIGHT + 0.01;
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1),
      y = lerp(y0, 0.06, k);
    box(b, i % 2 ? '#c4b8a4' : '#dcd0bc', 0, y / 2 + 0.01, lerp(z0, z1, k), 0.62, y, (z1 - z0) / n + 0.004, i % 2 ? '#efe4d2' : '#fffaf0');
  }
  for (const s of [-1, 1]) {
    b.add(bar([s * 0.35, y0 + 0.1, z0 + 0.05], [s * 0.35, 0.16, z1], 0.035, 4), LO, { to: '#ffffff' });
    for (let i = 0; i < 26; i++) thin(b, G.box(0.03, 0.12, 0.03), HI, { at: [s * 0.35, lerp(y0 + 0.05, 0.11, i / 25), lerp(z0 + 0.05, z1, i / 25)] });
    for (const k of [0.02, 0.34, 0.67, 1]) lamp(b, s * 0.4, lerp(z0, z1, k), { y: lerp(y0, 0.03, k), h: 0.44 });
  }
  for (let i = 0; i < 12; i++) {
    const k = 0.04 + (i / 12) * 0.92;
    stroller(b, (rand() - 0.5) * 0.44, lerp(y0, 0.08, k) + 0.02, lerp(z0, z1, k), rand);
  }
  for (let i = 0; i < 9; i++) stroller(b, -1.3 + i * 0.32 + rand() * 0.1, HEIGHT + 0.01, 1.32 + rand() * 0.12, rand);
}

function slopes(b, rand) {
hill(b, { x: 0, z: -0.4, rx: 4.0, rz: 4.3, h: HEIGHT - 0.06, seed: 7, rings: 9, sides: 26, profile: (v) => 0.42 + 0.58 * Math.pow(1 - v, 0.8), paint: turf('#4a7434', '#8cb050') });
  // houses climb both flanks, older and lower than Haussmann's
  const walls = ['#e8d4b4', '#f4e6cc', '#dcb89c', '#ecdcc8', '#e4c4a4', '#f2dcc0'],
    roofs = [['#a8543a', '#dc8a60'], ['#5c6c88', '#a4b2c8'], ['#94503c', '#cc7c5c']];
  [[-2.5, 1.0, 1.05, 0.62, 0.7], [-3.05, 1.6, 0.72, 0.56, 0.72], [-2.75, 2.35, 0.45, 0.6, 0.7], [-3.4, 2.7, 0.2, 0.64, 0.82], [2.55, 1.0, 1.05, 0.6, 0.76], [3.1, 1.7, 0.7, 0.62, 0.66], [2.8, 2.45, 0.42, 0.58, 0.74], [3.45, 2.8, 0.18, 0.66, 0.86], [-2.2, 0.1, 1.5, 0.52, 0.56], [2.25, 0.0, 1.5, 0.52, 0.6]].forEach(([x, z, y, w, h], i) => cottage(b, x, y, z, w, h, walls[i % 6], roofs[i % 3], rand));
  for (let i = 0; i < 9; i++) farTree(b, -2.6 + i * 0.65, HEIGHT - 0.12, -1.75 - rand() * 0.4, 0.95 + rand() * 0.35, rand, i % 3 ? MID : DEEP);
  for (const [x, y, z, s] of [[-1.72, 1.72, 0.5, 0.9], [1.75, 1.72, 0.5, 0.95], [-2.2, 1.1, 1.9, 0.75], [2.25, 1.1, 1.95, 0.7], [-2.55, 0.5, 3.1, 0.72], [2.6, 0.5, 3.15, 0.78], [-1.2, 0.8, 3.0, 0.5], [1.25, 0.8, 3.0, 0.5]]) farTree(b, x, y, z, s, rand, rand() < 0.5 ? MID : FRESH);
  for (const s of [-1, 1]) cypress(b, s * 1.35, HEIGHT, 1.12, 0.36);
}

function cottage(b, x, y, z, w, h, wall, [low, high], rand) {
  b.sub({ at: [x, y, z], rot: [0, (rand() - 0.5) * 0.3, 0] }, (p) => {
    box(p, wall, 0, h / 2 - 0.2, -0.3, w, h + 0.4, 0.6, mix(wall, '#ffffff', 0.4));
    if (rand() < 0.5) p.add(G.prism(w + 0.08, 0.26, 0.68), low, { at: [0, h, -0.3], to: high });
    else p.add(G.prism(0.68, 0.24, w + 0.08), low, { at: [0, h, -0.3], rot: [0, Math.PI / 2, 0], to: high });
    chimney(p, w * 0.28, h + 0.08, -0.32, 0.16, 0.26, rand);
    const n = Math.round(h / 0.27);
    for (let j = 0; j < n; j++)
      for (const u of [-0.27, 0, 0.27]) {
        const v = h - 0.2 - j * 0.26,
          k = Math.floor(rand() * 3),
          lit = rand() < 0.2,
          tone = ['#5c8c94', '#7c9c70', '#a85c48', '#e8dcc4'][Math.floor(x * 7 + 70) % 4];
        thin(p, G.plane(0.1, 0.15), '#fff8ea', { at: [u * w, v, 0.004] });
        thin(p, G.plane(0.075, 0.125), lit ? '#f0a848' : GLASS[k], { at: [u * w, v, 0.008], to: lit ? '#ffe4a0' : SKY[k] });
        for (const s of [-1, 1]) thin(p, G.plane(0.036, 0.14), tone, { at: [u * w + s * 0.066, v, 0.01] });
      }
  });
}

// The little cable car beside the steps.
function funicular(b) {
  const at = (k) => [1.02, lerp(HEIGHT - 0.16, 0.16, k), lerp(1.6, 4.3, k)];
  for (const s of [-0.07, 0.07]) {
    const [a, c] = [at(0), at(1)];
    thin(b, bar([a[0] + s, a[1], a[2]], [c[0] + s, c[1], c[2]], 0.01, 4), '#8c8c94');
  }
  for (let i = 0; i < 20; i++) {
    const [x, y, z] = at(i / 19);
    thin(b, G.box(0.22, 0.014, 0.05), '#a89880', { at: [x, y - 0.012, z] });
  }
  const [x, y, z] = at(0.42);
  box(b, '#e8ecee', x, y + 0.12, z, 0.23, 0.2, 0.3, '#ffffff');
  box(b, '#3c6cae', x, y + 0.055, z + 0.004, 0.236, 0.05, 0.302);
  thin(b, G.plane(0.18, 0.085), '#3c4c64', { at: [x, y + 0.15, z + 0.153], to: '#a8bcd4' });
  box(b, '#c8d0d8', x, y + 0.23, z, 0.21, 0.02, 0.28);
}
