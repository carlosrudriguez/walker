/**
 * The Nimb in Tivoli: a white Moorish palace with a great onion dome, corner
 * domes and minarets, horseshoe arches, bands of glazed tiles and every edge
 * drawn in electric bulbs. The front stands on z = 0, centred, on y = 0.
 * Uses kit.js, ./parts.js and the shapes, skins and streets of ../shared/.
 */
import { THREE, G } from '../../kit.js';
import { pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { FINE, PAL, TAU, block, cornice, finial, rod } from './parts.js';

const WALL = '#e8dcc4',
  WHITE = '#fffaf0',
  TILE = '#2f8a92',
  GOLD = '#d2a842',
  BULB = PAL.bulb;

/** A keyhole opening standing on y = 0; w is the width of its round head. */
export function horseshoe(w, h) {
  const r = w / 2,
    s = new THREE.Shape(),
    a = 0.5;
  s.moveTo(-r * Math.cos(a), 0);
  s.lineTo(r * Math.cos(a), 0);
  s.lineTo(r * Math.cos(a), h - r - r * Math.sin(a));
  s.absarc(0, h - r, r, -a, Math.PI + a, false);
  return new THREE.ShapeGeometry(s, 7);
}
export const onion = (r, seg = 14) => G.lathe([[0.62, 0], [0.86, 0.16], [1, 0.46], [0.97, 0.78], [0.8, 1.08], [0.55, 1.34], [0.3, 1.58], [0.12, 1.84], [0.02, 2.12]].map(([u, v]) => [u * r, v * r]), seg);

/** Bulbs along a straight line, as small bright squares facing the viewer. */
export function bulbs(b, p, q, step = 0.07, size = 0.03, tone = BULB) {
  const n = Math.max(1, Math.round(Math.hypot(...p.map((v, i) => q[i] - v)) / step));
  for (let i = 0; i <= n; i++) b.add(pane(size, size), tone, { at: p.map((v, k) => v + ((q[k] - v) * i) / n), rot: [0, 0, 0.78], mat: 'glow' });
}
export function halo(b, x, y, z, r, n, from = 0, to = Math.PI, size = 0.03, tone = BULB) {
  for (let i = 0; i <= n; i++) {
    const a = from + ((to - from) * i) / n;
    b.add(pane(size, size), tone, { at: [x + r * Math.cos(a), y + r * Math.sin(a), z], rot: [0, 0, 0.78], mat: 'glow' });
  }
}

function key(b, x, y, w, h, { z = 0, door = false } = {}) {
  b.add(horseshoe(w + 0.075, h + 0.05), GOLD, { at: [x, y - 0.01, z + 0.005], to: '#f4dc94', ...FINE });
  b.add(horseshoe(w + 0.045, h + 0.03), TILE, { at: [x, y - 0.006, z + 0.008], to: '#7cc4c4', ...FINE });
  b.add(horseshoe(w, h), '#1f3c4c', { at: [x, y, z + 0.012], to: '#6fa8b8', ...FINE });
  b.add(pane(0.011, h * 0.9), '#e8dcc0', { at: [x, y + h * 0.46, z + 0.016], ...FINE });
  for (const k of door ? [0.45] : [0.3, 0.58]) b.add(pane(w * 0.86, 0.011), '#e8dcc0', { at: [x, y + h * k, z + 0.016], ...FINE });
  if (!door) box(b, WHITE, x, y - 0.02, z + 0.014, w + 0.08, 0.024, 0.04);
}

/** A strip of glazed tiles with small gilt diamonds. */
function tiles(b, x0, x1, y, z, h = 0.07) {
  b.add(pane(x1 - x0, h), TILE, { at: [(x0 + x1) / 2, y, z + 0.004], to: '#58acb0', ...FINE });
  const n = Math.round((x1 - x0) / 0.085);
  for (let i = 0; i < n; i++) b.add(pane(h * 0.44, h * 0.44), i % 2 ? '#f6e4a4' : GOLD, { at: [x0 + ((i + 0.5) * (x1 - x0)) / n, y, z + 0.008], rot: [0, 0, 0.785], ...FINE });
}
function merlons(b, x0, x1, y, z, step = 0.13) {
  const n = Math.round((x1 - x0) / step);
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i + 0.5) * (x1 - x0)) / n;
    b.add(G.extrude([[-0.044, 0], [0.044, 0], [0.044, 0.06], [0.022, 0.06], [0.022, 0.095], [0, 0.125], [-0.022, 0.095], [-0.022, 0.06], [-0.044, 0.06]], 0.04), WALL, { at: [x, y, z], to: WHITE });
  }
}

function dome(b, y, r, ribs, size) {
  clad(b, 'plaster', onion(r, 18), '#d8ceb8', { at: [0, y, 0], to: '#fffdf4', wrap: [3, 2] });
  b.add(G.lathe([[0.98, 0.42], [1.02, 0.46], [0.98, 0.5]].map(([u, v]) => [u * r, v * r]), 18), GOLD, { at: [0, y, 0], to: PAL.goldLight, mat: 'spark' });
  const line = [[0.62, 0], [0.86, 0.16], [1, 0.46], [0.97, 0.78], [0.8, 1.08], [0.55, 1.34], [0.3, 1.58], [0.12, 1.84]];
  for (let i = 0; i < ribs; i++) {
    const a = (i / ribs) * TAU;
    if (Math.cos(a) < -0.1) continue;
    for (let k = 1; k < line.length; k++) {
      const [u0, v0] = line[k - 1],
        [u1, v1] = line[k];
      for (const m of [0.25, 0.75]) {
        const u = (u0 + (u1 - u0) * m) * r + 0.012;
        b.add(pane(size, size), BULB, { at: [u * Math.sin(a), y + (v0 + (v1 - v0) * m) * r, u * Math.cos(a)], rot: [0, a, 0], mat: 'glow' });
      }
    }
  }
  finial(b, y + r * 2.04, r * 0.12 + 0.008, r * 0.7 + 0.05);
}

function minaret(b, x, z, h) {
  b.sub({ at: [x, 0, z] }, (p) => {
    clad(p, 'plaster', G.cyl(0.068, 0.09, h, 10, { base: true, open: true }), WALL, { to: WHITE });
    for (const y of [h * 0.56, h * 0.8]) {
      p.add(G.lathe([[0.07, -0.06], [0.125, 0], [0.125, 0.03], [0.07, 0.03]], 10), WALL, { at: [0, y, 0], to: WHITE });
      for (let i = 0; i < 9; i++) {
        const a = -1.5 + i * 0.375;
        p.add(pane(0.028, 0.028), BULB, { at: [0.13 * Math.sin(a), y + 0.02, 0.13 * Math.cos(a)], rot: [0, a, 0], mat: 'glow' });
      }
      for (const a of [-0.7, 0, 0.7]) p.sub({ rot: [0, a, 0] }, (q) => q.add(horseshoe(0.04, 0.12), '#24485a', { at: [0, y + 0.05, 0.078], ...FINE }));
    }
    p.add(G.cyl(0.085, 0.07, 0.03, 10), TILE, { at: [0, h, 0], to: '#7cc4c4' });
    clad(p, 'plaster', onion(0.1, 12), '#d8ceb8', { at: [0, h, 0], to: WHITE, wrap: [2, 1] });
    finial(p, h + 0.2, 0.02, 0.13);
  });
}

function pavilion(b, x) {
  b.sub({ at: [x, 0, 0.06] }, (p) => {
    block(p, 'plaster', 0, 0, -0.4, 0.62, 1.18, 0.84, WALL, WHITE);
    p.sub({ at: [0, 0, 0.022] }, (q) => {
      key(q, -0.14, 0.09, 0.19, 0.4);
      key(q, 0.14, 0.09, 0.19, 0.4);
      tiles(q, -0.3, 0.3, 0.6, 0);
      for (const u of [-0.18, 0, 0.18]) key(q, u, 0.68, 0.13, 0.3);
      tiles(q, -0.3, 0.3, 1.08, 0, 0.055);
      for (const e of [-1, 1]) bulbs(q, [e * 0.31, 0.04, 0.02], [e * 0.31, 1.16, 0.02]);
      bulbs(q, [-0.31, 1.2, 0.05], [0.31, 1.2, 0.05]);
    });
    cornice(p, 1.24, 0.62, 0.84, { z: -0.4, h: 0.07 });
    merlons(p, -0.33, 0.33, 1.24, 0.02, 0.11);
    p.sub({ at: [0, 1.24, -0.38] }, (q) => {
      q.add(G.cyl(0.21, 0.23, 0.14, 12, { base: true }), WALL, { to: WHITE });
      for (let i = 0; i < 5; i++) q.sub({ rot: [0, -1 + i * 0.5, 0] }, (s) => s.add(horseshoe(0.06, 0.1), '#24485a', { at: [0, 0.02, 0.222], ...FINE }));
      dome(q, 0.14, 0.24, 8, 0.024);
    });
  });
}

export function nimb(b) {
  block(b, 'plaster', 0, 0, -0.5, 3.0, 0.94, 0.9, WALL, WHITE);
  box(b, '#cbbd9f', 0, 0.03, -0.03, 3.5, 0.06, 0.12, '#e8dcc2');
  cornice(b, 1.0, 3.0, 0.9, { z: -0.5, h: 0.07 });
  for (const e of [-1, 1]) {
    // the wings: an arcade below, small windows above
    b.sub({ at: [e * 0.84, 0, -0.05] }, (p) => {
      for (let i = -2; i <= 2; i++) {
        key(p, i * 0.165, 0.09, 0.125, 0.36);
        rod(p, [i * 0.165 + 0.083, 0.06, 0.03], [i * 0.165 + 0.083, 0.36, 0.03], 0.012, WALL, { to: WHITE, seg: 6 });
        p.add(horseshoe(0.07, 0.17), GOLD, { at: [i * 0.165, 0.645, 0.004], to: '#f4dc94', ...FINE });
        p.add(horseshoe(0.05, 0.15), '#24485a', { at: [i * 0.165, 0.65, 0.008], to: '#7ab0bc', ...FINE });
      }
      tiles(p, -0.42, 0.42, 0.57, 0);
      tiles(p, -0.42, 0.42, 0.87, 0, 0.05);
    });
    merlons(b, e < 0 ? -1.27 : 0.45, e < 0 ? -0.45 : 1.27, 1.0, -0.06);
    bulbs(b, [e * 0.42, 0.965, 0.03], [e * 1.28, 0.965, 0.03]);
    pavilion(b, e * 1.56);
    minaret(b, e * 0.56, 0.12, 2.02);
  }
  // the middle: a keyhole portal under the great dome
  b.sub({ at: [0, 0, 0.1] }, (p) => {
    block(p, 'plaster', 0, 0, -0.5, 0.94, 1.56, 1.0, WALL, WHITE);
    p.sub({ at: [0, 0, 0.002] }, (q) => {
      q.add(pane(0.76, 1.12), TILE, { at: [0, 0.6, 0.003], to: '#4ea0a6', ...FINE });
      for (let i = 0; i < 8; i++) for (let k = 0; k < 11; k++) if ((i + k) % 2) q.add(pane(0.045, 0.045), k % 3 ? '#8ccccc' : GOLD, { at: [-0.33 + i * 0.094, 0.1 + k * 0.1, 0.006], rot: [0, 0, 0.785], ...FINE });
      q.add(horseshoe(0.62, 0.98), WALL, { at: [0, 0.03, 0.01], to: WHITE, ...FINE });
      key(q, 0, 0.05, 0.46, 0.84, { z: 0.012, door: true });
      halo(q, 0, 0.7, 0.03, 0.285, 13, -0.4, Math.PI + 0.4);
      for (const e of [-1, 1]) {
        rod(q, [e * 0.27, 0.05, 0.05], [e * 0.27, 0.52, 0.05], 0.026, '#c9b48c', { to: WHITE, seg: 8 });
        box(q, WHITE, e * 0.27, 0.54, 0.05, 0.075, 0.05, 0.07);
        bulbs(q, [e * 0.46, 0.05, 0.02], [e * 0.46, 1.54, 0.02]);
      }
      tiles(q, -0.45, 0.45, 1.23, 0, 0.08);
      for (let i = -2; i <= 2; i++) key(q, i * 0.15, 1.31, 0.075, 0.17);
      bulbs(q, [-0.46, 1.585, 0.06], [0.46, 1.585, 0.06]);
    });
    cornice(p, 1.62, 0.94, 1.0, { z: -0.5, h: 0.08 });
    merlons(p, -0.48, 0.48, 1.62, 0.02, 0.12);
    p.sub({ at: [0, 1.62, -0.48] }, (q) => {
      q.add(G.cyl(0.36, 0.39, 0.2, 18, { base: true }), WALL, { to: WHITE });
      for (let i = 0; i < 7; i++) q.sub({ rot: [0, -1.2 + i * 0.4, 0] }, (s) => s.add(horseshoe(0.075, 0.14), '#24485a', { at: [0, 0.03, 0.38], to: '#7ab0bc', ...FINE }));
      dome(q, 0.2, 0.42, 12, 0.032);
    });
  });
  // steps, the red carpet and clipped trees in tubs
  for (let k = 0; k < 3; k++) box(b, '#d8cbb0', 0, 0.012 + k * 0.016, 0.4 - k * 0.07, 0.9 - k * 0.08, 0.024, 0.3, '#f0e6d0');
  box(b, '#a82c2c', 0, 0.03, 0.55, 0.34, 0.06, 0.72, '#cf4438');
  for (const x of [-1.2, -0.52, 0.52, 1.2]) {
    b.add(G.cyl(0.07, 0.055, 0.1, 8, { base: true }), '#a8603c', { at: [x, 0, 0.32], to: '#d08858' });
    clad(b, 'leaf', G.sphere(0.1, 8, 6), '#3d7238', { at: [x, 0.2, 0.32], to: '#86b050' });
    clad(b, 'leaf', G.sphere(0.065, 8, 6), '#3d7238', { at: [x, 0.36, 0.32], to: '#96bc58' });
  }
}
