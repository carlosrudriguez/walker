/**
 * Plaça Reial: golden houses over an arcade on three sides, palms, the fountain
 * of the Three Graces with falling water, Gaudí's six-armed lamps and tables
 * under parasols. The open side faces the viewer; the square is centred on
 * x = 0 with its front edge on z = 0. Uses the crowd of ./folk.js.
 */
import { G } from '../../kit.js';
import { clad } from '../shared/skins.js';
import { archPane } from '../shared/shapes.js';
import { palm } from '../shared/palms.js';
import { cafe, crowd } from './folk.js';
import { balcony, casement } from './openings.js';
import { FINE, bar, flat, pane, saint, solid } from './sculpt.js';

const GOLD = '#dba24a',
  LIGHT = '#f8d68c',
  STONE = '#d8c29a',
  PALE = '#fff1d2',
  H = 1.46;

// One range of houses `w` wide, its wall on z = 0, centred on x = 0.
function range(b, w, d, bays, rand) {
  const s = w / bays;
  clad(b, 'plaster', G.box(w, H, d, { base: true }), GOLD, { at: [0, 0, -d / 2], to: LIGHT });
  pane(b, 0, 0.23, 0.003, w, 0.46, STONE, PALE);
  for (let i = 0; i < bays; i++) {
    const x = (i + 0.5) * s - w / 2;
    flat(b, archPane(s * 0.74, 0.4), PALE, [x, 0, 0.006]);
    flat(b, archPane(s * 0.62, 0.37), '#3a2a20', [x, 0, 0.009], '#8c6844');
    if (i % 2 === 0) pane(b, x, 0.1, 0.012, s * 0.4, 0.2, '#ffd890', '#c88444');
    bar(b, x, 0.34, 0.02, 0.02, 0.035, 0.02, '#ffe9b0');
    casement(b, x, 0.52, 0.002, s * 0.36, 0.27, { frame: PALE });
    flat(b, G.prism(s * 0.52, 0.035, 0.03), PALE, [x, 0.81, 0.008]);
    casement(b, x, 0.89, 0.002, s * 0.34, 0.2, { frame: PALE, blind: rand() < 0.3 ? 0.4 : 0 });
    casement(b, x, 1.22, 0.002, s * 0.32, 0.1, { frame: PALE, trim: 0.013 });
    balcony(b, x, 0.51, 0.0, s * 0.72, rand, { depth: 0.06, h: 0.07, flowers: 0.35 });
    if (i % 2) balcony(b, x, 0.88, 0.0, s * 0.62, rand, { depth: 0.045, h: 0.06, flowers: 0.3 });
  }
  for (let i = 0; i <= bays; i++) {
    const x = i * s - w / 2;
    // giant pilasters with leafy heads
    bar(b, x, 0.8, 0.012, 0.046, 0.66, 0.026, STONE, PALE);
    bar(b, x, 1.12, 0.016, 0.07, 0.035, 0.036, PALE);
    b.add(G.lathe([[0.022, 0], [0.034, 0.03], [0.014, 0.06], [0.03, 0.09], [0, 0.11]], 6), '#c86a40', { at: [x, H + 0.13, 0.0], to: '#f0a070', ...FINE });
  }
  bar(b, 0, 0.465, 0.02, w, 0.03, 0.045, PALE);
  solid(b, 0, 1.17, 0.012, w + 0.02, 0.034, 0.06, PALE);
  solid(b, 0, H, 0.012 - d / 2, w + 0.04, 0.04, d + 0.06, PALE);
  for (let i = 0; i < w / 0.05; i++) pane(b, -w / 2 + 0.02 + i * 0.05, H + 0.065, 0.03, 0.02, 0.09, PALE);
  bar(b, 0, H + 0.12, 0.025, w + 0.02, 0.018, 0.035, PALE);
  clad(b, 'tile', G.box(w - 0.04, 0.03, d - 0.08), '#c05c3a', { at: [0, H + 0.025, -d / 2], to: '#e88e64' });
}

function fountain(b, x, z) {
  const iron = '#4c5a54',
    pale = '#9cb0a4';
  b.add(G.cyl(0.36, 0.38, 0.09, 18, { base: true }), STONE, { at: [x, 0, z], to: PALE });
  b.add(G.cyl(0.32, 0.32, 0.012, 18), '#2c94b8', { at: [x, 0.093, z], to: '#7cd0e0', ...FINE });
  b.add(G.lathe([[0.07, 0.05], [0.04, 0.12], [0.035, 0.24], [0.06, 0.28], [0.21, 0.32], [0.215, 0.335], [0.03, 0.33]], 12), iron, { at: [x, 0, z], to: pale });
  for (let i = 0; i < 3; i++) {
    const a = 0.3 + i * 2.09;
    saint(b, x + 0.05 * Math.sin(a), 0.33, z + 0.05 * Math.cos(a), 0.25, { tone: iron, light: pale, turn: a, arms: 'up' });
  }
  b.add(G.lathe([[0.02, 0.56], [0.13, 0.6], [0.13, 0.612], [0.018, 0.61], [0.012, 0.68], [0, 0.7]], 10), iron, { at: [x, 0, z], to: pale });
  // threads of water from both bowls
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2,
      [u, v] = [Math.sin(a), Math.cos(a)];
    flat(b, G.tube([[x + 0.2 * u, 0.335, z + 0.2 * v], [x + 0.245 * u, 0.29, z + 0.245 * v], [x + 0.265 * u, 0.1, z + 0.265 * v]], 0.006, 4, 3), '#dff4fa', [0, 0, 0]);
    if (i % 2) flat(b, G.tube([[x + 0.12 * u, 0.61, z + 0.12 * v], [x + 0.15 * u, 0.56, z + 0.15 * v], [x + 0.165 * u, 0.34, z + 0.165 * v]], 0.005, 4, 3), '#dff4fa', [0, 0, 0]);
  }
}

// The young Gaudí's lamp: red and blue iron, six arms and a winged helmet.
function gaudiLamp(b, x, z) {
  b.add(G.lathe([[0.09, 0], [0.075, 0.06], [0.05, 0.12], [0.045, 0.16]], 8), '#d8d0bc', { at: [x, 0, z], to: '#fffaf0' });
  b.add(G.lathe([[0.034, 0.16], [0.02, 0.24], [0.018, 0.5], [0.03, 0.54], [0.016, 0.6]], 7), '#9c2c30', { at: [x, 0, z], to: '#d8584c' });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3,
      [u, v] = [Math.sin(a), Math.cos(a)];
    flat(b, G.tube([[x, 0.52, z], [x + 0.08 * u, 0.5, z + 0.08 * v], [x + 0.13 * u, 0.57, z + 0.13 * v]], 0.008, 5, 3), '#2c4a80', [0, 0, 0]);
    flat(b, G.cyl(0.03, 0.02, 0.07, 6), '#fff2c8', [x + 0.13 * u, 0.6, z + 0.13 * v]);
    flat(b, G.cone(0.036, 0.03, 6), '#2c3038', [x + 0.13 * u, 0.65, z + 0.13 * v]);
  }
  // Mercury's helmet, wings and serpents
  flat(b, G.dome(0.034, 7, 3), '#d8a43c', [x, 0.66, z]);
  for (const s of [-1, 1]) {
    flat(b, G.cone(0.02, 0.08, 4), '#d8a43c', [x + s * 0.045, 0.7, z], undefined, [0, 0, -s * 0.8]);
    flat(b, G.tube([[x - s * 0.02, 0.58, z + 0.01], [x + s * 0.025, 0.61, z + 0.015], [x - s * 0.015, 0.64, z + 0.01]], 0.006, 5, 3), '#4c9a5c', [0, 0, 0]);
  }
}

export function placaReial(b, rand) {
  const depth = 1.45;
  b.sub({ at: [0, 0, -depth] }, (p) => range(p, 2.0, 0.6, 7, rand));
  for (const s of [-1, 1]) {
    // the wing: its end towards the viewer, its long side towards the square
    b.sub({ at: [s * 1.19, 0, 0.02] }, (p) => range(p, 0.38, depth + 0.6, 1, rand));
    b.sub({ at: [s * 1.0, 0, -depth / 2], rot: [0, (-s * Math.PI) / 2, 0] }, (p) => range(p, depth, 0.1, 5, rand));
  }
  clad(b, 'bcnPanot', G.box(2, 0.01, depth), '#d8c4a0', { at: [0, 0.012, -depth / 2] });
  fountain(b, 0, -0.62);
  gaudiLamp(b, -0.56, -0.38);
  gaudiLamp(b, 0.56, -0.38);
  for (const [x, z, h, lean] of [[-0.74, -0.75, 1.35, 0.05], [0.74, -0.8, 1.45, -0.05], [-0.38, -1.12, 1.55, 0.04], [0.36, -1.15, 1.4, -0.03]]) palm(b, x, 0, z, 0.68, lean, rand, h, { light: true, trunk: 0.62, lush: true });
  for (const [x, z, t] of [[-0.8, -0.2, '#f4ead4'], [-0.34, -0.12, '#d8553c'], [0.32, -0.14, '#f4ead4'], [0.82, -0.22, '#d8553c']]) cafe(b, x, z, rand, t);
  crowd(b, 7, [-0.8, 0.8], [-0.4, -0.02], rand, { s: 0.23 });
}
