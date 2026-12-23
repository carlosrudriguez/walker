/**
 * The Biblioteca Municipal of Barranco across the park: a low arcaded hall with a
 * coat of arms over its entrance, and rising from it the square tower with a lit
 * clock, an open belfry and a small dome. Stands on y = 0 with its front on z = 0,
 * centred on x. Uses kit.js, ./forms.js and the clock face in ./prints.js.
 */
import { G } from '../../kit.js';
import { archPts, balustrade, halo, plaster, pool, urn, wash } from './forms.js';
import { print } from './prints.js';

const WALL = '#eebc6c',
  HIGH = '#ffe0a0',
  TRIM = '#fff6e2',
  LOW = '#dcc8a0';
const W = 2.7,
  D = 0.9,
  H = 0.74,
  Y = 0.07;
export const FLAG = [0.98, Y + H + 0.05, -0.3];

function hall(b) {
  b.add(G.box(W + 0.12, Y, D + 0.3, { base: true }), '#c4b498', { at: [0, 0, -D / 2 + 0.1], to: '#e8dcc4' });
  plaster(b, G.box(W, H, D, { base: true }), WALL, { at: [0, Y, -D / 2], to: HIGH });
  // seven arches, the middle one the entrance, with readers' lamps inside
  const n = 7,
    aw = (W - 0.24) / n,
    x = (i) => -W / 2 + 0.12 + (i + 0.5) * aw;
  b.add(G.box(W - 0.2, 0.46, 0.01, { base: true }), '#ff9f3a', { at: [0, Y + 0.02, 0.006], mat: 'glow', to: '#ffe2a0' });
  plaster(b, G.extrude([[-W / 2, 0], [W / 2, 0], [W / 2, H], [-W / 2, H]], 0.06, { holes: Array.from({ length: n }, (_, i) => archPts(x(i), 0.03, aw * 0.62, 0.27, 8)) }), WALL, { at: [0, Y, 0.13], to: HIGH });
  for (const s of [-1, 1]) b.add(G.box(0.05, H, 0.16, { base: true }), WALL, { at: [s * (W / 2 - 0.025), Y, 0.07], to: HIGH });
  for (let i = 0; i < n; i++) {
    b.add(G.extrude(archPts(0, 0, aw * 0.76, 0.27, 8), 0.02, { holes: [archPts(0, 0.0001, aw * 0.62, 0.27, 8)] }), TRIM, { at: [x(i), Y + 0.03, 0.165] });
    b.add(G.box(0.035, 0.06, 0.04), TRIM, { at: [x(i), Y + 0.44, 0.17] });
    // window frames and shelves of books within
    if (i !== 3) {
      b.add(G.box(0.012, 0.4, 0.01), '#8a5c34', { at: [x(i), Y + 0.23, 0.03] });
      for (const v of [0.14, 0.27]) b.add(G.box(aw * 0.62, 0.012, 0.01), '#8a5c34', { at: [x(i), Y + v, 0.03] });
      for (let k = 0; k < 5; k++) b.add(G.box(0.024, 0.05 + (k % 3) * 0.012, 0.01), ['#8c3a34', '#3a5c7c', '#c89a48', '#4c7050'][(i + k) % 4], { at: [x(i) - 0.07 + k * 0.034, Y + 0.175, 0.026] });
    } else b.add(G.box(aw * 0.5, 0.3, 0.02, { base: true }), '#7a4426', { at: [x(i), Y + 0.02, 0.03], to: '#a86a3c' });
  }
  for (let i = 0; i <= n; i++) {
    const u = -W / 2 + 0.12 + i * aw;
    b.add(G.box(0.055, H - 0.05, 0.03, { base: true }), LOW, { at: [u, Y, 0.17], to: TRIM });
    b.add(G.box(0.08, 0.05, 0.05, { base: true }), TRIM, { at: [u, Y, 0.172] });
    b.add(G.box(0.08, 0.025, 0.05), TRIM, { at: [u, Y + H - 0.1, 0.172] });
  }
  for (const [v, t] of [[H - 0.04, 0.05], [H + 0.02, 0.09]]) b.add(G.box(W + t * 1.6, 0.04, D + 0.2 + t), v > H ? TRIM : LOW, { at: [0, Y + v, -D / 2 + 0.1] });
  for (let i = 0; i < 30; i++) b.add(G.box(0.03, 0.022, 0.02), TRIM, { at: [((i + 0.5) / 30 - 0.5) * W, Y + H - 0.012, 0.18] });
  for (const s of [-1, 1]) {
    balustrade(b, s * 0.87, Y + H + 0.04, 0.17, W / 2 - 0.42, 0.15, { trim: TRIM, piers: 2, step: 0.075 });
    for (const u of [0.45, W / 2 - 0.02]) urn(b, s * u, Y + H + 0.2, 0.17, 0.9, LOW, TRIM);
  }
  for (let i = 0; i < 3; i++) b.add(G.box(0.7 + i * 0.12, 0.026, 0.09), '#f0e6d0', { at: [0, 0.056 - i * 0.024, 0.28 + i * 0.07] });
  // the arms of the town over the entrance
  plaster(b, G.box(0.82, 0.2, 0.09, { base: true }), WALL, { at: [0, Y + H + 0.04, 0.14], to: HIGH });
  b.add(G.prism(0.9, 0.16, 0.12), TRIM, { at: [0, Y + H + 0.24, 0.14] });
  b.add(G.prism(0.66, 0.1, 0.13), WALL, { at: [0, Y + H + 0.262, 0.142] });
  b.add(G.extrude([[-0.07, 0.17], [0.07, 0.17], [0.07, 0.08], [0.04, 0.02], [0, 0], [-0.04, 0.02], [-0.07, 0.08]].reverse(), 0.03), '#f0c860', { at: [0, Y + H + 0.06, 0.19] });
  b.add(G.box(0.05, 0.08, 0.02), '#3a78b0', { at: [-0.028, Y + H + 0.155, 0.2] });
  b.add(G.box(0.05, 0.08, 0.02), '#c8402c', { at: [0.028, Y + H + 0.155, 0.2] });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.add(G.ico(0.024, 0), '#4c8a3c', { at: [s * (0.1 + i * 0.016), Y + H + 0.08 + i * 0.036, 0.19], mat: 'flat' });
}

function clockTower(b) {
  const T = 0.5,
    z = -0.2;
  let y = Y + H + 0.04;
  const stage = (w, h, wall = WALL) => {
    plaster(b, G.box(w, h, w, { base: true }), wall, { at: [0, y, z], to: HIGH });
    for (const a of [-1, 1]) for (const c of [-1, 1]) b.add(G.box(0.07, h, 0.07, { base: true }), LOW, { at: [(a * w) / 2, y, z + (c * w) / 2], to: TRIM });
  };
  const ledge = (w) => {
    b.add(G.box(w + 0.1, 0.03, w + 0.1), LOW, { at: [0, y + 0.01, z] });
    b.add(G.box(w + 0.17, 0.035, w + 0.17), TRIM, { at: [0, y + 0.04, z] });
    y += 0.055;
  };
  stage(T, 0.98);
  for (const v of [0.34, 0.68]) {
    b.add(G.extrude(archPts(0, 0, 0.17, 0.14, 7), 0.03), TRIM, { at: [0, y + v - 0.02, z + T / 2] });
    b.add(G.extrude(archPts(0, 0, 0.11, 0.14, 7), 0.03), '#ff9f3a', { at: [0, y + v, z + T / 2 + 0.006], to: '#ffe2a0', mat: 'glow' });
    b.add(G.box(0.24, 0.02, 0.05), TRIM, { at: [0, y + v - 0.03, z + T / 2 + 0.02] });
  }
  y += 0.98;
  ledge(T);
  // the clock
  const C = 0.46;
  stage(C, C);
  for (const [dx, dz, turn] of [[0, C / 2 + 0.018, 0], [-C / 2 - 0.018, 0, -Math.PI / 2], [C / 2 + 0.018, 0, Math.PI / 2]]) {
    b.add(G.cyl(0.2, 0.2, 0.03, 20), TRIM, { at: [dx * 0.96, y + C / 2, z + dz * 0.96], rot: [Math.PI / 2, 0, -turn] });
    print(b, 'clock', dx, y + C / 2 - 0.145, z + dz, 0.29, 0.29, { turn });
  }
  halo(b, 0, y + C / 2, z + C / 2 + 0.04, 0.6, '#ffd8a0', 0.2);
  y += C;
  ledge(C);
  // an open belfry with its bell, a balustrade of points and the dome
  const B = 0.34;
  b.add(G.box(B * 0.7, 0.26, B * 0.7, { base: true }), '#ff9f3a', { at: [0, y, z], mat: 'glow', to: '#ffdc94' });
  for (const a of [-1, 1]) for (const c of [-1, 1]) {
    b.add(G.box(0.075, 0.3, 0.075, { base: true }), LOW, { at: [(a * B) / 2, y, z + (c * B) / 2], to: TRIM });
    b.add(G.lathe([[0.03, 0], [0.02, 0.03], [0.035, 0.06], [0, 0.16]], 6), TRIM, { at: [a * 0.25, y, z + c * 0.25] });
  }
  b.add(G.extrude([[-B / 2, 0.32], [-B / 2, 0.2], ...archPts(0, 0.18, B - 0.07, 0, 7).slice(2).reverse(), [B / 2, 0.2], [B / 2, 0.32]].reverse(), 0.05), HIGH, { at: [0, y, z + B / 2] });
  b.add(G.lathe([[0, 0.1], [0.03, 0.09], [0.04, 0.04], [0.06, 0], [0, 0]], 9), '#8a6430', { at: [0, y + 0.1, z + B / 2 - 0.02], to: '#e0b45c' });
  halo(b, 0, y + 0.14, z + B / 2 + 0.05, 0.5, '#ffb85a', 0.45);
  y += 0.31;
  ledge(B);
  b.add(G.cyl(0.18, 0.2, 0.07, 12, { base: true }), WALL, { at: [0, y, z], to: HIGH });
  b.add(G.lathe([[0.215, 0], [0.205, 0.06], [0.16, 0.14], [0.09, 0.2], [0.04, 0.23], [0, 0.235]], 12), '#b85c3c', { at: [0, y + 0.07, z], to: '#f0a070' });
  for (let i = 0; i < 5; i++) b.add(G.tube([[0.21, 0.07], [0.165, 0.21], [0.05, 0.3]].map(([r, v]) => [r * Math.sin(i * 0.63 - 1.26), y + v, z + r * Math.cos(i * 0.63 - 1.26)]), 0.008, 5, 3), '#ffd8b0');
  b.add(G.lathe([[0.03, 0], [0.012, 0.04], [0.03, 0.08], [0.01, 0.12], [0, 0.26]], 7), '#e8c060', { at: [0, y + 0.29, z] });
}

export function library(b) {
  hall(b);
  clockTower(b);
  pool(b, 0, 0.02, 0.5, 1.7, '#ffb552', 0.42, 0.5);
  wash(b, 0, 0.4, 0.2, 3.0, 1.1, '#ffb040', 0.16);
}
