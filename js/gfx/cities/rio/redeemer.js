/**
 * Christ the Redeemer: a carved figure with draped mantle, bell sleeves and
 * open hands, on its black granite base and octagonal terrace.
 * Uses loft() from ../shared/shapes.js for the carved cloth, and the concrete of
 * ../shared/skins.js for the terrace, so the skyline must peel(). Measurements are in
 * hundredths of the statue's own frame and are scaled once, in redeemer().
 */
import { G } from '../../kit.js';
import { loft, curve } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';

const LIT = '#fff4df',
  SHADE = '#dcc7a6',
  FOLD = '#b79f7d';

function box(b, c, x, y, z, w, h, d, to) {
  b.add(G.box(w, h, d), c, { at: [x, y, z], to });
}

const WIDTH = curve([[0, 8.6], [5, 8.1], [13, 8.9], [21, 10.1], [30, 9.7], [38, 9.6], [44, 10.2], [47.5, 9.4], [50, 6.2], [52, 3.2]]);
// The mantle falls from the left shoulder and sweeps down to the right hip:
// `sweep` is constant along each fold. Below it hang the pleats of the tunic.
const sweep = (x, y) => y + 0.72 * x + 0.03 * x * x;
const HEM = 15.5;

function cloth(a, y, lift = 0) {
  const w = WIDTH(y),
    front = Math.max(0, Math.cos(a)),
    f = sweep(Math.sin(a) * w, y);
  const folds = 1.05 + 0.7 * Math.cos((f - HEM) * 0.86) * front * Math.max(0, Math.min(1, (47 - y) / 8)),
    pleats = 0.7 * Math.cos(a * 15);
  const k = Math.max(0, Math.min(1, (f - HEM + 1.4) / 2.8)),
    push = pleats + (folds - pleats) * k * k * (3 - 2 * k);
  return [(w + push + lift) * Math.sin(a), y, (w * 0.7 + push + lift) * Math.cos(a)];
}

// A carved line across the front of the robe, given as [x, y] points.
function crease(b, points, r = 0.36) {
  const path = [];
  for (let i = 1; i < points.length; i++)
    for (let k = 0; k < 4; k++) {
      const [x, y] = points[i - 1].map((v, n) => v + ((points[i][n] - v) * k) / 3.999);
      if (k < 3 || i === points.length - 1) path.push(cloth(Math.asin(Math.max(-0.98, Math.min(0.98, x / (WIDTH(y) + 1)))), y, 0.2));
    }
  b.add(G.tube(path, r, path.length, 4), FOLD);
}

function robe(b) {
  const rings = [];
  for (let i = 0; i <= 40; i++) rings.push(Array.from({ length: 48 }, (_, j) => cloth((j / 48) * Math.PI * 2, i * 1.3)));
  b.add(loft(rings), SHADE, { to: LIT });
  crease(b, [[-9.4, 20.6], [-7, 18.2], [-4, 15.6], [-1, 13.6], [2, 11.8], [5, 10], [8.6, 8.2]], 0.5);
  crease(b, [[-4.4, 33], [-3.4, 27], [-1.4, 22], [1.6, 18.4], [5, 16], [9, 14.4]]);
  crease(b, [[-0.6, 34], [0.4, 29], [2.4, 25], [5.4, 22.4], [9.2, 21]]);
  crease(b, [[4.4, 49], [4.7, 44], [4.8, 38], [5, 31], [5.6, 26]], 0.28);
  crease(b, [[-7.6, 38.6], [-4, 37.2], [0, 36.8], [4.6, 37.4]], 0.28);
  crease(b, [[-8.4, 48], [-7, 44], [-5.4, 40], [-4.2, 36.6]]);
  b.add(G.tube([[-3.6, 50.4, 2.4], [-2, 46.6, 6.6], [0.3, 43.4, 8], [2.4, 46.6, 6.6], [3.8, 50.4, 2.4]], 0.32, 14, 5), FOLD);
}

// Point on a bell sleeve: t runs from shoulder to cuff, angle 0 is the top.
function sleeve(s, t, a, lift = 0) {
  const top = 50 - 1.2 * t,
    bottom = 34.4 + 2.6 * t + 1.4 * Math.sin(Math.PI * t);
  const y = Math.cos(a),
    hang = 0.5 - 0.5 * y,
    x = 5 + 25.5 * t - 4.2 * t * hang;
  const depth = (5.4 - 1.4 * t) * (0.62 + 0.38 * hang) + 0.75 * hang * Math.cos(t * 15 + hang * 7) + lift;
  return [s * x, (top + bottom) / 2 + ((top - bottom) / 2 + lift) * y, depth * Math.sin(a)];
}

// Hand and brow, each shape used more than once.
const PALM = G.rbox(5, 1.7, 3.6, 0.7),
  FINGER = G.rbox(4.2, 1.1, 0.8, 0.4),
  THUMB = G.rbox(3.4, 1.1, 1, 0.45),
  BROW = G.rbox(2.2, 0.6, 1, 0.25);

function arm(b, s) {
  const ring = (t, n = 26) => Array.from({ length: n }, (_, j) => sleeve(s, t, (j / n) * Math.PI * 2 * s));
  const rings = Array.from({ length: 19 }, (_, i) => ring(i / 18));
  b.add(loft(rings), SHADE, { to: LIT });
  // dark mouth of the sleeve and its rolled hem
  const cuff = rings[18];
  b.add(loft([cuff, cuff.map((p) => [p[0] - s * 1.2, 43 + (p[1] - 43) * 0.1, p[2] * 0.1])]), '#8d785c');
  b.add(G.tube([...cuff, cuff[0]], 0.42, 40, 5), LIT);
  // folds that swing from the shoulder down to the cuff
  for (const [a0, a1, t0] of [[0.75, 2.2, 0.2], [0.95, 2.75, 0.02], [0.6, 1.5, 0.45]]) {
    const path = [];
    for (let k = 0; k <= 7; k++) {
      const u = k / 7;
      path.push(sleeve(s, t0 + (0.97 - t0) * u, a0 + (a1 - a0) * Math.sin((u * Math.PI) / 2), 0.1));
    }
    b.add(G.tube(path, 0.3, 18, 5), FOLD);
  }
  b.add(G.cyl(1.5, 2, 8, 10), LIT, { at: [s * 31.5, 47.2, 0], rot: [0, 0, (s * Math.PI) / 2] });
  b.add(PALM, LIT, { at: [s * 36.6, 47.3, 0.3] });
  for (let k = 0; k < 4; k++) b.add(FINGER, LIT, { at: [s * (40.2 - Math.abs(k - 1.4) * 0.5), 47.4, -1.2 + k * 0.95], rot: [0, 0, s * 0.06] });
  b.add(THUMB, LIT, { at: [s * 36.4, 49.1, 1.2], rot: [0, 0, s * 0.7] });
}

function head(b) {
  b.add(G.cyl(2.7, 3.3, 5, 12), SHADE, { at: [0, 52, 0] });
  // hair falls behind the face to the shoulders
  b.add(G.sphere(1, 18, 14), '#e2cfb0', { at: [0, 58.4, -0.8], scale: [4.9, 6.1, 4.7], to: LIT });
  for (const s of [-1, 1]) b.add(G.sphere(1, 10, 8), SHADE, { at: [s * 3.5, 53.4, 0], scale: [1.6, 4.6, 2.3], to: '#f3e3c8' });
  b.add(G.sphere(1, 18, 14), LIT, { at: [0, 57.6, 1], scale: [3.7, 5.2, 4.3] });
  b.add(G.sphere(1, 12, 9), '#d9c4a2', { at: [0, 53.9, 2.5], scale: [2.6, 2.9, 2.4], to: '#f1e0c4' });
  b.add(G.cone(0.75, 2.6, 5), LIT, { at: [0, 57.6, 5.2], rot: [-0.18, 0, 0] });
  for (const s of [-1, 1]) {
    b.add(G.sphere(0.85, 8, 6), FOLD, { at: [s * 1.6, 58.4, 4.5], scale: [1, 0.55, 0.5] });
    b.add(BROW, LIT, { at: [s * 1.6, 59.4, 4.6], rot: [0, 0, -s * 0.1] });
  }
  b.add(G.rbox(1.9, 0.45, 0.5, 0.2), FOLD, { at: [0, 55, 4.85] });
}

// `y` is the ground under the terrace. The whole monument is 2.1 units tall.
export function redeemer(b, x, y, z) {
  b.sub({ at: [x, y, z], scale: 0.0225 }, (p) => {
    const turn = [0, Math.PI / 8, 0];
    // eight flat sides, with the pattern wound three times round them
    const terrace = (r0, r1, h, y, colour, to) => {
      const g = G.cyl(r1, r0, h, 8, { base: true }).toNonIndexed();
      g.computeVertexNormals();
      clad(p, 'concrete', g, colour, { at: [0, y, 0], rot: turn, to, wrap: [3, h / 50] });
    };
    terrace(31, 30, 13, 0, '#cdb291', '#f0dcbf');
    terrace(31.6, 31.6, 2, 12.4, '#f6e6cc');
    // a parapet of little pillars round the edge
    for (let i = 0; i < 8; i++)
      for (let k = 0; k < 6; k++) {
        const a = (i / 8) * Math.PI * 2,
          u = (k - 2.5) * 4;
        if (Math.cos(a) < 0.1) continue;
        box(p, '#f3e2c6', 28.6 * Math.sin(a) + u * Math.cos(a), 16, 28.6 * Math.cos(a) - u * Math.sin(a), 1, 3, 1);
      }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      if (Math.cos(a) >= 0.1) p.add(G.box(24, 0.9, 1.4), LIT, { at: [28.6 * Math.sin(a), 17.8, 28.6 * Math.cos(a)], rot: [0, a, 0] });
    }
    p.add(G.cyl(29.5, 29.5, 0.4, 8, { base: true }), '#cbb594', { at: [0, 14.3, 0], rot: turn });
    for (let i = -2; i <= 2; i++) box(p, '#a98f70', i * 5.6, 6.4, 28.75, 0.45, 12, 0.3);
    box(p, '#4a4b5a', 0, 21.5, 0, 25, 14.5, 21, '#6b6a78');
    box(p, '#7b7a88', 0, 28.9, 0, 26, 1, 22);
    // courses of polished granite round the chapel door
    for (const y of [17.6, 21, 24.4]) box(p, '#3a3a48', 0, y, 10.55, 25, 0.3, 0.1);
    for (const x of [-9, -5, 5, 9]) box(p, '#3a3a48', x, 21.5, 10.55, 0.3, 14, 0.1);
    box(p, '#8b8a98', 0, 19.7, 10.55, 6.4, 9.6, 0.4);
    box(p, '#2a2a36', 0, 19.5, 10.7, 5, 8.6, 0.4);
    p.sub({ at: [0, 29.2, 0] }, (figure) => {
      robe(figure);
      arm(figure, -1);
      arm(figure, 1);
      head(figure);
    });
  });
}

// Stone steps between low walls, running down the hill through `points`.
export function stairway(b, points) {
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1],
      q = points[i];
    const steps = Math.max(3, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.07));
    for (let k = 0; k < steps; k++) {
      const t = (k + 0.5) / steps,
        at = p.map((v, n) => v + (q[n] - v) * t);
      box(b, k % 2 ? '#ecd5b0' : '#d6ba92', at[0], at[1], at[2], 0.19, 0.06, 0.16);
      for (const s of [-1, 1]) box(b, '#f3e0c0', at[0] + s * 0.115, at[1] + 0.045, at[2], 0.045, 0.13, 0.17);
    }
  }
}
