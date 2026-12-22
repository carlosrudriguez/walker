/**
 * The tall ministry block on the avenue with a woman's portrait drawn in steel
 * bars on its blank wall: plinth, piers, windows by the storey round the edges,
 * setback penthouse and mast with its red light. The front stands on z = 0. The
 * portrait is modelled as bent tubes, so that it throws a shadow. Uses kit.js,
 * ./parts.js and ../shared/.
 */
import { THREE, G } from '../../kit.js';
import { pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { cornice, win } from './parts.js';

const STONE = '#c4b8a4',
  LIGHT = '#f6ecd8',
  STEEL = '#2c2a2c';

// The drawing on a sheet 256 by 336, as strokes: [width, x, y, then curves].
const LINES = [
  [7, [86, 98], [92, 40, 186, 26, 204, 104]],
  [7, [86, 98], [128, 92, 162, 112, 176, 150]],
  [7, [110, 66], [150, 60, 180, 84, 192, 118]],
  [7, [186, 122], [214, 104, 248, 130, 240, 160], [232, 188, 200, 192, 184, 178]],
  [7, [86, 98], [84, 112, 82, 120, 80, 126], [74, 146, 66, 156, 60, 162], [66, 165, 72, 167, 78, 168], [74, 174, 72, 178, 72, 182], [76, 186, 80, 188, 82, 189], [78, 193, 75, 196, 75, 200], [74, 224, 88, 232, 104, 236], [130, 234, 146, 214, 152, 204]],
  [5, [92, 120], [102, 112, 114, 112, 124, 120]],
  [5, [96, 136], [104, 128, 112, 128, 120, 137]],
  [5, [82, 189], [92, 194, 100, 192, 106, 186]],
  [6, [162, 148], [178, 150, 178, 172, 156, 172]],
  [7, [114, 238], [118, 264, 114, 276, 110, 284], [80, 290, 52, 302, 30, 322]],
  [7, [178, 190], [176, 244, 182, 264, 190, 278], [214, 286, 234, 302, 244, 322]],
  [7, [110, 284], [136, 308, 166, 304, 190, 278]],
];

function portrait(b, x, y, z, h) {
  const s = h / 300,
    at = ([u, v]) => new THREE.Vector3(x + (u - 152) * s, y + (322 - v) * s, z);
  for (const [w, start, ...curves] of LINES) {
    const path = new THREE.CurvePath();
    let from = start;
    for (const c of curves) {
      const to = [c[4], c[5]];
      path.add(new THREE.CubicBezierCurve3(at(from), at([c[0], c[1]]), at([c[2], c[3]]), at(to)));
      from = to;
    }
    b.add(new THREE.TubeGeometry(path, curves.length * 9, w * s * 0.52, 5, false), STEEL);
  }
}

export function ministry(b, rand) {
  const w = 1.72,
    d = 1.2,
    base = 0.86,
    top = 4.4,
    F = (top - base) / 13;
  clad(b, 'stone', G.box(w + 0.5, base, d + 0.2), '#a89c88', { at: [0, base / 2, -d / 2 + 0.05], to: LIGHT });
  cornice(b, -w / 2 - 0.25, w / 2 + 0.25, base, 0.15, LIGHT, { dentils: false });
  for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) win(b, -0.88 + i * 0.352, 0.1 + k * 0.4, 0.17, 0.27, rand, { z: 0.15, trim: LIGHT, edge: 0.02 });
  // the shaft: clad in stone, a strip of windows at either edge of the front
  clad(b, 'stone', G.box(w, top - base, d), STONE, { at: [0, (base + top) / 2, -d / 2], to: LIGHT });
  for (let i = 0; i < 13; i++) {
    const y = base + 0.07 + i * F;
    if (y < 1.0) continue;
    for (const e of [-1, 1]) win(b, e * (w / 2 - 0.12), y, 0.1, F - 0.1, rand, { trim: null, sill: false, cols: 1, rows: 2 });
    b.sub({ at: [w / 2, 0, -d / 2], rot: [0, Math.PI / 2, 0] }, (p) => {
      for (let k = 0; k < 4; k++) win(p, -0.42 + k * 0.28, y, 0.14, F - 0.1, rand, { trim: null, sill: false, rows: 2 });
    });
  }
  for (const e of [-1, 1]) for (const u of [0.215, 0.02]) box(b, LIGHT, e * (w / 2 - u), (base + top) / 2, 0.012, 0.045, top - base, 0.05);
  // the blank wall, in large panels
  const inner = w - 0.46;
  b.add(pane(inner, top - base), '#e0d4be', { at: [0, (base + top) / 2, 0.006], to: '#fff8e8' });
  for (let i = 1; i < 10; i++) b.add(pane(inner, 0.006), '#c0b29a', { at: [0, base + (i / 10) * (top - base), 0.009] });
  for (const u of [-0.25, 0.25]) b.add(pane(0.006, top - base), '#c0b29a', { at: [u, (base + top) / 2, 0.009] });
  portrait(b, 0.0, top - 1.92, 0.05, 1.72);
  cornice(b, -w / 2, w / 2, top, 0, LIGHT, { dentils: false, out: 0.05 });
  // penthouse, plant rooms, mast with its red light
  box(b, '#c8bca8', 0, top + 0.21, -0.55, w - 0.36, 0.24, 0.7, LIGHT);
  for (let i = 0; i < 8; i++) b.add(pane(0.1, 0.11), '#3c4c60', { at: [-0.56 + i * 0.16, top + 0.21, -0.197], to: '#94aec4' });
  box(b, LIGHT, 0, top + 0.345, -0.55, w - 0.28, 0.035, 0.78);
  box(b, '#a89c8c', -0.36, top + 0.43, -0.55, 0.36, 0.14, 0.3, '#dcd0bc');
  b.add(G.cyl(0.013, 0.026, 0.72, 6, { base: true }), '#8b9197', { at: [0.26, top + 0.36, -0.5], to: '#e8ecee' });
  for (let i = 0; i < 4; i++) box(b, '#b8c0c4', 0.26, top + 0.6 + i * 0.1, -0.5, 0.2 - i * 0.04, 0.01, 0.01);
  b.add(G.sphere(0.034, 8, 6), '#ff5a4a', { at: [0.26, top + 1.1, -0.5] });
}
