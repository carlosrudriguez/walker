/**
 * The Vittoriano on the slope of the Capitol: the great stair between gilded
 * groups, the fountains of the two seas, the Altar of the Fatherland with Roma
 * in her golden niche, the king on horseback, the curved portico of sixteen
 * columns with the regions above it, and a pavilion with a quadriga at each end.
 * The foot of the stair is near z = 0.9. Uses kit.js, ./stonework.js,
 * ./bronzes.js, ./surfaces.js and ../shared/.
 */
import { G, THREE } from '../../kit.js';
import { pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { king, quadriga } from './bronzes.js';
import { GOLD, GOLD_LIGHT, balustrade, column, cornice, pediment, statue } from './stonework.js';
import { LIBERTY, UNITY, signboard } from './surfaces.js';

// Botticino marble stays white and cool in the evening light.
const LOW = '#c4c0ba',
  HIGH = '#f7f5f0',
  EDGE = '#ffffff',
  SHADE = '#8f8a86';
const wall = (b, x, y, z, w, h, d) => clad(b, 'marble', G.box(w, h, d), LOW, { at: [x, y + h / 2, z], to: HIGH });
const ledge = (b, x, y, z, w, d) => cornice(b, x, y, z, w, { d, low: LOW, high: HIGH });

// n steps rising to the back from y0 to y1.
function stair(b, x, w, y0, y1, z, run, n) {
  const h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) box(b, i % 2 ? LOW : '#b4afa9', x, (y0 + (i + 1) * h) / 2 + y0 / 2, z - ((i + 0.5) * run) / n, w, (i + 1) * h, run / n, i % 2 ? HIGH : '#e4e0da');
}

function relief(b, x, y, z, w, n, h) {
  b.add(pane(w, h), '#a9a39c', { at: [x, y + h / 2, z + 0.004], to: '#cfcac3' });
  for (let i = 0; i < n; i++) statue(b, x + ((i + 0.5) / n - 0.5) * w, y, z + 0.008, h * (0.86 + 0.1 * (i % 2)), { low: LOW, high: EDGE, arm: [0, 1, -1][i % 3], turn: i < n / 2 ? 0.7 : -0.7, seg: 5 });
}

function terraces(b) {
  // the lower terrace: stair, gilded groups, two fountains
  wall(b, 0, 0, -0.85, 3.6, 0.52, 1.7);
  stair(b, 0, 1.36, 0, 0.52, 0.72, 0.72, 9);
  for (const e of [-1, 1]) {
    wall(b, e * 0.8, 0, 0.36, 0.22, 0.6, 0.78);
    box(b, LOW, e * 0.8, 0.615, 0.36, 0.27, 0.035, 0.83, EDGE);
    // Thought and Action in gilded bronze
    for (const [u, v, h, arm] of [[0, 0.52, 0.36, e], [-0.05, 0.36, 0.28, -e], [0.05, 0.22, 0.24, 0]]) statue(b, e * 0.8 + u, 0.63, v, h, { low: GOLD, high: GOLD_LIGHT, arm, staff: arm === e, mat: 'paint' });
    // the Tyrrhenian and the Adriatic pour into basins against the wall
    b.add(G.lathe([[0.32, 0], [0.34, 0.03], [0.33, 0.1], [0.29, 0.1], [0.28, 0.07]], 16), LOW, { at: [e * 1.36, 0, 0.06], scale: [1, 1, 0.55], to: EDGE });
    b.add(G.cyl(0.29, 0.29, 0.008, 16), '#3f8fa8', { at: [e * 1.36, 0.08, 0.06], scale: [1, 1, 0.55], to: '#8fd2de' });
    box(b, LOW, e * 1.36, 0.15, 0.06, 0.24, 0.12, 0.12, HIGH);
    b.sub({ at: [e * 1.36, 0.2, 0.07], rot: [0, 0, e * 1.1] }, (p) => statue(p, 0, -0.04, 0, 0.26, { low: LOW, high: EDGE, arm: e }));
    b.add(pane(0.1, 0.1), '#a8dcea', { at: [e * 1.36, 0.13, 0.13], to: '#ffffff' });
    balustrade(b, e * 1.36 - 0.42, e * 1.36 + 0.42, 0.52, -0.05, 0.1, 13, { low: LOW, high: HIGH });
    box(b, SHADE, e * 1.36, 0.29, 0.004, 0.56, 0.22, 0.01, '#d9d4cd');
  }
  ledge(b, 0, 0.53, -0.02, 3.6, 0.06);

  // the altar: Roma in a golden niche between two processions
  wall(b, 0, 0.52, -1.1, 3.2, 0.5, 1.2);
  ledge(b, 0, 1.03, -0.52, 3.2, 0.06);
  relief(b, -0.6, 0.66, -0.5, 0.86, 11, 0.23);
  relief(b, 0.6, 0.66, -0.5, 0.86, 11, 0.23);
  box(b, LOW, 0, 0.79, -0.47, 0.32, 0.46, 0.08, EDGE);
  b.add(pane(0.2, 0.33), GOLD, { at: [0, 0.78, -0.428], to: GOLD_LIGHT });
  statue(b, 0, 0.625, -0.415, 0.31, { low: LOW, high: EDGE, arm: 1, staff: true, seg: 9 });
  pediment(b, 0, 1.02, -0.43, 0.36, 0.09, 0.08, { low: LOW, high: EDGE, field: LOW });
  // the tomb of the unknown soldier: wreath and two flames
  box(b, LOW, 0, 0.56, -0.36, 0.34, 0.07, 0.14, EDGE);
  b.add(G.torus(0.045, 0.014, 5, 12), '#2f6a3a', { at: [0, 0.6, -0.285], to: '#6aa04a' });
  for (const e of [-1, 1]) {
    b.add(G.lathe([[0.012, 0], [0.012, 0.1], [0.035, 0.13]], 7), '#4a3a30', { at: [e * 0.24, 0.52, -0.33] });
    b.add(G.cone(0.02, 0.07, 6), '#ff9a3c', { at: [e * 0.24, 0.69, -0.33], to: '#fff0a4', mat: 'glow' });
    stair(b, e * 1.28, 0.5, 0.52, 1.02, -0.2, 0.42, 7);
    box(b, LOW, e * 1.0, 0.77, -0.38, 0.05, 0.52, 0.42, EDGE);
  }

  // the king
  wall(b, 0, 1.02, -0.98, 0.42, 0.52, 0.7);
  box(b, LOW, 0, 1.06, -0.98, 0.52, 0.08, 0.8, EDGE);
  box(b, LOW, 0, 1.55, -0.98, 0.5, 0.05, 0.78, EDGE);
  for (const x of [-0.13, 0, 0.13]) statue(b, x, 1.12, -0.61, 0.3, { low: LOW, high: EDGE, arm: x > 0 ? 1 : 0, seg: 6 }); // the noble cities
  b.sub({ at: [0, 1.575, -0.98], scale: 0.56 }, king);
}

// The portico bends back towards its middle.
const bend = (x) => -1.52 - 0.16 * Math.cos((x / 1.25) * (Math.PI / 2));

function portico(b) {
  wall(b, 0, 0.9, -1.85, 3.7, 0.42, 1.0);
  ledge(b, 0, 1.33, -1.36, 3.7, 0.06);
  for (const e of [-1, 1]) balustrade(b, e * 0.75 - 0.5, e * 0.75 + 0.5, 1.33, -1.36, 0.08, 16, { low: LOW, high: HIGH });
  b.add(G.box(2.7, 0.9, 0.05, { base: true }), '#7c6e68', { at: [0, 1.32, -1.96], to: '#c9beb6' }); // the wall in shade
  for (let i = 0; i < 15; i++) b.add(pane(0.1, 0.34), i % 2 ? '#a4584a' : '#b08a4c', { at: [((i + 0.5) / 15 - 0.5) * 2.5, 1.68, -1.93], to: '#d8b088' });
  for (let i = 0; i < 16; i++) {
    const x = ((i / 15) * 2 - 1) * 1.17;
    column(b, x, 1.32, bend(x), 0.038, 0.84, { low: LOW, high: EDGE, seg: 10 });
    // one statue for each region stands over each column
    statue(b, x, 2.4, bend(x) + 0.05, 0.2, { low: LOW, high: EDGE, arm: [1, 0, -1][i % 3], staff: i % 4 === 1, seg: 6 });
  }
  for (let i = 0; i < 15; i++) {
    const [p, q] = [i, i + 1].map((k) => ((k / 15) * 2 - 1) * 1.17),
      x = (p + q) / 2,
      a = Math.atan2(bend(p) - bend(q), q - p);
    b.sub({ at: [x, 0, (bend(p) + bend(q)) / 2 - 0.04], rot: [0, a, 0] }, (s) => {
      const w = q - p + 0.012;
      box(s, LOW, 0, 2.23, 0, w, 0.13, 0.2, HIGH);
      box(s, EDGE, 0, 2.31, 0.03, w, 0.03, 0.27);
      for (const u of [-0.03, 0.03]) box(s, HIGH, u, 2.285, 0.115, 0.022, 0.02, 0.04);
      s.add(new THREE.RingGeometry(0.012, 0.026, 7), EDGE, { at: [0, 2.22, 0.103] });
      box(s, LOW, 0, 2.38, -0.05, w, 0.14, 0.14, HIGH);
      box(s, LOW, 0, 2.52, -0.14, w, 0.16, 0.1, HIGH);
      box(s, EDGE, 0, 2.61, -0.13, w, 0.025, 0.15);
    });
  }
  // the pavilions
  for (const e of [-1, 1])
    b.sub({ at: [e * 1.56, 0, -1.5] }, (p) => {
      wall(p, 0, 0.9, 0, 0.78, 0.42, 0.94);
      wall(p, 0, 1.32, -0.1, 0.66, 0.84, 0.6);
      p.add(pane(0.2, 0.46), '#6a5248', { at: [0, 1.58, 0.206], to: '#94786a' });
      pediment(p, 0, 1.83, 0.22, 0.28, 0.07, 0.03, { low: LOW, high: EDGE, field: LOW });
      for (const x of [-0.285, -0.1, 0.1, 0.285]) column(p, x, 1.32, 0.36, 0.04, 0.84, { low: LOW, high: EDGE, seg: 10 });
      box(p, LOW, 0, 2.23, 0.02, 0.74, 0.13, 0.84, HIGH);
      signboard(p, e < 0 ? UNITY : LIBERTY, 0.66, 0.066, [0, 2.23, 0.444]);
      cornice(p, 0, 2.33, 0.02, 0.74, { d: 0.84, dentils: 14, low: LOW, high: HIGH });
      pediment(p, 0, 2.33, 0.45, 0.82, 0.19, 0.86, { low: LOW, high: EDGE, field: '#d0cbc4' });
      for (const [u, h] of [[-0.14, 0.07], [0, 0.12], [0.14, 0.07]]) statue(p, u, 2.355, 0.46, h, { low: LOW, high: EDGE, arm: u ? Math.sign(u) : 0, seg: 5 });
      box(p, LOW, 0, 2.53, 0.02, 0.58, 0.12, 0.5, EDGE);
      p.sub({ at: [0, 2.59, 0.06], scale: 0.42 }, quadriga);
      for (const x of [-0.36, 0.36]) statue(p, x, 2.34, 0.42, 0.16, { low: LOW, high: EDGE, seg: 5 });
    });
}

export function vittoriano(b) {
  terraces(b);
  portico(b);
}
