/**
 * Chapultepec Castle on its terrace above the woods: the buttressed wall, the
 * arcade with its balcony, the upper storey and roof gardens, the stained-glass
 * gallery at the west end, corner turrets with battlements, and the round tower
 * called Caballero Alto with its belvedere, dome and flagpole. Stands on y = 0,
 * 3.5 wide, facing +z. Uses kit.js, ./parts.js and the shared shapes and skins.
 */
import { G } from '../../kit.js';
import { archPane, pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { clad } from '../shared/skins.js';
import { cypress } from '../shared/plants.js';
import { archivolt, balustrade, column, cornice, opening, pilaster, slabOn, statue, urn } from './parts.js';

const S = ['#c4b094', '#f2e2c4'], // warm cantera stone
  GREY = ['#7d7470', '#b8aaa0'],
  TILE = '#c0664a';
const wall = (b, x, y, z, w, h, d, [low, high] = S) => clad(b, 'sillar', G.box(w, h, d), low, { at: [x, y + h / 2, z], to: high });

// Battlements round the top of a tower.
function merlons(b, x, y, z, r, n) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    if (Math.cos(a) > -0.5) b.add(G.box(((r * Math.PI) / n) * 1.05, 0.055, 0.035), S[1], { at: [x + r * Math.sin(a), y + 0.027, z + r * Math.cos(a)], rot: [0, a, 0] });
  }
}

function turret(b, x, z, r, y0, h) {
  clad(b, 'sillar', G.cyl(r, r * 1.06, h, 16, { base: true, open: true }), S[0], { at: [x, y0, z], to: S[1] });
  for (const v of [0.4, 0.93]) b.add(G.cyl(r * 1.12, r * 1.05, 0.04, 16), S[1], { at: [x, y0 + h * v, z] });
  b.add(G.cyl(r * 1.16, r * 1.16, 0.03, 16), S[1], { at: [x, y0 + h, z] });
  merlons(b, x, y0 + h + 0.01, z, r * 1.08, 11);
  for (const [a, v] of [[-0.45, 0.6], [0.35, 0.6], [-0.05, 0.16]]) b.sub({ at: [x + r * 1.03 * Math.sin(a), y0 + h * v, z + r * 1.03 * Math.cos(a)], rot: [0, a, 0] }, (p) => opening(p, 0, 0, 0, 0.07, 0.15, { arch: true, cols: 1, rows: 2, surround: S[1], lit: a > 0 }));
}

// The retaining wall round the summit, on buttresses, with its balustrade.
function terrace(b) {
  wall(b, 0, -0.3, -0.35, 3.75, 0.62, 1.7, GREY);
  for (let i = 0; i < 12; i++) {
    const x = (i / 11 - 0.5) * 3.55;
    b.add(G.extrude([[0, 0], [0.13, 0], [0.03, 0.5], [0, 0.5]], 0.1), GREY[0], { at: [x, -0.3, 0.5], rot: [0, -Math.PI / 2, 0], to: GREY[1] });
    if (i < 11) b.add(archPane(0.075, 0.1), '#3c3638', { at: [x + 0.16, -0.05, 0.503] });
  }
  box(b, S[1], 0, 0.32, 0.47, 3.8, 0.04, 0.12);
  balustrade(b, -1.87, 1.87, 0.34, 0.5, S[1], { h: 0.1, step: 0.048, posts: 9 });
  for (let i = 0; i <= 9; i += 3) urn(b, -1.87 + (i / 9) * 3.74, 0.45, 0.5, 0.1, ['#8c5a40', '#d08c60']);
  clad(b, 'setts', G.box(3.7, 0.02, 1.6), '#cbb9a4', { at: [0, 0.33, -0.35], to: '#e0d0ba' });
}

// Eleven round arches with the gallery behind them.
function arcade(b) {
  const n = 11,
    w = 2.75,
    step = w / n,
    y = 0.34;
  wall(b, 0.1, y, -0.55, w + 0.1, 0.52, 0.8);
  for (let i = 0; i < n; i++) {
    const x = 0.1 + ((i + 0.5) / n - 0.5) * w,
      lit = i % 3 === 1;
    b.add(archPane(step * 0.8, 0.4), S[1], { at: [x, y, -0.146] });
    b.add(archPane(step * 0.64, 0.365), '#5c4a44', { at: [x, y, -0.142], to: '#8c7466' });
    b.add(archPane(step * 0.4, 0.27), lit ? '#ffb53a' : '#4a2c20', { at: [x, y, -0.138], to: lit ? '#ffe9a0' : '#94603c', mat: lit ? 'glow' : 'matte' });
    archivolt(b, x, y + 0.27, -0.13, step * 0.36, 0.011, S[1], S[1], 8, 4);
  }
  for (let i = 0; i <= n; i++) column(b, 0.1 + (i / n - 0.5) * w, y, -0.1, 0.021, 0.3, S, 6);
  box(b, S[1], 0.1, y + 0.53, -0.36, w + 0.2, 0.045, 0.72);
  balustrade(b, 0.1 - w / 2, 0.1 + w / 2, y + 0.55, -0.06, S[1], { posts: 11, step: 0.045 });
  for (let i = 0; i <= 11; i += 2) urn(b, 0.1 + (i / 11 - 0.5) * w, y + 0.645, -0.06, 0.07, S);
}

// The storey above: windows with balconies on the east side, stained glass west.
function upper(b) {
  const y = 0.89;
  wall(b, 0.62, y, -0.72, 1.7, 0.42, 0.66);
  for (let i = 0; i < 7; i++) {
    const x = 0.62 + ((i + 0.5) / 7 - 0.5) * 1.62;
    opening(b, x, y + 0.03, -0.388, 0.115, 0.27, { arch: i % 2 === 0, lit: i === 1 || i === 4, rows: 3, surround: S[1], frame: '#6a3c28', hood: i % 2 ? S[1] : undefined });
    if (i) pilaster(b, x - 0.116, y, -0.385, 0.03, 0.38, S[0], S[1]);
  }
  cornice(b, 0.62, y + 0.45, -0.72, 1.7, 0.66, S, 0.045);
  balustrade(b, -0.2, 1.44, y + 0.45, -0.4, S[1], { posts: 6 });
  clad(b, 'tile', G.box(1.55, 0.02, 0.5), TILE, { at: [0.62, y + 0.46, -0.72] });
  // a clock gable in the middle of it
  b.add(G.extrude([[-0.16, 0], [0.16, 0], [0.14, 0.1], [0.07, 0.19], [0, 0.22], [-0.07, 0.19], [-0.14, 0.1]], 0.08), S[0], { at: [0.62, y + 0.45, -0.39], to: S[1] });
  b.add(G.cyl(0.05, 0.05, 0.012, 14), '#fff8e4', { at: [0.62, y + 0.55, -0.345], rot: [Math.PI / 2, 0, 0] });
  for (const [u, v, turn] of [[0, 0.015, 0], [0.012, 0, 1.2]]) b.add(pane(0.007, 0.034), '#2c2622', { at: [0.62 + u, y + 0.55 + v, -0.336], rot: [0, 0, turn] });
  // the gallery of stained glass
  wall(b, -0.76, y, -0.72, 1.06, 0.36, 0.6);
  const glass = ['#f05a3a', '#ffc23a', '#58b86a', '#ffd86a', '#3f9ad0', '#ff9a4a'];
  for (let i = 0; i < 6; i++) {
    const x = -0.76 + ((i + 0.5) / 6 - 0.5) * 1.0;
    b.add(pane(0.145, 0.31), '#3a2c26', { at: [x, y + 0.17, -0.416] });
    for (let j = 0; j < 3; j++) b.add(pane(0.125, 0.085), '#ffb84a', { at: [x, y + 0.07 + j * 0.1, -0.412], to: '#fff0b0', mat: 'glow' });
    b.add(G.ico(0.038, 1), glass[i], { at: [x, y + 0.18, -0.405], scale: [1, 1.5, 0.1], mat: 'glow' });
    for (const [u, v] of [[-0.045, 0.06], [0.045, 0.06], [-0.045, 0.28], [0.045, 0.28]]) b.add(pane(0.022, 0.022), glass[(i + 2) % 6], { at: [x + u, y + v, -0.408], mat: 'glow' });
    column(b, x - 0.083, y, -0.38, 0.013, 0.34, S, 6);
  }
  cornice(b, -0.76, y + 0.39, -0.7, 1.06, 0.66, S, 0.04);
  balustrade(b, -1.27, -0.25, y + 0.39, -0.38, S[1], { posts: 4 });
  // pergola and planting on the roof garden
  for (let i = 0; i < 5; i++) b.add(G.ico(0.055, 1), '#4c7a34', { at: [-1.15 + i * 0.2, y + 0.47, -0.55], to: '#8fb650' });
}

// Caballero Alto, from square foot to flagpole. Returns the top of the pole.
function tower(b) {
  const x = -0.27,
    z = -0.86;
  wall(b, x, 0.85, z, 0.62, 0.62, 0.6);
  cornice(b, x, 1.5, z, 0.62, 0.6, S, 0.045);
  balustrade(b, x - 0.31, x + 0.31, 1.5, z + 0.31, S[1], { posts: 2 });
  clad(b, 'sillar', G.cyl(0.22, 0.23, 0.32, 18, { base: true, open: true }), S[0], { at: [x, 1.49, z], to: S[1] });
  b.add(G.cyl(0.27, 0.23, 0.05, 18), S[1], { at: [x, 1.82, z] });
  // the belvedere: arches all round under a battlemented crown
  clad(b, 'sillar', G.cyl(0.215, 0.215, 0.3, 18, { base: true, open: true }), S[0], { at: [x, 1.84, z], to: S[1] });
  for (let i = -3; i <= 3; i++) b.sub({ at: [x + 0.218 * Math.sin(i * 0.52), 1.87, z + 0.218 * Math.cos(i * 0.52)], rot: [0, i * 0.52, 0] }, (p) => opening(p, 0, 0, 0, 0.075, 0.19, { arch: true, cols: 1, rows: 2, lit: i % 2 === 0, surround: S[1] }));
  b.add(G.cyl(0.27, 0.235, 0.05, 18), S[1], { at: [x, 2.16, z] });
  merlons(b, x, 2.18, z, 0.255, 14);
  clad(b, 'copper', G.dome(0.17, 16, 6), '#7a9a8a', { at: [x, 2.18, z], scale: [1, 0.75, 1], to: '#b4ccb4' });
  b.add(G.cyl(0.009, 0.013, 0.62, 5, { base: true }), '#e8e4dc', { at: [x, 2.29, z] });
  b.add(G.ico(0.02, 1), '#e2b84a', { at: [x, 2.92, z] });
  return [x, 2.9, z];
}

/** Returns the spot where the flag is hoisted. */
export function castle(b) {
  terrace(b);
  arcade(b);
  upper(b);
  turret(b, -1.42, -0.28, 0.15, 0.32, 1.1);
  turret(b, 1.62, -0.36, 0.25, 0.32, 1.0);
  // lower wing joining the round keep
  slabOn(b, S[0], -1.42, 0.34, -0.75, 0.3, 0.86, 0.6, S[1]);
  for (const [x, s] of [[-1.7, 0.62], [-1.12, 0.5], [1.28, 0.55]]) cypress(b, x, 0.33, 0.26, s);
  for (const x of [-0.6, 0.55]) statue(b, x, 0.34, 0.28, 0.2, ['#cfc6be', '#fffaf2'], 1);
  return tower(b);
}
