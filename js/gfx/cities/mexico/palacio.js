/**
 * The Palacio Nacional along the east side of the Zócalo: a ground floor of pale
 * stone with barred windows, tezontle above it with balconies under green
 * awnings, the arched windows of the top floor, merlons along the roof, corner
 * towers, two side portals, and the central gate with the clock and the bell of
 * Dolores. Stands on y = 0, `W` long, facing +z. Uses kit.js and ./parts.js.
 */
import { G } from '../../kit.js';
import { archPane, pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { archivolt, column, cornice, opening, pilaster, railing, slabOn } from './parts.js';

const S = ['#b8a288', '#f0dcb8'],
  RED = ['#a2443a', '#cc6a58'],
  GREEN = ['#0f6a40', '#2fae68'];
const W = 4.5;
const [G1, G2, TOP] = [0.46, 0.84, 1.2]; // the tops of the three floors

function awning(b, x, y, z, w) {
  b.add(pane(w, 0.105), GREEN[0], { at: [x, y, z + 0.036], rot: [-0.75, 0, 0], to: GREEN[1] });
  b.add(pane(w, 0.022), GREEN[1], { at: [x, y - 0.047, z + 0.073] });
}

function bay(b, x, i) {
  opening(b, x, 0.07, 0, 0.07, 0.07, { cols: 3, rows: 1, surround: S[1], frame: '#3a342e' });
  opening(b, x, 0.22, 0, 0.1, 0.15, { cols: 3, rows: 2, surround: S[1], frame: '#3a342e', hood: S[1] });
  // the balcony floor: tall window, iron rail and awning
  opening(b, x, G1 + 0.04, 0, 0.1, 0.25, { lit: i % 5 === 2, rows: 3, surround: S[1], frame: '#4a3a2c' });
  box(b, S[1], x, G1 + 0.025, 0.035, 0.17, 0.02, 0.07);
  railing(b, x, G1 + 0.035, 0.068, 0.165, 0.07, '#2a2c34', 0.024);
  awning(b, x, G1 + 0.26, 0.004, 0.135);
  opening(b, x, G2 + 0.06, 0, 0.115, 0.2, { arch: true, lit: i % 4 === 1, cols: 2, rows: 2, surround: S[1], frame: '#fff4dc' });
  pilaster(b, x + 0.098, G2 + 0.02, 0.0, 0.026, 0.3, S[0], S[1]);
}

function gate(b, x, w, tall, main) {
  const z = 0.05;
  clad(b, 'sillar', G.box(w, tall, 0.34), S[0], { at: [x, tall / 2, z - 0.17], to: S[1] });
  b.add(archPane(w * 0.5, 0.36), S[1], { at: [x, 0, z + 0.004] });
  b.add(archPane(w * 0.4, 0.33), '#4a2a1a', { at: [x, 0, z + 0.008], to: '#a8703c' });
  for (const e of [-1, 1]) for (let i = 0; i < 3; i++) b.add(pane(w * 0.13, 0.06), '#7a4824', { at: [x + e * w * 0.1, 0.05 + i * 0.08, z + 0.011], to: '#c88c50' });
  archivolt(b, x, 0.36 - w * 0.25, z + 0.015, w * 0.23, 0.012, S[1], S[1], 10);
  for (const e of [-1, 1]) column(b, x + e * w * 0.38, 0, z + 0.03, 0.02, G1 - 0.02, S, 7);
  opening(b, x, G1 + 0.05, z, w * 0.3, 0.27, { arch: main, lit: main, rows: 3, cols: 2, surround: S[1], frame: '#4a3a2c' });
  box(b, S[1], x, G1 + 0.03, z + 0.05, w * 0.72, 0.025, 0.11);
  railing(b, x, G1 + 0.045, z + 0.1, w * 0.7, 0.075, '#2a2c34', 0.026);
  awning(b, x, G1 + 0.31, z + 0.004, w * 0.38);
  for (const e of [-1, 1]) column(b, x + e * w * 0.38, G1 + 0.04, z + 0.03, 0.017, G2 - G1 - 0.06, S, 7);
  for (const y of [G1, G2]) box(b, S[1], x, y, z, w + 0.05, 0.04, 0.09);
}

export function palacio(b) {
  const back = -0.55;
  clad(b, 'sillar', G.box(W, G1, 1.1), S[0], { at: [0, G1 / 2, back], to: S[1] });
  clad(b, 'tezontle', G.box(W, TOP - G1, 1.1), RED[0], { at: [0, (TOP + G1) / 2, back], to: RED[1] });
  for (const y of [G1, G2]) box(b, S[1], 0, y, 0.012, W, 0.03, 0.05);
  slabOn(b, S[0], 0, 0, 0.01, W + 0.04, 0.045, 0.05, S[1]);
  cornice(b, 0, TOP + 0.03, back, W, 1.1, S, 0.055);
  // the bays, leaving room for gates and corner towers
  const gates = [[-1.28, 0.4], [0, 0.56], [1.28, 0.4]];
  let i = 0;
  for (let x = -W / 2 + 0.36; x < W / 2 - 0.3; x += 0.1965) if (!gates.some(([g, w]) => Math.abs(x - g) < w / 2 + 0.07)) bay(b, x, i++);
  // finials along the parapet, each a post with a pointed cap
  for (let k = 0; k <= 34; k++) {
    const x = (k / 34 - 0.5) * (W - 0.1);
    if (Math.abs(x) < 0.32) continue;
    slabOn(b, S[0], x, TOP + 0.03, 0.03, 0.036, 0.055, 0.036, S[1]);
    b.add(G.cone(0.028, 0.05, 4, { base: true }), S[0], { at: [x, TOP + 0.085, 0.03], rot: [0, Math.PI / 4, 0], to: S[1] });
  }
  for (const s of [-1, 1]) {
    // corner towers stand a little proud and higher
    const x = s * (W / 2 - 0.12);
    clad(b, 'tezontle', G.box(0.3, TOP + 0.12, 0.36), RED[0], { at: [x, (TOP + 0.12) / 2, -0.14], to: RED[1] });
    for (const e of [-1, 1]) slabOn(b, S[0], x + e * 0.14, 0, 0.04, 0.04, TOP + 0.1, 0.02, S[1]);
    for (const [y, h] of [[0.2, 0.15], [G1 + 0.05, 0.24], [G2 + 0.06, 0.2]]) opening(b, x, y, 0.041, 0.1, h, { rows: 2, surround: S[1], hood: S[1], lit: y > 0.8 });
    cornice(b, x, TOP + 0.16, -0.14, 0.3, 0.36, S, 0.045);
    for (const e of [-1, 0, 1]) b.add(G.cone(0.035, 0.09, 4, { base: true }), S[0], { at: [x + e * 0.12, TOP + 0.16, 0.0], rot: [0, Math.PI / 4, 0], to: S[1] });
  }
  for (const [x, w] of [gates[0], gates[2]]) {
    gate(b, x, w, TOP, false);
    b.add(G.extrude([[-w / 2, 0], [w / 2, 0], [w * 0.34, 0.1], [w * 0.12, 0.2], [-w * 0.12, 0.2], [-w * 0.34, 0.1]], 0.12), S[0], { at: [x, TOP + 0.02, 0], to: S[1] });
    opening(b, x, G2 + 0.06, 0.05, 0.12, 0.22, { arch: true, surround: S[1], frame: '#fff4dc' });
  }
  // the central gate with its stepped gable, clock and bell
  gate(b, 0, 0.56, TOP + 0.06, true);
  b.add(G.cyl(0.085, 0.085, 0.02, 18), '#c8a050', { at: [0, G2 + 0.2, 0.055], rot: [Math.PI / 2, 0, 0] });
  b.add(G.cyl(0.07, 0.07, 0.02, 18), '#fff8e4', { at: [0, G2 + 0.2, 0.062], rot: [Math.PI / 2, 0, 0] });
  for (const [u, v, turn, l] of [[0, 0.02, 0, 0.05], [0.014, 0.004, 1.3, 0.034]]) b.add(pane(0.008, l), '#2c2622', { at: [u, G2 + 0.2 + v, 0.074], rot: [0, 0, turn] });
  const y = TOP + 0.06;
  clad(b, 'sillar', G.extrude([[-0.29, 0], [0.29, 0], [0.27, 0.12], [0.18, 0.18], [0.17, 0.34], [0.1, 0.42], [0, 0.46], [-0.1, 0.42], [-0.17, 0.34], [-0.18, 0.18], [-0.27, 0.12]], 0.22), S[0], { at: [0, y, -0.06], to: S[1] });
  b.add(archPane(0.17, 0.27), S[1], { at: [0, y + 0.06, 0.054] });
  b.add(archPane(0.13, 0.245), '#2c2220', { at: [0, y + 0.06, 0.058], to: '#6a5248' });
  b.add(G.lathe([[0.055, 0], [0.045, 0.035], [0.03, 0.085], [0, 0.1]], 10), '#7a6a34', { at: [0, y + 0.1, 0.07], to: '#e8c870' });
  for (const e of [-1, 1]) b.add(G.cone(0.03, 0.12, 5, { base: true }), S[0], { at: [e * 0.25, y + 0.13, -0.02], to: S[1] });
  b.add(G.cyl(0.009, 0.012, 0.78, 5, { base: true }), '#e8e4dc', { at: [0, y + 0.45, -0.06] });
  // the roofs of the courtyards behind
  for (const [u, w] of [[-1.3, 1.2], [1.3, 1.2]]) clad(b, 'tile', G.box(w, 0.06, 0.5), '#b86a52', { at: [u, TOP + 0.05, -0.75] });
}
/** Height of the flagpole's top. */
export const HOIST = TOP + 0.06 + 1.22;
