/**
 * The Brandenburg Gate, floodlit from below: two rows of six fluted columns
 * joined by cross walls, a frieze of triglyphs and small reliefs, the stepped
 * copper roof, the carved attic and the two gatehouses. The Quadriga on top
 * comes from ./quadriga.js. The front columns stand near z = 0, the middle of
 * the central passage on x = 0. Uses ./shapes.js.
 */
import { G } from '../../kit.js';
import { box } from '../shared/streets.js';
import { pane, shaft } from '../shared/shapes.js';
import { slope } from '../shared/roofs.js';
import { clad } from '../shared/skins.js';
import { masonry, uplit, sheet } from './shapes.js';
import { quadriga } from './quadriga.js';

const SAND = '#c99f50',
  SAND_LIGHT = '#f5d684',
  TRIM = '#fff2b2',
  LIT = '#fff7b8',
  WARM = '#d39a5c',
  COPPER = '#5c8f85',
  COPPER_LIGHT = '#a4cbbb';
const COLUMNS = [-2.8, -1.8, -0.79, 0.79, 1.8, 2.8];
const DEPTH = 1.35, // from the front row to the back row
  H = 2.26; // underside of the architrave

function column(b, x, z, { r = 0.215, h = H, lamps = true } = {}) {
  masonry(b, '#9c8672', x, 0.035, z, r * 3.1, 0.07, r * 3.1, '#d8bd90');
  uplit(b, G.cyl(r * 1.22, r * 1.32, 0.07, 20, { base: true }), LIT, '#ffd486', { at: [x, 0.07, z] });
  uplit(b, shaft(r, r * 0.84, h - 0.33, 16), LIT, WARM, { at: [x, 0.13, z], depth: 0.6, bend: 0.62 });
  b.add(G.cyl(r * 1.25, r * 0.86, 0.09, 20), SAND_LIGHT, { at: [x, h - 0.145, z], to: TRIM });
  b.add(G.torus(r * 0.88, 0.012, 4, 20), SAND, { at: [x, h - 0.2, z], rot: [Math.PI / 2, 0, 0] });
  box(b, SAND_LIGHT, x, h - 0.05, z, r * 2.6, 0.1, r * 2.6, TRIM);
  if (!lamps) return;
  for (const s of [-1, 1]) {
    box(b, '#3a3038', x + s * r * 1.35, 0.1, z + r * 1.35, 0.06, 0.07, 0.06);
    b.add(G.ico(0.034, 1), '#fff6c4', { at: [x + s * r * 1.35, 0.15, z + r * 1.3], mat: 'glow' });
  }
}

// Doric frieze: grooved blocks with a carved panel between each pair.
function frieze(b, y, z, w, n, h = 0.25) {
  box(b, SAND, 0, y + h / 2, z - 0.02, w, h, 0.05, SAND_LIGHT);
  const dx = w / n;
  for (let i = 0; i <= n; i++) {
    const x = (i / n - 0.5) * (w - 0.17);
    box(b, SAND_LIGHT, x, y + h / 2, z + 0.02, 0.16, h, 0.05, TRIM);
    for (const e of [-1, 0, 1]) b.add(pane(0.022, h * 0.82), '#a98450', { at: [x + e * 0.05, y + h * 0.45, z + 0.047] });
    box(b, SAND, x, y - 0.03, z + 0.02, 0.15, 0.022, 0.05);
    if (i === n) break;
    const u = x + dx / 2;
    // a wrestling pair, no more than a hint at this size
    for (const e of [-1, 1]) {
      b.add(G.sphere(1, 6, 5), TRIM, { at: [u + e * 0.04, y + h * 0.42, z + 0.015], rot: [0, 0, e * 0.4 * (i % 2 ? 1 : -1)], scale: [0.026, 0.075, 0.022] });
      b.add(G.sphere(0.02, 6, 5), TRIM, { at: [u + e * 0.03, y + h * 0.78, z + 0.02] });
    }
  }
}

function attic(b) {
  const y = 2.96;
  // the long back wall and its sheet roof
  masonry(b, SAND, 0, y + 0.3, -0.76, 6.1, 0.6, 1.0, SAND_LIGHT);
  for (let i = -28; i <= 28; i++) if (Math.abs(i) > 8) box(b, TRIM, i * 0.108, y + 0.575, -0.24, 0.05, 0.045, 0.06);
  box(b, TRIM, 0, y + 0.615, -0.74, 6.3, 0.05, 1.12);
  sheet(b, [-3.2, 3.2], [y + 0.645, -0.16], [-3.0, 3.0], [y + 0.76, -0.66], COPPER, COPPER_LIGHT, 34);
  // copper-covered steps up to the carved panel
  for (const s of [-1, 1])
    for (let i = 0; i < 8; i++) {
      const w = 1.62 - i * 0.2;
      box(b, i % 2 ? COPPER : '#5c8d84', s * (1.06 + w / 2), y + 0.045 + i * 0.056, -0.1, w, 0.056, 0.4, COPPER_LIGHT);
    }
  masonry(b, SAND_LIGHT, 0, y + 0.29, -0.4, 2.12, 0.58, 1.1, TRIM);
  box(b, TRIM, 0, y + 0.6, -0.4, 2.26, 0.05, 1.22);
  box(b, COPPER_LIGHT, 0, y + 0.64, -0.4, 2.3, 0.035, 1.26);
  // the relief: Victory's chariot led by a procession
  box(b, '#c79f52', 0, y + 0.29, 0.152, 1.86, 0.4, 0.01, SAND);
  for (const v of [0.075, 0.505]) box(b, TRIM, 0, y + v, 0.165, 1.9, 0.026, 0.04);
  for (const s of [-1, 1]) box(b, TRIM, s * 0.94, y + 0.29, 0.165, 0.026, 0.44, 0.04);
  for (let i = -10; i <= 10; i++) {
    const x = i * 0.084,
      tall = 0.15 + 0.03 * Math.sin(i * 2.3);
    if (Math.abs(i) < 2) continue;
    b.add(G.sphere(1, 7, 6), TRIM, { at: [x, y + 0.11 + tall / 2, 0.17], rot: [0, 0, 0.18 * Math.sin(i * 1.7)], scale: [0.027, tall * 0.58, 0.024] });
    b.add(G.sphere(0.026, 7, 6), TRIM, { at: [x + 0.01, y + 0.15 + tall, 0.175] });
    b.add(G.box(0.014, 0.12, 0.014), TRIM, { at: [x + 0.034, y + 0.2, 0.172], rot: [0, 0, 0.7 * Math.sin(i * 3.1)] });
  }
  b.add(G.torus(0.075, 0.015, 5, 16), TRIM, { at: [0.02, y + 0.2, 0.17] });
  b.add(G.sphere(1, 8, 6), TRIM, { at: [-0.04, y + 0.32, 0.17], scale: [0.04, 0.09, 0.03] });
  for (const s of [-1, 1]) b.add(G.sphere(1, 7, 5), TRIM, { at: [-0.04 + s * 0.07, y + 0.37, 0.168], rot: [0, 0, -s * 0.8], scale: [0.02, 0.075, 0.016] });
}

// A little Doric temple on each side, open towards the gate.
function gatehouse(b, s) {
  b.sub({ at: [s * 3.72, 0, -0.32] }, (p) => {
    box(p, '#a08a74', 0, 0.03, -0.5, 1.06, 0.06, 1.5, '#d8bd90');
    uplit(p, G.box(0.86, 1.2, 0.9, { base: true }), '#ffc978', '#c98c58', { at: [0, 0.06, -0.78] });
    p.add(pane(0.24, 0.72), '#4a3038', { at: [0, 0.44, -0.326], to: '#6b4548' });
    for (const x of [-0.36, 0, 0.36]) p.sub({ at: [x, 0, 0] }, (q) => column(q, 0, 0, { r: 0.082, h: 1.24, lamps: false }));
    for (const z of [-0.5, -0.98]) p.sub({ at: [-s * 0.4, 0, z] }, (q) => column(q, 0, 0, { r: 0.08, h: 1.24, lamps: false }));
    masonry(p, SAND_LIGHT, 0, 1.3, -0.5, 1.0, 0.12, 1.26, TRIM);
    p.sub({ at: [0, 1.37, 0.12] }, (q) => frieze(q, 0, 0, 1.0, 4, 0.14));
    box(p, SAND, 0, 1.43, -0.5, 0.98, 0.14, 1.2, SAND_LIGHT);
    box(p, TRIM, 0, 1.53, -0.5, 1.14, 0.05, 1.42);
    clad(p, 'slate', slope(1.2, 1.48, 0.3, 0.3), '#5a6486', { at: [0, 1.555, -0.5], to: '#8f97b4' });
    box(p, '#8f97b4', 0, 1.86, -0.5, 0.64, 0.03, 0.92);
    for (let i = -4; i <= 4; i++) p.add(G.tube([[i * 0.13, 1.565, 0.24], [i * 0.066, 1.862, -0.06]], 0.008, 1, 4), '#a4abc4');
  });
}

export function gate(b) {
  for (const x of COLUMNS) {
    column(b, x, 0);
    column(b, x, -DEPTH, { lamps: false });
    // the cross walls catch the light of the lamps
    uplit(b, G.box(0.22, H - 0.05, DEPTH - 0.3, { base: true }), '#ffd060', '#b06c38', { at: [x, 0.05, -DEPTH / 2], depth: 0.25 });
  }
  const z = -DEPTH / 2;
  masonry(b, SAND_LIGHT, 0, H + 0.11, z, 6.2, 0.22, DEPTH + 0.46, TRIM);
  b.add(pane(6.2, 0.012), '#b8935c', { at: [0, H + 0.12, 0.24] });
  // soffit glowing over the passages
  b.add(G.plane(6.1, DEPTH + 0.4), '#ffb95a', { at: [0, H - 0.002, z], rot: [Math.PI / 2, 0, 0], mat: 'glow' });
  masonry(b, SAND, 0, H + 0.36, z, 6.16, 0.3, DEPTH + 0.42, SAND_LIGHT);
  frieze(b, H + 0.23, 0.225, 6.2, 16);
  box(b, TRIM, 0, H + 0.51, z, 6.34, 0.045, DEPTH + 0.62);
  for (let i = -31; i <= 31; i++) box(b, SAND_LIGHT, i * 0.102, H + 0.55, 0.3, 0.058, 0.035, 0.12);
  box(b, TRIM, 0, H + 0.605, z, 6.6, 0.075, DEPTH + 0.94);
  box(b, COPPER, 0, H + 0.66, z, 6.66, 0.035, DEPTH + 1.0, COPPER_LIGHT);
  attic(b);
  for (const s of [-1, 1]) gatehouse(b, s);
  b.sub({ at: [0, 3.62, -0.42] }, quadriga);
}
