/**
 * Casa Batlló: a ground floor and noble floor of stone drawn out like bone, a
 * rippling wall of glass and glazed discs, balconies like carnival masks, the
 * scaled back of the dragon with its coloured spine, and the lance: a turret with
 * its bulb and four-armed cross. Stands on y = 0 with the wall on z = 0, centred.
 */
import { THREE, G } from '../../kit.js';
import { clad } from '../shared/skins.js';
import { mix } from '../shared/shapes.js';
import { curved, face } from './faces.js';
import { ease, flat, noise, pane, relief, solid } from './sculpt.js';

const W = 1.42,
  BONE = '#dcc9a0',
  PALE = '#fff3d8',
  SHADE = '#8c7450',
  WALL = [0.95, 1.94]; // the mosaic, from the noble floor to the roof

// ---------- the bone front ----------
const HOLES = [
  ...[-0.56, -0.285, 0, 0.285, 0.56].map((x, i) => [x, 0.13, i === 2 ? 0.115 : 0.1, 0.25, 3]),
  [0, 0.69, 0.285, 0.165, 2.5], [-0.49, 0.69, 0.145, 0.15, 2.4], [0.49, 0.69, 0.145, 0.15, 2.4],
];
const around = (x, y, [u, v, rx, ry, p]) => Math.pow(Math.pow(Math.abs(x - u) / rx, p) + Math.pow(Math.abs(y - v) / ry, p), 1 / p);
const nearest = (x, y) => Math.min(...HOLES.map((h) => around(x, y, h)));

function bones(b) {
  const depth = (x, y) => {
    const s = nearest(x, y),
      swell = 0.075 * ease(0.38, 0.6, y) * ease(0.98, 0.8, y) * (1 + 0.35 * Math.cos(x * 7));
    const lip = 0.045 * Math.exp(-Math.pow((s - 1.14) * 7, 2));
    const brow = 0.05 * Math.exp(-Math.pow((y - 0.455 - 0.018 * Math.cos(x * 11)) * 24, 2)) + 0.045 * Math.exp(-Math.pow((y - 0.915 - 0.02 * Math.cos(x * 9)) * 26, 2));
    return 0.03 + swell + lip + brow + 0.012 * noise(x * 9, y * 9, 2) - 0.15 * ease(1.06, 0.9, s);
  };
  relief(b, {
    w: W, h: 0.96, nx: 64, ny: 42, depth, mat: 'fine',
    tone: (x, y, z) => mix(mix(BONE, PALE, ease(0.02, 0.15, z) * 0.75 + y * 0.35), SHADE, ease(1.04, 0.9, nearest(x, y)) * 0.8),
  });
  // glass behind the holes: shops below, stained discs above
  for (const [x, y, rx, ry] of HOLES.slice(0, 5)) {
    pane(b, x, 0.155, -0.075, rx * 1.75, 0.31, '#4a3424', '#1e2630');
    pane(b, x, 0.1, -0.07, rx * 1.3, 0.16, '#ffd890', '#f0a850');
    pane(b, x, 0.14, -0.066, 0.01, 0.28, PALE);
    pane(b, x, 0.25, -0.066, rx * 1.7, 0.012, PALE);
  }
  for (const [x, y, rx, ry] of HOLES.slice(5)) {
    flat(b, new THREE.CircleGeometry(1, 22).scale(rx * 0.97, ry * 0.97, 1), '#1f3350', [x, y, -0.02 + 0.03], '#6f94b4');
    const n = rx > 0.2 ? 5 : 3;
    for (let i = 0; i < n; i++) {
      const u = x + ((i + 0.5) / n - 0.5) * rx * 1.7;
      if (i) flat(b, G.box(0.011, ry * 1.6, 0.014), PALE, [u - (rx * 0.85) / n, y - 0.02, 0.022]);
      for (const [k, t, r] of [[-0.02, '#5cb0dc', 0.02], [0.022, '#f0a03c', 0.016], [0, '#8ac45c', 0.013]]) flat(b, new THREE.CircleGeometry(r, 8), t, [u + k, y + ry * (r === 0.013 ? 0.62 : 0.4), 0.02]);
    }
    pane(b, x, y + ry * 0.2, 0.024, rx * 1.8, 0.011, PALE);
  }
  // the bones themselves, thick at both joints
  const bone = (x, y, h, r, z) => b.add(G.lathe([[r * 1.7, 0], [r * 1.5, h * 0.07], [r * 0.85, h * 0.2], [r * 0.7, h * 0.5], [r * 0.9, h * 0.8], [r * 1.6, h * 0.94], [r * 1.8, h]], 7), BONE, { at: [x, y, z], to: PALE, mat: 'fine' });
  for (const x of [-0.18, -0.062, 0.062, 0.18]) bone(x, 0.535, 0.3, 0.017, 0.085);
  for (const x of [-0.54, -0.44, 0.44, 0.54]) bone(x, 0.555, 0.27, 0.014, 0.075);
  for (const x of [-0.42, -0.14, 0.14, 0.42]) {
    bone(x, 0, 0.4, 0.03, 0.065);
    flat(b, G.ico(0.045, 1), PALE, [x, 0.415, 0.075]);
  }
  // the balustrade of the noble floor
  for (let i = 0; i < 17; i++) flat(b, G.cyl(0.009, 0.014, 0.07, 4), PALE, [(i / 16 - 0.5) * 1.24, 0.53, 0.15]);
  b.add(G.tube([[-0.64, 0.565, 0.13], [-0.3, 0.572, 0.165], [0, 0.565, 0.175], [0.3, 0.572, 0.165], [0.64, 0.565, 0.13]], 0.012, 12, 4), PALE, { mat: 'fine' });
}

// ---------- the mosaic wall ----------
const ripple = (x, y) => 0.03 + 0.034 * Math.sin(x * 5.2 + y * 2) + 0.02 * Math.sin(y * 8 - x * 3);
const crest = (x) => 0.022 * Math.sin(x * 9 + 0.6);

// A balcony like a mask: a pale bowl with two eyes and a rail of teeth.
function mask(b, x, y, z) {
  const bowl = new THREE.SphereGeometry(0.115, 10, 5, 0, Math.PI, Math.PI * 0.34, Math.PI * 0.52);
  b.add(bowl, '#c9b48c', { at: [x, y + 0.052, z], scale: [1.08, 0.98, 0.82], to: '#fffaf0', mat: 'fine' });
  flat(b, new THREE.TorusGeometry(0.118, 0.0085, 3, 10, Math.PI).rotateX(Math.PI / 2), '#fffaf0', [x, y + 0.093, z], undefined);
  for (const s of [-1, 1]) flat(b, new THREE.CircleGeometry(1, 9).scale(0.033, 0.025, 1), '#26303c', [x + s * 0.044, y + 0.052, z + 0.096], undefined, [-0.12, s * 0.42, -s * 0.28]);
  for (let i = 0; i < 7; i++) {
    const a = -1.1 + i * 0.367;
    flat(b, G.box(0.007, 0.04, 0.007), '#efe4cc', [x + 0.116 * Math.sin(a), y + 0.112, z + 0.092 * Math.cos(a)]);
  }
  flat(b, new THREE.TorusGeometry(0.118, 0.0065, 3, 10, Math.PI).rotateX(Math.PI / 2), '#fffaf0', [x, y + 0.134, z]);
}

function wall(b) {
  const [y0, y1] = WALL;
  face(b, 'batllo', curved(26, 16, (u, v) => {
    const x = (u - 0.5) * W,
      y = y0 + v * (y1 - y0 + crest(x));
    return [x, y, ripple(x, y)];
  }));
  for (const y of [1.0, 1.32, 1.63])
    for (const x of [-0.46, 0, 0.46]) {
      const z = ripple(x, y + 0.12) + 0.022,
        w = 0.2 + (x === 0 ? 0.04 : 0);
      // soft stone surrounds, wood and glass with coloured lights at the top
      flat(b, new THREE.CircleGeometry(1, 16).scale(w * 0.68, 0.15, 1), PALE, [x, y + 0.13, z]);
      pane(b, x, y + 0.12, z + 0.004, w, 0.21, '#24384e', '#88a8c0');
      pane(b, x, y + 0.12, z + 0.007, 0.01, 0.21, '#7a4a2c');
      pane(b, x, y + 0.17, z + 0.007, w, 0.01, '#7a4a2c');
      for (const s of [-1, 1]) pane(b, x + s * w * 0.48, y + 0.12, z + 0.007, 0.012, 0.21, '#7a4a2c');
      for (let i = 0; i < 4; i++) pane(b, x + (i - 1.5) * w * 0.22, y + 0.2, z + 0.008, w * 0.13, 0.028, ['#5cb0dc', '#f0b83c', '#8ac45c', '#e0704c'][i]);
      mask(b, x, y - 0.03, z);
    }
}

// ---------- the dragon ----------
const spine = (u) => 2.1 + 0.27 * Math.exp(-Math.pow((u - 0.1) / 0.36, 2)) - 0.05 * u;
function roof(b) {
  const [a, c] = [-0.33, W / 2 + 0.02];
  face(b, 'scales', curved(24, 9, (u, v) => {
    const x = a + u * (c - a),
      y0 = WALL[1] + crest(x) - 0.02;
    return [x, y0 + (spine(x) - y0) * Math.sin((v * Math.PI) / 2), 0.09 + 0.05 * Math.sin(v * Math.PI) - 0.3 * v * v];
  }));
  // a rolled eave of bone, and the spine: balls and tubes of glazed tile
  b.add(G.tube(Array.from({ length: 9 }, (_, i) => [-W / 2 + (i / 8) * W, WALL[1] + crest((i / 8 - 0.5) * W), 0.07]), 0.028, 20, 5), BONE, { to: PALE, mat: 'fine' });
  const n = 17;
  for (let i = 0; i <= n; i++) {
    const x = a + 0.01 + (i / n) * (c - a - 0.02),
      tone = mix(mix('#3f8a5c', '#3f74b8', Math.min(1, (i / n) * 2.2)), '#e8762c', ease(0.45, 0.9, i / n));
    b.add(i % 2 ? G.sphere(0.034, 8, 6) : G.ico(0.042, 1), tone, { at: [x, spine(x) + 0.012, -0.21], to: mix(tone, '#ffffff', 0.4), mat: 'fine' });
  }
  // the little triangular balcony under the scales
  flat(b, new THREE.CircleGeometry(1, 12).scale(0.075, 0.06, 1), PALE, [0.16, 2.06, 0.125]);
  flat(b, new THREE.CircleGeometry(1, 10).scale(0.05, 0.04, 1), '#26303c', [0.16, 2.06, 0.13]);
  b.add(G.dome(0.075, 9, 4), BONE, { at: [0.16, 2.035, 0.11], rot: [Math.PI, 0, 0], scale: [1, 0.8, 0.8], to: PALE, mat: 'fine' });
}

function turret(b) {
  const x = -0.52,
    z = -0.02;
  clad(b, 'bcnTrencadis', G.lathe([[0.17, 0], [0.135, 0.06], [0.115, 0.2], [0.1, 0.5], [0.112, 0.56]], 12), '#e0c894', { at: [x, 1.93, z], to: '#fffaf0' });
  b.add(G.cyl(0.095, 0.14, 0.5, 10, { base: true }), BONE, { at: [x, 1.93, z] });
  for (const a of [-0.55, 0.05, 0.62]) flat(b, G.plane(0.028, 0.09), '#2a3440', [x + 0.112 * Math.sin(a), 2.31, z + 0.112 * Math.cos(a)], undefined, [0, a, 0]);
  // golden monograms wind about the shaft
  for (let i = 0; i < 9; i++) {
    const a = -1 + i * 0.25;
    flat(b, G.plane(0.022, 0.026), i % 2 ? '#e8a92c' : '#c8502c', [x + 0.122 * Math.sin(a), 2.1 + i * 0.014, z + 0.122 * Math.cos(a)], undefined, [0, a, 0.2]);
  }
  b.add(G.lathe([[0.1, 0], [0.145, 0.045], [0.125, 0.12], [0.06, 0.18], [0.035, 0.24]], 12), '#d8a840', { at: [x, 2.47, z], to: '#fff2c4' });
  for (const [u, v] of [[0, 0.335], [-0.075, 0.28], [0.075, 0.28]]) {
    b.add(G.ico(0.036, 1), '#f0e4c4', { at: [x + u, 2.45 + v, z], to: '#ffffff' });
    if (u) flat(b, G.cone(0.02, 0.05, 6), '#ffffff', [x + u * 1.5, 2.45 + v, z], undefined, [0, 0, -Math.sign(u) * 1.57]);
  }
  flat(b, G.cone(0.02, 0.06, 6), '#ffffff', [x, 2.84, z]);
  flat(b, G.ico(0.034, 1), '#ffffff', [x, 2.73, z + 0.045]);
}

export function batllo(b) {
  solid(b, 0, 0.98, -0.62, W - 0.02, 1.96, 0.94, '#cbbd9c', '#efe4cc');
  bones(b);
  wall(b);
  roof(b);
  turret(b);
  // chimneys behind the ridge, each with its glazed ball
  for (const [x, t] of [[0.34, '#3f74b8'], [0.45, '#3f9a7c'], [0.56, '#f0a03c'], [0.66, '#c8486c']]) {
    clad(b, 'bcnTrencadis', G.lathe([[0.034, 0], [0.028, 0.22], [0.046, 0.27], [0.0, 0.36]], 8), '#d8c49c', { at: [x, 2.05, -0.5], to: '#ffffff' });
    b.add(G.ico(0.03, 1), t, { at: [x, 2.42, -0.5], to: mix(t, '#ffffff', 0.5) });
  }
}
