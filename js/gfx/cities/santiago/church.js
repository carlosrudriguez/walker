/**
 * The Iglesia de San Francisco, the red colonial church on the Alameda: tiled
 * nave and aisles behind a plain front, and the tower that grows from red wall
 * to cream belfry, clock stage, open lantern and slate spire. Followed by the
 * Torre Entel, the concrete telecommunications tower of the old centre, with its
 * ringed platforms, dishes and red and white mast; entel() returns the place of
 * its beacon. `b` casts shadows, `n` does not. Uses ./parts.js and shared skins.
 */
import { G } from '../../kit.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { clock, cross, opening, rod } from './parts.js';

const RED = '#97362b',
  RED_HIGH = '#b9523f',
  CREAM = '#e3d3b2',
  PALE = '#fbf0d8',
  TILE = '#a2513a';

export function church(b, n, x, z) {
  box(b, '#a89c88', x, 0.03, z - 0.85, 1.6, 0.06, 1.9, '#cfc4b0');
  const red = (u, y, w, h, d, back = 0) => clad(b, 'plaster', G.box(w, h, d, { base: true }), RED, { at: [x + u, y, z - back - d / 2], to: RED_HIGH });
  red(0, 0.06, 1.42, 0.72, 0.14);
  red(0, 0.06, 0.7, 0.86, 1.6, 0.1);
  for (const s of [-1, 1]) {
    red(s * 0.53, 0.06, 0.36, 0.5, 1.55, 0.1);
    clad(b, 'tile', G.extrude([[0, 0], [0.42, 0], [0, 0.2]], 1.6), TILE, { at: [x + s * 0.33, 0.56, z - 0.92], scale: [s, 1, 1], to: '#d98a66' });
    // front of the aisles: small barred windows, corner strips and a plinth
    opening(n, x + s * 0.5, 0.3, z, 0.12, 0.24, { frame: CREAM });
    for (let i = 0; i < 3; i++) box(n, '#cdbfa4', x + s * (0.46 + i * 0.04), 0.4, z + 0.02, 0.006, 0.18, 0.006);
    box(n, CREAM, x + s * 0.69, 0.42, z + 0.01, 0.06, 0.72, 0.05, PALE);
    // scrolls that lead up to the tower
    n.add(G.torus(0.13, 0.024, 5, 14, Math.PI / 2), PALE, { at: [x + s * 0.55, 0.93, z - 0.06], rot: [0, 0, s > 0 ? Math.PI : -Math.PI / 2] });
  }
  clad(b, 'tile', G.prism(0.86, 0.3, 1.66), TILE, { at: [x, 0.92, z - 0.95], to: '#d98a66' });
  box(n, '#8c8070', x, 0.11, z + 0.012, 1.44, 0.1, 0.04, '#b0a492');
  box(b, CREAM, x, 0.79, z - 0.05, 1.5, 0.05, 0.22, PALE);
  // the portal
  for (const s of [-1, 1]) {
    box(n, CREAM, x + s * 0.17, 0.32, z + 0.03, 0.055, 0.52, 0.06, PALE);
    box(n, PALE, x + s * 0.17, 0.59, z + 0.035, 0.08, 0.03, 0.08);
  }
  opening(n, x, 0.07, z, 0.22, 0.46, { frame: CREAM, dark: '#4a2a1a', to: '#86542f' });
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) box(n, '#a06c40', x + s * 0.054, 0.14 + k * 0.09, z + 0.02, 0.07, 0.06, 0.01);
  n.add(G.extrude([[-0.24, 0], [0.24, 0], [0, 0.11]], 0.07), CREAM, { at: [x, 0.605, z + 0.035], to: PALE });
  // tower: the red base runs up through the front
  const W = 0.54,
    c = z - W / 2 + 0.03,
    f = c + W / 2;
  clad(b, 'plaster', G.box(W, 0.6, W, { base: true }), RED, { at: [x, 0.8, c], to: RED_HIGH });
  opening(n, x, 0.93, f, 0.13, 0.27, { frame: CREAM });
  const shelf = (y, w, t = 0.05) => {
    box(n, '#b9a582', x, y - t * 0.4, c, w - 0.05, t * 0.5, w - 0.05, CREAM);
    box(b, PALE, x, y + t * 0.1, c, w, t * 0.6, w);
  };
  shelf(1.42, W + 0.1, 0.06);
  // belfry of cream stone
  clad(b, 'stone', G.box(0.46, 0.5, 0.46, { base: true }), CREAM, { at: [x, 1.45, c], to: PALE });
  for (const [a, u, v] of [[0, 0, 0.23], [Math.PI / 2, 0.23, 0], [-Math.PI / 2, -0.23, 0]]) opening(n, x + u, 1.52, c + v, 0.17, 0.34, { frame: PALE, turn: a, louvres: 3 });
  for (const s of [-1, 1]) for (const e of [-1, 1]) box(n, CREAM, x + s * 0.215, 1.7, c + e * 0.215, 0.07, 0.48, 0.07, PALE);
  shelf(1.97, 0.58, 0.07);
  for (const s of [-1, 1]) for (const e of [-1, 1]) n.add(G.lathe([[0.02, 0], [0.032, 0.03], [0.012, 0.075], [0, 0.11]], 7), CREAM, { at: [x + s * 0.24, 2.0, c + e * 0.24], to: PALE });
  // clock stage, eight-sided
  const eight = (r0, r1, h, y, low, high, to = b) => to.add(G.cyl(r1, r0, h, 8, { base: true }), low, { at: [x, y, c], rot: [0, Math.PI / 8, 0], to: high });
  eight(0.235, 0.22, 0.34, 2.0, CREAM, PALE);
  for (const a of [0, Math.PI / 2, -Math.PI / 2]) clock(n, x + Math.sin(a) * 0.215, 2.18, c + Math.cos(a) * 0.215, 0.095, a);
  eight(0.27, 0.25, 0.04, 2.34, PALE, PALE);
  eight(0.23, 0.13, 0.12, 2.38, '#6f6a48', '#a39c70');
  // open lantern, spire and cross
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    n.add(G.cyl(0.013, 0.016, 0.2, 6, { base: true }), CREAM, { at: [x + Math.sin(a) * 0.105, 2.5, c + Math.cos(a) * 0.105], to: PALE });
  }
  eight(0.05, 0.05, 0.2, 2.5, '#5a5048', '#7a6c5e', n);
  eight(0.14, 0.13, 0.03, 2.7, PALE, PALE);
  eight(0.12, 0.008, 0.52, 2.73, '#4f5a64', '#93a2ac');
  cross(n, x, 3.23, c, 1.05);
  // a wrought lamp each side of the door
  for (const s of [-1, 1]) {
    rod(n, [x + s * 0.27, 0.42, z], [x + s * 0.27, 0.45, z + 0.08], 0.006, '#2b2f36');
    box(n, '#ffe2a0', x + s * 0.27, 0.41, z + 0.08, 0.03, 0.045, 0.03, null, 'glow');
  }
}

/** A red and white lattice mast on y. */
export function mast(n, x, y, z, h) {
  const r = h * 0.075,
    steps = 7,
    at = (k, i) => {
      const t = r * (1 - k * 0.86);
      return [x + [-t, t, t, -t][i], y + k * h, z + [t, t, -t, -t][i]];
    };
  for (let j = 0; j < steps; j++) {
    const tone = j % 2 ? '#f8f4ee' : '#e03a28';
    for (let i = 0; i < 4; i++) {
      rod(n, at(j / steps, i), at((j + 1) / steps, i), 0.0075, tone);
      if (i < 2) rod(n, at(j / steps, i), at((j + 1) / steps, (i + 1) % 4), 0.005, tone);
      rod(n, at(j / steps, i), at(j / steps, (i + 1) % 4), 0.005, tone);
    }
  }
  n.add(G.cyl(0.005, 0.005, h * 0.2, 4, { base: true }), '#eceff1', { at: [x, y + h, z], mat: 'metal' });
  for (const [k, s] of [[0.5, 1], [0.68, -1]]) dish(n, x + s * r * 0.8, y + h * k, z + r * 0.6, h * 0.075, s * 0.5);
  return [x, y + h * 1.22, z];
}

function dish(n, x, y, z, r, turn) {
  n.add(G.dome(r, 10, 3), '#c4ccd2', { at: [x, y, z], rot: [-Math.PI / 2, 0, turn], scale: [1, 0.45, 1], to: '#ffffff' });
  n.add(G.cyl(r * 0.98, r * 0.98, 0.004, 10), '#f8fafb', { at: [x + Math.sin(turn) * 0.004, y, z + 0.004], rot: [Math.PI / 2, 0, -turn] });
  n.add(G.cyl(0.004, 0.004, r * 1.2, 4, { base: true }), '#707a84', { at: [x, y, z], rot: [Math.PI / 2, 0, -turn] });
}

export function entel(b, n, x, z) {
  const GREY = '#c2b7a4',
    PALE_GREY = '#ece4d4';
  box(b, '#cbbfa9', x, 0.24, z, 1.1, 0.48, 0.8, '#e8dec9');
  for (let i = 0; i < 9; i++) box(n, '#3f5a74', x + (i / 8 - 0.5) * 0.96, 0.26, z + 0.402, 0.085, 0.3, 0.01, '#9cc4dc');
  box(n, '#fbf4e6', x, 0.49, z, 1.18, 0.05, 0.88);
  // the shaft: concrete ribs round a core
  clad(b, 'concrete', G.cyl(0.115, 0.17, 2.35, 12, { base: true }), GREY, { at: [x, 0.5, z], to: PALE_GREY });
  for (let i = -2; i < 3; i++) {
    const a = i * 0.62;
    rod(n, [x + Math.sin(a) * 0.172, 0.5, z + Math.cos(a) * 0.172], [x + Math.sin(a) * 0.12, 2.85, z + Math.cos(a) * 0.12], 0.015, PALE_GREY);
  }
  for (let i = 0; i < 6; i++) box(n, '#3b4654', x, 0.85 + i * 0.3, z + 0.166 - i * 0.007, 0.03, 0.1, 0.01);
  // platforms: lipped rings, railings, and dishes looking out over the city
  let y = 2.45;
  [[0.36, 5], [0.46, 7], [0.46, 7], [0.4, 6], [0.3, 5]].forEach(([r, k], i) => {
    clad(b, 'concrete', G.cyl(r, r * 0.76, 0.075, 22, { base: true }), GREY, { at: [x, y, z], to: PALE_GREY });
    n.add(G.cyl(r + 0.012, r + 0.012, 0.03, 22), '#fbf6ea', { at: [x, y + 0.085, z] });
    n.add(G.cyl(0.18, 0.18, 0.2, 14, { base: true }), '#5b7186', { at: [x, y + 0.09, z], to: '#9fb8c8' });
    n.add(G.torus(r - 0.005, 0.006, 3, 22), '#e8ecee', { at: [x, y + 0.155, z], rot: [Math.PI / 2, 0, 0] });
    for (let j = 0; j < 9; j++) {
      const a = (j / 8 - 0.5) * 3;
      box(n, '#e8ecee', x + Math.sin(a) * (r - 0.005), y + 0.125, z + Math.cos(a) * (r - 0.005), 0.007, 0.06, 0.007);
    }
    for (let j = 0; j < k; j++) {
      const a = ((j + 0.5) / k - 0.5) * 2.7 + (i % 2) * 0.1;
      dish(n, x + Math.sin(a) * (r - 0.05), y + 0.185, z + Math.cos(a) * (r - 0.05), 0.048 + ((i + j) % 3) * 0.012, a);
    }
    y += 0.265;
  });
  b.add(G.cyl(0.07, 0.12, 0.2, 10, { base: true }), GREY, { at: [x, y - 0.17, z], to: PALE_GREY });
  return mast(n, x, y, z, 0.95);
}
