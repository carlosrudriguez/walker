/**
 * The Plaza de Armas and the buildings on it: paving with diagonal walks, palms
 * and lawns, the fountain of American Liberty, the bandstand under its green
 * roof, Pedro de Valdivia on his horse, the white arcades and clock tower of the
 * Real Audiencia, and the Portal Fernández Concha with awnings over its arcade.
 * `b` casts shadows, `n` does not, `f` is the façade atlas. Uses kit.js,
 * ./parts.js, ./fronts.js and the shared shapes, skins, roofs and planting.
 */
import { G, mulberry } from '../../kit.js';
import { hipped } from '../shared/roofs.js';
import { sweep } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { classic, pane } from './fronts.js';
import { balustrade, clock, figure, opening, rod } from './parts.js';
import { awning } from './blocks.js';

const TRIM = '#fbf2e0',
  STONE = '#ddd0b8';

// ---------- the square ----------
export function lawn(n, x0, x1, z0, z1, low = '#4f8a34', high = '#8cba50') {
  const [x, z, w, d] = [(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0];
  box(n, '#c9bda6', x, 0.018, z, w + 0.09, 0.036, d + 0.09, '#f2e9d8');
  box(n, low, x, 0.024, z, w, 0.04, d, high);
}

export function valdivia(b, n, x, z, s = 1) {
  const DARK = '#3f5a4c',
    BRONZE = '#7fa28a';
  b.sub({ at: [x, 0, z], scale: s }, (p) => {
    // stepped granite plinth with a carved panel
    box(p, '#b5a78f', 0, 0.02, 0, 0.62, 0.04, 0.4, '#d9ccb4');
    box(p, '#c2b49c', 0, 0.06, 0, 0.52, 0.04, 0.32, '#e2d6c0');
    box(p, '#cfc0a6', 0, 0.23, 0, 0.42, 0.3, 0.22, '#f0e4cc');
    box(p, TRIM, 0, 0.39, 0, 0.48, 0.03, 0.27);
    box(p, '#8d8069', 0, 0.23, 0.112, 0.26, 0.14, 0.006, '#a89a80');
  });
  n.sub({ at: [x, 0.4 * s, z], scale: s }, (p) => {
    const put = (points, sides = 7) => p.add(sweep(points, sides), DARK, { to: BRONZE });
    box(p, DARK, 0, 0.01, 0, 0.4, 0.02, 0.15);
    // horse, walking to the right with one foreleg raised
    put([[-0.15, 0.2, 0, 0.045, 0.05], [-0.1, 0.205, 0, 0.056, 0.066], [0, 0.195, 0, 0.052, 0.06], [0.08, 0.205, 0, 0.054, 0.066], [0.14, 0.225, 0, 0.04, 0.052]], 9);
    put([[0.1, 0.225, 0, 0.034, 0.05], [0.15, 0.285, 0, 0.026, 0.042], [0.185, 0.345, 0, 0.02, 0.03]], 8);
    put([[0.172, 0.352, 0, 0.022, 0.024], [0.21, 0.335, 0, 0.019, 0.022], [0.25, 0.3, 0, 0.012, 0.014]]);
    for (const s2 of [-1, 1]) p.add(G.cone(0.008, 0.03, 4), BRONZE, { at: [0.172, 0.385, s2 * 0.012] });
    for (const [u, v] of [[-0.12, 1], [-0.155, -1]]) put([[u, 0.2, v * 0.034, 0.026, 0.034], [u - 0.012, 0.13, v * 0.036, 0.015, 0.018], [u - 0.035, 0.09, v * 0.036, 0.011], [u - 0.018, 0.02, v * 0.036, 0.01]], 6);
    put([[0.11, 0.19, -0.034, 0.022, 0.028], [0.115, 0.11, -0.036, 0.013], [0.115, 0.02, -0.036, 0.011]], 6);
    put([[0.115, 0.19, 0.034, 0.022, 0.028], [0.165, 0.145, 0.036, 0.013], [0.16, 0.085, 0.036, 0.01]], 6);
    put([[-0.18, 0.225, 0, 0.012], [-0.215, 0.18, 0, 0.018], [-0.22, 0.09, 0, 0.006]], 6);
    for (let i = 0; i < 6; i++) p.add(G.ico(0.017, 0), DARK, { at: [0.105 + i * 0.013, 0.278 + i * 0.018, 0], scale: [1, 1, 0.8] });
    // the rider: armour, cloak, helmet and the charter held out
    for (const e of [-1, 1]) put([[0.01, 0.275, e * 0.03, 0.02], [0.045, 0.22, e * 0.062, 0.016], [0.04, 0.15, e * 0.064, 0.011], [0.062, 0.138, e * 0.064, 0.009]], 6);
    put([[-0.005, 0.255, 0, 0.034, 0.03], [0, 0.32, 0, 0.032, 0.027], [0.004, 0.375, 0, 0.042, 0.027], [0.004, 0.395, 0, 0.016]], 8);
    put([[-0.018, 0.38, 0, 0.036, 0.012], [-0.06, 0.31, 0, 0.046, 0.012], [-0.115, 0.265, 0, 0.05, 0.01]], 7);
    p.add(G.sphere(0.024, 8, 6), DARK, { at: [0.008, 0.425, 0], to: BRONZE });
    p.add(G.cyl(0.036, 0.036, 0.006, 10), BRONZE, { at: [0.008, 0.436, 0] });
    p.add(G.dome(0.024, 8, 3), BRONZE, { at: [0.008, 0.438, 0] });
    put([[0.006, 0.375, 0.04, 0.013], [0.05, 0.335, 0.062, 0.011], [0.1, 0.355, 0.056, 0.008]], 6);
    p.add(G.cyl(0.009, 0.009, 0.06, 6), BRONZE, { at: [0.11, 0.365, 0.056], rot: [0, 0, 0.6] });
    put([[0.0, 0.375, -0.04, 0.013], [0.05, 0.32, -0.05, 0.01], [0.1, 0.315, -0.02, 0.008]], 6);
  });
}

export function fountain(b, n, x, z) {
  b.add(G.cyl(0.31, 0.34, 0.09, 8, { base: true }), '#c2b294', { at: [x, 0, z], to: '#f0e4cc', rot: [0, Math.PI / 8, 0] });
  n.add(G.cyl(0.33, 0.33, 0.022, 8), TRIM, { at: [x, 0.09, z], rot: [0, Math.PI / 8, 0] });
  n.add(G.cyl(0.28, 0.28, 0.012, 16), '#4c98c4', { at: [x, 0.1, z], to: '#bfe4f6' });
  // marble shaft with lion heads, and the group on top
  b.add(G.cyl(0.075, 0.1, 0.2, 8, { base: true }), '#d8cbb4', { at: [x, 0.09, z], to: TRIM });
  n.add(G.cyl(0.1, 0.08, 0.025, 8), TRIM, { at: [x, 0.3, z] });
  figure(n, x - 0.025, 0.31, z, 0.86);
  figure(n, x + 0.05, 0.31, z + 0.02, 0.58);
  for (let i = -2; i < 3; i++) {
    const a = i * 0.75,
      u = Math.sin(a),
      v = Math.cos(a);
    n.add(G.tube([[x + u * 0.09, 0.22, z + v * 0.09], [x + u * 0.16, 0.25, z + v * 0.16], [x + u * 0.215, 0.1, z + v * 0.215]], 0.0065, 6, 4), '#f2fbff');
    n.add(G.torus(0.022, 0.003, 3, 8), '#ffffff', { at: [x + u * 0.215, 0.11, z + v * 0.215], rot: [Math.PI / 2, 0, 0] });
  }
}

export function bandstand(b, n, x, z) {
  b.add(G.cyl(0.33, 0.36, 0.11, 8, { base: true }), '#b9a888', { at: [x, 0, z], to: '#eadcc0', rot: [0, Math.PI / 8, 0] });
  for (let i = 0; i < 2; i++) box(n, '#e4d8c0', x, 0.03 + i * 0.035, z + 0.39 - i * 0.04, 0.18, 0.035, 0.09, TRIM);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8,
      [u, v] = [x + 0.28 * Math.sin(a), z + 0.28 * Math.cos(a)],
      e = a + Math.PI / 4,
      [u2, v2] = [x + 0.28 * Math.sin(e), z + 0.28 * Math.cos(e)];
    n.add(G.cyl(0.011, 0.014, 0.4, 6, { base: true }), '#f7f3e8', { at: [u, 0.11, v] });
    if (i !== 7) for (const y of [0.15, 0.22]) rod(n, [u, y, v], [u2, y, v2], 0.006, '#f7f3e8');
    // cast brackets under the eaves
    rod(n, [u, 0.43, v], [u + (u2 - u) * 0.22, 0.5, v + (v2 - v) * 0.22], 0.006, '#f7f3e8');
    rod(n, [u, 0.5, v], [u2, 0.5, v2], 0.012, '#f7f3e8');
  }
  b.add(G.cyl(0.14, 0.37, 0.13, 8, { base: true }), '#23624a', { at: [x, 0.51, z], rot: [0, Math.PI / 8, 0], to: '#5fa886' });
  n.add(G.cyl(0.13, 0.13, 0.06, 8, { base: true }), '#f7f3e8', { at: [x, 0.63, z], rot: [0, Math.PI / 8, 0] });
  b.add(G.lathe([[0.17, 0], [0.13, 0.05], [0.06, 0.1], [0.015, 0.18], [0, 0.24]], 8), '#23624a', { at: [x, 0.69, z], to: '#7cc0a0' });
  n.add(G.sphere(0.02, 7, 5), '#e2b84a', { at: [x, 0.93, z], mat: 'metal' });
}

// ---------- the Real Audiencia ----------
export function audiencia(b, n, f, x, z) {
  const W = 1.16,
    H = 0.84,
    cell = f.cell(W, H, (c, w, h) => {
      const rand = mulberry(61);
      c.fillStyle = '#fbf6ea';
      c.fillRect(-8, -8, w + 16, h + 16);
      for (let j = 0; j < 7; j++) {
        const u = ((j + 0.5) * w) / 7;
        pane(c, u - w * 0.028, h * 0.14, w * 0.056, h * 0.27, rand, { frame: '#d8c7a6', bars: 2 });
        // the deep arcade below
        c.fillStyle = '#d9c8a8';
        c.beginPath();
        c.arc(u, h * 0.69, w * 0.056, Math.PI, 0);
        c.lineTo(u + w * 0.056, h);
        c.lineTo(u - w * 0.056, h);
        c.fill();
        c.fillStyle = '#4b4148';
        c.beginPath();
        c.arc(u, h * 0.695, w * 0.047, Math.PI, 0);
        c.lineTo(u + w * 0.047, h);
        c.lineTo(u - w * 0.047, h);
        c.fill();
        c.fillStyle = j % 3 ? '#8d6a48' : '#e8c078';
        c.fillRect(u - w * 0.02, h * 0.74, w * 0.04, h * 0.26);
      }
    });
  box(b, '#a89c88', x, 0.03, z - 0.45, W + 0.1, 0.06, 1.0, '#cfc4b0');
  f.box(cell, x, 0.06, z, W, H, 0.9);
  for (let j = 0; j <= 7; j++) {
    const u = x + (j / 7 - 0.5) * W * 0.985;
    box(n, '#ece0c8', u, 0.25, z + 0.018, 0.045, 0.38, 0.045, TRIM);
    box(n, TRIM, u, 0.44, z + 0.02, 0.06, 0.02, 0.06);
    box(n, '#ece0c8', u, 0.71, z + 0.012, 0.035, 0.34, 0.03, TRIM);
  }
  box(n, TRIM, x, 0.51, z + 0.03, W + 0.05, 0.03, 0.09);
  // long wooden balcony of the upper floor
  for (let i = 0; i <= 40; i++) box(n, '#5a3826', x + (i / 40 - 0.5) * W, 0.565, z + 0.066, 0.007, 0.08, 0.007);
  box(n, '#5a3826', x, 0.61, z + 0.066, W, 0.012, 0.014);
  box(b, TRIM, x, 0.915, z - 0.43, W + 0.1, 0.045, 1.0);
  clad(b, 'tile', hipped(W + 0.06, 0.94, 0.24, 0.4), '#a8543c', { at: [x, 0.935, z - 0.43], to: '#d98a66' });
  // clock tower
  const t = z - 0.16;
  clad(b, 'plaster', G.box(0.32, 0.62, 0.32, { base: true }), '#e8dcc6', { at: [x, 0.9, t], to: '#fffaf0' });
  for (const s of [-1, 1]) box(n, TRIM, x + s * 0.145, 1.21, t + 0.162, 0.04, 0.62, 0.02);
  clock(n, x, 1.34, t + 0.162, 0.095);
  opening(n, x, 1.02, t + 0.16, 0.09, 0.17, {});
  box(b, TRIM, x, 1.535, t, 0.4, 0.04, 0.4);
  balustrade(n, x - 0.18, x + 0.18, 1.555, t + 0.17, { h: 0.07, gap: 0.04 });
  b.add(G.cyl(0.115, 0.125, 0.2, 8, { base: true }), '#e8dcc6', { at: [x, 1.55, t], rot: [0, Math.PI / 8, 0], to: '#fffaf0' });
  for (const a of [-0.785, 0, 0.785]) opening(n, x + 0.11 * Math.sin(a), 1.59, t + 0.11 * Math.cos(a), 0.05, 0.12, { turn: a, key: false });
  n.add(G.cyl(0.15, 0.14, 0.03, 8), TRIM, { at: [x, 1.76, t], rot: [0, Math.PI / 8, 0] });
  b.add(G.lathe([[0.135, 0], [0.12, 0.05], [0.07, 0.1], [0.02, 0.13], [0.008, 0.2], [0, 0.26]], 12), '#a8543c', { at: [x, 1.775, t], to: '#e09a78' });
}

// ---------- the Portal Fernández Concha ----------
export function portal(b, n, f, x, z) {
  const W = 1.72,
    H = 1.62,
    FOOT = 0.4,
    cell = f.cell(W, H - FOOT, classicTop(7)),
    shops = f.cell(W, FOOT, (c, w, h) => {
      const rand = mulberry(77);
      c.fillStyle = '#4a3f3c';
      c.fillRect(-8, -8, w + 16, h + 16);
      for (let i = 0; i < 7; i++) {
        const g = c.createLinearGradient(0, h * 0.2, 0, h);
        g.addColorStop(0, '#6b5444');
        g.addColorStop(0.6, '#e8b468');
        g.addColorStop(1, '#8a6040');
        c.fillStyle = g;
        c.fillRect((i / 7) * w + 6, h * 0.24, w / 7 - 12, h * 0.76);
        for (let k = 0; k < 9; k++) {
          c.fillStyle = ['#d8584a', '#f6e2b4', '#5c8a7a', '#c87a3c', '#6d4a7c'][Math.floor(rand() * 5)];
          c.fillRect((i / 7) * w + 8 + rand() * (w / 7 - 24), h * (0.42 + rand() * 0.4), 5 + rand() * 6, 5 + rand() * 9);
        }
      }
    });
  box(b, '#a89c88', x, 0.022, z - 0.55, W + 0.1, 0.044, 1.2, '#cfc4b0');
  f.box(shops, x, 0.04, z - 0.14, W, FOOT, 0.9);
  f.box(cell, x, FOOT + 0.04, z, W, H - FOOT, 1.05);
  const N = 7;
  for (let i = 0; i <= N; i++) {
    const u = x + (i / N - 0.5) * (W - 0.07);
    box(b, STONE, u, 0.21, z - 0.02, 0.07, 0.36, 0.08, TRIM);
    box(n, TRIM, u, 0.345, z - 0.015, 0.09, 0.024, 0.1);
  }
  for (let i = 0; i < N; i++) {
    // flat arches between the piers, awnings and hanging lamps
    const u = x + ((i + 0.5) / N - 0.5) * (W - 0.07);
    n.add(G.torus(0.088, 0.016, 4, 10, Math.PI), TRIM, { at: [u, 0.33, z + 0.01] });
    if (i % 2 === 0) awning(n, u, 0.37, z + 0.02, 0.2, ['#c23b2e', '#2f7a5a', '#c23b2e', '#e0a030'][i / 2]);
    else {
      rod(n, [u, 0.42, z + 0.02], [u, 0.36, z + 0.02], 0.004, '#30343a');
      n.add(G.sphere(0.018, 7, 5), '#fff0c0', { at: [u, 0.35, z + 0.02], mat: 'glow' });
    }
    box(n, TRIM, u, FOOT + 0.115, z + 0.035, 0.16, 0.018, 0.08);
    for (let k = 0; k < 6; k++) box(n, '#30343a', u + (k / 5 - 0.5) * 0.15, FOOT + 0.16, z + 0.07, 0.005, 0.075, 0.005);
    box(n, '#30343a', u, FOOT + 0.2, z + 0.07, 0.155, 0.008, 0.008);
  }
  box(b, TRIM, x, FOOT + 0.05, z - 0.48, W + 0.06, 0.04, 1.08);
  for (let i = 0; i < 20; i++) box(n, TRIM, x + ((i + 0.5) / 20 - 0.5) * W, H - 0.005, z + 0.03, 0.03, 0.04, 0.06);
  box(b, TRIM, x, H + 0.045, z - 0.5, W + 0.14, 0.05, 1.18);
  // slate mansard with dormers
  clad(b, 'slate', hipped(W, 1.0, 0.42, 0.34), '#5f6c78', { at: [x, H + 0.06, z - 0.52], to: '#a4b2bc' });
  for (const u of [-0.5, -0.17, 0.17, 0.5]) {
    box(n, '#efe4cc', x + u, H + 0.18, z - 0.14, 0.13, 0.18, 0.2, TRIM);
    opening(n, x + u, H + 0.11, z - 0.038, 0.07, 0.13, { key: false });
    n.add(G.prism(0.17, 0.06, 0.24), '#5f6c78', { at: [x + u, H + 0.27, z - 0.13], to: '#a4b2bc' });
  }
  for (const u of [-0.66, 0.36]) {
    box(b, '#c9b494', x + u, H + 0.4, z - 0.6, 0.12, 0.3, 0.1, '#efe2ca');
    for (const s of [-0.03, 0.03]) n.add(G.cyl(0.013, 0.016, 0.06, 6, { base: true }), '#b5653f', { at: [x + u + s, H + 0.55, z - 0.6] });
  }
}
// upper floors of the Portal, without shops of their own
const classicTop = (bays) => (c, W, H) => {
  const whole = classic({ floors: 4, bays, wall: '#e6d2ac', trim: '#fdf4e0', order: true, ground: 0.02, list: ['door'], seed: 19 });
  whole(c, W, H);
};
