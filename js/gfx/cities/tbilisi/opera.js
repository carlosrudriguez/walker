/**
 * The Opera on Rustaveli Avenue: courses of gold and red stone, a tall white
 * portal with its horseshoe arch and balcony, open loggias with small kiosks
 * above them, two domed turrets, and the great ribbed dome of the hall behind.
 * Stands on y = 0, facing +z, 4 units wide. Uses kit.js, ./shapes.js and the
 * carved bands of ./carving.js.
 */
import { THREE, G } from '../../kit.js';
import { hipped } from '../shared/roofs.js';
import { pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { fretwork } from './carving.js';
import { opening, voussoirs, wall, window_ } from './shapes.js';

const GOLD = ['#e8b45c', '#fbdc94'],
  RED = '#a8542e',
  WHITE = '#fff2d8',
  TEAL = ['#2a8a94', '#8ce4dc'];

// A wall in stripes, with cornice and battlements.
function striped(b, x, y, z, w, h, d, merlons = 0) {
  wall(b, 'stone', x, y, z - d / 2, w, h, d, GOLD[0], GOLD[1], 0.2);
  for (let v = y + 0.1; v < y + h - 0.06; v += 0.105) b.add(pane(w, 0.042), RED, { at: [x, v, z + 0.003], to: '#c87040' });
  b.add(G.box(w + 0.06, 0.05, 0.08), WHITE, { at: [x, y + h, z - 0.005] });
  fretwork(b, 'carved', x, y + h - 0.075, z + 0.008, w, 0.05, WHITE);
  for (let i = 0; i < merlons; i++) b.add(G.box((w / merlons) * 0.5, 0.075, 0.05, { base: true }), WHITE, { at: [x + ((i + 0.5) / merlons - 0.5) * w, y + h + 0.02, z - 0.02] });
}

const arch = (b, x, y, z, w, h, o = {}) => {
  voussoirs(b, x, y + h - w / 2, z + 0.006, w / 2 + 0.01, 0.045, 9, [WHITE, RED]);
  window_(b, x, y, z, w, h, { kind: 'horseshoe', cols: 2, rows: 3, trim: WHITE, ...o });
};

// A ribbed onion dome with a gilded finial.
function onion(b, x, y, z, r, squash = 1) {
  b.add(G.lathe([[r * 0.94, 0], [r * 1.08, r * 0.3], [r * 1.02, r * 0.62], [r * 0.74, r * 0.98], [r * 0.36, r * 1.24], [r * 0.08, r * 1.45], [0, r * 1.5]].map(([u, v]) => [u, v * squash]), r > 0.12 ? 20 : 12), TEAL[0], { at: [x, y, z], to: TEAL[1], mat: 'paint' });
  // ribs that can be made out only on the large domes
  for (let i = -3; r > 0.12 && i <= 3; i++) {
    const a = i * 0.42;
    b.add(G.tube([[0.95, 0], [1.1, 0.3], [1.04, 0.62], [0.76, 0.98], [0.37, 1.24], [0.06, 1.46]].map(([u, v]) => [x + u * r * Math.sin(a), y + v * r * squash, z + u * r * Math.cos(a)]), r * 0.03, 7, 4), '#d8fff6', {});
  }
  b.add(G.lathe([[0.012, 0], [0.028, 0.03], [0.01, 0.06], [0.018, 0.085], [0, 0.17]], 8), '#ffb83c', { at: [x, y + r * 1.46 * squash, z], to: '#ffeaa0', mat: 'glow' });
}

// An open lantern of columns under an onion dome.
function turret(b, x, y, z, r) {
  b.add(G.cyl(r * 1.16, r * 1.16, 0.035, 14, { base: true }), WHITE, { at: [x, y, z] });
  b.add(G.cyl(r * 0.62, r * 0.62, r * 1.5, 10, { base: true, open: true }), '#ffb850', { at: [x, y + 0.03, z], to: '#ffe2a0', mat: 'glow' });
  for (let i = 0; i < 8; i++) b.add(G.box(r * 0.26, r * 1.5, 0.03, { base: true }), GOLD[0], { at: [x + r * 0.94 * Math.sin(i * 0.785 + 0.39), y + 0.03, z + r * 0.94 * Math.cos(i * 0.785 + 0.39)], rot: [0, i * 0.785 + 0.39, 0], to: WHITE });
  b.add(G.cyl(r * 1.22, r * 1.1, 0.045, 14, { base: true }), WHITE, { at: [x, y + 0.02 + r * 1.5, z] });
  onion(b, x, y + 0.065 + r * 1.5, z, r);
}

export function opera(b, night) {
  // the hall behind, with its lit drum and great dome
  clad(b, 'stone', new THREE.CylinderGeometry(0.7, 0.72, 0.32, 24, 2, true).translate(0, 0.16, 0), GOLD[0], { at: [0, 1.72, -1.25], to: GOLD[1] });
  for (let i = -4; i <= 4; i++) b.sub({ at: [0, 1.76, -1.25], rot: [0, i * 0.3, 0] }, (p) => window_(p, 0, 0.03, 0.722, 0.11, 0.19, { kind: 'round', cols: 1, rows: 2, trim: WHITE, sill: false }));
  b.add(G.cyl(0.77, 0.74, 0.05, 24, { base: true }), WHITE, { at: [0, 2.03, -1.25] });
  onion(b, 0, 2.07, -1.25, 0.66, 0.72);

  for (const s of [-1, 1]) {
    // wings: a row of tall windows, a row of small ones, a metal roof
    const x = s * 1.38;
    striped(b, x, 0, -0.34, 1.24, 1.0, 1.3, 9);
    b.add(G.box(1.26, 0.12, 0.04), '#8c7c84', { at: [x, 0.06, -0.33] });
    for (const u of [-0.4, 0, 0.4]) {
      arch(b, x + u, 0.24, -0.336, 0.17, 0.34, { warm: 1 });
      for (const v of [-0.055, 0.055]) window_(b, x + u + v, 0.72, -0.336, 0.065, 0.12, { kind: 'round', cols: 1, rows: 1, trim: WHITE, sill: false });
    }
    b.add(G.box(1.28, 0.03, 0.05), WHITE, { at: [x, 0.665, -0.325] });
    clad(b, 'tile', hipped(1.2, 1.24, 0.24, 0.42), '#6c7898', { at: [x, 1.02, -0.98], to: '#b4c0dc' });
    turret(b, s * 1.88, 1.04, -0.5, 0.085);
    // towers of the middle block
    striped(b, s * 0.68, 0, -0.04, 0.42, 1.86, 0.7, 4);
    window_(b, s * 0.68, 1.36, -0.036, 0.14, 0.28, { kind: 'horseshoe', cols: 1, rows: 3, trim: WHITE });
    window_(b, s * 0.76, 0.78, -0.036, 0.1, 0.24, { kind: 'horseshoe', cols: 1, rows: 3, trim: WHITE });
    turret(b, s * 0.68, 1.95, -0.3, 0.15);
    // loggias: a door below, an open arch with a balustrade above
    striped(b, s * 0.46, 0, 0.1, 0.36, 1.12, 0.3, 3);
    arch(b, s * 0.46, 0.62, 0.104, 0.2, 0.36, { cols: 1, rows: 1, warm: 2 });
    fretwork(b, 'turned', s * 0.46, 0.58, 0.16, 0.34, 0.11, WHITE);
    b.add(G.box(0.38, 0.03, 0.11), WHITE, { at: [s * 0.46, 0.57, 0.12] });
    arch(b, s * 0.46, 0.1, 0.104, 0.16, 0.34, { frame: '#5a2c1c' });
    turret(b, s * 0.46, 1.16, -0.02, 0.095);
  }
  striped(b, 0, 0, -0.06, 1.0, 1.72, 0.7, 8);
  for (let i = -3; i <= 3; i++) window_(b, i * 0.125, 1.44, -0.056, 0.075, 0.19, { kind: 'horseshoe', cols: 1, rows: 2, trim: WHITE, sill: false });

  // the white portal: a deep horseshoe arch over the balcony, doors below
  wall(b, 'stone', 0, 0, 0.02, 0.56, 1.4, 0.36, '#e4c8a4', WHITE, 0.14);
  fretwork(b, 'carved', 0, 1.28, 0.206, 0.54, 0.09, '#fff6e4');
  fretwork(b, 'carved', 0, 1.18, 0.206, 0.54, 0.06, '#f4dcb8');
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.add(G.box(0.045, 0.15, 0.02), i % 2 ? '#f4dcb8' : '#fffaf0', { at: [s * 0.25, 0.68 + i * 0.09, 0.208] });
  voussoirs(b, 0, 0.98, 0.21, 0.185, 0.045, 13, [WHITE, RED, WHITE, '#d8a468']);
  b.add(opening(0.37, 0.56, 'horseshoe', 9), '#ffac48', { at: [0, 0.6, 0.212], to: '#ffe49a', mat: 'glow' });
  for (const u of [-0.1, 0, 0.1]) window_(b, u, 0.6, 0.215, 0.07, 0.32, { kind: 'round', cols: 1, rows: 3, trim: '#a85a30', sill: false });
  for (let i = 0; i < 5; i++) b.add(G.box(0.008, 0.13, 0.006), '#8a4a28', { at: [0.115 * Math.cos((i + 1) * 0.524), 0.985 + 0.1 * Math.sin((i + 1) * 0.524), 0.218], rot: [0, 0, (i + 1) * 0.524 - Math.PI / 2] });
  b.add(G.box(0.62, 0.035, 0.16), WHITE, { at: [0, 0.57, 0.25] });
  fretwork(b, 'turned', 0, 0.585, 0.325, 0.6, 0.12, WHITE);
  b.add(G.box(0.62, 0.02, 0.03), WHITE, { at: [0, 0.71, 0.325] });
  for (const u of [-0.17, 0, 0.17]) arch(b, u, 0.1, 0.206, 0.12, 0.36, { frame: '#5a2c1c', cols: 1 });
  for (const s of [-1, 1]) for (const u of [0.09, 0.27]) b.add(G.cyl(0.018, 0.022, 0.46, 8, { base: true }), WHITE, { at: [s * u, 0.1, 0.3] });
  for (let i = -3; i <= 3; i++) b.add(G.box(0.045, 0.08, 0.05, { base: true }), WHITE, { at: [i * 0.085, 1.4, 0.16] });
  turret(b, 0, 1.42, 0.02, 0.07);
  for (let i = 0; i < 4; i++) b.add(G.box(1.5 - i * 0.12, 0.028, 0.44 - i * 0.07, { base: true }), i % 2 ? '#d8c4b4' : '#f4e4d0', { at: [0, i * 0.026, 0.3] });

  for (const x of [-1.8, -1.35, -0.9, 0.9, 1.35, 1.8]) night.lamp(x, 0.2, 0.25, 1.25, 1.35, '#ffb658');
  for (const x of [-0.6, 0, 0.6]) night.lamp(x, 0.5, 0.9, 1.5, 1.2, '#ffc878');
  for (const x of [-0.6, 0.6]) night.lamp(x, 1.7, 0.7, 1.2, 1.2, '#ffc878');
  night.lamp(0, 2.3, -0.2, 1.4, 1.4, '#c8f0ff');
  night.pool(0, 0.02, 0.65, 3.6, 1.1, '#ffa848', 0.5);
}
