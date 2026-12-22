/**
 * The Palacio de Aguas Corrientes: the waterworks dressed as a palace in glazed
 * tiles. Celadon panels between rusticated cream pilasters, terracotta bands,
 * the shields of the provinces, round windows, slate mansards with dormers and
 * iron cresting, domed corner pavilions, and the great silver dome with its
 * belvedere over the entrance; with the garden railing in front. The front
 * stands on z = 0, 3.9 units wide. Uses kit.js, ./parts.js and ../shared/.
 */
import { THREE, G } from '../../kit.js';
import { archPane, mix, pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { cornice, win } from './parts.js';
import { section } from './rods.js';

const CREAM = '#d9bf8c',
  IVORY = '#ffeec8',
  JADE = '#6fae9c',
  JADE_LIGHT = '#a9d8c4',
  TERRA = '#b4502e',
  ORANGE = '#e08050',
  BLUE = '#3565a8',
  SLATE = '#46526a',
  SILVER = '#8c98a6',
  SILVER_LIGHT = '#d6dee4',
  BROWN = '#7c4632',
  GOLD = '#eabc50';
const Y1 = 0.62, // floors of the upper storeys and the eaves
  Y2 = 1.22,
  TOP = 1.5;

// A shield of a province under its little crown.
function shield(b, x, y, z, s, i) {
  const c = [BLUE, '#4c9a78', '#c8442e', '#74b4e4'][i % 4];
  b.add(pane(0.14 * s, 0.17 * s), IVORY, { at: [x, y, z] });
  b.add(G.lathe([[0.058, 0], [0.05, 0.012], [0, 0.02]], 9), c, { at: [x, y, z + 0.002], rot: [Math.PI / 2, 0, 0], scale: [s, 1, s * 1.25], to: mix(c, '#ffffff', 0.4) });
  b.add(pane(0.075 * s, 0.03 * s), '#fff6dc', { at: [x, y - 0.012 * s, z + 0.022] });
  b.add(G.sphere(0.024 * s, 6, 4), GOLD, { at: [x, y + 0.085 * s, z + 0.012] });
}

// A cream pilaster of alternating blocks, with a console on its foot.
function pier(b, x, y0, y1, w, z, n = 6) {
  box(b, CREAM, x, (y0 + y1) / 2, z + 0.02, w, y1 - y0, 0.05, IVORY);
  for (let i = 0; i < n; i++) b.add(pane(w - 0.012, (y1 - y0) / n - 0.018), i % 2 ? '#e2c68c' : '#cfae78', { at: [x, y0 + ((i + 0.5) / n) * (y1 - y0), z + 0.048], to: IVORY });
}

// A round window in a brown and blue frame.
function porthole(b, x, y, z, r) {
  b.add(G.torus(r, r * 0.24, 4, 11), BROWN, { at: [x, y, z + 0.01], to: '#c07c50' });
  b.add(G.cyl(r, r, 0.006, 14), '#34445a', { at: [x, y, z + 0.008], rot: [Math.PI / 2, 0, 0], to: '#90aec4' });
  for (const a of [0, Math.PI / 2]) b.add(pane(r * 2, 0.007), IVORY, { at: [x, y, z + 0.014], rot: [0, 0, a] });
  for (let i = 0; i < 4; i++) b.add(pane(0.028, 0.028), IVORY, { at: [x + r * 1.2 * Math.cos((i * Math.PI) / 2), y + r * 1.2 * Math.sin((i * Math.PI) / 2), z + 0.03] });
}

// One bay of a wing between two pilasters; `i` alternates windows and roundels.
function bay(b, x, w, z, i, rand) {
  // ground floor: arched windows in a base of ochre blocks
  win(b, x, 0.2, w * 0.42, 0.29, rand, { z, arch: true, frame: BROWN, trim: IVORY, edge: 0.034, rows: 3 });
  for (const e of [-1, 1]) box(b, TERRA, x + e * w * 0.37, 0.34, z + 0.012, w * 0.1, 0.14, 0.02, ORANGE);
  box(b, TERRA, x, 0.135, z + 0.012, w * 0.72, 0.045, 0.02, ORANGE);
  // first floor: celadon tiles with a tall window or a roundel
  for (let k = 1; k < 7; k++) b.add(pane(w, 0.005), '#588e80', { at: [x, Y1 + 0.06 + k * 0.066, z + 0.003] });
  if (i % 2 === 0) {
    win(b, x, Y1 + 0.13, w * 0.32, 0.36, rand, { z, arch: true, frame: '#5c3428', trim: '#a8603c', edge: 0.03, rows: 4 });
    box(b, IVORY, x, Y1 + 0.1, z + 0.02, w * 0.5, 0.025, 0.05);
  } else {
    porthole(b, x, Y1 + 0.36, z, 0.066);
    b.add(G.extrude([[-0.075, 0], [0.075, 0], [0.04, -0.07], [0, -0.1], [-0.04, -0.07]], 0.02), CREAM, { at: [x, Y1 + 0.24, z + 0.01], to: IVORY });
  }
  // second floor: terracotta panels and small paired lights
  box(b, TERRA, x, Y2 + 0.05, z + 0.012, w * 0.86, 0.05, 0.02, ORANGE);
  for (const e of [-1, 0, 1]) win(b, x + e * w * 0.27, Y2 + 0.1, w * 0.15, 0.12, rand, { z, arch: true, frame: IVORY, trim: e ? IVORY : BLUE, edge: 0.016, rows: 1, cols: 1, sill: false });
}

function wall(b, x0, x1, z, d, top = TOP) {
  const w = x1 - x0,
    x = (x0 + x1) / 2;
  clad(b, 'stone', G.box(w, Y1 - 0.08, d), '#b98c58', { at: [x, 0.08 + (Y1 - 0.08) / 2, z - d / 2], to: '#eccd92' });
  b.add(G.box(w, Y2 - Y1, d), JADE, { at: [x, (Y1 + Y2) / 2, z - d / 2], to: JADE_LIGHT });
  b.add(G.box(w, top - Y2, d), CREAM, { at: [x, (Y2 + top) / 2, z - d / 2], to: IVORY });
  // string courses: cream, terracotta, a line of blue tiles
  for (const y of [Y1, Y2]) {
    box(b, IVORY, x, y, z + 0.02, w + 0.02, 0.05, 0.08);
    box(b, TERRA, x, y + 0.042, z + 0.012, w, 0.034, 0.04, ORANGE);
    const n = Math.round(w / 0.075);
    for (let i = 0; i < n; i++) b.add(pane(0.036, 0.026), i % 2 ? BLUE : '#3c8a68', { at: [x0 + ((i + 0.5) / n) * w, y - 0.042, z + 0.014] });
  }
}

function dormer(b, x, y, z) {
  b.add(G.box(0.19, 0.2, 0.2), CREAM, { at: [x, y + 0.1, z - 0.08], to: IVORY });
  porthole(b, x, y + 0.115, z + 0.022, 0.044);
  b.add(G.extrude([[-0.125, 0], [0.125, 0], [0.07, 0.06], [0, 0.095], [-0.07, 0.06]], 0.24), TERRA, { at: [x, y + 0.2, z - 0.08], to: ORANGE });
  b.add(G.sphere(0.018, 6, 4), GOLD, { at: [x, y + 0.31, z + 0.03] });
  for (const e of [-1, 1]) b.add(G.lathe([[0.016, 0], [0.02, 0.05], [0.006, 0.08], [0.013, 0.1], [0, 0.12]], 6), IVORY, { at: [x + e * 0.135, y, z + 0.01] });
}

// Iron cresting along the ridge from x0 to x1.
function crest(b, x0, x1, y, z) {
  const n = Math.round((x1 - x0) / 0.065);
  box(b, '#2c3442', (x0 + x1) / 2, y + 0.03, z, x1 - x0, 0.008, 0.01);
  for (let i = 0; i <= n; i++) b.add(G.cone(0.009, i % 2 ? 0.055 : 0.085, 3), '#2c3442', { at: [x0 + (i / n) * (x1 - x0), y + 0.035, z] });
}

// A square dome with a bulge: four curved sides, ribs and a course line.
function squareDome(b, x, y, z, w, d, h, tw, td, low, high, skin = 'slate') {
  const rings = 7,
    at = (k) => {
      const u = Math.cos(k * 1.32),
        v = Math.sin(k * 1.32) / Math.sin(1.32),
        e = Math.cos(1.32),
        s = (u - e) / (1 - e);
      return [tw + (w - tw) * s, h * v, td + (d - td) * s];
    };
  for (let i = 0; i < rings; i++) {
    const [w0, y0, d0] = at(i / rings),
      [w1, y1, d1] = at((i + 1) / rings);
    const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(),
      p = g.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const up = p.getY(j) > 0;
      p.setXYZ(j, p.getX(j) * (up ? w1 : w0), up ? y1 : y0, p.getZ(j) * (up ? d1 : d0));
    }
    g.computeVertexNormals();
    clad(b, skin, g, mix(low, high, i / rings), { at: [x, y, z], to: mix(low, high, (i + 1) / rings) });
    for (const e of [-1, 1]) b.add(G.tube([[(e * w0) / 2, y0, d0 / 2], [(e * w1) / 2, y1, d1 / 2]], 0.013, 1, 4), mix(low, '#1c2430', 0.2), { at: [x, y, z], to: high });
  }
}

function corner(b, x, z, rand) {
  const w = 0.62;
  wall(b, x - w / 2, x + w / 2, z, 0.62, TOP + 0.12);
  bay(b, x, w * 0.62, z, 0, rand);
  for (const e of [-1, 1]) {
    pier(b, x + e * (w / 2 - 0.05), Y1 + 0.06, Y2 - 0.05, 0.085, z);
    pier(b, x + e * (w / 2 - 0.05), 0.1, Y1 - 0.04, 0.085, z, 5);
    shield(b, x + e * (w / 2 - 0.05), Y2 + 0.17, z + 0.03, 0.62, e + 1);
  }
  cornice(b, x - w / 2, x + w / 2, TOP + 0.12, z, CREAM, { to: IVORY, out: 0.06 });
  squareDome(b, x, TOP + 0.2, z - 0.31, w, 0.62, 0.42, 0.2, 0.2, SLATE, '#8c9ab0');
  dormer(b, x, TOP + 0.22, z + 0.0);
  b.add(G.box(0.24, 0.03, 0.24), IVORY, { at: [x, TOP + 0.63, z - 0.31] });
  b.add(G.lathe([[0.07, 0], [0.07, 0.08], [0.09, 0.09], [0.04, 0.15], [0.012, 0.2], [0.006, 0.33], [0, 0.34]], 8), SILVER, { at: [x, TOP + 0.64, z - 0.31], to: GOLD });
}

function centre(b, rand) {
  const z = 0.13,
    w = 1.16,
    top = TOP + 0.04;
  wall(b, -w / 2, w / 2, z, 0.9, top);
  // the entrance under its pediment, with lamps and steps
  b.add(archPane(0.4, 0.46), IVORY, { at: [0, 0.09, z + 0.006] });
  b.add(archPane(0.3, 0.41), BROWN, { at: [0, 0.09, z + 0.012] });
  b.add(archPane(0.25, 0.37), '#2c2024', { at: [0, 0.09, z + 0.016], to: '#6c5444' });
  for (let i = -2; i <= 2; i++) b.add(pane(0.008, 0.33), GOLD, { at: [i * 0.045, 0.26, z + 0.02] });
  b.add(G.extrude([[-0.27, 0], [0.27, 0], [0, 0.11]], 0.06), TERRA, { at: [0, 0.545, z + 0.03], to: ORANGE });
  for (const e of [-1, 1]) {
    win(b, e * 0.37, 0.17, 0.15, 0.3, rand, { z, arch: true, frame: BROWN, trim: IVORY, edge: 0.026 });
    box(b, '#2c3442', e * 0.25, 0.4, z + 0.05, 0.02, 0.07, 0.02);
    b.add(G.box(0.045, 0.06, 0.045), '#ffe4a0', { at: [e * 0.25, 0.44, z + 0.08] });
  }
  // first floor: the great arched window between tall lights and roundels
  b.add(archPane(0.36, 0.54), BROWN, { at: [0, Y1 + 0.07, z + 0.006] });
  b.add(archPane(0.3, 0.5), '#c89058', { at: [0, Y1 + 0.07, z + 0.01] });
  win(b, 0, Y1 + 0.07, 0.24, 0.45, rand, { z: z + 0.006, arch: true, frame: IVORY, trim: null, rows: 3, cols: 3 });
  b.add(pane(0.3, 0.03), IVORY, { at: [0, Y1 + 0.34, z + 0.03] });
  for (const e of [-1, 1]) {
    b.add(G.cyl(0.014, 0.017, 0.3, 7, { base: true }), CREAM, { at: [e * 0.045, Y1 + 0.07, z + 0.035], to: IVORY });
    win(b, e * 0.355, Y1 + 0.08, 0.11, 0.26, rand, { z, frame: BROWN, trim: IVORY, edge: 0.02 });
    porthole(b, e * 0.355, Y1 + 0.45, z, 0.05);
    for (const u of [0.24, 0.51]) {
      pier(b, e * u, Y1 + 0.06, Y2 - 0.05, 0.085, z);
      pier(b, e * u, 0.1, Y1 - 0.04, 0.085, z, 5);
      b.add(G.lathe([[0.03, 0], [0.012, 0.015], [0.034, 0.05], [0.02, 0.075], [0, 0.08]], 6), CREAM, { at: [e * u, Y1 + 0.065, z + 0.08], to: IVORY });
    }
    shield(b, e * 0.51, Y2 + 0.17, z + 0.03, 0.95, e + 2);
    for (const u of [0.13, 0.24, 0.35]) box(b, u === 0.24 ? BLUE : TERRA, e * u, Y2 + 0.16, z + 0.012, 0.07, 0.12, 0.02, u === 0.24 ? '#6ca0d8' : ORANGE);
  }
  shield(b, 0, Y2 + 0.17, z + 0.03, 1.0, 3);
  cornice(b, -w / 2, w / 2, top, z, CREAM, { to: IVORY });
  // the attic: paired lights between stout piers with urns
  const a = top + 0.09;
  b.add(G.box(w - 0.04, 0.32, 0.5), CREAM, { at: [0, a + 0.16, z - 0.27], to: IVORY });
  win(b, 0, a + 0.06, 0.1, 0.2, rand, { z: z - 0.02, arch: true, frame: BROWN, trim: IVORY });
  for (const e of [-1, 1]) {
    for (const u of [0.31, 0.41]) win(b, e * u, a + 0.05, 0.065, 0.18, rand, { z: z - 0.02, arch: true, frame: BROWN, trim: '#a8603c', edge: 0.016, cols: 1 });
    for (const [u, h] of [[0.52, 0.42], [0.21, 0.36]]) {
      pier(b, e * u, a, a + h, 0.09, z - 0.02, 4);
      box(b, IVORY, e * u, a + h, z + 0.01, 0.13, 0.03, 0.12);
      b.add(G.lathe([[0.03, 0], [0.012, 0.02], [0.034, 0.05], [0.02, 0.08], [0, 0.11]], 7), TERRA, { at: [e * u, a + h + 0.015, z + 0.01], to: ORANGE });
    }
  }
  cornice(b, -w / 2 + 0.04, w / 2 - 0.04, a + 0.32, z - 0.04, CREAM, { to: IVORY, out: 0.04 });
  // the crest with the arms of the republic, before the great dome
  const y = a + 0.4;
  b.add(G.extrude([[-0.15, 0], [0.15, 0], [0.14, 0.17], [0.08, 0.25], [0, 0.29], [-0.08, 0.25], [-0.14, 0.17]], 0.1), CREAM, { at: [0, y, z - 0.06], to: IVORY });
  shield(b, 0, y + 0.13, z + 0.0, 1.05, 3);
  squareDome(b, 0, y - 0.02, z - 0.42, w - 0.08, 0.78, 0.6, 0.62, 0.44, SILVER, SILVER_LIGHT);
  // the belvedere: a gallery of little arches under a cornice, cresting, masts
  const t = y + 0.58;
  box(b, SLATE, 0, t + 0.02, z - 0.42, 0.74, 0.05, 0.54, SILVER);
  b.add(G.box(0.62, 0.17, 0.42), '#3c4656', { at: [0, t + 0.12, z - 0.42], to: '#66748a' });
  for (let i = 0; i < 7; i++) {
    b.add(archPane(0.05, 0.11), IVORY, { at: [-0.255 + i * 0.085, t + 0.06, z - 0.207] });
    b.add(archPane(0.034, 0.095), '#28303e', { at: [-0.255 + i * 0.085, t + 0.06, z - 0.204] });
  }
  box(b, '#3c4656', 0, t + 0.22, z - 0.42, 0.72, 0.035, 0.52, SILVER);
  crest(b, -0.34, 0.34, t + 0.22, z - 0.18);
  for (const e of [-1, 1]) b.add(G.cone(0.01, 0.2, 4), '#2c3442', { at: [e * 0.33, t + 0.32, z - 0.42] });
  return [0, t + 0.24, z - 0.42];
}

/** Returns the foot of the flag staff on the belvedere. */
export function aguas(b, rand) {
  const W = 3.9;
  clad(b, 'stone', G.box(W + 0.16, 0.1, 1.7), '#8f8478', { at: [0, 0.05, -0.7], to: '#c4b8a8' });
  wall(b, -W / 2, W / 2, 0, 1.3);
  for (const e of [-1, 1]) {
    const from = 0.6,
      n = 3,
      dx = (W / 2 - 0.62 - from) / n;
    for (let i = 0; i < n; i++) bay(b, e * (from + (i + 0.5) * dx), dx, 0, i + 1, rand);
    for (let i = 0; i <= n; i++) {
      const x = e * (from + i * dx);
      pier(b, x, Y1 + 0.06, Y2 - 0.05, 0.07, 0);
      pier(b, x, 0.1, Y1 - 0.04, 0.07, 0, 5);
      if (i && i < n) shield(b, x, Y2 + 0.17, 0.02, 0.6, i + e);
    }
    const [x0, x1] = [Math.min(e * from, e * (W / 2 - 0.62)), Math.max(e * from, e * (W / 2 - 0.62))];
    cornice(b, x0, x1, TOP, 0, CREAM, { to: IVORY, out: 0.05 });
    // parapet of terracotta panels, dormers, mansard and its cresting
    for (let i = 0; i < 5; i++) box(b, i % 2 ? IVORY : TERRA, x0 + ((i + 0.5) / 5) * (x1 - x0), TOP + 0.12, -0.02, (x1 - x0) / 5 - 0.01, 0.07, 0.05, i % 2 ? IVORY : ORANGE);
    clad(b, 'slate', section([[0.02, 0], [-1.3, 0], [-1.2, 0.4], [-0.27, 0.4], [-0.1, 0.22]], x1 - x0 + 0.1), SLATE, { at: [(x0 + x1) / 2, TOP + 0.09, 0], to: '#98a4b8' });
    b.add(G.box(x1 - x0 + 0.1, 0.02, 0.9), SILVER, { at: [(x0 + x1) / 2, TOP + 0.49, -0.75] });
    for (let i = 0; i < 2; i++) dormer(b, e * (from + (i + 0.5) * dx * 1.5), TOP + 0.1, 0.0);
    crest(b, x0, x1, TOP + 0.49, -0.33);
    corner(b, e * (W / 2 - 0.31), 0.06, rand);
  }
  const staff = centre(b, rand);
  // steps, and the garden railing on a granite kerb between tiled posts
  for (let i = 0; i < 3; i++) box(b, '#b8ac9c', 0, 0.02 + i * 0.032, 0.36 - i * 0.07, 0.62 - i * 0.06, 0.036, 0.1, '#e4dac8');
  for (const e of [-1, 1]) {
    const [x0, x1] = [0.42, W / 2 + 0.12],
      n = 5;
    box(b, '#8f8478', (e * (x0 + x1)) / 2, 0.035, 0.62, x1 - x0, 0.07, 0.08, '#c4b8a8');
    for (const v of [0.12, 0.27]) box(b, '#2c3442', (e * (x0 + x1)) / 2, v, 0.62, x1 - x0, 0.01, 0.012);
    for (let i = 0; i < 30; i++) b.add(pane(0.009, 0.24), '#2c3442', { at: [e * (x0 + ((i + 0.5) / 30) * (x1 - x0)), 0.18, 0.62] });
    for (let i = 0; i <= n; i++) {
      const x = e * (x0 + (i / n) * (x1 - x0));
      box(b, CREAM, x, 0.17, 0.62, 0.07, 0.34, 0.07, IVORY);
      box(b, JADE, x, 0.18, 0.657, 0.036, 0.16, 0.006, JADE_LIGHT);
      b.add(G.sphere(0.034, 7, 5), TERRA, { at: [x, 0.37, 0.62], to: ORANGE });
    }
  }
  return staff;
}
