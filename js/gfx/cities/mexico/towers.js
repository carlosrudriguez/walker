/**
 * The two landmark towers of Paseo de la Reforma. torreReforma(): a tall blade of
 * raw concrete whose glass face is crossed by steel braces and whose roof is cut
 * at a slant. torreBBVA(): dark glass in a pale diamond lattice, opened twice by
 * sky gardens, with a helipad on the roof; it carries no sign. Both stand on
 * y = 0. Uses kit.js, ./parts.js and the shapes and skins of ../shared/.
 */
import { THREE, G, mulberry } from '../../kit.js';
import { pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { clad } from '../shared/skins.js';
import { shrub } from '../shared/plants.js';
import { slabOn } from './parts.js';

const CONCRETE = ['#a39c96', '#dcd4c8'],
  STEEL = '#dfe2e4',
  GLASS = ['#3c4a60', '#6c86ac'];

// A polygon in the XY plane, facing +z.
const poly = (pts) => new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))));
// A flat bar between two points of a face.
const strut = (b, [x0, y0], [x1, y1], z, w, tone) => b.add(pane(Math.hypot(x1 - x0, y1 - y0), w), tone, { at: [(x0 + x1) / 2, (y0 + y1) / 2, z], rot: [0, 0, Math.atan2(y1 - y0, x1 - x0)] });

export function torreReforma(b, H = 5.15) {
  const w = 0.52, // half the width of the glass
    d = 0.74,
    low = H * 0.77, // height of the right-hand corner
    top = (x) => H - ((x + w) / (2 * w)) * (H - low),
    rand = mulberry(12);
  // the low old house at its foot, and the glass lobby
  slabOn(b, '#8f877f', 0.05, 0, 0.12, 1.5, 0.07, 1.3, '#c8beb2');
  // concrete: a slab behind, and the flank with its slanted top
  const body = G.extrude([[-w, 0.07], [w, 0.07], [w, low], [-w, H]], d);
  clad(b, 'concrete', body, CONCRETE[0], { at: [0, 0, -d / 2 - 0.03], to: CONCRETE[1] });
  for (const e of [-1, 1]) clad(b, 'concrete', G.box(0.07, (e < 0 ? H : low) - 0.07, 0.12), CONCRETE[0], { at: [e * w, ((e < 0 ? H : low) + 0.07) / 2, 0.02], to: CONCRETE[1] });
  // glass, darker towards the crease in its middle
  b.add(poly([[-w + 0.03, 0.07], [w - 0.03, 0.07], [w - 0.03, low - 0.05], [-w + 0.03, H - 0.05]]), GLASS[0], { at: [0, 0, -0.018], to: GLASS[1] });
  const floors = 44;
  for (let i = 1; i < floors; i++) {
    const y = 0.07 + (i / floors) * (H - 0.12),
      x1 = Math.min(w - 0.04, -w + ((H - y - 0.05) / (H - low)) * 2 * w);
    if (x1 < -w + 0.1) continue;
    const u = -w + 0.035;
    if (rand() < 0.3) {
      // a stretch of lit offices
      const a = u + rand() * (x1 - u) * 0.6,
        l = Math.min(x1 - a, 0.12 + rand() * 0.35);
      b.add(pane(l, 0.056), '#ffc45c', { at: [a + l / 2, y + 0.052, -0.012], to: '#ffe6a4', mat: 'glow' });
    }
    b.add(pane(x1 - u, 0.028), i % 2 ? '#2f3948' : '#46536a', { at: [(x1 + u) / 2, y, -0.01] });
    b.add(pane(x1 - u, 0.007), '#aeb8c4', { at: [(x1 + u) / 2, y + 0.018, -0.008] });
  }
  // the braces: long pairs of diagonals meeting at the crease
  const crease = -0.18,
    step = 0.62;
  for (let y = 0.2; y < H; y += step) {
    const bar = (p, q, z, t) => {
      // stop at the slanted roof
      const over = (r) => r[1] - (top(r[0]) - 0.04);
      if (over(p) > 0 && over(q) > 0) return;
      const k = over(q) > 0 ? over(p) / (over(p) - over(q)) : 1;
      strut(b, p, [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k], z, t, STEEL);
    };
    bar([crease, y], [w - 0.04, y + step * 0.86], 0.004, 0.026);
    bar([crease, y + 0.11], [w - 0.04, y + step * 0.86 + 0.11], 0.004, 0.012);
    bar([crease, y], [-w + 0.04, y + step * 0.5], 0.004, 0.022);
    bar([crease, y + step], [-w + 0.04, y + step * 0.5], 0.004, 0.022);
    bar([-w + 0.04, y + step * 0.98], [w - 0.04, y + step * 0.98 + 0.06], 0.006, 0.016);
  }
  // sky lobby a third of the way up
  b.add(pane(2 * w - 0.08, 0.13), '#ffbf58', { at: [0, 1.52, 0.0], to: '#ffeab0', mat: 'glow' });
  box(b, STEEL, 0, 1.45, 0.03, 2 * w - 0.06, 0.018, 0.05);
  // the flank: slot windows that shift every few floors, some of them lit
  b.sub({ at: [w + 0.002, 0, -0.03], rot: [0, Math.PI / 2, 0] }, (p) => {
    for (let i = 0; i < 27; i++)
      for (let k = 0; k < 3; k++) {
        const u = 0.11 + k * 0.19 + (Math.floor(i / 3) % 3) * 0.05,
          on = (i * 7 + k * 3) % 8 === 0;
        p.add(pane(0.11, 0.045), on ? '#ffc45c' : '#3a3f4c', { at: [u, 0.42 + i * 0.13, 0.001], to: on ? '#ffe6a4' : '#5c6880', mat: on ? 'glow' : 'matte' });
      }
  });
  // small round lights set in the sloping roof
  const tilt = Math.atan2(H - low, 2 * w);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
    const x = -w + ((i + 0.7) / 6.4) * 2 * w;
    b.add(G.cyl(0.018, 0.018, 0.012, 6), '#5c6470', { at: [x, top(x) + 0.004, -0.15 - j * 0.16], rot: [0, 0, -tilt] });
  }
  b.add(pane(0.62, 0.17), '#ffb84a', { at: [0.02, 0.17, 0.085], to: '#ffe9a8', mat: 'glow' });
  box(b, STEEL, 0.02, 0.27, 0.12, 0.74, 0.02, 0.22);
  for (let i = 0; i < 6; i++) b.add(pane(0.012, 0.18), '#4a4a52', { at: [-0.26 + i * 0.112, 0.17, 0.088] });
}

// Diamonds across a face w wide and h tall, as pale bars with a lit edge.
function lattice(b, w, y0, h, n, z) {
  const s = w / n,
    rows = Math.round(h / (s * 1.25)),
    r = h / rows;
  for (const turn of [1, -1])
    for (let k = -rows; k < n; k++) {
      // a bar climbs one diamond across for each one up; clip it to the face
      const i0 = Math.max(0, k),
        i1 = Math.min(n, k + rows);
      if (i1 <= i0) continue;
      const p = [turn * (i0 * s - w / 2), y0 + (i0 - k) * r],
        q = [turn * (i1 * s - w / 2), y0 + (i1 - k) * r];
      strut(b, p, q, z, 0.026, '#a89f94');
      strut(b, [p[0], p[1] + 0.004], [q[0], q[1] + 0.004], z + 0.003, 0.015, '#fffaf0');
    }
}

export function torreBBVA(b, rand, H = 4.2) {
  const w = 0.98,
    y = 0.3;
  slabOn(b, '#6c6864', 0, 0, 0.1, 1.5, y, 1.5, '#b0a8a0');
  b.add(pane(1.1, 0.17), '#ffb84a', { at: [0, 0.13, 0.855], to: '#ffe9a8', mat: 'glow' });
  for (let i = 0; i < 9; i++) b.add(pane(0.014, 0.18), '#4a4a52', { at: [-0.52 + i * 0.13, 0.13, 0.86] });
  const parts = [[y, y + H * 0.33], [y + H * 0.4, y + H * 0.66], [y + H * 0.73, y + H]];
  for (const [y0, y1] of parts) {
    clad(b, 'cristal', G.box(w - 0.1, y1 - y0, w - 0.1), '#5c6c88', { at: [0, (y0 + y1) / 2, 0], wrap: [1.1, (y1 - y0) / 0.95], to: '#8ea6cc' });
    lattice(b, w, y0, y1 - y0, 6, w / 2);
    b.sub({ rot: [0, Math.PI / 2, 0] }, (p) => lattice(p, w, y0, y1 - y0, 6, w / 2));
    b.sub({ rot: [0, -Math.PI / 2, 0] }, (p) => lattice(p, w, y0, y1 - y0, 6, w / 2));
    for (const v of [y0, y1]) box(b, '#efe8dc', 0, v, 0, w + 0.05, 0.035, w + 0.05);
  }
  for (const [sx, sz] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) slabOn(b, '#cfc6ba', (sx * w) / 2, y, (sz * w) / 2, 0.055, H, 0.055, '#fff8ea');
  // the sky gardens: a lit room behind planting, on two of the floors
  for (const i of [0, 1]) {
    const v = parts[i][1],
      h = parts[i + 1][0] - v;
    b.add(G.box(w - 0.36, h, w - 0.36), '#ffb84a', { at: [0, v + h / 2, 0], to: '#ffe9a8', mat: 'glow' });
    for (const u of [-0.24, 0, 0.24]) b.add(pane(0.014, h), '#6a4a2c', { at: [u, v + h / 2, w / 2 - 0.178] });
    for (let k = 0; k < 7; k++) shrub(b, -0.39 + k * 0.13, v, w / 2 - 0.1, 0.055 + rand() * 0.035, rand);
    for (let k = 0; k < 4; k++) shrub(b, w / 2 - 0.1, v, 0.24 - k * 0.2, 0.06 + rand() * 0.03, rand);
  }
  // plant and helipad on the roof
  const t = y + H;
  slabOn(b, '#8c8884', 0, t, -0.05, 0.62, 0.12, 0.6, '#c4beb6');
  for (let i = 0; i < 6; i++) b.add(G.tube([[0.2 * Math.sin(i), t + 0.1, 0.2 * Math.cos(i) - 0.02], [0.33 * Math.sin(i), t + 0.24, 0.33 * Math.cos(i) - 0.02]], 0.009, 1, 4), STEEL);
  b.add(G.cyl(0.4, 0.38, 0.035, 26), '#6c6a70', { at: [0, t + 0.25, -0.02], to: '#a8a4a4' });
  b.add(new THREE.RingGeometry(0.29, 0.325, 26), '#ffd040', { at: [0, t + 0.27, -0.02], rot: [-Math.PI / 2, 0, 0] });
  for (const [u, v, l, m] of [[-0.09, 0, 0.035, 0.26], [0.09, 0, 0.035, 0.26], [0, 0, 0.16, 0.035]]) b.add(pane(l, m), '#fff8ea', { at: [u, t + 0.271, -0.02 + v], rot: [-Math.PI / 2, 0, 0] });
  b.add(G.cyl(0.007, 0.013, 0.42, 5, { base: true }), STEEL, { at: [-0.41, t, -0.35] });
  b.add(G.ico(0.025, 1), '#ff4a34', { at: [-0.41, t + 0.44, -0.35], mat: 'glow' });
}
