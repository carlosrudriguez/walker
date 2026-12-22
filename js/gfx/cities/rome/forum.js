/**
 * The Roman Forum: the Arch of Septimius Severus, the granite front of the
 * Temple of Saturn, the three columns of Castor and Pollux, the Column of Phocas,
 * brick arches, fallen drums in the grass, the slabs of the Via Sacra, and the
 * tall arcaded wall of the Tabularium that carries the Capitol behind. x runs
 * from about -2.1 to 2.1. Uses kit.js, ./stonework.js, ./surfaces.js and ../shared/.
 */
import { G, THREE } from '../../kit.js';
import { mix, pane, shaft } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { cypress, ivy, meadow, shrub } from '../shared/plants.js';
import { box } from '../shared/streets.js';
import { DARK, PALE, STONE, TRIM, column, cornice, pierced, statue } from './stonework.js';
import { SENATE, laid, signboard } from './surfaces.js';

const GREY = '#827c7a',
  GREY_LIGHT = '#d4cbc2',
  BRICK = '#96624a',
  ROSE = '#dcac88';

function severus(b) {
  const w = 1.36,
    d = 0.42;
  clad(b, 'travertine', pierced(w, 0.8, d, [[-0.45, 0.2, 0.42], [0, 0.36, 0.64], [0.45, 0.2, 0.42]], 9), '#c8b597', { to: PALE });
  for (const [x, aw, ah] of [[-0.45, 0.2, 0.42], [0, 0.36, 0.64], [0.45, 0.2, 0.42]]) {
    // mouldings round the arches, coffers inside
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * Math.PI,
        r = aw / 2 + 0.014;
      b.add(G.box(0.03, 0.028, 0.016), TRIM, { at: [x + r * Math.cos(a), ah - aw / 2 + r * Math.sin(a), d / 2 + 0.006], rot: [0, 0, a - Math.PI / 2] });
    }
    box(b, TRIM, x, ah + 0.012, d / 2 + 0.018, 0.035, 0.06, 0.03);
  }
  // panels of battle scenes above the small arches, victories over the great one
  for (const e of [-1, 1]) {
    b.add(pane(0.24, 0.2), '#a8937a', { at: [e * 0.45, 0.6, d / 2 + 0.004] });
    for (let i = 0; i < 10; i++) statue(b, e * 0.45 + ((i % 5) - 2) * 0.045, 0.505 + (i > 4 ? 0.095 : 0), d / 2 + 0.006, 0.088, { seg: 4, arm: i % 3 ? 0 : 1 });
    statue(b, e * 0.17, 0.565, d / 2 + 0.006, 0.17, { wings: true, arm: -e, seg: 6 });
    for (const x of [e * 0.27, e * 0.62]) {
      box(b, STONE, x, 0.1, d / 2 + 0.07, 0.12, 0.2, 0.12, TRIM);
      column(b, x, 0.2, d / 2 + 0.075, 0.028, 0.57, { seg: 9 });
      box(b, STONE, x, 0.8, d / 2 + 0.06, 0.1, 0.07, 0.14, TRIM);
      statue(b, x, 0.87, d / 2 + 0.08, 0.17, { arm: e, seg: 6 });
    }
  }
  cornice(b, 0, 0.86, 0, w, { d, dentils: 26 });
  clad(b, 'travertine', G.box(w - 0.04, 0.27, d - 0.04, { base: true }), '#d2bfa2', { at: [0, 0.86, 0], to: PALE });
  signboard(b, SENATE, 0.94, 0.12, [0, 1.0, d / 2 - 0.012]);
  cornice(b, 0, 1.16, 0, w - 0.02, { d });
  // grass and capers have found the top
  for (let i = 0; i < 5; i++) b.add(G.ico(0.03 + (i % 2) * 0.014, 0), '#5c7c3a', { at: [-0.5 + i * 0.26, 1.17, 0.08], scale: [1.3, 0.7, 1], to: '#a4b45c' });
}

function saturn(b) {
  clad(b, 'travertine', G.box(1.42, 0.4, 0.84, { base: true }), '#a8947a', { to: '#d8c4a6' });
  box(b, STONE, 0, 0.41, 0, 1.48, 0.035, 0.9, TRIM);
  const cols = [];
  for (let i = 0; i < 6; i++) cols.push([-0.56 + i * 0.224, 0.32]);
  cols.push([-0.56, 0.06], [0.56, 0.06]);
  for (const [x, z] of cols) {
    column(b, x, 0.42, z, 0.052, 1.06, { low: GREY, high: GREY_LIGHT, seg: 10 });
    for (const e of [-1, 1]) b.add(G.torus(0.024, 0.012, 4, 8), TRIM, { at: [x + e * 0.056, 1.42, z + 0.05] }); // Ionic scrolls
  }
  const y = 1.48;
  clad(b, 'travertine', G.box(1.3, 0.22, 0.17, { base: true }), '#c0ac90', { at: [0, y, 0.32], to: PALE });
  for (const e of [-1, 1]) box(b, STONE, e * 0.565, y + 0.11, 0.14, 0.17, 0.22, 0.4, PALE);
  signboard(b, SENATE, 1.16, 0.1, [0, y + 0.1, 0.408]);
  cornice(b, 0, y + 0.29, 0.32, 1.3, { d: 0.17, dentils: 26 });
  // what is left of the pediment
  b.add(G.extrude([[-0.62, 0], [0.5, 0], [0.42, 0.1], [0.2, 0.13], [0.05, 0.24], [-0.1, 0.23], [-0.3, 0.12]], 0.12), STONE, { at: [0, y + 0.29, 0.31], to: PALE });
}

function dioscuri(b) {
  clad(b, 'opus', G.box(0.9, 0.42, 0.5, { base: true }), BRICK, { to: ROSE });
  box(b, STONE, 0, 0.44, 0.02, 0.8, 0.05, 0.4, TRIM);
  laid(b, 'opus', G.box(0.4, 0.2, 0.44, { base: true }), '#8c6a50', { at: [-0.6, 0, 0], rot: [0, 0.25, 0], to: '#c8a07c', shift: 2 });
  for (const x of [-0.24, 0, 0.24]) {
    b.add(shaft(0.05, 0.043, 1.2, 10), STONE, { at: [x, 0.5, 0], to: '#fff4e0' });
    b.add(G.torus(0.055, 0.016, 5, 12), TRIM, { at: [x, 0.49, 0], rot: [Math.PI / 2, 0, 0] });
    b.add(G.cyl(0.07, 0.044, 0.11, 8, { base: true, open: true }), STONE, { at: [x, 1.69, 0], to: TRIM });
    for (let i = 0; i < 8; i++) b.add(G.pyramid(0.03, 0.06), STONE, { at: [x + 0.056 * Math.sin(i * 0.785), 1.7 + (i % 2) * 0.035, 0.056 * Math.cos(i * 0.785)], rot: [0, i * 0.785, 0], to: '#fff8ea' });
    box(b, TRIM, x, 1.81, 0, 0.16, 0.022, 0.16);
  }
  box(b, STONE, 0, 1.865, 0, 0.64, 0.09, 0.15, PALE);
  box(b, STONE, -0.02, 1.945, 0, 0.58, 0.07, 0.14, TRIM);
  for (let i = 0; i < 9; i++) box(b, TRIM, -0.24 + i * 0.056, 1.99, 0.085, 0.026, 0.026, 0.03);
  b.add(G.extrude([[-0.3, 0], [0.24, 0], [0.2, 0.05], [0.02, 0.06], [-0.04, 0.03], [-0.28, 0.05]], 0.2), STONE, { at: [0, 2.0, 0], to: '#fff8ea' });
}

function phocas(b) {
  for (let i = 0; i < 4; i++) box(b, STONE, 0, 0.03 + i * 0.05, 0, 0.62 - i * 0.12, 0.05, 0.62 - i * 0.12, TRIM);
  laid(b, 'opus', G.box(0.2, 0.2, 0.2, { base: true }), '#a87c58', { at: [0, 0.2, 0], to: '#dcb490' });
  column(b, 0, 0.4, 0, 0.046, 1.12, { seg: 14 });
  box(b, STONE, 0, 1.56, 0, 0.13, 0.07, 0.13, TRIM);
}

// The Tabularium: tufa blocks and open arches between half columns.
export function tabularium(b, w, h) {
  const n = Math.round(w / 0.5),
    step = w / n;
  clad(b, 'travertine', G.box(w, h, 0.4, { base: true }), '#8c745a', { to: '#c8a67e' });
  const y = h * 0.5;
  clad(b, 'travertine', pierced(w, h * 0.5, 0.16, Array.from({ length: n }, (_, i) => [(i + 0.5) * step - w / 2, step * 0.52, h * 0.37])), '#a48a6a', { at: [0, y, 0.27], to: '#e0c49c' });
  for (let i = 0; i <= n; i++) {
    const x = i * step - w / 2;
    if (i < n) b.add(pane(step * 0.56, h * 0.38), '#4c382e', { at: [x + step / 2, y + h * 0.19, 0.205], to: '#80604a' });
    box(b, '#b89c78', x, y + h * 0.22, 0.37, 0.07, h * 0.44, 0.06, PALE);
    if (i < n) b.add(pane(0.09, 0.14), '#5c4638', { at: [x + step / 2, h * 0.28, 0.204] });
  }
  cornice(b, 0, y, 0.24, w, { d: 0.2 });
  cornice(b, 0, h + 0.02, 0.24, w, { d: 0.26, dentils: n * 5 });
}

// Low walls of vanished shops, drums, blocks and a headless statue in the grass.
function ruins(b, rand) {
  for (let i = 0; i < 30; i++) {
    const x = -2.1 + rand() * 4.2,
      z = -1.25 - rand() * 3.4,
      k = rand();
    if (Math.abs(x - 1.05) < 0.85 && Math.abs(z + 2.3) < 0.55) continue;
    if (k < 0.35) {
      const r = 0.055 + rand() * 0.02;
      b.add(shaft(r, r, 0.14, 8), STONE, { at: [x, r, z], rot: [Math.PI / 2, 0, rand() * 3], to: '#fff2dc' });
      b.add(G.cyl(r * 0.86, r * 0.86, 0.13, 10), PALE, { at: [x, r, z + 0.006], rot: [Math.PI / 2, 0, 0] });
    } else if (k < 0.55) b.add(shaft(0.055, 0.05, 0.16 + rand() * 0.3, 8), STONE, { at: [x, 0, z], to: TRIM });
    else if (k < 0.8) b.add(G.box(0.2 + rand() * 0.14, 0.09, 0.13, { base: true }), STONE, { at: [x, 0, z], rot: [0, rand() * 3, 0], to: PALE });
    else {
      b.add(G.box(0.17, 0.07, 0.17, { base: true }), STONE, { at: [x, 0, z], rot: [0, rand() * 3, 0.1], to: TRIM });
      for (let j = 0; j < 4; j++) b.add(G.pyramid(0.06, 0.07), TRIM, { at: [x + (j % 2 ? 0.05 : -0.05), 0.07, z + (j > 1 ? 0.05 : -0.05)] });
    }
  }
  for (const [x, z, w, h, turn] of [[-1.8, -2.1, 0.7, 0.18, 0], [-1.5, -1.75, 0.5, 0.12, 1.2], [-0.35, -1.7, 0.6, 0.14, 0.1], [1.85, -3.1, 0.5, 0.3, 0.2]])
    laid(b, 'opus', G.box(w, h, 0.12, { base: true }), BRICK, { at: [x, 0, z], rot: [0, turn, 0], to: ROSE, shift: x });
}

export function forum(b, rand) {
  // worn grass, and basalt slabs winding from the terrace through the arch
  clad(b, 'plaster', G.box(4.5, 0.02, 4.6, { base: true }), '#8c9a56', { at: [0, 0, -3.45], to: '#a8ac68' });
  meadow(b, [-2.2, 2.2], [-5, -1.2], 170, () => 0.02, rand);
  for (let i = 0; i < 26; i++) {
    const t = i / 26,
      x = 1.05 - Math.pow(t, 1.6) * 1.1 + Math.sin(t * 5) * 0.12;
    for (const s of [-1, 0, 1]) b.add(new THREE.CircleGeometry(0.135, 6), mix('#6c666a', '#9c948e', rand()), { at: [x + s * 0.21 + rand() * 0.04, 0.034, -1.15 - t * 3.8], rot: [-Math.PI / 2, 0, rand()], scale: [1.05, 0.8, 1], to: mix('#8c868a', '#b8aea6', rand()) });
  }
  b.sub({ at: [1.05, 0.02, -2.3], rot: [0, -0.08, 0] }, severus);
  b.sub({ at: [-1.2, 0.02, -3.5], rot: [0, 0.12, 0] }, saturn);
  b.sub({ at: [0.05, 0.02, -2.95], rot: [0, 0.1, 0] }, dioscuri);
  b.sub({ at: [-1.9, 0.02, -2.6] }, phocas);
  // the arches of a basilica
  clad(b, 'opus', pierced(1.5, 0.84, 0.24, [[-0.48, 0.32, 0.56], [0, 0.32, 0.56], [0.48, 0.32, 0.56]]), BRICK, { at: [1.4, 0, -4.2], to: ROSE });
  b.add(pane(1.4, 0.6), DARK, { at: [1.4, 0.3, -4.33], to: '#7a5a48' });
  b.sub({ at: [1.95, 0.02, -4.07], scale: 1.7 }, (p) => ivy(p, 0, 0, 0, 0.2, 0.46, rand));
  ruins(b, rand);
  for (const [x, z, s] of [[-2.25, -4.4, 1.5], [-2.0, -4.9, 1.25], [2.2, -3.5, 1.35], [2.35, -4.3, 1.6], [0.35, -4.6, 1.2], [2.2, -1.65, 0.85], [-2.2, -1.5, 0.8]]) cypress(b, x, 0, z, s);
  for (const [x, z, s] of [[-0.55, -2.3, 0.13], [0.35, -4.0, 0.2], [-0.2, -4.2, 0.18], [1.75, -1.5, 0.1], [2.0, -2.6, 0.14]]) shrub(b, x, 0, z, s, rand);
}
