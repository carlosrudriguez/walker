/**
 * The Palacio de La Moneda: two long wings with a rusticated ground floor, a
 * giant order of pilasters, balconies and a balustrade set with urns, and the
 * taller pavilion with its arched gate, paired columns, attic and coat of arms.
 * Through the open gate the fountain of the Patio de los Naranjos can be seen.
 * Windows are painted on the façade atlas `f`; `b` casts shadows, `n` does not.
 * Uses kit.js, ./fronts.js, ./parts.js and the shared skins, shapes and roofs.
 */
import { G, mulberry } from '../../kit.js';
import { hipped } from '../shared/roofs.js';
import { archPane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { pane } from './fronts.js';
import { balustrade, rod } from './parts.js';

const WIDE = 5.5;
const H = 1.02, // eaves of the wings
  TOP = 1.5, // eaves of the pavilion
  PW = 1.46,
  FOOT = 0.07,
  LIGHT = '#fbf3e2',
  STONE = '#e9ddc6',
  SHADE = '#c9b99e',
  TILE = '#a5543c';

// Stone front: `bays` windows on each floor, joints drawn like cut blocks.
const front = (bays, floors, seed, gate) => (c, W, HH) => {
  const rand = mulberry(seed),
    unit = HH / (floors === 3 ? TOP : H),
    dx = W / bays;
  c.fillStyle = '#ece0c9';
  c.fillRect(-8, -8, W + 16, HH + 16);
  const low = HH - unit * 0.47;
  c.fillStyle = '#ddcfb5';
  c.fillRect(-8, low, W + 16, HH);
  for (let y = low, i = 0; y < HH; y += unit * 0.068, i++) {
    c.fillStyle = 'rgba(92,74,56,0.34)';
    c.fillRect(0, y, W, 2);
    c.fillStyle = 'rgba(255,250,236,0.6)';
    c.fillRect(0, y + 2, W, 1.4);
    for (let x = (i % 2) * unit * 0.07; x < W; x += unit * 0.14) {
      c.fillStyle = 'rgba(92,74,56,0.2)';
      c.fillRect(x, y, 1.4, unit * 0.068);
    }
  }
  for (let i = 0; i < W / 5; i++) {
    const x = rand() * W,
      y = rand() * HH;
    c.fillStyle = 'rgba(96,80,66,' + (0.03 + rand() * 0.06) + ')';
    c.fillRect(x, y, 2 + rand() * 4, 8 + rand() * 30);
  }
  const storey = floors === 3 ? [0.12, 0.5, 1.1] : [0.09, 0.64];
  storey.forEach((top, i) => {
    const h = [0.25, 0.32][+(i === storey.length - 2)] * unit;
    for (let j = 0; j < bays; j++) {
      if (gate && i === 2 && Math.abs(j - (bays - 1) / 2) < 1) continue;
      const w = dx * 0.38,
        x = (j + 0.5) * dx - w / 2,
        y = top * unit + (i === storey.length - 2 ? unit * 0.08 : 0);
      pane(c, x, y, w, i === storey.length - 1 ? 0.27 * unit : h, rand, { frame: '#fbf4e4', bars: 2, glass: ['#3f566e', '#1d2c3e'] });
      if (i === storey.length - 1) {
        // iron grille on the ground floor
        c.fillStyle = 'rgba(30,28,34,0.55)';
        for (let k = 1; k < 5; k++) c.fillRect(x + (k * w) / 5, y, 1.3, 0.27 * unit);
      }
    }
  });
};

// An urn on a pedestal, as they stand along the roof.
function urn(n, x, y, z, s = 1) {
  box(n, STONE, x, y + 0.075 * s, z, 0.07 * s, 0.15 * s, 0.07 * s, LIGHT);
  n.add(G.lathe([[0.012, 0], [0.03, 0.006], [0.012, 0.022], [0.034, 0.058], [0.03, 0.078], [0.036, 0.086], [0.012, 0.096], [0, 0.125]], 8), STONE, { at: [x, y + 0.15 * s, z], scale: s, to: LIGHT });
}

function wing(b, n, f, cell, x, w, z, d) {
  f.box(cell, x, FOOT, z, w, H, d, { lo: '#ffffff' });
  const at = (u) => x + u * w,
    bays = 7,
    dx = w / bays;
  // pilasters in pairs at the ends, single between the windows
  for (let i = 0; i <= bays; i++) {
    const u = x - w / 2 + i * dx + (i === 0 ? 0.03 : i === bays ? -0.03 : 0);
    box(n, STONE, u, FOOT + 0.75, z + 0.014, 0.058, 0.47, 0.034, LIGHT);
    box(n, LIGHT, u, FOOT + 0.965, z + 0.018, 0.078, 0.032, 0.046);
    box(n, LIGHT, u, FOOT + 0.52, z + 0.018, 0.076, 0.028, 0.046);
  }
  for (let i = 0; i < bays; i++) {
    const u = x - w / 2 + (i + 0.5) * dx;
    // hood over the main window: arched and pointed in turn
    box(n, LIGHT, u, FOOT + 0.945, z + 0.02, dx * 0.56, 0.016, 0.05);
    // iron balcony on two brackets
    box(n, LIGHT, u, FOOT + 0.535, z + 0.045, dx * 0.62, 0.018, 0.09);
    for (const s of [-1, 1]) box(n, SHADE, u + s * dx * 0.22, FOOT + 0.512, z + 0.03, 0.02, 0.03, 0.05);
    box(n, '#2b3038', u, FOOT + 0.622, z + 0.086, dx * 0.6, 0.009, 0.009);
    for (let k = 0; k < 7; k++) box(n, '#2b3038', u + (k / 6 - 0.5) * dx * 0.59, FOOT + 0.583, z + 0.086, 0.005, 0.08, 0.005);
    // keystone below
    n.add(G.cyl(0.024, 0.014, 0.045, 4), LIGHT, { at: [u, FOOT + 0.375, z + 0.016], rot: [0, Math.PI / 4, 0], scale: [1, 1, 0.6] });
  }
  box(n, LIGHT, at(0), FOOT + 0.488, z + 0.012, w, 0.034, 0.05);
  // entablature with dentils, balustrade and urns
  box(n, STONE, x, FOOT + H + 0.005, z - d / 2 + 0.02, w + 0.03, 0.05, d + 0.05, LIGHT);
  for (let i = 0; i < w / 0.055; i++) box(n, LIGHT, x - w / 2 + (i + 0.5) * 0.055, FOOT + H - 0.028, z + 0.03, 0.026, 0.024, 0.03);
  box(b, LIGHT, x, FOOT + H + 0.044, z - d / 2 + 0.03, w + 0.08, 0.03, d + 0.1);
  balustrade(n, x - w / 2, x + w / 2, FOOT + H + 0.058, z + 0.03, { h: 0.12, gap: 0.052 });
  for (let i = 0; i <= bays; i++) urn(n, x - w / 2 + 0.03 + (i / bays) * (w - 0.06), FOOT + H + 0.06, z + 0.03, 0.92);
  clad(b, 'tile', hipped(w - 0.06, d - 0.16, 0.2, 0.42), TILE, { at: [x, FOOT + H + 0.05, z - d / 2 - 0.05], to: '#d48c68' });
}

function pavilion(b, n, f, x, z, d) {
  const side = f.cell(0.52, TOP, front(2, 3, 81));
  const open = 0.19; // half-width of the gate
  // the front is built round the open gate
  for (const s of [-1, 1]) {
    const w = PW / 2 - open,
      u = x + s * (open + w / 2);
    f.box(side, u, FOOT, z, w, TOP, d, { lo: '#ffffff' });
  }
  const mid = f.cell(open * 2, TOP - 0.52, front(1, 3, 82));
  f.quad(mid, [x - open, FOOT + 0.52, z], [x + open, FOOT + 0.52, z], [x + open, FOOT + TOP, z], [x - open, FOOT + TOP, z], { part: [0, 0.12, 1, 1] });
  // the gate: a ring of cut stone, open leaves, and the courtyard in the light
  box(n, '#5a4a40', x, FOOT + 0.25, z - 0.62, open * 2, 0.52, 0.02, '#8a7460');
  n.add(archPane(0.25, 0.4), '#ffe9bf', { at: [x, FOOT, z - 0.6], mat: 'glow' });
  n.add(archPane(0.25, 0.17), '#d9c39a', { at: [x, FOOT, z - 0.595] });
  for (const s of [-1, 1]) {
    n.add(G.cyl(0.012, 0.014, 0.12, 5, { base: true }), '#6b4a32', { at: [x + s * 0.09, FOOT, z - 0.55] });
    n.add(G.ico(0.062, 1), '#2f7a34', { at: [x + s * 0.09, FOOT + 0.17, z - 0.55], to: '#7cb84c' });
    for (const [u, v] of [[0.02, 0.02], [-0.03, -0.01], [0.0, 0.045]]) n.add(G.ico(0.013, 0), '#ff8a1c', { at: [x + s * 0.09 + u, FOOT + 0.17 + v, z - 0.495] });
    // door leaves folded back
    n.add(G.box(0.012, 0.42, 0.13), '#4a2c1c', { at: [x + s * 0.152, FOOT + 0.21, z - 0.07], to: '#7c4c30' });
    box(n, SHADE, x + s * 0.172, FOOT + 0.24, z - 0.3, 0.02, 0.48, 0.56, STONE);
  }
  n.add(G.cyl(0.05, 0.06, 0.05, 10, { base: true }), '#cdbf9f', { at: [x, FOOT, z - 0.5], to: LIGHT });
  n.add(G.cyl(0.012, 0.018, 0.12, 6, { base: true }), LIGHT, { at: [x, FOOT, z - 0.5] });
  n.add(G.cone(0.03, 0.07, 6, { base: true, open: true }), '#e6f6ff', { at: [x, FOOT + 0.11, z - 0.5] });
  const arch = [];
  for (let i = 0; i <= 12; i++) arch.push([0.125 * Math.cos((i / 12) * Math.PI), 0.29 + 0.125 * Math.sin((i / 12) * Math.PI)]);
  n.add(G.extrude([[0.125, 0], ...arch, [-0.125, 0], [-open - 0.005, 0], [-open - 0.005, 0.53], [open + 0.005, 0.53], [open + 0.005, 0]], 0.1), STONE, { at: [x, FOOT, z + 0.02], to: LIGHT });
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * Math.PI;
    n.add(G.box(0.05, 0.05, 0.02), i % 2 ? STONE : LIGHT, { at: [x + 0.152 * Math.cos(a), FOOT + 0.29 + 0.152 * Math.sin(a), z + 0.074], rot: [0, 0, a - Math.PI / 2] });
  }
  // columns in pairs on tall pedestals, two storeys high
  for (const u of [-0.64, -0.53, -0.27, 0.27, 0.53, 0.64]) {
    box(b, STONE, x + u, FOOT + 0.22, z + 0.07, 0.1, 0.44, 0.12, LIGHT);
    for (let k = 1; k < 5; k++) box(n, SHADE, x + u, FOOT + k * 0.085, z + 0.131, 0.1, 0.006, 0.002);
    box(n, LIGHT, x + u, FOOT + 0.45, z + 0.07, 0.115, 0.022, 0.135);
    b.add(G.cyl(0.03, 0.036, 0.68, 10, { base: true, open: true }), STONE, { at: [x + u, FOOT + 0.47, z + 0.075], to: LIGHT });
    n.add(G.torus(0.036, 0.009, 4, 10), LIGHT, { at: [x + u, FOOT + 0.475, z + 0.075], rot: [Math.PI / 2, 0, 0] });
    n.add(G.cyl(0.048, 0.03, 0.045, 8), LIGHT, { at: [x + u, FOOT + 1.165, z + 0.075] });
    box(n, LIGHT, x + u, FOOT + 1.195, z + 0.075, 0.1, 0.02, 0.1);
  }
  // balconies between them
  for (const [u, w] of [[0, 0.46], [-0.4, 0.17], [0.4, 0.17]]) {
    box(n, LIGHT, x + u, FOOT + 0.545, z + 0.08, w, 0.024, 0.16);
    for (let k = 0; k <= w / 0.032; k++) box(n, '#2b3038', x + u - w / 2 + 0.006 + k * 0.032 * 0.97, FOOT + 0.6, z + 0.152, 0.006, 0.09, 0.006);
    box(n, '#2b3038', x + u, FOOT + 0.65, z + 0.152, w, 0.01, 0.012);
  }
  // deep entablature, attic with windows above it, cornice
  box(b, STONE, x, FOOT + 1.235, z + 0.05, PW + 0.02, 0.06, 0.17, LIGHT);
  for (let i = 0; i < 27; i++) box(n, LIGHT, x + ((i + 0.5) / 27 - 0.5) * PW, FOOT + 1.275, z + 0.13, 0.026, 0.022, 0.03);
  box(b, LIGHT, x, FOOT + 1.3, z + 0.06, PW + 0.08, 0.028, 0.22);
  box(b, LIGHT, x, FOOT + TOP + 0.015, z - d / 2 + 0.03, PW + 0.1, 0.045, d + 0.1);
  for (const [u0, u1] of [[-0.7, -0.33], [0.33, 0.7]]) balustrade(n, x + u0, x + u1, FOOT + TOP + 0.04, z + 0.03, { h: 0.1, gap: 0.05 });
  // raised centre with the arms between scrolls
  box(b, STONE, x, FOOT + TOP + 0.12, z - 0.02, 0.62, 0.17, 0.16, LIGHT);
  n.add(G.cyl(0.31, 0.31, 0.17, 20, { open: false }), LIGHT, { at: [x, FOOT + TOP + 0.205, z - 0.02], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.26] });
  n.add(G.sphere(0.06, 10, 8), '#c9a24a', { at: [x, FOOT + TOP + 0.14, z + 0.062], scale: [0.85, 1.1, 0.3], mat: 'metal' });
  n.add(G.box(0.05, 0.035, 0.02), '#2a56a8', { at: [x, FOOT + TOP + 0.157, z + 0.082] });
  n.add(G.box(0.05, 0.035, 0.02), '#c8362c', { at: [x, FOOT + TOP + 0.122, z + 0.082] });
  for (const s of [-1, 1]) {
    // gilded laurel round the shield
    for (let i = 0; i < 6; i++) {
      const a = -0.75 + i * 0.32;
      n.add(G.ico(0.017, 0), '#d8b04a', { at: [x + s * 0.085 * Math.cos(a), FOOT + TOP + 0.14 + 0.092 * Math.sin(a), z + 0.068], rot: [0, 0, s * (a + 1.2)], scale: [0.6, 1.35, 0.5], to: '#f4dc8c' });
    }
    n.add(G.torus(0.045, 0.014, 5, 10), LIGHT, { at: [x + s * 0.34, FOOT + TOP + 0.085, z + 0.03] });
    urn(n, x + s * (PW / 2 - 0.02), FOOT + TOP + 0.04, z + 0.03, 1.05);
  }
  clad(b, 'tile', hipped(PW - 0.1, d - 0.24, 0.2, 0.4), TILE, { at: [x, FOOT + TOP + 0.04, z - d / 2 - 0.08], to: '#d48c68' });
}

/** The palace, centred on x with the wings' front on z. Returns the roof flagstaff. */
export function moneda(b, n, f, x, z) {
  const w = (WIDE - PW) / 2,
    d = 1.5,
    cell = f.cell(w, H, front(7, 2, 80));
  box(b, '#b3a78f', x, 0.03, z - d / 2 + 0.03, WIDE + 0.14, 0.06, d + 0.2, '#d8ccb4');
  for (const s of [-1, 1]) {
    const u = x + s * (PW / 2 + w / 2);
    wing(b, n, f, cell, u, w, z, d);
    // quoins at the outer corner
    for (let i = 0; i < 13; i++) box(n, i % 2 ? LIGHT : STONE, x + s * (WIDE / 2 - (i % 2 ? 0.03 : 0.045)), FOOT + 0.04 + i * 0.077, z + 0.01, i % 2 ? 0.07 : 0.1, 0.066, 0.034);
  }
  pavilion(b, n, f, x, z + 0.12, d);
  for (let i = 0; i < 3; i++) box(n, '#d8ccb4', x, 0.06 - i * 0.02, z + 0.29 + i * 0.06, 0.7 + i * 0.08, 0.02, 0.1, '#efe5d0');
  // the staff on the roof
  rod(n, [x, FOOT + TOP + 0.3, z - 0.1], [x, FOOT + TOP + 0.95, z - 0.1], 0.009, '#eef0f1');
  return [x, FOOT + TOP + 0.95, z - 0.1];
}
