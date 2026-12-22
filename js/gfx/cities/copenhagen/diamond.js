/**
 * The Black Diamond on the quay: two leaning blocks of polished black granite,
 * the cleft of glass between them with the wavy balconies of its atrium, bands
 * of windows, the glazed ground floor and its timber deck, and the old brick
 * library behind, joined by glazed bridges. The quay edge is z = 0, on y = 0.
 * Uses kit.js, ./parts.js and the shapes, skins, roofs and streets of ../shared/.
 */
import { THREE, G } from '../../kit.js';
import { pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { hipped } from '../shared/roofs.js';
import { box } from '../shared/streets.js';
import { FINE, PAL, arched, block, cornice, rod, sash } from './parts.js';

const H = 1.5,
  BACK = -1.25,
  LOW = 0.17, // the granite floats above the glazed ground floor
  TOP = LOW + H,
  LEFT = [[-1.16, -0.13], [-1.4, -0.27]], // [bottom, top] edges in x
  RIGHT = [[0.13, 1.2], [0.27, 1.44]];
const face = (y) => -0.2 + 0.34 * ((y - LOW) / H); // the front leans out over the water
const at = ([[a0, b0], [a1, b1]], u, y) => {
  const k = (y - LOW) / H;
  return a0 + (a1 - a0) * k + u * (b0 + (b1 - b0) * k - a0 - (a1 - a0) * k);
};

/** A solid between two four-cornered ends. */
function solid(e) {
  const p = (u, y, z) => [at(e, u, y), y, z],
    [a, b, c, d] = [p(0, LOW, face(LOW)), p(1, LOW, face(LOW)), p(1, TOP, face(TOP)), p(0, TOP, face(TOP))],
    [q, r, s, t] = [p(0, LOW, BACK), p(1, LOW, BACK), p(1, TOP, BACK), p(0, TOP, BACK)],
    pos = [];
  for (const [i, j, k, l] of [[a, b, c, d], [b, r, s, c], [q, a, d, t], [d, c, s, t], [r, q, t, s], [q, r, b, a]]) pos.push(...i, ...j, ...k, ...i, ...k, ...l);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
/** A strip on the leaning face of a block, from u0 to u1 across and y0 to y1 up. */
function strip(b, e, u0, u1, y0, y1, colour, { to = colour, lift = 0.008, mat = 'fine' } = {}) {
  const v = [[u0, y0], [u1, y0], [u1, y1], [u0, y1]].map(([u, y]) => [at(e, u, y), y, face(y) + lift]),
    g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap((i) => v[i]), 3));
  g.computeVertexNormals();
  b.add(g, colour, { to, mat });
}

function granite(b, e, side) {
  b.add(solid(e), '#0b0d10', { to: '#2b323c', mat: 'paint' });
  // the sky slides over the polished stone in broad slanting sheets
  for (const [u, w, tone] of [[0.12, 0.1, '#39444f'], [0.26, 0.04, '#333d48'], [0.62, 0.15, '#36404c'], [0.83, 0.035, '#3d4854']]) {
    const v = [[u, LOW + 0.02], [u + w, LOW + 0.02], [Math.min(0.99, u + w + 0.12), TOP - 0.02], [u + 0.12, TOP - 0.02]].map(([s, y]) => [at(e, side > 0 ? s : 1 - s, y), y, face(y) + 0.003]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute((side > 0 ? [0, 1, 2, 0, 2, 3] : [1, 0, 3, 1, 3, 2]).flatMap((i) => v[i]), 3));
    g.computeVertexNormals();
    b.add(g, '#14181d', { to: tone, ...FINE });
  }
  // joints of the slabs
  for (let i = 1; i < 9; i++) strip(b, e, i / 9 - 0.0015, i / 9 + 0.0015, LOW, TOP, '#07080a', { to: '#1a1f26', lift: 0.005 });
  for (let k = 1; k < 7; k++) {
    // long ribbons of glass, some panes open and shining
    const y = LOW + 0.05 + k * 0.198;
    strip(b, e, 0.015, 0.985, y - 0.024, y + 0.024, '#46586a', { to: '#9fb6c8' });
    for (let i = 0; i < 18; i++) {
      strip(b, e, (i + 0.5) / 18 - 0.002, (i + 0.5) / 18 + 0.002, y - 0.024, y + 0.024, '#0c0f12', { lift: 0.011 });
      if ((i * 7 + k * 5 + (side > 0 ? 3 : 0)) % 11 === 0) strip(b, e, i / 18 + 0.004, (i + 1) / 18 - 0.004, y - 0.028, y + 0.034, '#dfe8ee', { to: '#ffffff', lift: 0.02 });
      else if ((i * 5 + k * 3) % 13 === 0) strip(b, e, i / 18 + 0.003, (i + 1) / 18 - 0.003, y - 0.02, y + 0.02, '#ffd98c', { lift: 0.012 });
    }
  }
  strip(b, e, 0, 1, TOP - 0.03, TOP, '#5d6a78', { to: '#a4b2c0' });
  // plant and skylights on the roof
  for (const [u, z, w] of [[0.3, -0.7, 0.34], [0.72, -0.5, 0.22]]) {
    box(b, '#4a525c', at(e, u, TOP), TOP + 0.05, z, w, 0.1, 0.3, '#8a96a4');
    box(b, '#8fb4c8', at(e, u, TOP), TOP + 0.105, z, w - 0.05, 0.012, 0.24, '#c8dee8');
  }
}

function atrium(b) {
  const e = [[LEFT[0][1], RIGHT[0][0]], [LEFT[1][1], RIGHT[1][0]]],
    z = -0.12;
  strip(b, e, 0, 1, LOW - 0.15, TOP - 0.03, '#2c6b88', { to: '#d6eef6', lift: z });
  // balconies in waves across the glass, with readers leaning on them
  for (let k = 0; k < 6; k++) {
    const y = LOW + 0.1 + k * 0.23,
      sway = k % 2 ? 1 : -1;
    for (let i = 0; i < 8; i++) {
      const u = i / 8,
        bend = (s) => 0.026 * sway * Math.sin(s * Math.PI * 1.6 + 0.4);
      strip(b, e, u, u + 0.126, y + bend(u + 0.06) - 0.016, y + bend(u + 0.06) + 0.022, '#e4ebee', { to: '#ffffff', lift: z + 0.014 });
      strip(b, e, u, u + 0.126, y + bend(u + 0.06) - 0.04, y + bend(u + 0.06) - 0.016, '#ffdf9c', { lift: z + 0.012 });
    }
    for (const u of [0.3, 0.7]) if ((k + (u > 0.5 ? 1 : 0)) % 2) strip(b, e, u, u + 0.05, y + 0.02, y + 0.09, ['#c8452e', '#2c5aa0', '#2f3c55'][k % 3], { lift: z + 0.013 });
  }
  for (const u of [0.02, 0.34, 0.66, 0.98]) strip(b, e, u - 0.012, u + 0.012, LOW - 0.15, TOP - 0.02, '#dfe9ec', { to: '#ffffff', lift: z + 0.03 });
  for (let k = 0; k < 9; k++) strip(b, e, 0, 1, LOW - 0.02 + k * 0.185, LOW - 0.012 + k * 0.185, '#a9c4cc', { lift: z + 0.028 });
}

function groundFloor(b) {
  box(b, '#20303c', 0, LOW / 2, -0.72, 2.3, LOW, 0.9, '#3e566a');
  b.add(pane(2.28, LOW - 0.03), '#ffcf84', { at: [0, LOW / 2, -0.265], to: '#8fb4c8', ...FINE });
  for (let i = 0; i <= 26; i++) b.add(pane(0.014, LOW), '#1c2226', { at: [-1.14 + i * 0.0877, LOW / 2, -0.26], ...FINE });
  // the deck under the overhang, with folding chairs and white sunshades
  box(b, '#a98658', 0, 0.012, 0.03, 2.75, 0.024, 0.46, '#c9a774');
  for (let i = 0; i < 6; i++) b.add(pane(2.75, 0.008), '#7c6040', { at: [0, 0.026, -0.17 + i * 0.08], rot: [-Math.PI / 2, 0, 0], ...FINE });
  for (const x of [-0.95, -0.55, 0.62, 1.02]) {
    rod(b, [x, 0.02, 0.08], [x, 0.3, 0.08], 0.008, '#e8e2d6', { seg: 4 });
    b.add(G.cone(0.16, 0.07, 8, { base: true }), '#e6dfd0', { at: [x, 0.27, 0.08], to: '#ffffff' });
    for (const e of [-1, 1]) {
      const c = e < 0 ? '#d8452e' : '#2f6fb0';
      b.add(G.box(0.05, 0.008, 0.07), c, { at: [x + e * 0.09, 0.07, 0.12], rot: [0.2, 0, 0] });
      b.add(G.box(0.05, 0.08, 0.008), c, { at: [x + e * 0.09, 0.105, 0.085], rot: [-0.35, 0, 0] });
      for (const s of [-1, 1]) rod(b, [x + e * 0.09 + s * 0.02, 0.02, 0.15], [x + e * 0.09 + s * 0.02, 0.07, 0.1], 0.004, PAL.iron, { seg: 3 });
    }
  }
}

/** The Royal Library of 1906: brick, round-headed windows, a copper roof. */
function oldLibrary(b) {
  b.sub({ at: [0, 0.3, -2.15] }, (p) => {
    block(p, 'brick', 0, 0, -0.4, 2.9, 1.75, 0.8, PAL.brick, PAL.brickLight);
    for (let i = 0; i < 11; i++) {
      const x = -1.3 + i * 0.26;
      arched(p, x, 1.12, 0.15, 0.42, { z: 0.002, frame: PAL.sandLight, bars: 2 });
      sash(p, x, 0.78, 0.13, 0.24, { z: 0.002, frame: PAL.sandLight });
      if (i < 10) box(p, PAL.sand, x + 0.13, 1.18, 0.006, 0.03, 1.0, 0.03, PAL.sandLight);
    }
    cornice(p, 1.8, 2.9, 0.8, { z: -0.4, h: 0.1, low: PAL.sand, high: PAL.sandLight, teeth: 40 });
    clad(p, 'copper', hipped(3.02, 0.94, 0.42, 0.45), PAL.copper, { at: [0, 1.8, -0.4], to: PAL.copperLight });
    for (const x of [-1.0, -0.34, 0.34, 1.0]) {
      box(p, PAL.sand, x, 1.93, -0.03, 0.17, 0.2, 0.2, PAL.sandLight);
      sash(p, x, 1.93, 0.1, 0.13, { z: 0.072, rows: 2, sill: false });
      clad(p, 'copper', G.prism(0.24, 0.12, 0.26), PAL.copper, { at: [x, 2.03, -0.03], to: PAL.copperLight });
    }
    for (const x of [-1.15, 1.15]) {
      block(p, 'brick', x, 2.0, -0.42, 0.14, 0.36, 0.14, PAL.brick, PAL.brickLight);
      box(p, PAL.sand, x, 2.37, -0.42, 0.18, 0.03, 0.18, PAL.sandLight);
    }
  });
  for (const e of [-1, 1]) {
    // the bridges between the two libraries
    box(b, '#4c6c80', e * 0.75, 1.52, -1.7, 0.26, 0.2, 0.95, '#a9c8d8');
    box(b, '#e4ebee', e * 0.75, 1.63, -1.7, 0.3, 0.025, 0.97);
  }
}

export function diamond(b) {
  granite(b, LEFT, -1);
  granite(b, RIGHT, 1);
  atrium(b);
  groundFloor(b);
  oldLibrary(b);
}
