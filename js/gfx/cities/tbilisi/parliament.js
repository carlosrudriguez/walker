/**
 * The old Parliament on Rustaveli Avenue: a long hall behind tall round arches,
 * a gable with the carved emblem in the middle, a balustrade along the roof and
 * broad steps. The lamps are in the hall, so the arches stand against the light.
 * Stands on y = 0, facing +z, 3.6 units wide. Uses kit.js and ./shapes.js.
 */
import { THREE, G } from '../../kit.js';
import { pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { fretwork } from './carving.js';
import { cross, pediment, raking, wall, window_ } from './shapes.js';

const STONE = ['#c89468', '#f6d8a4'],
  PALE = '#fff0d0';
export const MASTS = [[-0.62, 1.5, 0.1], [0.62, 1.5, 0.1]];

// A screen of `n` round arches, standing on y = 0.
function arcade(w, h, d, n, top) {
  const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(([x, y]) => new THREE.Vector2(x, y)));
  const u = w / n,
    r = u * 0.36;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * u - w / 2,
      hole = new THREE.Path();
    hole.moveTo(x - r, 0.001);
    hole.lineTo(x + r, 0.001);
    hole.lineTo(x + r, top - r);
    hole.absarc(x, top - r, r, 0, Math.PI, false);
    s.holes.push(hole);
  }
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -d);
}

export function parliament(b, night) {
  const foot = 0.17;
  for (let i = 0; i < 5; i++) b.add(G.box(3.7 - i * 0.05, 0.035, 0.62 - i * 0.09, { base: true }), i % 2 ? '#c8b0a8' : '#ecd8c4', { at: [0, i * 0.034, 0.16] });
  // the hall
  wall(b, 'stone', 0, 0, -0.85, 3.5, 1.18, 1.0, '#e0a058', '#ffd890', 0.2);
  b.add(G.box(3.5, 0.02, 0.4), '#f0c890', { at: [0, foot, -0.16] });
  for (let i = 0; i < 13; i++) {
    const x = ((i + 0.5) / 13 - 0.5) * 3.5;
    window_(b, x, foot + 0.02, -0.348, 0.13, i === 6 ? 0.62 : 0.5, { kind: 'round', cols: 2, rows: 4, frame: '#6a3a20', trim: PALE, sill: false, warm: i % 3 });
    b.add(G.sphere(0.02, 6, 5), '#fff0c0', { at: [x + 0.135, 0.92, -0.25], mat: 'glow' });
  }
  for (const s of [-1, 1]) clad(b, 'stone', arcade(1.16, 1.02, 0.1, 5, 0.86).toNonIndexed(), STONE[0], { at: [s * 1.17, foot, 0.06], to: STONE[1] });
  clad(b, 'stone', arcade(1.2, 1.02, 0.1, 5, 0.9).toNonIndexed(), STONE[0], { at: [0, foot, 0.12], to: STONE[1] });
  // half columns with capitals on every pier
  for (const [x0, w, z] of [[-1.17, 1.16, 0.06], [0, 1.2, 0.12], [1.17, 1.16, 0.06]])
    for (let i = 0; i <= 5; i++) {
      const x = x0 + (i / 5 - 0.5) * w * 0.985;
      b.add(G.cyl(0.026, 0.032, 0.7, 8, { base: true, open: true }), STONE[0], { at: [x, foot + 0.02, z + 0.008], to: PALE });
      b.add(G.box(0.085, 0.035, 0.06), PALE, { at: [x, foot + 0.73, z + 0.012] });
      b.add(G.box(0.085, 0.04, 0.06), PALE, { at: [x, foot + 0.02, z + 0.012] });
    }
  // entablature, balustrade and the gable with its emblem
  for (const [x, w, z] of [[-1.17, 1.22, 0.06], [1.17, 1.22, 0.06], [0, 1.26, 0.12]]) {
    b.add(G.box(w, 0.045, 0.14), PALE, { at: [x, 1.2, z - 0.03] });
    clad(b, 'stone', G.box(w - 0.03, 0.12, 0.12), STONE[0], { at: [x, 1.27, z - 0.05], to: STONE[1] });
    b.add(G.box(w + 0.04, 0.035, 0.18), PALE, { at: [x, 1.345, z - 0.03] });
    if (x) fretwork(b, 'turned', x, 1.36, z - 0.03, w, 0.1, PALE), b.add(G.box(w, 0.022, 0.05), PALE, { at: [x, 1.465, z - 0.03] });
    fretwork(b, 'carved', x, 1.23, z + 0.012, w - 0.06, 0.07, '#ffe8c0');
  }
  clad(b, 'stone', pediment(1.3, 0.27), STONE[0], { at: [0, 1.36, 0.11], to: STONE[1] });
  raking(b, 0, 1.36, 0.1, 1.36, 0.28, 0.045, PALE, 0.12);
  for (const s of [-1, 1]) b.add(G.box(0.72, 0.03, 0.6), '#8a7488', { at: [s * 0.34, 1.49, -0.2], rot: [0, 0, -s * 0.39] });
  b.add(G.cyl(0.085, 0.085, 0.02, 18), '#ffd070', { at: [0, 1.46, 0.125], rot: [Math.PI / 2, 0, 0] });
  b.add(G.cyl(0.068, 0.068, 0.02, 18), '#a83a34', { at: [0, 1.46, 0.13], rot: [Math.PI / 2, 0, 0] });
  cross(b, 0, 1.405, 0.146, 0.11);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.add(pane(0.05, 0.02), PALE, { at: [s * (0.14 + i * 0.07), 1.43 - i * 0.008, 0.115], rot: [0, 0, s * 0.5] });

  for (let i = -3; i <= 3; i++) night.lamp(i * 0.5, 0.75, -0.1, 0.85, 1.9, '#ffb04c');
  for (const x of [-1.5, -0.5, 0.5, 1.5]) night.lamp(x, 0.5, 0.95, 1.35, 0.95, '#ffc070');
  night.pool(0, 0.19, 0.3, 3.4, 0.8, '#ffa848', 0.45);
}
