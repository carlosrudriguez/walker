/**
 * Windows and what hangs about them in Barcelona: tall casements with louvred
 * shutters, iron balconies with geraniums and washing, and striped awnings. All
 * face +z, stand on the y they are given and cast no shadow. Uses ./sculpt.js.
 */
import { G } from '../../kit.js';
import { archPane, mix } from '../shared/shapes.js';
import { bar, flat, pane } from './sculpt.js';

const GLASS = ['#2c3e54', '#7f9db8'],
  IRON = '#2c2e34';

export function casement(b, x, y, z, w, h, { frame = '#fbf1dc', arch = false, blind = 0, glass = GLASS, trim = 0.022 } = {}) {
  if (arch) {
    flat(b, archPane(w + trim * 2, h + trim), frame, [x, y, z + 0.002]);
    flat(b, archPane(w, h - trim * 0.3), glass[0], [x, y, z + 0.005], glass[1]);
  } else {
    pane(b, x, y + h / 2, z + 0.002, w + trim * 2, h + trim * 1.6, frame);
    pane(b, x, y + h / 2, z + 0.005, w, h, glass[0], glass[1]);
  }
  pane(b, x, y + h * 0.46, z + 0.008, 0.009, h * 0.92, frame);
  pane(b, x, y + h * 0.7, z + 0.008, w, 0.008, frame);
  if (blind) {
    // a rolled wooden blind, let down part of the way
    const d = h * blind;
    pane(b, x, y + h - d / 2, z + 0.011, w * 0.94, d, '#4c8a5c', '#7cb486');
    for (let i = 1; i < 4; i++) pane(b, x, y + h - (d * i) / 4, z + 0.0125, w * 0.94, 0.005, '#386c48');
  }
}

export function shutters(b, x, y, z, w, h, colour) {
  const l = w * 0.5;
  for (const s of [-1, 1]) {
    const u = x + s * (w / 2 + l / 2 + 0.012);
    pane(b, u, y + h / 2, z + 0.012, l, h, colour, mix(colour, '#ffffff', 0.22));
    for (let i = 0; i < 4; i++) pane(b, u, y + h * (0.16 + i * 0.22), z + 0.0145, l * 0.7, h * 0.1, mix(colour, '#101820', 0.32));
  }
}

const POTS = ['#e23c3c', '#f07aa0', '#ffffff', '#f4b02c', '#d8325a'];
export function balcony(b, x, y, z, w, rand, { depth = 0.075, h = 0.085, iron = IRON, slab = '#f2e3c6', flowers = 0.4 } = {}) {
  bar(b, x, y - 0.009, z + depth / 2, w, 0.018, depth, slab);
  for (const s of [-0.38, 0.38]) pane(b, x + s * w, y - 0.034, z + depth * 0.6, 0.018, 0.034, slab);
  const f = z + depth - 0.006,
    n = Math.max(5, Math.round(w / 0.032));
  bar(b, x, y + h, f, w, 0.009, 0.01, iron);
  pane(b, x, y + h * 0.24, f, w, 0.006, iron);
  for (let i = 0; i <= n; i++) pane(b, x + (i / n - 0.5) * (w - 0.006), y + h / 2, f, 0.0065, h, iron);
  for (const s of [-1, 1]) bar(b, x + (s * w) / 2 - s * 0.003, y + h, z + depth / 2, 0.007, 0.008, depth, iron);
  if (rand() < flowers) {
    const tone = POTS[Math.floor(rand() * POTS.length)];
    bar(b, x, y + 0.02, f + 0.014, w * 0.8, 0.032, 0.024, '#c0623c');
    const n = Math.max(3, Math.round(w / 0.03));
    for (let i = 0; i < n; i++) {
      const u = x + ((i + 0.5) / n - 0.5) * w * 0.78;
      flat(b, G.cone(0.026, 0.05, 4), i % 2 ? '#3f8a3c' : '#5fa848', [u, y + 0.052 + (i % 3) * 0.006, f + 0.014]);
      flat(b, G.plane(0.018, 0.018), tone, [u + 0.006, y + 0.052 + (i % 2) * 0.016, f + 0.036], undefined, [-0.4, 0, 0.78]);
    }
  } else if (rand() < 0.12) {
    // washing over the rail
    for (let i = 0; i < 3; i++) pane(b, x + (i - 1) * w * 0.26, y + h * 0.55, f + 0.007, w * 0.19, h * 0.8, ['#ffffff', '#6cb4dc', '#f2c230', '#e87a5c'][Math.floor(rand() * 4)]);
  }
}

export function awning(b, x, y, z, w, colour, other = '#fff6e4') {
  const n = Math.max(4, Math.round(w / 0.07));
  for (let i = 0; i < n; i++) {
    const u = x + ((i + 0.5) / n - 0.5) * w,
      tone = i % 2 ? colour : other;
    flat(b, G.plane(w / n, 0.17), tone, [u, y, z + 0.07], undefined, [0.62 - Math.PI / 2, 0, 0]);
    pane(b, u, y - 0.062, z + 0.142, w / n, 0.03, tone);
  }
}
