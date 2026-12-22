/**
 * Saint-Pierre Cathedral above the flower clock: two square belfries with
 * tiled roofs, the green copper spire between them, the nave roof, the porch
 * with its rose window, and the buttressed aisles.
 * Drawn around x = 0 with the facade on z = 0, from kit.js geometry.
 */
import { G, mulberry } from '../../kit.js';
import { pane, archPane } from '../shared/shapes.js';

const STONE = '#dfbe94',
  LIGHT = '#ffe6c4',
  TRIM = '#fff0d8',
  SHADE = '#bfa37a',
  DARK = '#3b352f';
const TILE = '#80604c',
  TILE_LIGHT = '#a98469';
const COPPER = '#46966f',
  COPPER_LIGHT = '#7cc9a0',
  COPPER_DARK = '#1f6b4a';

function box(b, c, x, y, z, w, h, d, to) {
  b.add(G.box(w, h, d), c, { at: [x, y, z], to });
}
// Round-headed opening with a stone surround, on the plane z.
function lancet(b, x, y, z, w, h) {
  b.add(archPane(w + 0.075, h + 0.05), TRIM, { at: [x, y - 0.012, z + 0.004] });
  b.add(archPane(w, h), DARK, { at: [x, y, z + 0.01], to: '#6a6055' });
  box(b, TRIM, x, y - 0.02, z + 0.015, w + 0.1, 0.022, 0.04);
}
function cross(b, c, x, y, z, s = 1) {
  b.add(G.cyl(0.012 * s, 0.016 * s, 0.3 * s, 5, { base: true }), c, { at: [x, y, z] });
  box(b, c, x, y + 0.21 * s, z, 0.13 * s, 0.024 * s, 0.024 * s);
  b.add(G.sphere(0.03 * s, 6, 5), c, { at: [x, y + 0.03 * s, z] });
}
function pinnacle(b, x, y, z, w = 0.13, h = 0.28) {
  box(b, STONE, x, y + 0.06, z, w, 0.12, w, LIGHT);
  b.add(G.pyramid(w * 1.1, h), SHADE, { at: [x, y + 0.12, z], to: TRIM });
}

// A scatter of slightly darker and lighter blocks in the wall on z = 0.
function masonry(b, x, y0, y1, w, n) {
  const rand = mulberry(Math.round(x * 100) + 400);
  for (let i = 0; i < n; i++) {
    const s = 0.08 + rand() * 0.07;
    b.add(pane(s, 0.045), rand() < 0.55 ? '#ddc7a0' : '#faead0', { at: [x + (rand() - 0.5) * (w - s), y0 + Math.round((rand() * (y1 - y0)) / 0.055) * 0.055, 0.002] });
  }
}

function belfry(b, x) {
  const w = 1.1,
    eaves = 3.1,
    z = -w / 2;
  box(b, STONE, x, eaves / 2, z, w, eaves, w, LIGHT);
  masonry(b, x, 0.1, 2.9, w - 0.28, 34);
  // stepped corner buttresses
  for (const s of [-1, 1]) {
    box(b, STONE, x + s * (w / 2 - 0.06), 0.75, 0.02, 0.2, 1.5, 0.18, LIGHT);
    box(b, STONE, x + s * (w / 2 - 0.06), 1.45, 0.01, 0.17, 2.9, 0.12, LIGHT);
    b.add(G.prism(0.2, 0.09, 0.18), TRIM, { at: [x + s * (w / 2 - 0.06), 1.5, 0.02] });
  }
  for (const y of [0.74, 1.46, 2.06]) {
    box(b, TRIM, x, y, z, w + 0.1, 0.035, w + 0.1);
    box(b, SHADE, x, y - 0.03, z, w + 0.05, 0.022, w + 0.05);
  }
  for (const s of [-1, 1]) lancet(b, x + s * 0.11, 0.84, 0, 0.115, 0.32);
  lancet(b, x, 1.58, 0, 0.1, 0.33);
  // belfry openings with louvres
  for (const s of [-1, 0, 1]) {
    lancet(b, x + s * 0.185, 2.16, 0, 0.115, 0.5);
    for (let k = 0; k < 4; k++) box(b, '#7d6f60', x + s * 0.185, 2.22 + k * 0.09, 0.014, 0.11, 0.014, 0.012);
  }
  // corbel table under the eaves
  for (let k = -3; k <= 3; k++) b.add(pane(0.05, 0.05), DARK, { at: [x + k * 0.115, 2.93, 0.004] });
  box(b, TRIM, x, 3.0, z, w + 0.08, 0.035, w + 0.08);
  box(b, TRIM, x, eaves + 0.015, z, w + 0.16, 0.05, w + 0.16);
  b.add(G.pyramid(w + 0.12, 1.02), TILE, { at: [x, eaves + 0.04, z], to: TILE_LIGHT });
  // courses of tiles, and hips that catch the light
  for (let k = 1; k < 9; k++) b.add(G.cyl(1, 1, 0.012, 4), k % 2 ? '#6d4f3c' : '#8f6c55', { at: [x, eaves + 0.04 + k * 0.105, z], rot: [0, Math.PI / 4, 0], scale: [(1 - (k * 0.105) / 1.02) * 0.868, 1, (1 - (k * 0.105) / 1.02) * 0.868] });
  for (const [u, v] of [[-1, 1], [1, 1]])
    b.add(G.tube([[x + u * 0.6, eaves + 0.05, z + v * 0.6], [x, eaves + 1.06, z]], 0.016, 1, 5), TILE_LIGHT);
  box(b, TRIM, x, eaves + 0.36, z + 0.42, 0.1, 0.13, 0.1);
  b.add(pane(0.045, 0.07), DARK, { at: [x, eaves + 0.36, z + 0.473] });
  for (const [u, v] of [[-1, 0], [1, 0], [-1, -1], [1, -1]]) pinnacle(b, x + u * (w / 2), eaves, v * w, 0.13, 0.26);
  cross(b, COPPER_DARK, x, eaves + 1.03, z, 1);
}

function spire(b, x, z) {
  const oct = (r0, r1, y, h, c, to) => b.add(G.cyl(r1, r0, h, 8, { base: true }), c, { at: [x, y, z], rot: [0, Math.PI / 8, 0], to, mat: 'flat' });
  oct(0.4, 0.36, 2.0, 0.95, COPPER_DARK, COPPER);
  oct(0.4, 0.4, 2.52, 0.05, COPPER_LIGHT);
  oct(0.41, 0.41, 2.94, 0.05, COPPER_LIGHT);
  // open lantern: dark core behind eight posts
  oct(0.22, 0.22, 2.98, 0.42, '#123a2a');
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8,
      u = Math.sin(a),
      v = Math.cos(a);
    box(b, COPPER, x + u * 0.31, 3.2, z + v * 0.31, 0.06, 0.46, 0.06, COPPER_LIGHT);
    b.add(G.cone(0.04, 0.34, 6, { base: true }), COPPER, { at: [x + u * 0.36, 3.44, z + v * 0.36], to: COPPER_LIGHT });
    b.add(G.cone(0.035, 0.22, 6, { base: true }), COPPER, { at: [x + u * 0.4, 2.96, z + v * 0.4], to: COPPER_LIGHT });
    // gablets on the lower stage
    const f = (i * Math.PI) / 4;
    b.sub({ at: [x, 0, z], rot: [0, f, 0] }, (p) => p.add(archPane(0.13, 0.26), '#17513a', { at: [0, 2.6, 0.352] }));
  }
  oct(0.36, 0.34, 3.4, 0.06, COPPER_LIGHT);
  oct(0.29, 0.012, 3.44, 1.82, COPPER, COPPER_LIGHT);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    b.add(G.tube([[x + 0.29 * Math.sin(a), 3.46, z + 0.29 * Math.cos(a)], [x, 5.22, z]], 0.011, 1, 4), COPPER_LIGHT);
  }
  cross(b, COPPER_DARK, x, 5.2, z, 0.9);
}

function rose(b, x, y, z) {
  b.add(G.cyl(0.235, 0.235, 0.03, 28), DARK, { at: [x, y, z], rot: [Math.PI / 2, 0, 0] });
  b.add(G.torus(0.235, 0.028, 6, 28), TRIM, { at: [x, y, z + 0.016] });
  b.add(G.torus(0.07, 0.013, 5, 14), TRIM, { at: [x, y, z + 0.02] });
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    b.add(G.box(0.013, 0.15, 0.012), TRIM, { at: [x + 0.145 * Math.sin(a), y + 0.145 * Math.cos(a), z + 0.02], rot: [0, 0, -a] });
    const c = a + Math.PI / 12;
    b.add(G.torus(0.028, 0.008, 4, 8), TRIM, { at: [x + 0.19 * Math.sin(c), y + 0.19 * Math.cos(c), z + 0.02] });
  }
}

function porch(b, x) {
  const w = 1.02,
    z = 0.42;
  box(b, STONE, x, 0.66, z / 2, w, 1.32, z, LIGHT);
  b.add(G.prism(w + 0.02, 0.52, z), STONE, { at: [x, 1.32, z / 2], to: LIGHT });
  // tiled roof laid over the gable
  const run = w / 2 + 0.07,
    tilt = Math.atan2(0.52, w / 2);
  for (const s of [-1, 1]) {
    b.add(G.box(Math.hypot(run, 0.57), 0.04, z + 0.7), TILE_LIGHT, { at: [x + (s * run) / 2, 1.6, z / 2 - 0.33], rot: [0, 0, -s * tilt] });
    b.add(G.box(Math.hypot(run, 0.57), 0.05, 0.05), TRIM, { at: [x + (s * run) / 2, 1.61, z + 0.02], rot: [0, 0, -s * tilt] });
    box(b, STONE, x + s * (w / 2), 0.62, z, 0.13, 1.24, 0.14, LIGHT);
    b.add(G.prism(0.14, 0.08, 0.15), TRIM, { at: [x + s * (w / 2), 1.24, z] });
  }
  cross(b, TRIM, x, 1.86, z, 0.6);
  lancet(b, x, 1.43, z, 0.05, 0.15);
  box(b, TRIM, x, 0.62, z + 0.01, w, 0.035, 0.06);
  rose(b, x, 0.98, z + 0.01);
  b.sub({ at: [0, 0, z] }, (p) => masonry(p, x, 0.05, 1.2, w - 0.2, 26));
  // stepped arches round the portal
  for (const [u, h, c] of [[0.44, 0.56, TRIM], [0.37, 0.51, SHADE], [0.31, 0.47, TRIM], [0.25, 0.43, DARK]]) b.add(archPane(u, h), c, { at: [x, 0, z + 0.008 + (0.44 - u) * 0.05] });
  box(b, TRIM, x, 0.17, z + 0.03, 0.02, 0.34, 0.02);
  for (let i = 0; i < 3; i++) box(b, i % 2 ? TRIM : SHADE, x, 0.02 + i * 0.025, z + 0.22 - i * 0.05, 0.8 - i * 0.08, 0.03, 0.2);
}

export function cathedral(b) {
  // nave, transept roofs and the wall between the towers
  box(b, STONE, 0, 0.8, -1.7, 1.5, 1.6, 3.1, LIGHT);
  b.add(G.prism(1.62, 0.92, 3.0), TILE, { at: [0, 1.58, -1.6], to: TILE_LIGHT });
  b.add(G.prism(1.3, 0.72, 4.1), TILE, { at: [0, 1.62, -2.2], rot: [0, Math.PI / 2, 0], to: TILE_LIGHT });
  box(b, STONE, 0, 0.78, -2.2, 4.0, 1.66, 1.2, LIGHT);
  box(b, TRIM, 0, 1.58, -0.18, 1.4, 0.05, 0.12);
  for (const s of [-1, 1]) lancet(b, s * 0.4 - 0.12, 0.88, -0.14, 0.12, 0.42);
  belfry(b, -1.2);
  belfry(b, 1.2);
  spire(b, -0.2, -1.5);
  porch(b, 0.42);
  // aisles with their buttresses
  for (const s of [-1, 1]) {
    box(b, STONE, s * 1.98, 0.68, -1.1, 0.5, 1.36, 1.7, LIGHT);
    b.add(G.prism(1.75, 0.3, 0.56), TILE, { at: [s * 1.96, 1.36, -1.1], rot: [0, Math.PI / 2, 0], to: TILE_LIGHT });
    box(b, STONE, s * 2.18, 0.62, -0.2, 0.17, 1.24, 0.24, LIGHT);
    pinnacle(b, s * 2.18, 1.24, -0.2, 0.15, 0.36);
    lancet(b, s * 1.95, 0.5, -0.25, 0.1, 0.42);
  }
  // terrace wall in front of the towers
  for (const [x, w] of [[-1.2, 2.1], [1.6, 1.3]]) {
    box(b, STONE, x, 0.13, 0.42, w, 0.26, 0.2, LIGHT);
    box(b, TRIM, x, 0.27, 0.42, w + 0.04, 0.03, 0.24);
  }
}
