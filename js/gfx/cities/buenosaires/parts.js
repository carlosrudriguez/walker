/**
 * Details that several Buenos Aires fronts share: tall windows with frames,
 * curtains, sills and hoods, French windows, stone balustrades, iron railings,
 * pilasters, mouldings and chimneys. A front stands on z = 0 facing +z and every
 * y is the foot of the thing it places. Uses kit.js and the shapes and streets
 * of ../shared/; everything is added to a Bake.
 */
import { THREE, G } from '../../kit.js';
import { mix, pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';

export const GLASS = ['#2f3b4e', '#3a4860', '#283344'],
  SKY = ['#86a0ba', '#a8c0d4', '#6c86a0'],
  IRON = '#252c30';

// A small ledge of which only the front and the top are ever seen.
function ledge(b, c, x, y, z, w, h, d) {
  b.add(pane(w, h), c, { at: [x, y, z + d / 2] });
  b.add(pane(w, d), c, { at: [x, y + h / 2, z], rot: [-Math.PI / 2, 0, 0] });
}

// An arched pane with just enough corners for a small window.
function arched(w, h) {
  const r = w / 2,
    s = new THREE.Shape();
  s.moveTo(-r, 0);
  s.lineTo(r, 0);
  s.absarc(0, h - r, r, 0, Math.PI, false);
  return new THREE.ShapeGeometry(s, 3);
}

const shape = (arch) => (arch ? arched : (w, h) => pane(w, h).translate(0, h / 2, 0));

/**
 * A window centred on x, standing on y. `hood`: 0 none, 1 flat, 2 pointed,
 * 3 curved. `frame` is the joinery, `trim` the stone round it. `rows` counts
 * the glazing bars across.
 */
export function win(b, x, y, w, h, rand, { z = 0, arch = false, frame = '#fff8ec', trim = '#fff0e0', hood = 0, sill = true, shutter, rows = 3, cols = 2, blind = 0.35, edge = 0.05 } = {}) {
  const i = Math.floor(rand() * 3),
    s = shape(arch),
    mood = rand();
  if (trim) b.add(s(w + edge * 2, h + edge), trim, { at: [x, y, z + 0.004] });
  b.add(s(w, h), frame, { at: [x, y, z + 0.008] });
  b.add(s(w - 0.022, h - 0.018), GLASS[i], { at: [x, y + 0.006, z + 0.011], to: SKY[i] });
  // a roller blind, curtains or a warm room
  if (mood < blind && !arch) {
    const v = h * (0.18 + rand() * 0.4);
    b.add(pane(w - 0.024, v), '#d8ccb8', { at: [x, y + h - v / 2 - 0.014, z + 0.013], to: '#f2e8d6' });
  } else if (mood < blind + 0.25) for (const e of [-1, 1]) b.add(pane(w * 0.2, h * (arch ? 0.66 : 0.94)), '#cfc2b2', { at: [x + e * w * 0.35, y + h * (arch ? 0.35 : 0.49), z + 0.013], to: '#f4eadc' });
  else if (mood > 0.94) b.add(pane(w * 0.84, h * 0.5), '#c98c4c', { at: [x, y + h * 0.28, z + 0.013], to: '#ffdc98' });
  for (let k = 1; k < cols; k++) b.add(pane(0.011, h * 0.98), frame, { at: [x + (k / cols - 0.5) * w, y + h * 0.49, z + 0.016] });
  for (let k = 1; k < rows; k++) b.add(pane(w, 0.009), frame, { at: [x, y + (h * (arch ? 0.72 : 1) * k) / rows, z + 0.016] });
  if (sill) ledge(b, trim || frame, x, y - 0.012, z + 0.022, w + edge * 2 + 0.03, 0.022, 0.045);
  const top = y + h + edge;
  if (hood && !arch) ledge(b, trim, x, top + 0.01, z + 0.026, w + 0.13, 0.02, 0.05);
  if (hood === 2) b.add(G.extrude([[-w / 2 - 0.06, 0], [w / 2 + 0.06, 0], [0, 0.065]], 0.035), trim, { at: [x, top + 0.02, z + 0.02] });
  if (hood === 3) b.add(G.extrude([[-w / 2 - 0.06, 0], [w / 2 + 0.06, 0], [w * 0.42, 0.038], [0, 0.055], [-w * 0.42, 0.038]], 0.035), trim, { at: [x, top + 0.02, z + 0.02] });
  if (arch && trim) b.add(pane(0.036, 0.075), trim, { at: [x, y + h + edge * 0.6, z + 0.028] });
  if (shutter)
    for (const e of [-1, 1]) {
      const u = x + e * (w * 0.74 + edge * 0.6);
      b.add(pane(w * 0.44, h), shutter, { at: [u, y + h / 2, z + 0.012], to: mix(shutter, '#ffffff', 0.18) });
      for (let k = 0; k < 7; k++) b.add(pane(w * 0.34, 0.006), mix(shutter, '#1c2428', 0.45), { at: [u, y + (h * (k + 0.6)) / 7.2, z + 0.015] });
    }
}

/** Stone balusters between two rails, from x0 to x1. */
export function balusters(b, x0, x1, y, z, h, c, { step = 0.052, posts = 0 } = {}) {
  const w = x1 - x0,
    x = (x0 + x1) / 2,
    n = Math.max(2, Math.round(w / step));
  box(b, c, x, y + h - 0.009, z, w, 0.018, 0.036);
  box(b, c, x, y + 0.008, z, w, 0.016, 0.034);
  for (let i = 0; i < n; i++) b.add(G.cyl(0.007, 0.014, h * 0.9, 4, { base: true, open: true }), c, { at: [x0 + ((i + 0.5) / n) * w, y + 0.012, z], rot: [0, Math.PI / 4, 0] });
  for (let i = 0; i <= posts; i++) if (posts) box(b, c, x0 + (i / posts) * w, y + h / 2 + 0.006, z, 0.05, h + 0.016, 0.046);
}

/** Wrought iron: a hand rail, uprights and a row of rings. */
export function railing(b, x0, x1, y, z, h = 0.11, c = IRON, step = 0.032) {
  const w = x1 - x0,
    x = (x0 + x1) / 2,
    n = Math.max(3, Math.round(w / step));
  box(b, c, x, y + h, z, w, 0.012, 0.014);
  box(b, c, x, y + 0.012, z, w, 0.008, 0.01);
  for (let i = 0; i <= n; i++) b.add(pane(0.007, h), c, { at: [x0 + (i / n) * w, y + h / 2, z + 0.002] });
  for (let i = 0; i < n; i += 2) b.add(pane(0.017, 0.017), c, { at: [x0 + ((i + 0.5) / n) * w, y + h * 0.7, z + 0.003], rot: [0, 0, Math.PI / 4] });
}

export function pilaster(b, x, y, w, h, z, c, { base = true, flutes = 0, to = c } = {}) {
  box(b, c, x, y + h / 2, z + 0.012, w, h, 0.03, to);
  if (base) box(b, to, x, y + 0.02, z + 0.017, w + 0.022, 0.04, 0.04);
  box(b, to, x, y + h - 0.016, z + 0.02, w + 0.03, 0.026, 0.046);
  box(b, to, x, y + h - 0.045, z + 0.017, w + 0.014, 0.014, 0.038);
  for (let i = 0; i < flutes; i++) b.add(pane(0.004, h * 0.8), mix(c, '#5a3830', 0.3), { at: [x + ((i + 0.5) / flutes - 0.5) * w * 0.8, y + h * 0.47, z + 0.028] });
}

/** Cornice of three steps with dentils under it, proud of the wall. */
export function cornice(b, x0, x1, y, z, c, { to = c, dentils = true, out = 0.07, d = 0.05 } = {}) {
  const w = x1 - x0,
    x = (x0 + x1) / 2;
  box(b, c, x, y + 0.012, z + out * 0.2, w + out * 0.4, 0.024, d + out * 0.4);
  box(b, to, x, y + 0.05, z + out * 0.5, w + out, 0.022, d + out);
  box(b, to, x, y + 0.074, z + out * 0.62, w + out * 1.35, 0.026, d + out * 1.3);
  if (!dentils) return;
  const n = Math.round(w / 0.05);
  for (let i = 0; i < n; i++) b.add(pane(0.026, 0.02), to, { at: [x0 + ((i + 0.5) / n) * w, y + 0.031, z + d / 2 + out * 0.45] });
}

/** Brick or plastered stack with clay pots. */
export function chimney(b, x, y, z, h, c, { pots = 2, to = c, cap = '#f4e6d2' } = {}) {
  const w = 0.05 + pots * 0.05;
  box(b, c, x, y + h / 2, z, w, h, 0.13, to);
  box(b, cap, x, y + h, z, w + 0.04, 0.028, 0.17);
  for (let i = 0; i < pots; i++) b.add(G.cyl(0.017, 0.022, 0.075, 6, { base: true }), '#a8553a', { at: [x + (i - (pots - 1) / 2) * 0.055, y + h + 0.012, z], to: '#dc8a60' });
}

/** Horizontal joints of a rusticated ground floor. */
export function joints(b, x0, x1, y0, y1, n, z, c) {
  for (let i = 1; i <= n; i++) b.add(pane(x1 - x0, 0.007), c, { at: [(x0 + x1) / 2, y0 + (i / (n + 1)) * (y1 - y0), z] });
}
