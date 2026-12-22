/**
 * Pavement life in Nyhavn: striped awnings, parasols over round tables with
 * guests, glasses and chairs, wind screens and chalk boards. Everything stands
 * on y = 0 before a house front on z = 0. Uses kit.js, ./parts.js and the
 * streets of ../shared/.
 */
import { G } from '../../kit.js';
import { mix, pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { FINE, rod } from './parts.js';

const COATS = ['#c5283a', '#2f4e7c', '#e9e2d0', '#2f7f86', '#d98a2f', '#3b3f45', '#5b7a4a', '#f0bd3e', '#8a5fa8'],
  SKIN = ['#f2c8a4', '#e0a880', '#a87050'],
  HAIR = ['#e0b860', '#5c3c26', '#26201e', '#b8743c'];

export function awning(b, w, y, tones) {
  const width = w - 0.1,
    n = tones.length > 1 ? Math.max(5, Math.round(width / 0.09) | 1) : 1,
    sw = width / n;
  for (let i = 0; i < n; i++) {
    const c = tones[i % tones.length],
      x = -width / 2 + (i + 0.5) * sw;
    b.add(G.box(sw, 0.014, 0.33), c, { at: [x, y - 0.075, 0.18], rot: [0.5, 0, 0] });
    b.add(pane(sw, 0.05), mix(c, '#000000', 0.08), { at: [x, y - 0.18, 0.328], to: c, ...FINE });
    if (n > 1) b.add(G.cyl(sw / 2, sw / 2, 0.006, 8, { open: true }), c, { at: [x, y - 0.205, 0.324], rot: [Math.PI / 2, 0, 0], ...FINE });
  }
  if (n === 1) for (let i = 0; i < 9; i++) b.add(pane(0.01, 0.045), '#c0b294', { at: [(i / 8 - 0.5) * width, y - 0.18, 0.331], ...FINE });
}

/** A guest seated at x, z, facing along `turn`. */
export function sitter(b, x, z, turn, rand) {
  const coat = COATS[Math.floor(rand() * COATS.length)];
  b.sub({ at: [x, 0, z], rot: [0, turn, 0] }, (p) => {
    box(p, '#a9794c', 0, 0.1, -0.01, 0.075, 0.014, 0.075);
    box(p, '#8c603a', 0, 0.16, -0.05, 0.075, 0.11, 0.01, '#c0905c');
    for (const e of [-1, 1]) rod(p, [e * 0.03, 0, 0.0], [e * 0.03, 0.1, 0.0], 0.006, '#6c4a2c', { seg: 3 });
    p.add(G.cyl(0.028, 0.036, 0.11, 6, { base: true }), coat, { at: [0, 0.105, -0.005], to: mix(coat, '#ffffff', 0.25) });
    box(p, '#2c3a58', 0, 0.115, 0.035, 0.055, 0.03, 0.07);
    p.add(G.sphere(0.026, 7, 6), SKIN[Math.floor(rand() * 3)], { at: [0, 0.243, 0.004] });
    p.add(G.dome(0.029, 7, 3), HAIR[Math.floor(rand() * 4)], { at: [0, 0.248, -0.002], rot: [-0.3, 0, 0] });
  });
}

export function parasol(b, x, z, tone, rand, r = 0.27) {
  const y = 0.5;
  rod(b, [x, 0, z], [x, y + 0.13, z], 0.011, '#e8dfcc', { seg: 5 });
  b.add(G.cone(r, 0.13, 8, { base: true }), mix(tone, '#000000', 0.1), { at: [x, y, z], to: mix(tone, '#ffffff', 0.3) });
  b.add(G.cyl(r, r, 0.035, 8, { open: true }), tone, { at: [x, y - 0.016, z] });
  b.add(G.sphere(0.014, 5, 4), '#fff4d8', { at: [x, y + 0.14, z] });
  // the table with its glasses
  b.add(G.cyl(0.1, 0.1, 0.014, 10), '#efe6d4', { at: [x, 0.17, z] });
  for (let i = 0; i < 3; i++) b.add(G.cyl(0.011, 0.009, 0.04, 5, { base: true }), ['#ffc83c', '#c5283a', '#ffe9a0'][i], { at: [x + 0.05 * Math.cos(i * 2.1), 0.176, z + 0.05 * Math.sin(i * 2.1)] });
  const turn = rand() * 1.2;
  for (const a of [turn + 0.9, turn + 2.9, turn + 5.2]) if (rand() < 0.86) sitter(b, x + Math.sin(a) * 0.16, z + Math.cos(a) * 0.14, a + Math.PI, rand);
}

/** The terrace of one café, `w` wide, under parasols of one colour. */
export function terrace(b, w, tone, rand) {
  parasol(b, -w * 0.25, 0.56, tone, rand);
  parasol(b, w * 0.24, 0.62, tone, rand);
  // a board with the dish of the day
  b.sub({ at: [w * 0.02, 0, 0.82], rot: [0, rand() - 0.5, 0] }, (p) => {
    p.add(G.box(0.1, 0.17, 0.012), '#8c5c34', { at: [0, 0.09, 0], rot: [-0.2, 0, 0] });
    p.add(pane(0.08, 0.14), '#22282a', { at: [0, 0.092, 0.008], rot: [-0.2, 0, 0], ...FINE });
    for (let i = 0; i < 4; i++) p.add(pane(0.05 - (i % 2) * 0.014, 0.008), '#f4f0e6', { at: [0, 0.135 - i * 0.026, 0.02 - (0.135 - i * 0.026 - 0.092) * 0.2 - 0.009], rot: [-0.2, 0, 0], ...FINE });
  });
}
