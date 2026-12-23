/**
 * The Reichstag: rusticated base, half-columns between lit windows, a temple
 * front with six columns, corner towers under slate roofs, dark roof statues
 * and Foster's glass dome glowing from inside. The front stands on z = 0,
 * centred on the temple front. Uses ./shapes.js and ../shared/; the
 * dedication is lettered by ./wall.js and the flags fly in ./skyline.js.
 */
import { THREE, G, col } from '../../kit.js';
import { box } from '../shared/streets.js';
import { addRaw, pane, sweep, shaft } from '../shared/shapes.js';
import { slope } from '../shared/roofs.js';
import { clad } from '../shared/skins.js';
import { STONE, STONE_LIGHT, TRIM, SLATE, SLATE_LIGHT, ZINC, DARK, masonry, uplit, window_, sheet } from './shapes.js';

const BASE = 0.6, // top of the rusticated base
  EAVES = 1.84,
  TOP = 2.2; // top of the main cornice
const WING = [1.3, 2.9],
  TOWER = { x: 3.72, w: 1.64, z: 0.2 };
export const POLES = [-TOWER.x, TOWER.x].map((x) => [x - 0.15, 3.62, -0.5]);
export const DEDICATION = [0, 1.955, 0.815, 1.95, 0.105]; // x, y, z, w, h of the lettering

// A dark figure with a cloak, seen against the sky.
function statue(b, x, y, z, s = 1) {
  b.sub({ at: [x, y, z], scale: s }, (p) => {
    box(p, DARK, 0, 0.02, 0, 0.13, 0.04, 0.12);
    p.add(sweep([[0, 0.03, 0, 0.055, 0.045], [0, 0.13, 0, 0.05, 0.042], [0.004, 0.2, 0, 0.058, 0.04], [0, 0.235, 0, 0.022]], 7), DARK, { to: '#4a475c' });
    p.add(G.sphere(0.028, 7, 6), '#4a475c', { at: [0, 0.265, 0] });
    p.add(sweep([[0.05, 0.2, 0, 0.016], [0.09, 0.16, 0.03, 0.014], [0.09, 0.28, 0.04, 0.008]], 5), '#3b394c');
  });
}

function halfColumn(b, x, z, r = 0.052) {
  uplit(b, G.cyl(r * 0.86, r, EAVES - BASE - 0.12, 10, { base: true }), '#ffd98a', '#f0d6b0', { at: [x, BASE + 0.06, z] });
  box(b, TRIM, x, BASE + 0.03, z, r * 2.6, 0.06, r * 2.6);
  b.add(G.cyl(r * 1.35, r * 0.9, 0.07, 8), TRIM, { at: [x, EAVES - 0.055, z] });
  box(b, TRIM, x, EAVES - 0.012, z, r * 3, 0.026, r * 2.8);
}

// Architrave, frieze, dentils and cornice along a front of width w.
function entablature(b, x, z, w, d) {
  masonry(b, STONE_LIGHT, x, EAVES + 0.05, z - d / 2 + 0.03, w, 0.1, d, TRIM);
  box(b, STONE, x, EAVES + 0.15, z - d / 2 + 0.015, w, 0.1, d, STONE_LIGHT);
  const n = Math.round(w / 0.075);
  for (let i = 0; i < n; i++) box(b, TRIM, x + ((i + 0.5) / n - 0.5) * w, EAVES + 0.22, z + 0.05, 0.036, 0.04, 0.06);
  box(b, TRIM, x, EAVES + 0.265, z - d / 2 + 0.06, w + 0.12, 0.05, d + 0.08);
  box(b, STONE_LIGHT, x, EAVES + 0.32, z - d / 2 + 0.085, w + 0.17, 0.06, d + 0.13, TRIM);
}

function wing(b, s) {
  const [x0, x1] = WING,
    dx = (x1 - x0) / 4;
  for (let i = 0; i < 4; i++) {
    const x = s * (x0 + (i + 0.5) * dx);
    window_(b, x, BASE + 0.1, 0, 0.2, 0.44, { arch: true, rows: 3 });
    window_(b, x, BASE + 0.75, 0, 0.19, 0.31, { lit: i !== 2 || s < 0 });
    box(b, TRIM, x, BASE + 1.085, 0.02, 0.24, 0.026, 0.06);
    box(b, STONE_LIGHT, x, BASE + 0.655, 0.012, 0.22, 0.05, 0.03);
    window_(b, x, 0.2, 0.03, 0.15, 0.17, { lit: (i + (s > 0)) % 3 !== 1, rows: 1, sill: false });
  }
  for (let i = 0; i <= 4; i++) halfColumn(b, s * (x0 + i * dx), 0.045);
  // parapet, its statues and the blue skylights behind them
  masonry(b, STONE_LIGHT, s * 2.1, TOP + 0.06, -0.02, 1.62, 0.09, 0.07, TRIM);
  sheet(b, [s * 2.1 - 0.82, s * 2.1 + 0.82], [TOP + 0.08, -0.14], [s * 2.1 - 0.82, s * 2.1 + 0.82], [TOP + 0.34, -0.72], '#4a6596', '#7f9cc8', 9);
  for (const x of [1.6, 2.1, 2.6]) statue(b, s * x, TOP + 0.1, 0.0, 0.82);
}

function tower(b, s) {
  const { w, z } = TOWER,
    x = s * TOWER.x;
  b.sub({ at: [x, 0, z] }, (p) => {
    masonry(p, STONE, 0, TOP / 2, -0.9, w, TOP, 1.8, STONE_LIGHT);
    masonry(p, STONE, 0, BASE / 2, -0.88, w + 0.06, BASE, 1.84, STONE_LIGHT);
    for (const e of [-1, 1]) {
      // paired pilasters on the corners
      for (const u of [0.72, 0.46]) halfColumn(p, e * u, 0.03, 0.06);
      box(p, '#5d3e3a', e * (w / 2 + 0.003), 1.3, -0.95, 0.01, 0.5, 0.2);
    }
    window_(p, 0, BASE + 0.08, 0.004, 0.5, 0.42, { cols: 4, rows: 3 });
    box(p, STONE_LIGHT, 0, BASE + 0.555, 0.03, 0.54, 0.05, 0.08, TRIM);
    window_(p, 0, BASE + 0.64, 0.004, 0.5, 0.48, { arch: true, cols: 4, rows: 3 });
    p.add(G.box(0.07, 0.09, 0.05), TRIM, { at: [0, BASE + 1.11, 0.02] });
    for (const e of [-0.3, 0.3]) window_(p, e, 0.2, 0.034, 0.17, 0.17, { rows: 1, sill: false, lit: e * s > 0 });
    entablature(p, 0, 0, w, 1.8);
    // the upper storey
    const h = 0.86,
      W = 1.24;
    masonry(p, STONE, 0, TOP + h / 2, -0.8, W, h, 1.24, STONE_LIGHT);
    masonry(p, STONE_LIGHT, 0, TOP + 0.09, -0.8, W + 0.09, 0.14, 1.33, TRIM);
    for (const e of [-1, 0, 1]) window_(p, e * 0.31, TOP + 0.33, -0.178, 0.14, 0.36, { arch: true, lit: e + s !== 0 || e === 0, rows: 3 });
    for (let k = 0; k < 3; k++) box(p, '#4a3c48', -s * (W / 2 + 0.004), TOP + 0.5, -0.5 - k * 0.3, 0.012, 0.32, 0.12);
    for (const e of [-1, 1]) box(p, TRIM, e * (W / 2 - 0.07), TOP + 0.5, -0.17, 0.1, 0.68, 0.03);
    box(p, TRIM, 0, TOP + h, -0.8, W + 0.16, 0.05, 1.4);
    box(p, STONE_LIGHT, 0, TOP + h + 0.045, -0.8, W + 0.23, 0.04, 1.47, TRIM);
    // slate roof with round dormers and an iron crest
    clad(p, 'slate', slope(W + 0.12, 1.34, 0.3, 0.13), SLATE, { at: [0, TOP + h + 0.06, -0.8], to: SLATE_LIGHT });
    box(p, SLATE, 0, TOP + h + 0.375, -0.8, W - 0.1, 0.04, 1.12);
    for (const e of [-0.36, 0, 0.36]) {
      p.add(G.cyl(0.07, 0.07, 0.14, 12), SLATE_LIGHT, { at: [e, TOP + h + 0.17, -0.18], rot: [Math.PI / 2, 0, 0] });
      p.add(new THREE.CircleGeometry(0.045, 12), '#ffb93c', { at: [e, TOP + h + 0.17, -0.105], mat: 'glow' });
    }
    for (const e of [-1, 1]) for (const v of [-0.22, -1.38]) p.add(G.cone(0.05, 0.16, 6, { base: true }), DARK, { at: [e * (W / 2 - 0.02), TOP + h + 0.1, v] });
    for (let i = -7; i <= 7; i++) p.add(G.box(0.01, 0.055, 0.01), DARK, { at: [i * 0.075, TOP + h + 0.42, -0.26] });
    box(p, DARK, 0, TOP + h + 0.45, -0.26, 1.1, 0.01, 0.012);
    for (const e of [-1, 1]) statue(p, e * 0.64, TOP + 0.03, -0.02, 1.2);
  });
}

function templeFront(b) {
  const z = 0.68;
  for (let i = 0; i < 6; i++) masonry(b, STONE_LIGHT, 0, 0.03 + i * 0.06, 0.66 - i * 0.075, 2.7 - i * 0.03, 0.06, 0.9, TRIM);
  // the hall behind the columns, with five tall windows
  uplit(b, pane(2.4, EAVES - 0.36), '#d98f45', '#7d5f54', { at: [0, (EAVES + 0.36) / 2, 0.012] });
  for (let i = -2; i <= 2; i++) window_(b, i * 0.42, 0.38, 0.016, 0.28, 1.34, { arch: true, cols: 3, rows: 6, sill: false });
  for (let i = 0; i < 6; i++) {
    const x = -1.05 + i * 0.42;
    box(b, TRIM, x, 0.39, z, 0.2, 0.06, 0.2);
    b.add(G.torus(0.078, 0.02, 5, 14), TRIM, { at: [x, 0.435, z], rot: [Math.PI / 2, 0, 0] });
    uplit(b, shaft(0.078, 0.066, EAVES - 0.61, 11), '#ffe6a0', '#f4dab4', { at: [x, 0.44, z] });
    // Corinthian capital: two rows of leaves under a slab
    b.add(G.cyl(0.092, 0.062, 0.13, 10), STONE_LIGHT, { at: [x, EAVES - 0.105, z], to: TRIM });
    for (let k = 0; k < 7; k++) {
      const a = -1.6 + k * 0.53;
      b.add(G.ico(0.02, 0), TRIM, { at: [x + 0.08 * Math.sin(a), EAVES - 0.13 + (k % 2) * 0.05, z + 0.08 * Math.cos(a)] });
    }
    box(b, TRIM, x, EAVES - 0.02, z, 0.21, 0.04, 0.21);
  }
  masonry(b, STONE, 0, EAVES + 0.12, 0.42, 2.42, 0.24, 0.75, STONE_LIGHT);
  box(b, TRIM, 0, EAVES + 0.265, 0.43, 2.62, 0.05, 0.9);
  // pediment: recessed field, coat of arms with figures, raking cornices
  const w = 1.3,
    h = 0.52,
    y = EAVES + 0.29;
  clad(b, 'berlinStone', G.prism(w * 2 - 0.1, h - 0.03, 0.72), STONE, { at: [0, y, 0.42], to: STONE_LIGHT });
  for (const s of [-1, 1]) {
    const slant = Math.atan2(h, w),
      long = Math.hypot(w, h);
    b.add(G.box(long + 0.03, 0.07, 0.92), TRIM, { at: [(s * w) / 2, y + h / 2 + 0.02, 0.44], rot: [0, 0, -s * slant] });
    b.add(G.box(long + 0.03, 0.02, 0.96), ZINC, { at: [(s * w) / 2, y + h / 2 + 0.065, 0.42], rot: [0, 0, -s * slant] });
    // standing seams down the sheets of the gable roof
    for (let i = 0; i < 9; i++) {
      const k = (i + 0.5) / 9;
      b.add(G.box(0.014, 0.014, 0.94), '#8ea6d2', { at: [s * w * k, y + h * (1 - k) + 0.088, 0.42], rot: [0, 0, -s * slant] });
    }
    for (let i = 0; i < 6; i++) {
      const t = 0.2 + i * 0.115,
        tall = 0.27 * (1 - t) + 0.05;
      b.add(G.sphere(1, 7, 6), TRIM, { at: [s * w * t, y + tall * 0.5 + 0.01, 0.79], scale: [0.04, tall * 0.5, 0.03] });
      b.add(G.sphere(0.022, 6, 5), TRIM, { at: [s * (w * t + 0.012), y + tall + 0.025, 0.8] });
    }
    // white pedestals with dark knights on either side of the gable
    masonry(b, STONE_LIGHT, s * 1.38, TOP + 0.17, 0.1, 0.26, 0.4, 0.26, TRIM);
    box(b, TRIM, s * 1.38, TOP + 0.38, 0.1, 0.32, 0.04, 0.32);
    statue(b, s * 1.38, TOP + 0.4, 0.1, 1.35);
  }
  b.add(G.cyl(0.1, 0.1, 0.05, 12), TRIM, { at: [0, y + 0.19, 0.79], rot: [Math.PI / 2, 0, 0] });
  b.add(G.torus(0.105, 0.014, 5, 16), STONE, { at: [0, y + 0.19, 0.815] });
}

const DOME = { z: -1.75, y: 2.42, r: 1.52, h: 1.96 };
// Radius and height of the glass shell, from the rim (0) to the crown (1).
const shell = (k) => [DOME.r * Math.pow(Math.cos((k * Math.PI) / 2), 0.86), DOME.h * Math.sin((k * Math.PI) / 2)];

function dome(b) {
  const { z, y, r } = DOME,
    RINGS = 8,
    RIBS = 24,
    pos = [],
    colours = [];
  // Panes coloured one by one: golden around the mirrored cone in the middle,
  // fading to the evening sky at the edges.
  const gold = col('#fff6b0'),
    amber = col('#ffbe62'),
    dusk = col('#a596e6');
  const point = (i, j) => {
    const [u, v] = shell(i / RINGS),
      a = (j / RIBS) * Math.PI * 2;
    return [u * Math.sin(a), v, u * Math.cos(a)];
  };
  for (let i = 0; i < RINGS; i++)
    for (let j = -8; j < 8; j++) {
      const [p, q, s, t] = [point(i, j), point(i, j + 1), point(i + 1, j + 1), point(i + 1, j)];
      const x = (p[0] + q[0] + s[0] + t[0]) / 4 / r,
        v = (i + 0.5) / RINGS;
      const waist = 0.26 + 0.42 * Math.abs(v - 0.42); // outline of the mirrored cone
      const inner = Math.max(0, 1 - Math.abs(x) / waist),
        ramp = Math.abs(((v * 3.2 + x * 0.45 + 10) % 1) - 0.5) < 0.13 ? 0.2 : 0;
      const c = dusk.clone().lerp(amber, Math.max(0, 1.35 - Math.abs(x) * 1.0 - v * 0.75) + ramp);
      c.lerp(gold, Math.min(1, inner * 1.9) * (1.1 - v * 0.4)).multiplyScalar(0.9 + 0.12 * Math.sin(i * 5.1 + j * 2.7));
      for (const k of [p, q, s, p, s, t]) pos.push(k[0], y + k[1], z + k[2]), colours.push(c.r, c.g, c.b);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.computeVertexNormals();
  addRaw(b, g, 'glow');
  const steel = '#6f86b8',
    bright = '#b9c6e6';
  for (let j = -8; j <= 8; j++) {
    const pts = Array.from({ length: 11 }, (_, i) => {
      const [u, v] = shell((i / 10) * 0.94),
        a = (j / RIBS) * Math.PI * 2;
      return [(u + 0.008) * Math.sin(a), y + v, z + (u + 0.008) * Math.cos(a)];
    });
    b.add(G.tube(pts, 0.019, 12, 5), steel, { to: bright });
  }
  for (let i = 0; i < RINGS; i++) {
    const [u, v] = shell(i / RINGS);
    b.add(G.torus(u + 0.012, i ? 0.014 : 0.035, 5, 48), i % 2 ? steel : bright, { at: [0, y + v, z], rot: [Math.PI / 2, 0, 0] });
  }
  b.add(G.torus(shell(0.94)[0], 0.03, 6, 24), bright, { at: [0, y + shell(0.94)[1], z], rot: [Math.PI / 2, 0, 0] });
  b.add(G.cyl(r + 0.1, r + 0.14, 0.16, 36), SLATE, { at: [0, y - 0.06, z], to: SLATE_LIGHT });
}

export function reichstag(b) {
  const W = 7.0;
  masonry(b, STONE, 0, TOP / 2, -1.6, W, TOP, 3.2, STONE_LIGHT);
  masonry(b, STONE, 0, BASE / 2, -1.57, W, BASE, 3.2, STONE_LIGHT);
  for (let i = 1; i < 6; i++) b.add(pane(W, 0.01), '#a68b7a', { at: [0, i * 0.1, 0.0335] });
  for (const s of [-1, 1]) for (let i = 1; i < 6; i++) b.add(pane(TOWER.w + 0.06, 0.01), '#a68b7a', { at: [s * TOWER.x, i * 0.1, TOWER.z + 0.036] });
  box(b, TRIM, 0, BASE, 0.03, W, 0.05, 0.12);
  entablature(b, 0, 0, W, 3.1);
  // floodlight washes up the walls
  for (const s of [-1, 1]) uplit(b, pane(1.6, EAVES - BASE), '#e39a50', '#8f7264', { at: [s * 2.1, (EAVES + BASE) / 2, 0.002] });
  for (const s of [-1, 1]) {
    wing(b, s);
    tower(b, s);
  }
  templeFront(b);
  // dark slate roof around the dome
  clad(b, 'slate', slope(6.0, 2.5, 0.34, 0.3), SLATE, { at: [0, TOP + 0.08, -1.75], to: SLATE_LIGHT });
  for (const x of [-2.35, 2.35]) {
    box(b, SLATE, x, TOP + 0.5, -1.2, 0.95, 0.12, 0.8, SLATE_LIGHT);
    b.add(G.lathe([[0.16, 0], [0.13, 0.1], [0.09, 0.14], [0.11, 0.24], [0.04, 0.32], [0, 0.42]], 8), DARK, { at: [x + 0.1, TOP + 0.55, -1.0], to: '#54526c' });
  }
  dome(b);
}
