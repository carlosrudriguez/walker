/**
 * The yellow portal cranes kept on their rails along Puerto Madero's docks: a
 * braced portal on wheeled bogies, turntable, machinery house with cab, windows
 * and ladder, A-frame, counterweight, lattice jib with its tie, cables and hook.
 * They stand still. Uses kit.js, ./rods.js and ../shared/streets.js.
 */
import { G } from '../../kit.js';
import { pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { rod } from './rods.js';

const YELLOW = '#f2b41c',
  LIGHT = '#ffdc5c',
  SHADE = '#c88a10',
  RED = '#b83a2c',
  RED_LIGHT = '#e4644c',
  DARK = '#2c3038',
  LEAD = '#5c626c';
const GAUGE = 0.26; // half the distance between the rails

/**
 * A crane 2.4 units tall to its A-frame, on y = 0. The jib points along +x and
 * `turn` slews everything above the turntable; `lift` raises the jib.
 */
export function crane(b, { turn = 0, lift = 0.75, red = false, length = 2.3 } = {}) {
  const [leg, legTop] = red ? [RED, RED_LIGHT] : [SHADE, YELLOW],
    H = 1.12;
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      box(b, DARK, x * 0.36, 0.055, z * GAUGE, 0.2, 0.07, 0.075, LEAD);
      for (const u of [-0.06, 0.06]) b.add(G.cyl(0.032, 0.032, 0.09, 9), '#1c2026', { at: [x * 0.36 + u, 0.035, z * GAUGE], rot: [Math.PI / 2, 0, 0], to: '#6c7480' });
      rod(b, [x * 0.36, 0.08, z * GAUGE], [x * 0.2, H, z * 0.17], 0.036, 0.03, leg, 'matte', 4, true);
      box(b, legTop, x * 0.345, 0.17, z * 0.252, 0.085, 0.03, 0.085);
    }
  // braces on every side of the portal
  for (const z of [-1, 1]) {
    for (const x of [-1, 1]) rod(b, [x * 0.33, 0.3, z * 0.245], [-x * 0.23, H - 0.12, z * 0.19], 0.015, 0.015, legTop, 'matte', 4, true);
    box(b, legTop, 0, 0.63, z * 0.215, 0.56, 0.05, 0.035);
  }
  for (const x of [-1, 1]) for (const z of [-1, 1]) rod(b, [x * 0.33, 0.3, z * 0.24], [x * 0.23, H - 0.12, -z * 0.18], 0.012, 0.012, leg, 'matte', 4, true);
  box(b, legTop, 0, H, 0, 0.56, 0.07, 0.48);
  for (const [x, z, w, d] of [[0, 0.27, 0.62, 0.012], [0, -0.27, 0.62, 0.012], [0.31, 0, 0.012, 0.54], [-0.31, 0, 0.012, 0.54]]) box(b, DARK, x, H + 0.14, z, w, 0.012, d);
  for (let i = 0; i < 6; i++) b.add(pane(0.01, 0.12), DARK, { at: [-0.3 + i * 0.12, H + 0.08, 0.272] });
  // ladder up one leg
  for (const e of [-0.03, 0.03]) rod(b, [0.36 + e, 0.1, 0.31], [0.24 + e, H + 0.1, 0.24], 0.006, 0.006, DARK, 'matte', 3, true);
  for (let i = 0; i < 11; i++) box(b, DARK, 0.355 - i * 0.0108, 0.16 + i * 0.09, 0.307 - i * 0.0063, 0.06, 0.008, 0.008);

  b.sub({ at: [0, H + 0.035, 0], rot: [0, turn, 0] }, (p) => {
    p.add(G.cyl(0.2, 0.22, 0.07, 18, { base: true }), DARK, { to: LEAD });
    // the machinery house, plated, with rivets, vents and a pitched roof
    p.add(G.box(0.56, 0.36, 0.38), SHADE, { at: [-0.14, 0.25, 0], to: LIGHT });
    for (const e of [-1, 1]) {
      for (let i = 0; i < 5; i++) p.add(pane(0.008, 0.36), SHADE, { at: [-0.37 + i * 0.115, 0.25, e * 0.192], rot: [0, e > 0 ? 0 : Math.PI, 0] });
      for (const x of [-0.3, -0.08]) {
        p.add(pane(0.1, 0.11), '#fff0c0', { at: [x, 0.3, e * 0.193], rot: [0, e > 0 ? 0 : Math.PI, 0] });
        p.add(pane(0.082, 0.092), '#34465a', { at: [x, 0.3, e * 0.196], rot: [0, e > 0 ? 0 : Math.PI, 0], to: '#9cc0dc' });
      }
      for (let i = 0; i < 4; i++) p.add(pane(0.09, 0.009), DARK, { at: [-0.19, 0.13 + i * 0.022, e * 0.195], rot: [0, e > 0 ? 0 : Math.PI, 0] });
    }
    p.add(G.extrude([[-0.23, 0], [0.23, 0], [0, 0.1]], 0.62), SHADE, { at: [-0.14, 0.43, 0], rot: [0, Math.PI / 2, 0], to: YELLOW });
    // the driver's cab with glass on three sides
    p.add(G.box(0.2, 0.28, 0.2), YELLOW, { at: [0.24, 0.23, 0.13], to: LIGHT });
    p.add(G.box(0.206, 0.13, 0.206), '#34506c', { at: [0.24, 0.27, 0.13], to: '#a8d0ec' });
    for (const [x, z] of [[0.14, 0.23], [0.34, 0.23], [0.34, 0.03], [0.24, 0.235]]) box(p, LIGHT, x, 0.27, z, 0.014, 0.14, 0.014);
    box(p, SHADE, 0.24, 0.38, 0.13, 0.24, 0.022, 0.24, YELLOW);
    // counterweight
    p.add(G.box(0.17, 0.3, 0.36), '#4c525c', { at: [-0.5, 0.24, 0], to: '#8c94a0' });
    for (let i = 0; i < 3; i++) p.add(G.box(0.176, 0.012, 0.366), DARK, { at: [-0.5, 0.17 + i * 0.075, 0] });
    // the A-frame
    const top = [-0.06, 1.16, 0];
    for (const z of [-1, 1]) {
      rod(p, [-0.38, 0.43, z * 0.17], [top[0], top[1], z * 0.03], 0.024, 0.018, YELLOW, 'matte', 5, true);
      rod(p, [0.13, 0.43, z * 0.17], [top[0], top[1], z * 0.03], 0.024, 0.018, YELLOW, 'matte', 5, true);
      rod(p, [-0.24, 0.75, z * 0.1], [0.045, 0.75, z * 0.1], 0.013, 0.013, SHADE, 'matte', 4, true);
    }
    p.add(G.cyl(0.055, 0.055, 0.1, 12), DARK, { at: top, rot: [Math.PI / 2, 0, 0], to: LEAD });
    // the lattice jib: four chords and zigzag lacing
    const foot = [0.16, 0.44],
      J = (k, dy, z) => [foot[0] + Math.cos(lift) * length * k - Math.sin(lift) * dy, foot[1] + Math.sin(lift) * length * k + Math.cos(lift) * dy, z];
    const deep = (k) => 0.11 * Math.min(1, 0.35 + k * 4) * (1 - k * 0.72),
      wide = (k) => 0.12 - 0.085 * k;
    for (const z of [-1, 1])
      for (const v of [-1, 1]) for (let i = 0; i < 3; i++) rod(p, J(i / 3, v * deep(i / 3), z * wide(i / 3)), J((i + 1) / 3, v * deep((i + 1) / 3), z * wide((i + 1) / 3)), 0.018, 0.016, v > 0 ? LIGHT : YELLOW, 'matte', 4, true);
    const n = 9;
    for (let i = 0; i < n; i++) {
      const [k, m, v] = [i / n, (i + 1) / n, i % 2 ? 1 : -1];
      for (const z of [-1, 1]) {
        rod(p, J(k, v * deep(k), z * wide(k)), J(m, -v * deep(m), z * wide(m)), 0.01, 0.01, SHADE, 'matte', 3, true);
        rod(p, J(k, deep(k), z * wide(k)), J(k, -deep(k), z * wide(k)), 0.008, 0.008, SHADE, 'matte', 3, true);
      }
      rod(p, J(k, deep(k), v * wide(k)), J(m, deep(m), -v * wide(m)), 0.008, 0.008, YELLOW, 'matte', 3, true);
    }
    // tie, hoist cables, sheave and hook
    for (const z of [-0.03, 0.03]) rod(p, [top[0], top[1] + 0.02, z], J(0.7, deep(0.7), z), 0.009, 0.009, DARK, 'matte', 3, true);
    rod(p, [top[0], top[1] + 0.05, 0], J(0.99, 0.02, 0), 0.005, 0.005, DARK, 'matte', 3, true);
    const tip = J(1, 0, 0);
    p.add(G.cyl(0.05, 0.05, 0.05, 12), DARK, { at: tip, rot: [Math.PI / 2, 0, 0], to: LEAD });
    const low = 0.42;
    for (const z of [-0.014, 0.014]) rod(p, [tip[0] + 0.045, tip[1], z], [tip[0] + 0.045, low, z], 0.004, 0.004, DARK, 'matte', 3, true);
    box(p, YELLOW, tip[0] + 0.045, low - 0.03, 0, 0.07, 0.09, 0.05, LIGHT);
    p.add(G.torus(0.036, 0.011, 5, 10, 4.6), DARK, { at: [tip[0] + 0.045, low - 0.115, 0], rot: [0, 0, 2.4] });
  });
}

/** Two rails with their sleepers and clips, from x0 to x1 around z. */
export function rails(b, x0, x1, z) {
  const x = (x0 + x1) / 2,
    w = x1 - x0;
  for (const e of [-1, 1]) {
    box(b, '#7c706a', x, 0.008, z + e * GAUGE, w, 0.014, 0.085, '#a49890');
    box(b, '#4c5058', x, 0.022, z + e * GAUGE, w, 0.02, 0.026, '#d4dadc');
  }
}
