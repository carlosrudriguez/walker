/**
 * Roofs for Amsterdam: pantiles or slates on a ridge that runs back from the
 * street, a steep hipped front, or a ridge along the street, each with caps,
 * chimneys, skylights and dormers. A roof sits on a house whose front stands on
 * z = 0. Uses kit.js, ./skins.js through clad(), ../rio/shapes.js and
 * ../streets.js.
 */
import { THREE, G } from '../../kit.js';
import { clad } from '../belgrade/skins.js';
import { pane } from '../rio/shapes.js';
import { box } from '../streets.js';
import { CREAM, SHADE } from './gables.js';

const COVER = {
  slate: ['slate', '#46546a', '#8794a8', '#6a7688'],
  tile: ['tile', '#a0482e', '#cf7a54', '#dc9670'],
  brown: ['tile', '#5c3a34', '#926258', '#a87a6c'],
};

// Hipped block; the ridge runs along x and stops `inset` short of each end.
function hipped(w, d, h, inset) {
  const x = w / 2,
    z = d / 2,
    u = Math.max(0.01, x - inset);
  const [a, b, c, e, p, q] = [[-x, 0, z], [x, 0, z], [x, 0, -z], [-x, 0, -z], [-u, h, 0], [u, h, 0]];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, q, a, q, p, b, c, q, e, a, p, c, e, p, c, p, q].flat(), 3));
  g.computeVertexNormals();
  return g;
}

function chimney(b, x, y, z, tall, wide = 0.17) {
  clad(b, 'brick', G.box(wide, tall, 0.2), '#7c4634', { at: [x, y + tall / 2, z], to: '#b0725a' });
  box(b, SHADE, x, y + tall - 0.05, z, wide + 0.035, 0.028, 0.235, CREAM);
  box(b, '#7c4634', x, y + tall + 0.012, z, wide + 0.02, 0.03, 0.22, '#b0725a');
  for (const e of [-0.04, 0.04]) b.add(G.cyl(0.02, 0.026, 0.09, 7, { base: true }), '#a8664c', { at: [x + e, y + tall + 0.02, z], to: '#dca888' });
}

/** A white dormer on y with its window, cheeks and pediment or curved hood. */
function dormer(b, x, y, z, { w = 0.27, h = 0.3, round = false, cover = 'slate' } = {}) {
  const [, low, high] = COVER[cover];
  box(b, SHADE, x, y + h / 2, z - 0.24, w, h, 0.48, CREAM);
  if (round) b.add(G.cyl(w * 0.56, w * 0.56, 0.54, 12, { open: false }), low, { at: [x, y + h - 0.03, z - 0.24], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.55], to: high });
  else b.add(G.prism(w + 0.12, 0.13, 0.56), low, { at: [x, y + h, z - 0.22], to: high });
  if (!round) b.add(G.extrude([[-w / 2 - 0.05, 0], [w / 2 + 0.05, 0], [0, 0.12]], 0.02), SHADE, { at: [x, y + h, z + 0.055], to: '#fffaf0' });
  box(b, CREAM, x, y + h - 0.004, z + 0.02, w + 0.11, 0.028, 0.09);
  for (const s of [-1, 1]) box(b, CREAM, x + s * (w / 2 - 0.016), y + h / 2, z + 0.01, 0.034, h, 0.03);
  b.add(pane(w * 0.7, h * 0.72), '#fffaf0', { at: [x, y + h * 0.5, z + 0.006] });
  b.add(pane(w * 0.6, h * 0.62), '#323c4c', { at: [x, y + h * 0.5, z + 0.01], to: '#8ea2bc' });
  b.add(pane(0.012, h * 0.62), '#fffaf0', { at: [x, y + h * 0.5, z + 0.014] });
  b.add(pane(w * 0.6, 0.012), '#fffaf0', { at: [x, y + h * 0.56, z + 0.014] });
  box(b, CREAM, x, y + 0.02, z + 0.03, w + 0.06, 0.03, 0.08);
}

function skylight(b, x, y, z, slope) {
  b.sub({ at: [x, y, z], rot: [0, 0, slope] }, (p) => {
    box(p, '#3c4048', 0, 0.01, 0, 0.2, 0.03, 0.17);
    p.add(G.plane(0.165, 0.135), '#6f8cb0', { at: [0, 0.028, 0], rot: [-Math.PI / 2, 0, 0], to: '#cfe2f4' });
  });
}

/**
 * kind 'deep': the ridge runs back from the street, behind a gable.
 * 'front': the same with a steep hipped front instead of a gable.
 * 'cross': the ridge runs along the street; `steep` makes it a mansard.
 */
export function roof(b, kind, { w, d, h, rise, cover = 'slate', dormers = 0, chimneys = 1, steep = false }, rand) {
  const [skin, low, high, cap] = COVER[cover],
    x = w / 2;
  if (kind === 'deep') {
    const r = rise * 0.78;
    clad(b, skin, G.prism(w + 0.05, r, d - 0.08), low, { at: [0, h, -d / 2 - 0.06], to: high });
    b.add(G.cyl(0.026, 0.026, d - 0.1, 6), cap, { at: [0, h + r, -d / 2 - 0.06], rot: [Math.PI / 2, 0, 0] });
    const slope = Math.atan2(r, x);
    for (const s of [-1, 1]) if (rand() < 0.6) skylight(b, s * x * 0.5, h + r * 0.5 + 0.01, -0.75 - rand() * 0.5, -s * slope);
  } else if (kind === 'front') {
    const lean = 0.5;
    clad(b, skin, hipped(d, w + 0.06, rise, lean), low, { at: [0, h + 0.06, -d / 2], rot: [0, -Math.PI / 2, 0], to: high });
    for (const s of [-1, 1]) b.add(G.tube([[s * (x + 0.03), h + 0.07, 0], [0, h + rise + 0.07, -lean]], 0.024, 1, 5), low, { to: cap });
    b.add(G.cyl(0.024, 0.024, d - 2 * lean, 6), cap, { at: [0, h + rise + 0.065, -d / 2], rot: [Math.PI / 2, 0, 0] });
    b.add(G.lathe([[0.035, 0], [0.03, 0.05], [0.045, 0.08], [0.02, 0.13], [0, 0.17]], 7), '#c86a44', { at: [0, h + rise + 0.05, -lean], to: '#f4c890' });
    if (dormers) dormer(b, 0, h + 0.1 + rise * 0.1, -0.09, { cover, w: 0.31, h: 0.33 });
  } else {
    const y = h + 0.06;
    if (steep) {
      // a mansard: a steep skirt with dormers under a shallow top
      const g = new THREE.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2, 1, 4, 1, true);
      g.rotateY(Math.PI / 4);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const top = p.getY(i) > 0;
        p.setXYZ(i, p.getX(i) * (top ? w - 0.34 : w + 0.05), top ? rise * 0.72 : 0, p.getZ(i) * (top ? d - 0.62 : d));
      }
      g.computeVertexNormals();
      clad(b, skin, g, low, { at: [0, y, -d / 2], to: high });
      clad(b, 'slate', hipped(w - 0.34, d - 0.62, rise * 0.3, 0.5), COVER.slate[1], { at: [0, y + rise * 0.72, -d / 2], to: COVER.slate[2] });
      box(b, SHADE, 0, y + rise * 0.72, -0.31, w - 0.3, 0.035, 0.05, CREAM);
      for (const s of [-1, 1]) b.add(G.tube([[s * (x + 0.02), y, 0], [s * (x - 0.17), y + rise * 0.72, -0.31]], 0.022, 1, 5), low, { to: cap });
    } else {
      clad(b, skin, hipped(w + 0.05, d, rise, 0.24), low, { at: [0, y, -d / 2], to: high });
      b.add(G.cyl(0.024, 0.024, w - 0.44, 6), cap, { at: [0, y + rise, -d / 2], rot: [0, 0, Math.PI / 2] });
      for (const s of [-1, 1]) b.add(G.tube([[s * (x + 0.02), y, 0], [s * (x - 0.22), y + rise, -d / 2]], 0.022, 1, 5), low, { to: cap });
    }
    for (let i = 0; i < dormers; i++) dormer(b, dormers === 1 ? -0.1 * w : ((i + 0.5) / dormers - 0.5) * w * 0.9, y + 0.04, steep ? -0.05 : -0.12, { cover: steep ? 'slate' : cover, w: 0.26, h: 0.3 });
  }
  for (let i = 0; i < chimneys; i++) {
    // each stack clears the ridge by about its own width
    const s = (i ? -1 : 1) * (rand() < 0.5 ? 1 : -1),
      ridge = h + rise * (kind === 'deep' ? 0.78 : 1) + (steep ? 0.08 : 0.05),
      foot = h + rise * (kind === 'deep' ? 0.3 : 0.5);
    chimney(b, s * x * (kind === 'cross' ? 0.76 : 0.42), foot, -d * (0.5 + 0.14 * rand()), ridge + 0.04 + rand() * 0.14 - foot);
  }
}
