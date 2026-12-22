/**
 * The Palacio de Bellas Artes in white Carrara marble: the bowed porch, the
 * great arch with its carved tympanum, paired columns and recessed windows, end
 * pavilions under curved pediments, and the stepped terrace. Stands on y = 0,
 * 3.9 wide, with its front near z = 0. The domes come from ./bellasdome.js.
 * Uses kit.js, ./parts.js and the shapes and skins of ../shared/.
 */
import { G } from '../../kit.js';
import { archPane, pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { clad } from '../shared/skins.js';
import { archivolt, balustrade, column, cornice, opening, pilaster, slabOn, statue, urn } from './parts.js';
import { bellasDome } from './bellasdome.js';

const M = ['#cfc6be', '#fffaf2'], // marble in shade and in the light
  LINE = '#b9aca2',
  SHADE = '#7c7276',
  FLOOR = 0.12,
  MAIN = 0.7, // the balcony level
  TOP = 1.36; // the top of the main cornice

const marble = (b, x, y, z, w, h, d, low = M[0], high = M[1]) => clad(b, 'marble', G.box(w, h, d), low, { at: [x, y + h / 2, z], to: high });

// Courses of stone drawn across a wall.
function courses(b, x, z, w, y0, y1, n) {
  for (let i = 1; i < n; i++) b.add(pane(w, 0.006), LINE, { at: [x, y0 + ((y1 - y0) * i) / n, z] });
}

function pavilion(b, s) {
  const x = s * 1.46,
    w = 0.94;
  marble(b, x, FLOOR, -0.42, w, TOP - FLOOR, 0.84);
  // ground floor: a round-headed door in a deep surround
  courses(b, x, 0.004, w - 0.02, FLOOR, MAIN - 0.06, 6);
  b.add(archPane(0.42, 0.49), M[1], { at: [x, FLOOR, 0.008] });
  b.add(archPane(0.34, 0.45), SHADE, { at: [x, FLOOR, 0.012] });
  opening(b, x, FLOOR, 0.014, 0.27, 0.41, { arch: true, lit: s < 0, cols: 4, rows: 3, frame: '#3a3f48' });
  archivolt(b, x, FLOOR + 0.28, 0.02, 0.19, 0.016, M[1]);
  statue(b, x, FLOOR + 0.5, 0.05, 0.1, M);
  // balcony on brackets
  box(b, M[1], x, MAIN - 0.03, 0.05, w * 0.72, 0.04, 0.13);
  for (const u of [-0.26, -0.09, 0.09, 0.26]) box(b, M[0], x + u, MAIN - 0.075, 0.035, 0.03, 0.06, 0.08);
  balustrade(b, x - 0.33, x + 0.33, MAIN - 0.01, 0.1, M[1], { posts: 2 });
  // upper floor: a dark loggia behind paired columns
  b.add(pane(0.46, 0.46), SHADE, { at: [x, MAIN + 0.25, 0.006], to: '#a89c9c' });
  for (const u of [-0.115, 0.115]) opening(b, x + u, MAIN + 0.06, 0.008, 0.16, 0.36, { cols: 2, rows: 4, lit: u * s > 0, frame: '#5a4a3c', surround: M[1] });
  for (const u of [-0.4, -0.3, 0.3, 0.4]) column(b, x + u, MAIN - 0.01, 0.055, 0.032, 0.53, M);
  box(b, M[1], x, MAIN + 0.55, 0.03, w + 0.02, 0.05, 0.13);
  cornice(b, x, TOP, -0.42, w, 0.88, M, 0.07);
  for (let i = 0; i < 17; i++) box(b, M[1], x + (i / 16 - 0.5) * (w - 0.03), TOP - 0.1, 0.045, 0.024, 0.024, 0.03);
  // the curved pediment with its oval tablet
  const curve = [[-0.36, 0], [0.36, 0]];
  for (let i = 0; i <= 14; i++) curve.push([0.36 * Math.cos((i / 14) * Math.PI), 0.09 + 0.17 * Math.sin((i / 14) * Math.PI)]);
  b.add(G.extrude(curve, 0.2), M[0], { at: [x, TOP, -0.08], to: M[1] });
  b.add(G.torus(0.36, 0.022, 4, 16, Math.PI), M[1], { at: [x, TOP + 0.09, 0.025], scale: [1, 0.48, 1] });
  b.add(G.cyl(0.13, 0.13, 0.02, 16), '#7f8f98', { at: [x, TOP + 0.13, 0.026], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.55], to: '#b9c6cc' });
  for (const e of [-1, 1]) b.add(G.ico(0.04, 0), M[1], { at: [x + e * 0.17, TOP + 0.1, 0.04], scale: [1.4, 1, 0.7] });
  for (const e of [-1, 1]) urn(b, x + e * 0.43, TOP, 0, 0.12, M);
  // the side seen from the street
  for (const z of [-0.25, -0.58]) b.sub({ at: [x - s * (w / 2 + 0.001), 0, z], rot: [0, (-s * Math.PI) / 2, 0] }, (p) => opening(p, 0, MAIN + 0.08, 0, 0.14, 0.36, { rows: 4, surround: M[1] }));
}

function wing(b, s) {
  const x = s * 0.79,
    w = 0.42;
  marble(b, x, FLOOR, -0.55, w, TOP - FLOOR - 0.02, 0.8, '#c4bab4');
  courses(b, x, -0.146, w, FLOOR, MAIN - 0.05, 6);
  opening(b, x, FLOOR + 0.02, -0.146, 0.2, 0.4, { cols: 2, rows: 3, lit: true, surround: M[1], hood: M[1], frame: '#4a4038' });
  statue(b, x + s * 0.17, FLOOR, -0.02, 0.36, M);
  box(b, M[1], x, MAIN - 0.03, -0.1, w, 0.045, 0.13);
  balustrade(b, x - 0.2, x + 0.2, MAIN - 0.01, -0.06, M[1]);
  // tall windows between columns, with small square ones above
  for (const u of [-0.085, 0.085]) {
    opening(b, x + u, MAIN + 0.03, -0.146, 0.12, 0.29, { rows: 4, frame: '#5a4a3c', surround: M[1] });
    opening(b, x + u, MAIN + 0.37, -0.146, 0.12, 0.09, { rows: 1, lit: u < 0, frame: '#5a4a3c', surround: M[1] });
  }
  for (const u of [-0.185, 0, 0.185]) column(b, x + u, MAIN - 0.01, -0.08, 0.027, 0.53, M);
  box(b, M[1], x, MAIN + 0.55, -0.1, w, 0.05, 0.12);
  cornice(b, x, TOP - 0.02, -0.55, w, 0.86, M, 0.06);
  balustrade(b, x - 0.2, x + 0.2, TOP - 0.02, -0.16, M[1]);
}

// The bowed porch: columns on a curve, an entablature and its balcony.
function porch(b) {
  const R = 0.66,
    bow = 0.42,
    at = (a, k = 1) => [k * R * Math.sin(a), k * bow * Math.cos(a) + 0.02];
  for (let i = 0; i < 8; i++) {
    const [x, z] = at(-1.32 + (i / 7) * 2.64);
    column(b, x, FLOOR, z, 0.036, 0.44, M);
  }
  const half = (k, h, y, tone, to) => {
    const pts = [];
    for (let i = 0; i <= 18; i++) pts.push([k * R * Math.cos((i / 18) * Math.PI), -k * bow * Math.sin((i / 18) * Math.PI)]);
    b.add(G.extrude(pts, h), tone, { at: [0, y + h / 2, 0.02], rot: [-Math.PI / 2, 0, 0], to });
  };
  half(1.08, 0.06, FLOOR + 0.44, M[0], M[1]);
  half(1.13, 0.03, FLOOR + 0.5, M[1]);
  // balusters round the edge
  for (let i = 0; i <= 38; i++) {
    const a = -1.5 + (i / 38) * 3,
      [x, z] = at(a, 1.06);
    b.add(i % 6 === 1 ? G.box(0.045, 0.11, 0.045, { base: true }) : pane(0.02, 0.075), M[1], { at: [x, FLOOR + 0.53 + (i % 6 === 1 ? 0 : 0.04), z] });
  }
  const rail = Array.from({ length: 17 }, (_, i) => at(-1.5 + (i / 16) * 3, 1.06)).map(([x, z]) => [x, FLOOR + 0.62, z]);
  b.add(G.tube(rail, 0.018, 20, 4), M[1]);
  // three doors behind, with the foyer's light falling through
  b.add(pane(1.05, 0.44), '#8d7f78', { at: [0, FLOOR + 0.22, 0.056] });
  for (const [x, w] of [[-0.34, 0.2], [0, 0.32], [0.34, 0.2]]) opening(b, x, FLOOR, 0.058, w, 0.36, { cols: 4, rows: 3, lit: true, frame: '#2e2622', surround: M[1] });
  for (const x of [-0.19, 0.19]) b.add(pane(0.07, 0.2), '#b8483c', { at: [x, FLOOR + 0.22, 0.06], to: '#e8b04c' });
}

// Carved garlands and figures that fill the tympanum.
function tympanum(b, y) {
  b.add(archPane(0.7, 0.36), '#b4a79f', { at: [0, y - 0.01, 0.03], to: '#e6dcd2' });
  statue(b, 0, y + 0.02, 0.06, 0.27, M, 1);
  for (const s of [-1, 1]) {
    b.add(G.extrude([[0, 0], [0.13, 0.1], [0.05, -0.05]], 0.02), M[1], { at: [s * 0.03, y + 0.18, 0.05], rot: [0, s > 0 ? 0 : Math.PI, 0] }); // wings
    for (const [u, v, r] of [[0.11, 0.07, 0.04], [0.17, 0.05, 0.035], [0.23, 0.05, 0.03], [0.14, 0.16, 0.028], [0.21, 0.13, 0.024]]) b.add(G.ico(r, 0), M[0], { at: [s * u, y + v, 0.05], to: M[1] });
  }
  for (let i = 0; i < 13; i++) {
    const a = ((i + 0.5) / 13) * Math.PI;
    b.add(G.ico(0.022, 0), M[1], { at: [0.43 * Math.cos(a), y + 0.43 * Math.sin(a), 0.085] });
  }
}

function centre(b) {
  const y = TOP - 0.05; // where the arch springs
  marble(b, 0, FLOOR, -0.5, 1.16, TOP - FLOOR, 1.1);
  courses(b, 0, 0.054, 1.14, FLOOR, MAIN, 6);
  // the upper windows between four columns
  b.add(pane(0.84, 0.52), '#8f8480', { at: [0, MAIN + 0.24, 0.056], to: '#b8aca6' });
  for (const x of [-0.24, 0, 0.24]) {
    opening(b, x, MAIN + 0.02, 0.058, 0.17, 0.27, { cols: 3, rows: 3, frame: '#4a3c32', surround: M[1] });
    opening(b, x, MAIN + 0.33, 0.058, 0.17, 0.12, { cols: 3, rows: 1, lit: true, frame: '#8a6a34', surround: M[1] });
  }
  for (const x of [-0.12, 0.12]) column(b, x, MAIN - 0.01, 0.09, 0.022, 0.48, M);
  for (const x of [-0.52, -0.42, 0.42, 0.52]) column(b, x, MAIN - 0.01, 0.12, 0.036, 0.55, M, 10);
  box(b, M[1], 0, MAIN + 0.55, 0.08, 1.18, 0.05, 0.17);
  // the attic behind the arch and its shoulders, each with a small window
  marble(b, 0, TOP - 0.02, -0.36, 1.52, 0.52, 0.76);
  cornice(b, 0, TOP + 0.53, -0.36, 1.5, 0.76, M, 0.05);
  for (const s of [-1, 1]) {
    opening(b, s * 0.63, TOP + 0.08, 0.022, 0.1, 0.22, { arch: true, rows: 3, surround: M[1], sill: M[1], frame: '#5a4a3c' });
    pilaster(b, s * 0.74, TOP, 0.026, 0.05, 0.5, M[0], M[1]);
    for (const u of [0.5, 0.62, 0.74]) urn(b, s * u, TOP + 0.53, 0.0, 0.1, M);
    // a winged group on each haunch of the arch
    statue(b, s * 0.4, TOP + 0.42, 0.12, 0.24, M, s);
    statue(b, s * 0.52, TOP + 0.3, 0.12, 0.18, M);
    statue(b, s * 0.3, TOP + 0.5, 0.12, 0.17, M, -s);
    for (const [u, v] of [[0.46, 0.43], [0.35, 0.5], [0.25, 0.53]]) b.add(G.ico(0.04, 0), M[0], { at: [s * u, TOP + v, 0.13], to: M[1] });
  }
  // the great arch, in receding mouldings
  for (const [r, t, z, tone] of [[0.55, 0.05, 0.08, M[1]], [0.485, 0.035, 0.11, M[0]], [0.42, 0.03, 0.09, M[1]], [0.37, 0.02, 0.06, M[0]]]) archivolt(b, 0, y, z, r, t, tone, M[1], 20, 4);
  for (let i = 0; i < 21; i++) {
    const a = ((i + 0.5) / 21) * Math.PI;
    b.add(G.box(0.03, 0.05, 0.03), M[1], { at: [0.52 * Math.cos(a), y + 0.52 * Math.sin(a), 0.13], rot: [0, 0, a - Math.PI / 2] });
  }
  tympanum(b, y);
  b.add(G.box(0.1, 0.14, 0.12), M[1], { at: [0, y + 0.58, 0.1] });
  statue(b, 0, y + 0.62, 0.1, 0.16, M);
}

// Marble steps, and the roofs behind the parapets.
function terrace(b) {
  for (const [w, d, y] of [[4.1, 0.62, 0], [3.98, 0.5, 0.04], [3.9, 0.4, 0.08]]) slabOn(b, M[0], 0, y, d / 2 - 0.3, w, 0.04, d + 0.6, M[1]);
  for (let i = 0; i < 3; i++) b.add(G.cyl(0.78 - i * 0.05, 0.8 - i * 0.05, 0.04, 26, { base: true }), M[0], { at: [0, i * 0.04, 0.06], scale: [1, 1, 0.76], to: M[1] });
  clad(b, 'marble', G.box(3.5, 0.02, 1.5), '#cdbfb4', { at: [0, TOP - 0.02, -0.9], to: '#e6dace' });
  marble(b, 0, FLOOR, -1.25, 3.3, TOP - FLOOR - 0.02, 1.0);
}

export function bellasArtes(b, rand) {
  terrace(b);
  for (const s of [-1, 1]) {
    pavilion(b, s);
    wing(b, s);
  }
  centre(b);
  porch(b);
  bellasDome(b, TOP, M, rand);
}
