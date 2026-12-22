/**
 * Amalienborg: one of the four rococo palaces round the octagonal square, its
 * paving, the red sentry boxes with their guards, and the lamps. The palace
 * stands on z = 0, centred, on y = 0; the square is centred on its statue, which
 * is in ./equestrian.js. Uses kit.js, ./parts.js and ../shared/.
 */
import { G } from '../../kit.js';
import { archPane, pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { slope } from '../shared/roofs.js';
import { box } from '../shared/streets.js';
import { FINE, PAL, arched, balustrade, block, cornice, crown, figure, lantern, rod, sash, urn } from './parts.js';

const LOW = '#bdaa82',
  HIGH = '#f7ecd0',
  SEAM = '#9c8a64',
  TILE = '#2c333d',
  TILE_LIGHT = '#6e7988';

function bays(b, x0, x1, n, { tall = 0.35 } = {}) {
  const w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * w;
    arched(b, x, 0.07, w * 0.52, 0.2, { frame: HIGH, bars: 1 });
    sash(b, x, 0.34 + tall / 2, w * 0.5, tall * 0.78, { frame: '#fffaf0', head: 0.02 });
    b.add(archPane(w * 0.44, 0.035), SEAM, { at: [x, 0.345 + tall * 0.92, 0.012], to: HIGH, ...FINE });
  }
}

/** A palace 1.7 wide; `flagged` leaves room for the royal standard. */
export function palace(b) {
  block(b, 'marble', 0, 0, -0.3, 1.24, 0.86, 0.6, LOW, HIGH);
  for (let k = 1; k < 5; k++) b.add(pane(1.24, 0.007), SEAM, { at: [0, k * 0.062, 0.003], ...FINE });
  bays(b, -0.62, -0.25, 2);
  bays(b, 0.25, 0.62, 2);
  box(b, LOW, 0, 0.32, 0.01, 1.26, 0.03, 0.05, HIGH);
  cornice(b, 0.9, 1.24, 0.6, { z: -0.3, h: 0.08, low: LOW, high: HIGH });
  clad(b, 'slate', slope(1.24, 0.6, 0.26, 0.17), TILE, { at: [0, 0.9, -0.3], to: TILE_LIGHT });
  box(b, TILE, 0, 1.165, -0.3, 0.92, 0.02, 0.28, TILE_LIGHT);
  for (const e of [-1, 1]) {
    balustrade(b, e < 0 ? -0.63 : 0.26, e < 0 ? -0.26 : 0.63, 0.9, 0.01, 0.075, { low: LOW, high: HIGH });
    urn(b, e * 0.6, 0.97, 0.01, 0.9, LOW, HIGH);
    urn(b, e * 0.42, 0.97, 0.01, 0.75, LOW, HIGH);
    box(b, '#8c5440', e * 0.36, 1.2, -0.3, 0.12, 0.24, 0.1, '#c0805f');
    box(b, HIGH, e * 0.36, 1.33, -0.3, 0.15, 0.025, 0.13);
    // side pavilion, lower and set forward
    b.sub({ at: [e * 0.79, 0, 0.05] }, (p) => {
      block(p, 'marble', 0, 0, -0.24, 0.34, 0.62, 0.48, LOW, HIGH);
      bays(p, -0.16, 0.16, 2, { tall: 0.24 });
      cornice(p, 0.66, 0.34, 0.48, { z: -0.24, h: 0.06, low: LOW, high: HIGH });
      clad(p, 'slate', slope(0.36, 0.5, 0.2, 0.13), TILE, { at: [0, 0.66, -0.24], to: TILE_LIGHT });
      urn(p, 0, 0.86, -0.24, 0.7, LOW, HIGH);
    });
  }
  // the centre: four columns, a balcony and the arms with their trophies
  b.sub({ at: [0, 0, 0.045] }, (p) => {
    block(p, 'marble', 0, 0, -0.2, 0.5, 0.92, 0.4, LOW, HIGH);
    for (const x of [-0.155, 0, 0.155]) {
      if (x) arched(p, x, 0.07, 0.085, 0.2, { frame: HIGH, bars: 1 });
      sash(p, x, 0.52, 0.09, 0.3, { frame: '#fffaf0', head: 0.02 });
    }
    p.add(archPane(0.13, 0.25), HIGH, { at: [0, 0.02, 0.005], ...FINE });
    p.add(archPane(0.1, 0.22), '#3c2a20', { at: [0, 0.02, 0.009], to: '#8a6444', ...FINE });
    for (const x of [-0.225, -0.078, 0.078, 0.225]) {
      rod(p, [x, 0.33, 0.032], [x, 0.82, 0.032], 0.021, LOW, { r2: 0.017, to: '#fffaf0', seg: 7 });
      box(p, HIGH, x, 0.835, 0.032, 0.055, 0.03, 0.05);
    }
    box(p, LOW, 0, 0.32, 0.03, 0.54, 0.03, 0.11, HIGH);
    cornice(p, 0.93, 0.5, 0.4, { z: -0.2, h: 0.07, low: LOW, high: HIGH });
    box(p, LOW, 0, 0.98, -0.03, 0.46, 0.1, 0.08, HIGH);
    p.add(G.extrude([[-0.13, 0], [0.13, 0], [0.11, 0.08], [0.06, 0.13], [0, 0.15], [-0.06, 0.13], [-0.11, 0.08]], 0.05), LOW, { at: [0, 1.03, -0.02], to: HIGH });
    p.add(G.sphere(0.04, 8, 6), PAL.gold, { at: [0, 1.09, 0.012], scale: [1, 1.2, 0.5], to: PAL.goldLight });
    crown(p, 0, 1.19, -0.02, 0.042);
    for (const e of [-1, 1]) figure(p, e * 0.18, 1.03, -0.02, 0.62, LOW, HIGH, { arm: 0.8 });
  });
}

/** A guard in a bearskin beside his red box. */
export function sentry(b, x, z, turn = 0) {
  b.sub({ at: [x, 0, z], rot: [0, turn, 0] }, (p) => {
    box(p, '#a81e2c', 0, 0.13, 0, 0.13, 0.26, 0.11, '#dc3a40');
    p.add(archPane(0.075, 0.2), '#3c1014', { at: [0, 0.015, 0.057], ...FINE });
    p.add(G.pyramid(0.17, 0.08, 0.15), '#8c1422', { at: [0, 0.26, 0], to: '#d43a40' });
    p.add(G.sphere(0.013, 6, 5), PAL.goldLight, { at: [0, 0.35, 0] });
    for (const e of [-1, 1]) p.add(G.box(0.012, 0.07, 0.016, { base: true }), '#6c90c0', { at: [0.13 + e * 0.01, 0, 0.05] });
    p.add(G.cyl(0.018, 0.022, 0.075, 6, { base: true }), '#1c2434', { at: [0.13, 0.065, 0.05] });
    p.add(pane(0.034, 0.008), '#fff8e8', { at: [0.13, 0.11, 0.073], rot: [0, 0, 0.7], ...FINE });
    p.add(G.sphere(0.016, 6, 5), '#eec09c', { at: [0.13, 0.155, 0.05] });
    p.add(G.sphere(0.022, 7, 6), '#191a1e', { at: [0.13, 0.185, 0.046], scale: [1, 1.35, 1] });
    rod(p, [0.155, 0.02, 0.06], [0.155, 0.2, 0.06], 0.004, '#4c3828', { seg: 3 });
  });
}

/** Rings and rays of pale stone in the cobbles, `r` across, flattened by `k`. */
export function square(b, r, k = 0.62) {
  const flat = [Math.PI / 2, 0, 0];
  b.add(G.cyl(r, r, 0.014, 8, { base: true }), '#a89f90', { rot: [0, Math.PI / 8, 0], scale: [1, 1, k] });
  b.add(G.cyl(r * 0.965, r * 0.965, 0.02, 8, { base: true }), '#cfc6b4', { rot: [0, Math.PI / 8, 0], scale: [1, 1, k] });
  for (const u of [0.55, 0.78]) b.add(G.torus(r * u, 0.016, 3, 32), '#8f8676', { at: [0, 0.016, 0], rot: flat, scale: [1, k, 0.4] });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    rod(b, [Math.sin(a) * r * 0.55, 0.018, Math.cos(a) * r * 0.55 * k], [Math.sin(a) * r * 0.93, 0.018, Math.cos(a) * r * 0.93 * k], 0.012, '#f3ead8', { seg: 3, mat: 'fine' });
  }
  for (const e of [-1, 1]) lantern(b, e * r * 0.8, 0.02, r * 0.3 * k, 0.42);
}

/** The garden on the quay below the palaces: a fountain in a round of box and roses. */
export function amaliehaven(b, rand) {
  b.add(G.cyl(0.3, 0.32, 0.03, 18, { base: true }), PAL.granite, { to: PAL.graniteLight });
  b.add(G.lathe([[0.2, 0.03], [0.21, 0.09], [0.17, 0.095], [0.16, 0.06]], 16), PAL.granite, { to: PAL.graniteLight });
  b.add(G.cyl(0.165, 0.165, 0.01, 14), '#5aa4c0', { at: [0, 0.07, 0], to: '#9cd0de', mat: 'spark' });
  b.add(G.cone(0.03, 0.34, 6, { base: true }), '#d8eef6', { at: [0, 0.07, 0], to: '#ffffff', mat: 'fine' });
  for (let i = 0; i < 6; i++) b.add(G.cone(0.012, 0.13, 4, { base: true }), '#d8eef6', { at: [Math.sin(i * 1.05) * 0.1, 0.07, Math.cos(i * 1.05) * 0.1], rot: [Math.cos(i * 1.05) * -0.4, 0, Math.sin(i * 1.05) * 0.4], to: '#ffffff', mat: 'fine' });
  for (let i = 0; i < 14; i++) b.add(G.ico(0.035, 0), '#3f7a34', { at: [Math.sin(i * 0.449) * 0.28, 0.05, Math.cos(i * 0.449) * 0.28], rot: [0, i, 0], to: '#8cbc54', mat: 'fine' });
  for (let i = 0; i < 9; i++) b.add(G.ico(0.014, 0), rand() < 0.5 ? '#f4a0b8' : '#fff4f0', { at: [Math.sin(i * 0.7) * 0.27, 0.09, Math.cos(i * 0.7) * 0.27], mat: 'fine' });
}
