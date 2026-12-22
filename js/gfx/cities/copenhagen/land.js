/**
 * The ground Copenhagen stands on: the paved west bank, the long granite quay
 * across the harbour and the streets behind, which climb gently so that no
 * district hides the next. ground(x, z) gives the height anywhere; put models
 * on it. Also the harbour's near kerb. Positions are in skyline coordinates
 * and the pavement is y = 0. Uses kit.js, ./parts.js and ../shared/.
 */
import { THREE, G } from '../../kit.js';
import { pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { seaLevel } from '../shared/water.js';
import { FINE, PAL, lantern, rod } from './parts.js';

export const SIZE = 0.9; // the whole city is built to this scale, about x = 6.5
/** Height of the open water at z: it climbs to the far shore on the sky wall. */
export const sea = (z) => Math.max(0.012, seaLevel(z * SIZE) / SIZE);

export const BANK = 2.95, // x where the west bank ends and the harbour begins
  HEAD = 22.35, // x of the quay's eastern end
  QUAY = -4.8, // z of the quay's edge
  KERB = -0.72, // z of the harbour's near edge
  TOP = 0.4; // height of the quay

const SLOPE = [[-5.9, 0], [-7.4, 0.62], [-11, 1.05], [-22.2, 1.55]];
/** Height of the ground at x, z. */
export function ground(x, z) {
  const low = x < BANK ? 0.02 : TOP;
  if (z >= SLOPE[0][0]) return low;
  let i = 1;
  while (i < SLOPE.length - 1 && z < SLOPE[i][0]) i++;
  const [[z0, y0], [z1, y1]] = [SLOPE[i - 1], SLOPE[i]],
    climb = y0 + ((y1 - y0) * (z0 - z)) / (z0 - z1);
  return Math.max(low, low * 0.6 + climb);
}

/** A sheet of paving over the rising ground, from x0 to x1. */
function streets(b, x0, x1, low, high, { lift = 0, zs = [QUAY - 0.1, -5.9, -6.65, -7.4, -9, -11, -15, -22.2], skin = 'setts' } = {}) {
  const pos = [];
  for (let i = 1; i < zs.length; i++) {
    const [p, q] = [zs[i - 1], zs[i]],
      y = (z) => ground((x0 + x1) / 2, z) + lift;
    const A = [x0, y(p), p], B = [x1, y(p), p], C = [x1, y(q), q], D = [x0, y(q), q];
    pos.push(...A, ...B, ...C, ...A, ...C, ...D);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
  clad(b, skin, g, low, { to: high });
}

function quay(b) {
  const w = HEAD - BANK,
    x = (HEAD + BANK) / 2;
  // the wall: a dark, weedy foot, three courses of granite and the coping
  clad(b, 'stone', G.box(w, TOP - 0.05, 0.14, { base: true }), '#8c8a80', { at: [x, 0, QUAY - 0.08], to: '#d2ccbe' });
  b.add(pane(w, 0.07), '#38453c', { at: [x, 0.04, QUAY - 0.006], to: '#6c7462', ...FINE });
  box(b, PAL.granite, x, TOP - 0.005, QUAY - 0.12, w + 0.06, 0.07, 0.28, PAL.graniteLight);
  for (let i = 0; i < 48; i++) b.add(pane(0.008, 0.07), '#a39c8e', { at: [BANK + 0.2 + i * 0.4, TOP - 0.005, QUAY + 0.023], ...FINE });
  // a band of cobbles and a line of pale slabs along the edge
  b.add(pane(w, 0.42), '#a8a092', { at: [x, TOP + 0.008, QUAY - 0.5], rot: [-Math.PI / 2, 0, 0], ...FINE });
  for (const z of [-0.29, -0.71]) b.add(pane(w, 0.03), '#e4dccb', { at: [x, TOP + 0.01, QUAY + z], rot: [-Math.PI / 2, 0, 0], ...FINE });
  // piles, ladders, rings
  for (let i = 0; i < 30; i++) rod(b, [BANK + 0.35 + i * 0.65, -0.02, QUAY + 0.04], [BANK + 0.35 + i * 0.65, TOP - 0.06, QUAY + 0.04], 0.026, '#33291f', { to: '#8d745a', seg: 5, mat: 'fine' });
  for (const u of [6.35, 11.05, 13.9, 16.9, 19.7]) {
    for (const e of [-1, 1]) rod(b, [u + e * 0.045, 0, QUAY + 0.06], [u + e * 0.045, TOP + 0.13, QUAY + 0.06], 0.008, PAL.iron, { to: PAL.ironLight, seg: 3, mat: 'fine' });
    for (let k = 0; k < 6; k++) b.add(pane(0.09, 0.012), PAL.ironLight, { at: [u, 0.06 + k * 0.066, QUAY + 0.064], ...FINE });
  }
  for (let i = 0; i < 9; i++) bollard(b, 12.55 + i * 0.95, TOP + 0.03, QUAY - 0.13);
  for (let i = 0; i < 7; i++) lantern(b, 13.0 + i * 1.12, TOP, QUAY - 0.36, 0.5);
  for (const u of [3.1, 5.8, 20.3, 21.4]) lantern(b, u, TOP, QUAY - 0.3, 0.52);
}

export function bollard(b, x, y, z, s = 1) {
  b.add(G.lathe([[0.05, 0], [0.036, 0.03], [0.03, 0.12], [0.046, 0.15], [0.046, 0.175], [0, 0.19]].map(([r, v]) => [r * s, v * s]), 8), '#1d2428', { at: [x, y, z], to: '#56626a' });
}

/** The near side of the harbour: granite coping, bollards and life rings. */
export function kerb(b, x1 = 48) {
  const w = x1 - BANK,
    x = (x1 + BANK) / 2;
  clad(b, 'stone', G.box(w, 0.09, 0.2, { base: true }), PAL.granite, { at: [x, 0, KERB + 0.09], to: PAL.graniteLight });
  box(b, '#a59e90', x, 0.045, KERB + 0.197, w, 0.09, 0.012, '#d8d1c2', 'fine');
  for (let i = 0; i < 26; i++) b.add(pane(0.01, 0.09), '#948d80', { at: [BANK + 0.5 + i, 0.045, KERB + 0.206], ...FINE });
  for (let u = BANK + 0.6; u < 34; u += 2) bollard(b, u, 0.09, KERB + 0.09, 1.35);
  for (const u of [5.2, 11.6, 17.6, 23.6]) {
    rod(b, [u, 0.09, KERB + 0.09], [u, 0.42, KERB + 0.09], 0.014, '#c5283a', { to: '#ec6a58' });
    b.add(G.torus(0.062, 0.021, 5, 14), '#e8542e', { at: [u, 0.36, KERB + 0.11], to: '#ff9a6a' });
    for (const a of [0.785, 2.356, 3.927, 5.498]) b.add(G.box(0.03, 0.046, 0.046), '#fffaf0', { at: [u + Math.cos(a) * 0.062, 0.36 + Math.sin(a) * 0.062, KERB + 0.11], rot: [0, 0, a + Math.PI / 2], ...FINE });
  }
  // the end of the west bank, with steps down to the water
  clad(b, 'stone', G.box(0.2, 0.14, KERB - QUAY + 0.2, { base: true }), PAL.granite, { at: [BANK - 0.08, 0, (KERB + QUAY) / 2], to: PAL.graniteLight });
}

export function land(b) {
  streets(b, BANK - 0.02, HEAD, '#bdb4a2', '#d8cfbd');
  streets(b, -40, BANK, '#c3bbaa', '#d8cfbd');
  // lawns of the King's Garden climbing round Rosenborg
  streets(b, 19.35, HEAD - 0.12, '#5f9440', '#8cbc5a', { lift: 0.025, zs: [-5.95, -6.65, -7.4, -9, -11], skin: 'leaf' });
  // where the west bank's lower street meets the quay
  clad(b, 'stone', G.box(0.12, TOP, 1.2, { base: true }), '#a39c8e', { at: [BANK, 0, QUAY - 0.6], to: PAL.graniteLight });
  quay(b);
  kerb(b);
}
