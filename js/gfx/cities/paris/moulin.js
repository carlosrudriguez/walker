/**
 * The Moulin Rouge at the foot of Montmartre: the red hall with its lit
 * windows, awnings and glowing name, and the mill on its roof. moulin() adds
 * the building; sails() returns the four lattice arms with their bulbs, to be
 * turned about their own axis. Foot on y = 0, facing +z.
 * Uses kit.js, ./forms.js, ./materials.js, ./shops.js and ../shared/.
 */
import { Bake, G } from '../../kit.js';
import { archPane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { bar } from './forms.js';
import { poster, railing, sign, thin } from './materials.js';
import { shrubTub } from './shops.js';

const RED = '#a4241f',
  RED_HI = '#dc4a3a',
  CREAM = '#f4e6cc',
  BULB = '#fff0b0';
const W = 2.0,
  H = 0.92,
  MILL = [0.3, 2.22]; // where the sails turn: x and height
export const AXLE = [MILL[0], MILL[1], -0.16];

export function moulin(b) {
  box(b, RED, 0, H / 2, -0.55, W, H, 1.1, RED_HI);
  // stucco pilasters and bands
  for (let i = 0; i <= 6; i++) {
    const x = (i / 6 - 0.5) * (W - 0.08);
    thin(b, G.box(0.05, H - 0.06, 0.03, { base: true }), '#c23a30', { at: [x, 0, 0.01], to: '#f07058' });
    thin(b, G.box(0.075, 0.03, 0.045), CREAM, { at: [x, H - 0.09, 0.015] });
  }
  for (const [y, d] of [[0.5, 0.04], [H, 0.11]]) box(b, CREAM, 0, y, d / 2, W + d, 0.035, d, '#fffaec');
  // the side towards the river
  for (const z of [-0.25, -0.55, -0.85])
    for (const y of [0.1, 0.56]) {
      thin(b, archPane(0.2, 0.31), CREAM, { at: [-W / 2 - 0.004, y - 0.012, z], rot: [0, -Math.PI / 2, 0] });
      b.add(archPane(0.16, 0.28), '#ffb85a', { at: [-W / 2 - 0.009, y, z], rot: [0, -Math.PI / 2, 0], mat: 'glow', to: '#ffe8ac' });
    }
  box(b, CREAM, -W / 2 - 0.02, 0.5, -0.55, 0.04, 0.03, 1.1);
  // the entrance: three lit arches under striped awnings, posters between
  for (let i = 0; i < 6; i++) {
    const x = ((i + 0.5) / 6 - 0.5) * (W - 0.08),
      way = i === 2 || i === 3;
    if (way || i === 0 || i === 5) {
      thin(b, archPane(0.23, 0.42), CREAM, { at: [x, 0, 0.004] });
      b.add(archPane(0.18, 0.385), '#ffb44c', { at: [x, 0, 0.012], mat: 'glow', to: '#ffe49c' });
      thin(b, G.box(0.012, 0.38, 0.01, { base: true }), '#6a1a16', { at: [x, 0, 0.018] });
      thin(b, G.box(0.18, 0.012, 0.01), '#6a1a16', { at: [x, 0.25, 0.018] });
    } else poster(b, i * 3 + 1, 0.2, 0.3, [x, 0.215, 0.016]);
    b.add(archPane(0.17, 0.27), '#ffc060', { at: [x, 0.56, 0.012], mat: 'glow', to: '#ffe8ac' });
    thin(b, archPane(0.21, 0.295), CREAM, { at: [x, 0.548, 0.004] });
    for (const u of [-0.03, 0.03]) thin(b, G.box(0.008, 0.26, 0.008, { base: true }), '#6a1a16', { at: [x + u, 0.56, 0.018] });
    thin(b, G.torus(0.1, 0.012, 3, 8, Math.PI), CREAM, { at: [x, 0.75, 0.014] });
    // a little hood over each window, red and cream by turns
    b.add(G.box(0.22, 0.012, 0.13), i % 2 ? CREAM : RED_HI, { at: [x, 0.47, 0.075], rot: [0.45, 0, 0] });
    for (let k = 0; k < 5; k++) thin(b, G.box(0.03, 0.03, 0.008), k % 2 ? CREAM : RED_HI, { at: [x - 0.088 + k * 0.044, 0.43, 0.133] });
    railing(b, 0.24, 0.08, [x, 0.55, 0.055], { kind: 2 });
  }
  // the roof terrace with the great sign and its frame of bulbs
  box(b, '#7c1c18', 0, H + 0.19, 0.03, 1.84, 0.32, 0.08, '#b03028');
  b.add(G.box(1.74, 0.22, 0.012), '#4c100e', { at: [0, H + 0.19, 0.074] });
  sign(b, 'MOULIN ROUGE', 1.66, 0.2075, [0, H + 0.19, 0.083]);
  for (let i = 0; i < 29; i++) for (const v of [0.052, 0.328]) b.add(G.box(0.022, 0.022, 0.016), BULB, { at: [-0.896 + i * 0.064, H + v, 0.076], mat: 'glow' });
  for (const u of [-0.896, 0.896]) for (let i = 1; i < 5; i++) b.add(G.box(0.022, 0.022, 0.016), BULB, { at: [u, H + 0.052 + i * 0.055, 0.076], mat: 'glow' });
  box(b, RED, -0.5, H + 0.28, -0.7, 0.9, 0.56, 0.7, RED_HI);
  b.add(G.prism(0.8, 0.3, 1.0), '#5c6880', { at: [-0.5, H + 0.56, -0.7], rot: [0, Math.PI / 2, 0], to: '#a4b2c8' });
  mill(b);
  for (const x of [-0.2, 0.18]) shrubTub(b, x, 0.2);
}

function mill(b) {
  const [x, y] = MILL,
    z = -0.62,
    foot = H + 0.2,
    sides = 8,
    rib = [[0.44, 0], [0.36, 0.3], [0.3, 0.62], [0.27, 0.92]];
  b.add(G.lathe(rib, sides), RED, { at: [x, foot, z], rot: [0, Math.PI / 8, 0], to: RED_HI });
  // boarding, corner ribs with bulbs, windows and the gallery
  for (let i = 1; i < 9; i++) {
    const v = i * 0.1,
      r = 0.44 - v * 0.19;
    thin(b, G.torus(r, 0.007, 3, sides), '#7c1a16', { at: [x, foot + v, z], rot: [Math.PI / 2, 0, Math.PI / 8] });
  }
  for (let k = 0; k < 5; k++) {
    const a = Math.PI / 8 + (k - 2.5) * (Math.PI / 4);
    const at = (r, v) => [x + Math.sin(a) * r, foot + v, z + Math.cos(a) * r];
    thin(b, bar(at(0.445, 0), at(0.275, 0.92), 0.013, 4), CREAM);
    for (let i = 0; i < 7; i++) b.add(G.box(0.018, 0.018, 0.018), BULB, { at: at(0.452 - i * 0.026, 0.08 + i * 0.135), mat: 'glow' });
  }
  for (const [v, r] of [[0.24, 0.395], [0.56, 0.315]]) {
    thin(b, archPane(0.13, 0.17), CREAM, { at: [x, foot + v, z + r], rot: [-0.18, 0, 0] });
    b.add(archPane(0.09, 0.14), '#ffbc58', { at: [x, foot + v + 0.008, z + r + 0.006], rot: [-0.18, 0, 0], mat: 'glow', to: '#ffe8ac' });
  }
  b.add(G.cyl(0.52, 0.5, 0.04, 8, { base: true }), CREAM, { at: [x, foot + 0.06, z], rot: [0, Math.PI / 8, 0] });
  b.add(G.lathe([[0.34, 0], [0.32, 0.05], [0.22, 0.2], [0.1, 0.32], [0.02, 0.36], [0, 0.4]], 8), '#6c1c18', { at: [x, foot + 0.92, z], rot: [0, Math.PI / 8, 0], to: '#b84034' });
  thin(b, G.sphere(0.03, 7, 5), '#f0c050', { at: [x, foot + 1.34, z] });
  b.add(bar([x, y, z + 0.2], [x, y, AXLE[2] - 0.02], 0.03, 7), '#4c2a20');
}

/** Four arms of open lattice with bulbs; the group turns round its z axis. */
export function sails() {
  const b = new Bake(),
    L = 0.82,
    step = (L - 0.2) / 8;
  for (let i = 0; i < 4; i++)
    b.sub({ rot: [0, 0, (i / 4) * Math.PI * 2] }, (p) => {
      p.add(bar([0, 0, 0], [L, 0, 0], 0.017), CREAM);
      for (const v of [0.075, 0.15]) p.add(bar([0.2, v, 0], [L, v, 0], 0.007), RED_HI);
      for (let k = 0; k <= 8; k++) p.add(bar([0.2 + k * step, -0.02, 0], [0.2 + k * step, 0.15, 0], 0.007), k % 8 ? RED_HI : CREAM);
      for (let k = 0; k < 9; k++) p.add(G.box(0.024, 0.024, 0.02), BULB, { at: [0.2 + k * step, 0.165, 0.01], mat: 'glow' });
      for (let k = 0; k < 7; k++) p.add(G.box(0.02, 0.02, 0.018), BULB, { at: [0.12 + k * 0.115, 0, 0.02], mat: 'glow' });
    });
  b.add(G.cyl(0.06, 0.06, 0.05, 10), CREAM, { rot: [Math.PI / 2, 0, 0] });
  b.add(G.cyl(0.03, 0.03, 0.06, 8), '#e0b048', { at: [0, 0, 0.01], rot: [Math.PI / 2, 0, 0] });
  return b.build({ castShadow: false });
}
