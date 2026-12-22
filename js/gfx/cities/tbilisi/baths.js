/**
 * Abanotubani, the bath quarter: the Orbeliani bath with its blue mosaic front,
 * the deep pointed arch, balcony and two minarets under turquoise domes; the
 * brick domes of the sunken baths with their lit lanterns between flower beds;
 * and the Juma mosque with its octagonal minaret. Each stands on y = 0, facing
 * +z. Uses kit.js, ./shapes.js and the painted tiles of ./carving.js.
 */
import { G } from '../../kit.js';
import { hipped } from '../shared/roofs.js';
import { pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { flowers } from '../shared/plants.js';
import { fretwork } from './carving.js';
import { opening, wall, window_ } from './shapes.js';

const PALE = '#ffeadc',
  TEAL = ['#1f98a8', '#7cf0e8'],
  BLUE = '#2a58c8';

// Rows of painted tiles, `h` high.
function tiles(b, x, y, z, w, h, tone = '#ffffff') {
  const n = Math.max(1, Math.round(h / 0.105));
  for (let i = 0; i < n; i++) fretwork(b, 'tiles', x, y + (h * i) / n, z, w, h / n, tone);
}

// A tiled shaft, an open lantern with red lights and a small dome.
function minaret(b, x, z) {
  for (let i = -2; i <= 2; i++) b.sub({ at: [x, 0, z], rot: [0, i * 0.63, 0] }, (p) => tiles(p, 0, 0.04, 0.084, 0.055, 1.36, '#f0f4ff'));
  b.add(G.cyl(0.084, 0.088, 1.42, 10, { base: true, open: true }), '#3f78dc', { at: [x, 0, z], to: '#8cc0ff' });
  b.add(G.cyl(0.115, 0.09, 0.06, 12), PALE, { at: [x, 1.44, z] });
  for (const [y, tone] of [[1.485, '#e8b8a0'], [1.51, PALE], [1.535, '#e8b8a0']]) b.add(G.cyl(0.088, 0.088, 0.025, 12), tone, { at: [x, y, z] });
  b.add(G.cyl(0.05, 0.05, 0.17, 8, { base: true, open: true }), '#ff7a58', { at: [x, 1.55, z], to: '#ffc890', mat: 'glow' });
  for (let i = 0; i < 6; i++) b.add(G.box(0.026, 0.17, 0.02, { base: true }), PALE, { at: [x + 0.078 * Math.sin(i * 1.047 + 0.5), 1.55, z + 0.078 * Math.cos(i * 1.047 + 0.5)], rot: [0, i * 1.047 + 0.5, 0] });
  b.add(G.cyl(0.105, 0.09, 0.03, 12), PALE, { at: [x, 1.735, z] });
  b.add(G.lathe([[0.09, 0], [0.11, 0.04], [0.105, 0.09], [0.07, 0.145], [0.025, 0.18], [0, 0.2]], 14), TEAL[0], { at: [x, 1.75, z], to: TEAL[1], mat: 'paint' });
  b.add(G.cone(0.01, 0.08, 5), '#ffe090', { at: [x, 1.985, z], mat: 'glow' });
}

export function orbeliani(b, night) {
  const w = 1.3,
    h = 1.42;
  wall(b, 'plaster', 0, 0, -0.5, w, h, 1.0, '#3fb4c0', '#8ce8e4', 0.2);
  // the turquoise side wall falls away to the left, with a red coping
  b.add(G.extrude([[-0.62, 0], [0, 0], [0, 1.3], [-0.18, 1.12], [-0.4, 0.74], [-0.62, 0.62]], 0.5), '#3fb4c0', { at: [-w / 2 - 0.04, 0, -0.42], to: '#8ce8e4' });
  for (const [x, y, l, a] of [[-0.09, 1.225, 0.27, 0.785], [-0.29, 0.945, 0.45, 1.046], [-0.51, 0.695, 0.26, 0.5]]) b.add(G.box(l, 0.04, 0.54), '#c8503c', { at: [x - w / 2 - 0.04, y, -0.42], rot: [0, 0, a] });
  for (const [x, y, t] of [[-0.54, 0.16, 0.26], [-0.42, 0.16, 0.3], [-0.26, 0.2, 0.42], [-0.13, 0.24, 0.5]]) window_(b, x - w / 2 - 0.02, y, -0.168, 0.055, t, { kind: 'pointed', cols: 1, rows: 1, trim: '#d8fffa', sill: false });
  // mosaic front: a frame of pale brick with a row of pointed niches
  tiles(b, 0, 0.02, 0.006, w - 0.02, 1.24);
  b.add(G.box(w, 0.2, 0.06), PALE, { at: [0, h - 0.09, 0.0], to: '#ffffff' });
  for (let i = 0; i < 10; i++) {
    const x = ((i + 0.5) / 10 - 0.5) * (w - 0.08);
    b.add(opening(0.086, 0.165, 'pointed'), '#b87c70', { at: [x, h - 0.175, 0.033] });
    b.add(opening(0.062, 0.14, 'pointed'), i % 2 ? '#2f8cc8' : BLUE, { at: [x, h - 0.17, 0.036], to: '#8ce0ea' });
    b.add(G.box(0.02, 0.02, 0.01), '#ffe070', { at: [x, h - 0.11, 0.036], rot: [0, 0, 0.785] });
  }
  for (const s of [-1, 1]) {
    b.add(G.box(0.14, h - 0.2, 0.05, { base: true }), PALE, { at: [s * 0.51, 0, 0.0], to: '#ffffff' });
    for (let i = 0; i < 5; i++) {
      b.add(opening(0.076, 0.18, 'pointed'), i % 2 ? '#2f8cc8' : BLUE, { at: [s * 0.51, 0.06 + i * 0.232, 0.028], to: '#8ce0ea' });
      b.add(G.box(0.024, 0.024, 0.01), '#ffe070', { at: [s * 0.51, 0.14 + i * 0.232, 0.028], rot: [0, 0, 0.785] });
    }
    minaret(b, s * (w / 2 + 0.01), 0.02);
  }
  fretwork(b, 'script', 0, 1.1, 0.03, 0.88, 0.11, '#ffffff');
  // the pointed arch and what stands in it
  b.add(opening(0.86, 1.06, 'pointed', 9), PALE, { at: [0, 0, 0.022], to: '#ffffff' });
  b.add(opening(0.78, 1.0, 'pointed', 9), '#1c4cb0', { at: [0, 0, 0.026], to: '#5cb8e8' });
  tiles(b, 0, 0.38, 0.03, 0.62, 0.32, '#c8dcff');
  for (const x of [-0.23, 0, 0.23]) {
    window_(b, x, 0.42, 0.032, 0.13, x ? 0.3 : 0.36, { kind: 'pointed', cols: 2, rows: 3, frame: '#6a3420', trim: '#fff6e4', sill: false });
    window_(b, x, 0.0, 0.032, 0.15, 0.28, { kind: 'pointed', cols: 2, rows: 2, frame: '#6a3420', trim: '#fff6e4', sill: false, warm: 2 });
  }
  b.add(G.box(0.8, 0.035, 0.12), '#48b4d8', { at: [0, 0.38, 0.08], to: '#a0ecf4' });
  fretwork(b, 'iron', 0, 0.395, 0.135, 0.78, 0.12, '#2f58a8', { to: '#9cc8f4' });
  b.add(G.box(0.8, 0.012, 0.016), '#a0ecf4', { at: [0, 0.515, 0.135] });
  for (const s of [-1, 1]) {
    b.add(G.sphere(0.026, 8, 6), '#ffe8b0', { at: [s * 0.115, 0.31, 0.08], mat: 'glow' });
    night.halo(s * 0.115, 0.31, 0.14, 0.42, '#ffb858', 0.7);
    night.lamp(s * 0.4, 0.3, 0.8, 1.3, 1.3, '#d8f0ff');
    night.lamp(s * 0.4, 1.2, 0.7, 1.1, 1.1, '#d8f0ff');
  }
  night.pool(0, 0.02, 0.4, 1.9, 0.9, '#58c8e8', 0.4);
}

// Sunken bath houses: [x, z, radius]. The lawn and its beds lie round them.
const DOMES = [[0, -0.62, 0.42], [-0.72, -0.5, 0.27], [0.72, -0.56, 0.3], [-0.38, -0.06, 0.23], [0.36, 0.0, 0.26], [-0.86, 0.02, 0.17], [0.9, 0.02, 0.18], [0.0, 0.2, 0.15]];
export function domes(b, night, rand) {
  clad(b, 'brick', G.box(2.2, 0.09, 1.36, { base: true }), '#a86450', { at: [0, 0, -0.36], to: '#d89878' });
  b.add(G.box(2.24, 0.02, 1.4), '#dcb8a4', { at: [0, 0.09, -0.36] });
  for (const [x, z, r] of DOMES) {
    clad(b, 'brick', G.cyl(r * 1.06, r * 1.1, 0.07, 20, { base: true }), '#a85c48', { at: [x, 0.09, z], to: '#d08868' });
    clad(b, 'brick', G.dome(r, 20, 8), '#b46850', { at: [x, 0.15, z], scale: [1, 0.86, 1], to: '#f0ac84' });
    const y = 0.15 + r * 0.84;
    b.add(G.cyl(r * 0.2, r * 0.26, 0.03, 10, { base: true }), '#f0ccb0', { at: [x, y - 0.01, z] });
    b.add(G.cyl(r * 0.15, r * 0.15, 0.06, 8, { base: true }), '#ffd080', { at: [x, y + 0.02, z], mat: 'glow' });
    for (let i = 0; i < 6; i++) b.add(G.box(0.012, 0.06, 0.012, { base: true }), '#8a4634', { at: [x + r * 0.17 * Math.sin(i * 1.05), y + 0.02, z + r * 0.17 * Math.cos(i * 1.05)] });
    b.add(G.cone(r * 0.24, 0.07, 10, { base: true }), '#8a4634', { at: [x, y + 0.08, z], to: '#d88860' });
    night.halo(x, y + 0.05, z + 0.05, 0.36 + r * 0.5, '#ffb050', 0.45);
    night.lamp(x, y + 0.2, z, r * 2.4, 1.0);
    // steam that catches the light
    if (r > 0.24) night.halo(x + 0.04, y + 0.32, z, 0.5, '#8a78a8', 0.35), night.halo(x + 0.1, y + 0.55, z, 0.62, '#6a5a90', 0.28);
  }
  for (const s of [-1, 1]) {
    window_(b, s * 0.62, 0.0, 0.325, 0.09, 0.085, { kind: 'flat', trim: null, sill: false });
    flowers(b, s * 0.62, 0, 0.62, 0.8, 0.22, rand, ['#e8323c', '#f04a4a', '#e8323c']);
  }
  for (const x of [-0.6, 0.6]) night.lamp(x, 0.4, 0.9, 1.3, 1.2);
}

export function mosque(b, night) {
  wall(b, 'brick', 0, 0, -0.4, 0.98, 0.62, 0.8, '#b4604a', '#e8a07c', 0.2);
  b.add(G.box(1.06, 0.045, 0.88), '#f4d8bc', { at: [0, 0.63, -0.4] });
  clad(b, 'tile', hipped(1.12, 0.94, 0.26, 0.44), '#8c3a34', { at: [0, 0.65, -0.4], to: '#cc6450' });
  for (const x of [-0.32, 0, 0.32]) {
    b.add(opening(0.25, 0.5, 'pointed'), '#f4d8bc', { at: [x, 0.05, 0.004] });
    window_(b, x, 0.08, 0.006, 0.17, 0.41, { kind: 'pointed', cols: 2, rows: 3, trim: '#c87858', sill: false });
  }
  // the minaret, eight-sided, with bands, a gallery and a blue cap
  const [x, z] = [0.68, -0.2];
  clad(b, 'brick', G.cyl(0.115, 0.14, 1.3, 8, { base: true }), '#b4604a', { at: [x, 0, z], to: '#eca884' });
  for (const y of [0.42, 0.8, 1.12]) b.add(G.cyl(0.14, 0.14, 0.03, 8), '#f4d8bc', { at: [x, y, z] });
  for (const y of [0.58, 0.94]) b.add(pane(0.035, 0.11), '#ffc860', { at: [x, y, z + 0.128], mat: 'glow' });
  b.add(G.cyl(0.2, 0.14, 0.07, 8), '#e0a07c', { at: [x, 1.32, z], to: '#f8dcc0' });
  for (let i = 0; i < 8; i++) b.add(G.box(0.02, 0.09, 0.02, { base: true }), '#fff0dc', { at: [x + 0.17 * Math.sin(i * 0.785), 1.35, z + 0.17 * Math.cos(i * 0.785)] });
  b.add(G.cyl(0.18, 0.18, 0.016, 8), '#fff0dc', { at: [x, 1.45, z] });
  b.add(G.cyl(0.07, 0.07, 0.24, 8, { base: true }), '#ffc060', { at: [x, 1.35, z], to: '#ffe8a8', mat: 'glow' });
  for (let i = 0; i < 6; i++) b.add(G.box(0.022, 0.24, 0.022, { base: true }), '#e0a07c', { at: [x + 0.086 * Math.sin(i * 1.047), 1.35, z + 0.086 * Math.cos(i * 1.047)] });
  b.add(G.cone(0.14, 0.3, 8, { base: true }), '#2a78a8', { at: [x, 1.59, z], to: '#84d8f0' });
  b.add(G.torus(0.028, 0.008, 5, 12, 4.6), '#ffe090', { at: [x, 1.93, z], rot: [0, 0, -0.75], mat: 'glow' });
  night.lamp(0, 0.2, 0.7, 1.3, 1.5);
  night.lamp(x, 1.0, 0.5, 1.1, 1.3);
  night.halo(x, 1.46, z + 0.1, 0.6, '#ffb050', 0.4);
}
