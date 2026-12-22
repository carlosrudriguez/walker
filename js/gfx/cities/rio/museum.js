/**
 * Niterói's Museum of Contemporary Art across the bay: Niemeyer's white saucer
 * on its stem, with the ring of slanted windows and the looping ramp, on an
 * ochre headland. Built small, with colours thinned by distance, from kit.js
 * geometry and the hill sculpting in ../shared/shapes.js. bay.js keeps the painted
 * towers behind it clear.
 */
import { G, mulberry } from '../../kit.js';
import { hill, curve, granite, mix } from '../shared/shapes.js';
import { leaves } from '../shared/palms.js';
import { seaLevel } from '../shared/water.js';

const AT = [3.05, -19.0],
  SIZE = 0.88,
  CLIFF = 0.5;
const haze = (c, k = 0.16) => mix(c, '#b9d8ea', k);
const WHITE = haze('#ffffff', 0.05),
  SHADE = haze('#cfd6dc'),
  GLASS = haze('#17222c', 0.08),
  RED = haze('#cf3f2c', 0.1);

function saucer(b) {
  // lower bowl and stem, window ring, sloping rim and shallow dome
  b.add(G.lathe([[0.27, 0], [0.2, 0.05], [0.19, 0.14], [0.23, 0.22], [0.38, 0.29], [0.57, 0.34], [0.69, 0.43]], 40), SHADE, { to: WHITE });
  b.add(G.lathe([[0.67, 0.42], [0.85, 0.61]], 40), GLASS);
  b.add(G.lathe([[0.86, 0.6], [1.04, 0.75], [1.05, 0.78], [0.98, 0.81]], 40), SHADE, { to: WHITE });
  b.add(G.lathe([[1.0, 0.8], [0.7, 0.86], [0.35, 0.895], [0, 0.905]], 40), WHITE);
  for (let i = -7; i <= 7; i++) {
    const a = i * 0.2,
      at = (r, y) => [r * Math.sin(a), y, r * Math.cos(a)];
    b.add(G.tube([at(0.69, 0.42), at(0.87, 0.61)], 0.009, 1, 4), WHITE);
  }
}

// A length of ramp: white parapet with the red floor showing above it.
function ramp(b, points) {
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1],
      q = points[i];
    const run = Math.hypot(q[0] - p[0], q[2] - p[2]);
    const o = { at: p.map((v, k) => (v + q[k]) / 2), rot: [0, -Math.atan2(q[2] - p[2], q[0] - p[0]), Math.atan2(q[1] - p[1], run)] };
    const length = Math.hypot(run, q[1] - p[1]) + 0.03;
    b.add(G.box(length, 0.06, 0.15), WHITE, o);
    b.add(G.box(length, 0.03, 0.11), RED, { ...o, at: [o.at[0], o.at[1] + 0.035, o.at[2]] });
  }
}

export function museum(b) {
  const rand = mulberry(96),
    [x, z] = AT;
  const rock = granite('#8f5328', '#eaa963');
  b.sub({ at: [x, seaLevel(z), z], scale: SIZE }, (p) => {
    // a low wooded shore joins the cliff to the beach on the sky wall
    const shore = hill(p, {
      x: 0.35, z: -1.0, h: 0.36, rx: 3.3, rz: 0.95, seed: 6, rough: 0.12, rings: 4, sides: 30,
      profile: curve([[0, 1], [0.4, 0.86], [1, 0.6]]),
      paint: (a, v, r) => haze(v < 0.3 ? rock(a, v, r) : mix('#3f7a3a', '#7fa844', r())),
    });
    for (let i = 0; i < 40; i++) {
      const a = (i % 2 ? 1 : -1) * (0.42 + rand() * 1.0);
      leaves(p, ...shore(a, 0.45 + rand() * 0.5), 0.12 + rand() * 0.1, rand, ['mid', 'deep', 'lime'][i % 3]);
    }
    const surface = hill(p, {
      x: 0.25, z: 0, h: CLIFF, rx: 1.65, rz: 0.75, seed: 14, rough: 0.09, rings: 5, sides: 24,
      profile: curve([[0, 1], [0.35, 0.94], [0.75, 0.86], [1, 0.76]]),
      paint: (a, v, r) => haze(v > 0.82 ? mix('#4a7f35', '#86ab45', r()) : rock(a, v, r)),
    });
    for (let i = 0; i < 26; i++) {
      const a = -1.5 + (3 * (i + 0.5)) / 26;
      if (Math.abs(a - 0.1) < 0.42 && i % 3) continue; // leave the ochre face bare
      const [u, y, w] = surface(a, 0.55 + rand() * 0.42);
      leaves(p, u, y, w, 0.1 + rand() * 0.07, rand, i % 3 ? 'mid' : 'lime');
    }
    p.sub({ at: [0, CLIFF, 0.12] }, (m) => {
      m.add(G.extrude([[-0.72, 0], [0.6, 0], [0.5, 0.07], [-0.6, 0.07]], 0.5), SHADE, { to: WHITE });
      m.sub({ at: [0, 0.06, 0] }, saucer);
      ramp(m, [[0.42, 0.56, 0.62], [0.72, 0.57, 0.68], [1.02, 0.55, 0.6], [1.24, 0.5, 0.42], [1.2, 0.45, 0.62], [0.95, 0.4, 0.76], [0.62, 0.37, 0.72], [0.34, 0.36, 0.5]]);
      ramp(m, [[1.24, 0.48, 0.42], [1.48, 0.3, 0.3], [1.72, 0.06, 0.15]]);
      m.add(G.cyl(0.05, 0.05, 0.62, 10, { base: true }), WHITE, { at: [1.14, 0, 0.5] });
    });
  });
}
