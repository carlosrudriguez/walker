/**
 * Roofs for Belgrade's houses: hipped slopes under clay tiles with ridge and
 * hip caps, chimneys with pots, skylights, dormers, gutters and vents. Every
 * roof sits on a house whose front stands on z = 0. Uses kit.js, ./skins.js,
 * ../rio/shapes.js and ../streets.js.
 */
import { THREE, G } from '../../kit.js';
import { pane } from '../rio/shapes.js';
import { box } from '../streets.js';
import { clad } from './skins.js';

const LOW = ['#b06450', '#b86e56', '#a55a48', '#ab6a52'],
  HIGH = ['#de9678', '#e6a282', '#d48a6e', '#dba07e'],
  CAP = '#eab094';

// Hipped roof over w by d; the ridge runs along x.
function hip(w, d, h, inset) {
  const x = w / 2,
    z = d / 2,
    u = Math.max(0.02, x - inset);
  const [a, b, c, e, p, q] = [[-x, 0, z], [x, 0, z], [x, 0, -z], [-x, 0, -z], [-u, h, 0], [u, h, 0]];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, q, a, q, p, b, c, q, e, a, p, c, e, p, c, p, q].flat(), 3));
  g.computeVertexNormals();
  return g;
}

function chimney(b, x, y, z, tall) {
  box(b, '#c9ac90', x, y + tall / 2, z, 0.1, tall, 0.1, '#f0dcc0');
  box(b, '#b07a5e', x, y + tall, z, 0.13, 0.028, 0.13, '#e0a888');
  for (const e of [-0.024, 0.024]) b.add(G.cyl(0.013, 0.016, 0.055, 6, { base: true, open: true }), '#a85c44', { at: [x + e, y + tall + 0.014, z], to: '#d8866a' });
}

/** Roof a house w wide and d deep from its eaves at h, rising by `rise`. */
export function roof(b, w, d, h, rise, rand, { inset = d * 0.5, tint = 0, skylights = 0 } = {}) {
  const [low, high] = [LOW[tint % 4], HIGH[tint % 4]],
    W = w + 0.14,
    D = d + 0.14,
    u = Math.max(0.02, W / 2 - inset),
    y = h + 0.03;
  clad(b, 'tile', hip(W, D, rise, inset), low, { at: [0, y, -d / 2], to: high });
  // caps along the ridge and down the two front hips
  b.add(G.cyl(0.024, 0.024, 2 * u, 5), low, { at: [0, y + rise + 0.004, -d / 2], rot: [0, 0, Math.PI / 2], to: CAP });
  for (const s of [-1, 1]) b.add(G.tube([[(s * W) / 2, y + 0.006, D / 2 - d / 2], [s * u, y + rise + 0.006, -d / 2]], 0.018, 1, 4), low, { to: CAP });
  const slope = Math.atan2(rise, D / 2),
    seat = (k) => [y + rise * k, D / 2 - d / 2 - (D / 2) * k];
  for (const s of [-1, 1]) chimney(b, s * (w * 0.25 + rand() * 0.06), h + rise * 0.66, -d * (0.3 + rand() * 0.1), rise * 0.34 + 0.14 + rand() * 0.06);
  for (let i = 0; i < skylights; i++) {
    const [v, z] = seat(0.56),
      x = ((i + 0.5) / skylights - 0.5) * w * 0.6 + 0.1;
    b.add(G.box(0.13, 0.17, 0.02), '#5c5458', { at: [x, v + 0.006, z + 0.004], rot: [slope - Math.PI / 2, 0, 0] });
    b.add(pane(0.1, 0.14), '#5f7690', { at: [x, v + 0.018, z + 0.012], rot: [slope - Math.PI / 2, 0, 0], to: '#ffdcb0' });
  }
  // gutter along the eaves
  b.add(G.box(W, 0.024, 0.03), '#8c7468', { at: [0, h + 0.035, D / 2 - d / 2 + 0.012], to: '#c4aa98' });
}

/** A dormer window with its own little tiled gable, standing on y. */
export function dormer(b, x, y, z, frame) {
  box(b, '#cbb49c', x, y, z, 0.19, 0.2, 0.3, frame);
  clad(b, 'tile', G.prism(0.27, 0.11, 0.36), LOW[0], { at: [x, y + 0.1, z + 0.01], to: HIGH[0] });
  b.add(G.extrude([[-0.12, 0], [0.12, 0], [0, 0.098]], 0.01), frame, { at: [x, y + 0.1, z + 0.188] });
  b.add(pane(0.125, 0.155), '#fff6e4', { at: [x, y - 0.002, z + 0.154] });
  b.add(pane(0.1, 0.13), '#4a5260', { at: [x, y, z + 0.158], to: '#c0b4a8' });
  b.add(pane(0.01, 0.13), '#fff6e4', { at: [x, y, z + 0.162] });
  b.add(pane(0.1, 0.01), '#fff6e4', { at: [x, y + 0.018, z + 0.162] });
}
