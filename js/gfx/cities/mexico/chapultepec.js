/**
 * The hill of Chapultepec: a steep wooded rise with crags of dark volcanic rock
 * under the castle, the ramp that winds up to it, old ahuehuetes and jacarandas
 * on its slopes, and the park round the lake. The castle stands on SUMMIT; its
 * model is in ./castle.js and the lake in ./lake.js. Uses kit.js, the shapes and
 * planting of ../shared/ and ./plants.js.
 */
import { THREE, G } from '../../kit.js';
import { addRaw, curve, hill, mix } from '../shared/shapes.js';
import { DEEP, FRESH, MID, clump, cypress, farTree, meadow, shrub } from '../shared/plants.js';
import { box } from '../shared/streets.js';
import { bloom } from './plants.js';

export const HILL = [-2.0, -5.5]; // its middle in x and z
export const SUMMIT = 1.95;
const profile = curve([[0, 1], [0.12, 0.93], [0.4, 0.8], [0.72, 0.68], [0.9, 0.6], [1, 0.57]]);

// Grass and earth low down, bare rock under the walls and in the gullies.
function ground(a, v, rand) {
  const rock = Math.max(0, 0.55 * Math.sin(a * 7 + v * 4) + 0.4 * Math.sin(a * 17 + 1)) * (0.35 + v) + (v > 0.86 ? 0.5 : 0);
  if (rock > 0.5) return mix('#6a5f60', '#a8998e', rand());
  return mix(v > 0.5 ? '#4c6a34' : '#4f7a34', '#8aa04e', rand() * 0.8);
}

// The ramp climbs across the front of the hill and doubles back once.
function ramp(b, surface) {
  const pos = [],
    colours = [];
  const strip = (a0, a1, v0, v1) => {
    const n = 16;
    let last;
    for (let i = 0; i <= n; i++) {
      const k = i / n,
        a = a0 + (a1 - a0) * k,
        v = v0 + (v1 - v0) * k,
        low = surface(a, v, 0.05),
        high = surface(a, v + 0.035, 0.012),
        row = [low, high, [low[0], low[1] - 0.075, low[2]]];
      if (last) {
        const turn = row[0][0] > last[0][0] ? 1 : -1;
        for (const [p, q, tone] of [[0, 1, '#e4d2b0'], [2, 0, '#9c8c7c']]) {
          const tri = [last[p], row[p], row[q], last[p], row[q], last[q]];
          if (turn < 0) tri.reverse();
          for (const t of tri) {
            pos.push(...t);
            const c = mix(tone, '#fff0d4', (i % 2) * 0.12);
            colours.push(c.r, c.g, c.b);
          }
        }
      }
      last = row;
    }
  };
  strip(1.25, -0.72, 0.03, 0.42);
  strip(-0.72, 0.72, 0.42, 0.86);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.computeVertexNormals();
  addRaw(b, g);
}
const onRamp = (a, v) => {
  const low = 0.03 + (0.39 * (1.25 - a)) / 1.97,
    high = 0.42 + (0.44 * (a + 0.72)) / 1.44;
  return (a > -0.75 && a < 1.3 && Math.abs(v - low + 0.02) < 0.065) || (Math.abs(a) < 0.75 && Math.abs(v - high + 0.02) < 0.065);
};

export function chapultepec(b, rand) {
  const [x, z] = HILL,
    surface = hill(b, { x, z, rx: 3.75, rz: 2.35, h: SUMMIT, profile, seed: 4, rough: 0.055, rings: 11, sides: 40, paint: ground });
  ramp(b, surface);
  // woods in overlapping crowns, the darkest in the hollows
  for (let i = 0; i < 100; i++) {
    const v = 0.03 + 0.8 * ((i + 0.5) / 100),
      a = -1.55 + 3.1 * ((i * 0.618034 + rand() * 0.05) % 1);
    if (onRamp(a, v) || (v > 0.55 && Math.sin(a * 7 + v * 4) > 0.55)) continue;
    const [u, y, w] = surface(a, v),
      r = 0.185 + rand() * 0.115;
    clump(b, u, y + r * 0.7, w, r, [DEEP, MID, MID, FRESH, DEEP][i % 5], rand, 1.05);
  }
  for (const [a, v, s] of [[-1.2, 0.2, 1.05], [-0.95, 0.52, 0.85], [-0.42, 0.13, 0.95], [0.2, 0.11, 0.85], [0.85, 0.34, 0.85], [1.15, 0.5, 0.95], [0.62, 0.1, 0.9], [-1.4, 0.55, 1.0]]) {
    const [u, y, w] = surface(a, v);
    farTree(b, u, y, w + 0.06, s, rand, [MID, FRESH, DEEP][Math.floor(rand() * 3)]);
  }
  for (const [a, v, s] of [[-0.75, 0.24, 0.62], [0.42, 0.3, 0.58], [1.02, 0.14, 0.68], [-0.12, 0.62, 0.45]]) {
    const [u, y, w] = surface(a, v);
    bloom(b, u, y, w + 0.08, s, rand);
  }
  for (let i = 0; i < 9; i++) {
    const [u, y, w] = surface(-1.3 + i * 0.33, 0.9);
    shrub(b, u, y - 0.02, w, 0.09 + rand() * 0.05, rand, i % 2 ? MID : DEEP);
  }
  for (const [u, w, s] of [[-1.62, 0.62, 0.62], [1.6, 0.6, 0.55], [0.72, 0.98, 0.5]]) cypress(b, x + u, SUMMIT * 0.98, z + w, s);
  // the park at its foot
  b.add(G.cyl(4.1, 4.15, 0.02, 40, { base: true }), '#5c8a3a', { at: [x, 0, -3.7], scale: [1, 1, 0.84], to: '#7fa646' });
  meadow(b, [x - 3.6, x + 3.6], [-3.6, -0.6], 260, () => 0.018, rand);
  for (const [u, w, turn, l] of [[-3.45, -1.55, 1.0, 1.3], [3.4, -1.75, -1.0, 1.4]]) box(b, '#e6d4b4', x + u, 0.022, w, 0.24, 0.01, l);
}
